import { McpServer, tool, type McpUser, type ToolCtx } from "@convex-dev/mcp";
import { ConvexError } from "convex/values";
import { RateLimiter, MINUTE } from "@convex-dev/rate-limiter";
import { v } from "convex/values";
import { components, internal } from "./_generated/api";
import {
  entryValidator,
  findEntry,
  listCategories,
  MAX_LIMIT,
  quickstartContent,
  QUICKSTART_SECTIONS,
  searchCatalog,
  SITE,
  type StoredEntry,
} from "./catalogData";

// Per-client limit: 60 requests per minute, with a burst of up to 20.
export const MCP_RATE = 60;
export const MCP_BURST = 20;

const rateLimiter = new RateLimiter(components.rateLimiter, {
  mcpClient: { kind: "token bucket", rate: MCP_RATE, period: MINUTE, capacity: MCP_BURST },
});

const readOnly = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

const tools = {
  search_entries: tool({
    title: "Search bloodbath entries",
    description:
      "List or search Blood demos and resources on bloodbath. Filter by category (id or label), source (Official or Community), kind (Demo or Resource), and isNew, and search names and descriptions with query. Returns at most limit entries (default 20, max 100) plus the number matched.",
    args: {
      query: v.optional(v.string()),
      category: v.optional(v.string()),
      source: v.optional(v.union(v.literal("Official"), v.literal("Community"))),
      kind: v.optional(v.union(v.literal("Demo"), v.literal("Resource"))),
      isNew: v.optional(v.boolean()),
      limit: v.optional(v.number()),
    },
    returns: v.object({
      total: v.number(),
      matched: v.number(),
      returned: v.number(),
      limit: v.number(),
      entries: v.array(entryValidator),
    }),
    annotations: readOnly,
    handler: async (ctx, args) => {
      try {
        const catalog: StoredEntry[] = await ctx.runQuery(internal.catalog.allInternal, {});
        return searchCatalog(catalog, args);
      } catch (error) {
        throw new ConvexError(error instanceof Error ? error.message : String(error));
      }
    },
  }),

  get_entry: tool({
    title: "Get one bloodbath entry",
    description:
      "Get one Blood demo or resource by name (case-insensitive; a unique partial name also works). If nothing matches, entry is null and suggestions lists close names.",
    args: { name: v.string() },
    returns: v.object({
      entry: v.union(entryValidator, v.null()),
      suggestions: v.array(v.string()),
    }),
    annotations: readOnly,
    handler: async (ctx, args) => {
      const catalog: StoredEntry[] = await ctx.runQuery(internal.catalog.allInternal, {});
      return findEntry(catalog, args.name);
    },
  }),

  list_categories: tool({
    title: "List categories with counts",
    description:
      "List the bloodbath categories with their ids, entry counts, Official, Community, and New counts, and filter URLs, plus the catalog totals.",
    args: {},
    returns: v.object({
      total: v.number(),
      official: v.number(),
      community: v.number(),
      new: v.number(),
      categories: v.array(
        v.object({
          id: v.string(),
          label: v.string(),
          count: v.number(),
          official: v.number(),
          community: v.number(),
          new: v.number(),
          url: v.string(),
        }),
      ),
    }),
    annotations: readOnly,
    handler: async (ctx) => {
      const catalog: StoredEntry[] = await ctx.runQuery(internal.catalog.allInternal, {});
      return listCategories(catalog);
    },
  }),

  get_convex_quickstart: tool({
    title: "Get the Convex Quickstart content",
    description:
      "Get the unofficial Convex Quickstart content as markdown: quickstart steps, docs and FFI notes, Blood and Convex resources, and the agent prompt. Pass section to get just one of quickstart, docs, resources, or prompt.",
    args: {
      section: v.optional(
        v.union(
          v.literal("quickstart"),
          v.literal("docs"),
          v.literal("resources"),
          v.literal("prompt"),
        ),
      ),
    },
    returns: v.object({
      page: v.string(),
      notice: v.string(),
      sections: v.array(
        v.object({
          id: v.string(),
          title: v.string(),
          url: v.string(),
          markdown: v.string(),
        }),
      ),
    }),
    annotations: readOnly,
    handler: async (_ctx, args) => quickstartContent(args.section),
  }),
};

void MAX_LIMIT;
void QUICKSTART_SECTIONS;

/**
 * The official Convex MCP component requires an OAuth bearer token on every
 * MCP request. bloodbath's catalog is public, so this subclass treats every
 * request as the same anonymous public reader. No tool writes data.
 */
class PublicMcpServer extends McpServer {
  override async authenticate(): Promise<McpUser> {
    return { userId: "public", scopes: [], connectionId: "public" };
  }
}

export const mcp = new PublicMcpServer(components.mcp, {
  name: "bloodbath",
  title: "bloodbath",
  version: "1.0.0",
  instructions:
    "Read-only access to bloodbath, a community index of apps, tools and resources built with Anomaly's Blood language, and to the unofficial Convex Quickstart. Use search_entries to list or search, get_entry for one entry, list_categories for counts, and get_convex_quickstart for the guide. No sign-in is needed. Limit: 60 requests per minute per client with a burst of 20.",
  consentUrl: `${SITE}/agents`,
  siteUrl: SITE,
  deviceFlow: false,
  warnings: false,
  tools,
});

export const TOOL_NAMES = Object.keys(tools);

/** Expands an IPv6 address and returns its /64 prefix, so one client keeps one key. */
function ipv6Prefix64(ip: string): string {
  const bare = ip.split("%")[0];
  const [head, tail] = bare.split("::");
  const headParts = head ? head.split(":") : [];
  const tailParts = tail !== undefined && tail ? tail.split(":") : [];
  const missing = Math.max(0, 8 - headParts.length - tailParts.length);
  const parts = tail !== undefined
    ? [...headParts, ...Array(missing).fill("0"), ...tailParts]
    : headParts;
  return parts.slice(0, 4).map((part) => part.toLowerCase().replace(/^0+(?=.)/, "")).join(":") + "::/64";
}

// Key by client IP. Convex sees the egress address of the Cloudflare edge, and
// that address rotates within one IPv6 /64 per client, so IPv6 is keyed by /64.
function clientKey(request: Request): string {
  const cf = request.headers.get("cf-connecting-ip")?.trim();
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = cf || forwarded || "unknown";
  return ip.includes(":") ? ipv6Prefix64(ip) : ip;
}

/** POST /mcp: rate limit per client IP, then hand the request to the MCP component. */
export async function handleMcpPost(ctx: ToolCtx, request: Request): Promise<Response> {
  // Parallel requests from one client can conflict on the same limiter row.
  // Retry a few times, then fail closed with the rate-limit error.
  let status: { ok: boolean; retryAfter?: number } | null = null;
  for (let attempt = 0; attempt < 6 && status === null; attempt++) {
    try {
      status = await rateLimiter.limit(ctx, "mcpClient", { key: clientKey(request) });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (!message.includes("changed while this mutation was being run")) throw error;
      await new Promise((resolve) => setTimeout(resolve, 40 * (attempt + 1) + Math.random() * 60));
    }
  }
  if (status === null) status = { ok: false, retryAfter: 1000 };
  if (!status.ok) {
    const retryAfter = Math.max(1, Math.ceil((status.retryAfter ?? 1000) / 1000));
    let id: string | number | null = null;
    try {
      const body = await request.clone().json();
      if (body && !Array.isArray(body) && (typeof body.id === "string" || typeof body.id === "number")) {
        id = body.id;
      }
    } catch {
      // Body isn't JSON; the error still applies.
    }
    return new Response(
      JSON.stringify({
        jsonrpc: "2.0",
        id,
        error: {
          code: -32029,
          message: `Rate limit exceeded: ${MCP_RATE} requests per minute per client with a burst of ${MCP_BURST}. Retry in ${retryAfter} seconds.`,
          data: { retryAfterSeconds: retryAfter, limit: MCP_RATE, burst: MCP_BURST },
        },
      }),
      {
        status: 429,
        headers: {
          "Content-Type": "application/json",
          "Retry-After": String(retryAfter),
          "Cache-Control": "no-store",
        },
      },
    );
  }
  return mcp.handleMcp(ctx, request);
}

export function mcpGuide(): string {
  return [
    "# bloodbath MCP server",
    "",
    "Read-only MCP server for bloodbath (https://bloodbath.sh), a community index of apps, tools and resources built with Anomaly's Blood language.",
    "",
    "Endpoint: https://bloodbath.sh/mcp (Streamable HTTP). No sign-in or API key is needed.",
    "",
    "Send JSON-RPC POST requests with Content-Type: application/json and Accept: application/json, text/event-stream.",
    "",
    "Tools:",
    "- search_entries: list or search entries with filters for category, source, kind, isNew, and query, plus limit.",
    "- get_entry: one entry by name.",
    "- list_categories: categories with counts.",
    "- get_convex_quickstart: the Convex Quickstart content as markdown.",
    "",
    `Rate limit: ${MCP_RATE} requests per minute per client IP, burst ${MCP_BURST}. Over the limit, the server returns HTTP 429 with JSON-RPC error -32029 and a Retry-After header.`,
    "",
    "More: https://bloodbath.sh/agents, https://bloodbath.sh/llms.txt, https://bloodbath.sh/llms-full.txt",
    "",
  ].join("\n");
}

import { httpRouter } from "convex/server";
import { registerStaticRoutes } from "@convex-dev/static-hosting";
import { httpAction } from "./_generated/server";
import { components } from "./_generated/api";
import { handleMcpPost, mcpGuide } from "./mcp";
import { internal } from "./_generated/api";
import { renderLlmsFullTxt, renderLlmsTxt } from "./llmsText";
import { submitHttp } from "./submissions";

const http = httpRouter();

http.route({
  path: "/api/health",
  method: "GET",
  handler: httpAction(async () => {
    return new Response(
      JSON.stringify({ ok: true, service: "blood-convex-demo" }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      },
    );
  }),
});

// Read-only MCP endpoint served by the @convex-dev/mcp component, with a
// per-client rate limit applied before each request.
http.route({ path: "/mcp", method: "POST", handler: httpAction(handleMcpPost) });
http.route({
  path: "/mcp",
  method: "GET",
  handler: httpAction(async () =>
    new Response(mcpGuide(), {
      status: 200,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=300" },
    }),
  ),
});
http.route({
  path: "/mcp",
  method: "OPTIONS",
  handler: httpAction(async () =>
    new Response(null, {
      status: 204,
      headers: {
        Allow: "GET, POST, OPTIONS",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Accept, MCP-Protocol-Version, Mcp-Session-Id",
      },
    }),
  ),
});


const textHeaders = {
  "Content-Type": "text/plain; charset=utf-8",
  "Cache-Control": "public, max-age=60",
};

http.route({
  path: "/llms.txt",
  method: "GET",
  handler: httpAction(async (ctx) => {
    const entries = await ctx.runQuery(internal.catalog.allInternal, {});
    return new Response(renderLlmsTxt(entries), { status: 200, headers: textHeaders });
  }),
});

http.route({
  path: "/llms-full.txt",
  method: "GET",
  handler: httpAction(async (ctx) => {
    const entries = await ctx.runQuery(internal.catalog.allInternal, {});
    return new Response(renderLlmsFullTxt(entries), { status: 200, headers: textHeaders });
  }),
});

http.route({ path: "/api/submit", method: "POST", handler: submitHttp });

// Static site catch-all. Exact routes above take precedence.
registerStaticRoutes(http, components.staticHosting);

export default http;

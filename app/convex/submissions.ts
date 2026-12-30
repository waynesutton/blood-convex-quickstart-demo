import { v } from "convex/values";
import { RateLimiter, HOUR, DAY } from "@convex-dev/rate-limiter";
import { httpAction, internalMutation, mutation } from "./_generated/server";
import { components, internal } from "./_generated/api";
import { clientKey } from "./clientKey";
import {
  GITHUB_REPO_ERROR,
  MAX_URL_LENGTH,
  normalizeGithubRepo,
  normalizeHandle,
  normalizeUrl,
  plainText,
} from "./urls";
import { findPriorSubmissions, matchesCatalog, submissionUrls } from "./duplicates";

export const SUBMIT_PER_IP = 3;
export const SUBMIT_DAILY_CAP = 50;
export const MIN_FILL_MS = 3000;
export const MAX_TOKEN_AGE_MS = 2 * HOUR;
export const MAX_NOTE_LENGTH = 280;

const rateLimiter = new RateLimiter(components.rateLimiter, {
  submitIp: { kind: "fixed window", rate: SUBMIT_PER_IP, period: HOUR },
  submitDaily: { kind: "fixed window", rate: SUBMIT_DAILY_CAP, period: DAY },
});

const resultValidator = v.object({
  ok: v.boolean(),
  code: v.string(),
  message: v.string(),
  submissionId: v.optional(v.id("submissions")),
});

type SubmitResult = {
  ok: boolean;
  code: string;
  message: string;
  submissionId?: import("./_generated/dataModel").Id<"submissions">;
};

export const issueFormToken = mutation({
  args: {},
  returns: v.object({ token: v.string(), issuedAt: v.number() }),
  handler: async (ctx) => {
    const token = crypto.randomUUID();
    const issuedAt = Date.now();
    await ctx.db.insert("formTokens", { token, issuedAt, used: false });
    return { token, issuedAt };
  },
});

export const accept = internalMutation({
  args: {
    url: v.string(),
    repo: v.optional(v.string()),
    note: v.optional(v.string()),
    xHandle: v.optional(v.string()),
    honeypot: v.optional(v.string()),
    token: v.string(),
    clientKey: v.string(),
  },
  returns: resultValidator,
  handler: async (ctx, args): Promise<SubmitResult> => {
    if ((args.honeypot ?? "").trim() !== "") {
      return { ok: false, code: "honeypot", message: "Submission rejected." };
    }

    const tokenRow = await ctx.db
      .query("formTokens")
      .withIndex("by_token", (q) => q.eq("token", args.token))
      .unique();
    if (!tokenRow || tokenRow.used) {
      return { ok: false, code: "bad_token", message: "This form expired. Reload the page and try again." };
    }
    const age = Date.now() - tokenRow.issuedAt;
    if (age < MIN_FILL_MS) {
      return { ok: false, code: "too_fast", message: "Please wait a moment and try again." };
    }
    if (age > MAX_TOKEN_AGE_MS) {
      return { ok: false, code: "bad_token", message: "This form expired. Reload the page and try again." };
    }

    const rawUrl = args.url.trim();
    if (!rawUrl) return { ok: false, code: "invalid", message: "Enter a link." };
    if (rawUrl.length > MAX_URL_LENGTH) {
      return { ok: false, code: "invalid", message: `Links can be at most ${MAX_URL_LENGTH} characters.` };
    }
    const normalizedUrl = normalizeUrl(rawUrl);
    if (!normalizedUrl) {
      return { ok: false, code: "invalid", message: "Enter an https link." };
    }
    let repo: string | undefined;
    if (args.repo !== undefined && args.repo !== "") {
      const parsed = normalizeGithubRepo(args.repo);
      if (!parsed) return { ok: false, code: "invalid", message: GITHUB_REPO_ERROR };
      repo = parsed;
    }

    const note = args.note ? plainText(args.note, MAX_NOTE_LENGTH) : "";
    if ((args.note ?? "").trim().length > MAX_NOTE_LENGTH) {
      return { ok: false, code: "invalid", message: `Notes can be at most ${MAX_NOTE_LENGTH} characters.` };
    }
    let xHandle: string | undefined;
    if (args.xHandle && args.xHandle.trim()) {
      const handle = normalizeHandle(args.xHandle);
      if (handle === null) {
        return { ok: false, code: "invalid", message: "Enter a valid X handle, up to 15 letters, numbers, or underscores." };
      }
      xHandle = handle || undefined;
    }

    const ipStatus = await rateLimiter.limit(ctx, "submitIp", { key: args.clientKey });
    if (!ipStatus.ok) {
      const seconds = Math.max(1, Math.ceil((ipStatus.retryAfter ?? 1000) / 1000));
      return {
        ok: false,
        code: "rate_limited",
        message: `Too many submissions from this network. Try again in ${seconds} seconds.`,
      };
    }
    const daily = await rateLimiter.limit(ctx, "submitDaily", { key: "global" });
    if (!daily.ok) {
      return { ok: false, code: "daily_cap", message: "Submissions are closed for today. Try again tomorrow." };
    }

    const urls = submissionUrls({ normalizedUrl, repo });
    const catalog = await ctx.db.query("catalogEntries").collect();
    const existing = catalog.find((entry) => matchesCatalog(entry, urls));
    if (existing) {
      return {
        ok: false,
        code: "duplicate",
        message: `This link is already on bloodbath as ${existing.name}.`,
      };
    }
    const prior = await findPriorSubmissions(ctx, urls);
    const blocking = prior.find((row) => row.status === "pending" || row.status === "rejected" || row.status === "approved");
    if (blocking) {
      const message =
        blocking.status === "rejected"
          ? "This link was already submitted and not accepted."
          : blocking.status === "approved"
            ? "This link was already submitted and approved."
            : "This link was already submitted and is waiting for review.";
      return { ok: false, code: "duplicate", message };
    }

    await ctx.db.patch(tokenRow._id, { used: true });
    const submissionId = await ctx.db.insert("submissions", {
      url: rawUrl,
      normalizedUrl,
      repo,
      note: note || undefined,
      xHandle,
      status: "pending",
      origin: "public",
      publishOnDraft: false,
      createdAt: Date.now(),
      draftStatus: "queued",
      clientKey: args.clientKey,
    });
    await ctx.scheduler.runAfter(0, internal.draft.draftSubmission, { submissionId });
    return {
      ok: true,
      code: "received",
      message: "Thanks, it'll be reviewed",
      submissionId,
    };
  },
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

export const submitHttp = httpAction(async (ctx, request) => {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, code: "invalid", message: "Send JSON." }, 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return json({ ok: false, code: "invalid", message: "Send JSON." }, 400);
  }
  if (body.repo !== undefined && body.repo !== null && typeof body.repo !== "string") {
    return json({ ok: false, code: "invalid", message: GITHUB_REPO_ERROR }, 400);
  }
  const result = await ctx.runMutation(internal.submissions.accept, {
    url: typeof body.url === "string" ? body.url : "",
    repo: typeof body.repo === "string" ? body.repo : undefined,
    note: typeof body.note === "string" ? body.note : undefined,
    xHandle: typeof body.xHandle === "string" ? body.xHandle : undefined,
    honeypot: typeof body.website === "string" ? body.website : typeof body.honeypot === "string" ? body.honeypot : undefined,
    token: typeof body.token === "string" ? body.token : "",
    clientKey: clientKey(request),
  });
  const status = result.ok ? 200 : result.code === "rate_limited" || result.code === "daily_cap" ? 429 : 400;
  return json(result, status);
});

import { v, type Infer } from "convex/values";
import { internalAction, internalMutation, internalQuery, type QueryCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { findPriorSubmissions, matchesCatalog, submissionUrls } from "./duplicates";
import { validateSubmissionContent } from "./submissionValidation";
import { normalizeUrl, plainText } from "./urls";

export const MAX_POST_TEXT_LENGTH = 5000;
const LINK_TIMEOUT_MS = 8000;
const MAX_REDIRECTS = 5;

const inputValidator = v.object({
  postUrl: v.string(),
  postId: v.string(),
  xHandle: v.string(),
  projectUrl: v.string(),
  repo: v.optional(v.string()),
  text: v.string(),
});
type Input = Infer<typeof inputValidator>;

const duplicateValidator = v.object({
  status: v.literal("duplicate"),
  match: v.object({
    kind: v.union(v.literal("entry"), v.literal("submission")),
    slug: v.optional(v.string()),
    submissionId: v.optional(v.id("submissions")),
  }),
});
const rejectedValidator = v.object({
  status: v.literal("rejected"),
  reason: v.string(),
});
const resultValidator = v.union(
  v.object({ status: v.literal("queued"), submissionId: v.id("submissions") }),
  duplicateValidator,
  rejectedValidator,
);
type Duplicate = Infer<typeof duplicateValidator>;
type Result = Infer<typeof resultValidator>;

const hosts = new Set([
  "x.com", "www.x.com", "mobile.x.com",
  "twitter.com", "www.twitter.com", "mobile.twitter.com",
]);

export function postIdFromUrl(value: string): string | null {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    if (!hosts.has(url.hostname.toLowerCase())) return null;
    const match = /^\/(?:([A-Za-z0-9_]{1,15})|i\/web)\/status\/(\d{1,25})\/?$/.exec(url.pathname);
    return match ? match[2] : null;
  } catch {
    return null;
  }
}

function validate(args: Input) {
  if (!/^\d{1,25}$/.test(args.postId)) {
    return { ok: false as const, reason: "postId must be a numeric X post ID of up to 25 digits." };
  }
  if (args.postUrl.length > 500 || postIdFromUrl(args.postUrl) !== args.postId) {
    return { ok: false as const, reason: "postUrl must be an https x.com or twitter.com status URL whose ID matches postId." };
  }
  if (!args.xHandle.trim()) {
    return { ok: false as const, reason: "xHandle must be 1 to 15 letters, numbers, or underscores." };
  }
  if (args.text.length > MAX_POST_TEXT_LENGTH) {
    return { ok: false as const, reason: "Post text can be at most " + MAX_POST_TEXT_LENGTH + " characters." };
  }
  const text = args.text
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
  if (!text) return { ok: false as const, reason: "Post text is required." };
  const content = validateSubmissionContent({
    url: args.projectUrl,
    repo: args.repo,
    xHandle: args.xHandle,
  });
  if (!content.ok) return { ok: false as const, reason: content.message };
  if (!content.xHandle) {
    return { ok: false as const, reason: "xHandle must be 1 to 15 letters, numbers, or underscores." };
  }
  return {
    ok: true as const,
    url: content.rawUrl,
    normalizedUrl: content.normalizedUrl,
    repo: content.repo,
    xHandle: content.xHandle,
    postUrl: args.postUrl.trim(),
    postId: args.postId,
    text,
  };
}
type Valid = Extract<ReturnType<typeof validate>, { ok: true }>;

async function findDuplicate(ctx: QueryCtx, input: Valid): Promise<Duplicate | null> {
  const samePost = await ctx.db
    .query("submissions")
    .withIndex("by_postId", (q) => q.eq("postId", input.postId))
    .first();
  if (samePost) {
    return { status: "duplicate", match: { kind: "submission", submissionId: samePost._id } };
  }

  const urls = submissionUrls({ normalizedUrl: input.normalizedUrl, repo: input.repo });
  const catalog = await ctx.db.query("catalogEntries").collect();
  for (const entry of catalog) {
    const sameEntryPost = [entry.repo?.href, entry.demo?.href, ...entry.normalizedUrls]
      .some((href) => href !== undefined && postIdFromUrl(href) === input.postId);
    if (sameEntryPost || matchesCatalog(entry, urls)) {
      return { status: "duplicate", match: { kind: "entry", slug: entry.slug } };
    }
  }

  // Also match posts that were previously submitted through the public form.
  const all = await ctx.db.query("submissions").collect();
  const postMatch = all.find((row) =>
    postIdFromUrl(row.normalizedUrl) === input.postId ||
    (row.repo !== undefined && postIdFromUrl(row.repo) === input.postId)
  );
  if (postMatch) {
    return { status: "duplicate", match: { kind: "submission", submissionId: postMatch._id } };
  }

  const prior = await findPriorSubmissions(ctx, urls);
  const blocking = prior.find((row) =>
    row.status === "pending" || row.status === "rejected" || row.status === "approved"
  );
  if (blocking) {
    return { status: "duplicate", match: { kind: "submission", submissionId: blocking._id } };
  }
  // Include older submissions whose stored links may use an earlier normalization.
  const legacy = all.find((row) => {
    const known = [row.url, row.normalizedUrl, row.repo]
      .filter((value): value is string => value !== undefined)
      .map((value) => normalizeUrl(value) ?? value);
    return urls.some((url) => known.includes(url));
  });
  if (legacy) {
    return { status: "duplicate", match: { kind: "submission", submissionId: legacy._id } };
  }
  return null;
}

export const check = internalQuery({
  args: inputValidator,
  returns: v.union(duplicateValidator, rejectedValidator, v.null()),
  handler: async (ctx, args) => {
    const input = validate(args);
    if (!input.ok) return { status: "rejected" as const, reason: input.reason };
    return await findDuplicate(ctx, input);
  },
});

export const queue = internalMutation({
  args: inputValidator,
  returns: resultValidator,
  handler: async (ctx, args): Promise<Result> => {
    const input = validate(args);
    if (!input.ok) return { status: "rejected", reason: input.reason };
    const duplicate = await findDuplicate(ctx, input);
    if (duplicate) return duplicate;
    const submissionId: Id<"submissions"> = await ctx.db.insert("submissions", {
      url: input.url,
      normalizedUrl: input.normalizedUrl,
      ...(input.repo ? { repo: input.repo } : {}),
      note: plainText(input.text, 280),
      xHandle: input.xHandle,
      status: "pending",
      origin: "public",
      source: "x-mention",
      postUrl: input.postUrl,
      postId: input.postId,
      text: input.text,
      publishOnDraft: false,
      createdAt: Date.now(),
      draftStatus: "queued",
    });
    await ctx.scheduler.runAfter(0, internal.draft.draftSubmission, { submissionId });
    return { status: "queued", submissionId };
  },
});

async function requestLink(start: string, method: "HEAD" | "GET"): Promise<string | null> {
  const signal = AbortSignal.timeout(LINK_TIMEOUT_MS);
  let current = start;
  try {
    for (let redirects = 0; redirects <= MAX_REDIRECTS; redirects++) {
      if (!normalizeUrl(current)) return "the link or its redirect is not a public https URL";
      const response = await fetch(current, {
        method,
        redirect: "manual",
        headers: { "User-Agent": "bloodbath.sh" },
        signal,
      });
      try {
        await response.body?.cancel();
      } catch {
        // The status is enough to determine whether the link loads.
      }
      if (response.ok) return null;
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        const location = response.headers.get("Location");
        if (!location) return "HTTP " + response.status + " redirect without a location";
        current = new URL(location, current).toString();
        continue;
      }
      return "HTTP " + response.status;
    }
    return "too many redirects";
  } catch {
    return signal.aborted ? "request timed out" : "request failed";
  }
}

export async function checkLink(url: string): Promise<string | null> {
  const head = await requestLink(url, "HEAD");
  if (head === null) return null;
  return await requestLink(url, "GET");
}

export const queueFromX = internalAction({
  args: inputValidator,
  returns: resultValidator,
  handler: async (ctx, args): Promise<Result> => {
    const input = validate(args);
    if (!input.ok) return { status: "rejected", reason: input.reason };
    const duplicate = await ctx.runQuery(internal.xIntake.check, args);
    if (duplicate) return duplicate;

    const links: { label: string; url: string }[] = [{ label: "Project link", url: input.url }];
    if (input.repo && input.repo !== input.normalizedUrl) {
      links.push({ label: "Repo link", url: input.repo });
    }
    const failures = await Promise.all(links.map((link) => checkLink(link.url)));
    for (let i = 0; i < links.length; i++) {
      if (failures[i] !== null) {
        // A concurrent call may have queued the same post while this check ran.
        const later = await ctx.runQuery(internal.xIntake.check, args);
        if (later) return later;
        return { status: "rejected", reason: links[i].label + " does not load: " + failures[i] + "." };
      }
    }
    return await ctx.runMutation(internal.xIntake.queue, args);
  },
});

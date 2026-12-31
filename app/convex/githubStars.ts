import { v } from "convex/values";
import { internalMutation, internalQuery, internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { parseGithubRepo, starLink } from "./githubStarLinks";

export { parseGithubRepo, starLink };

const CONCURRENCY = 5;
const WRITE_BATCH = 25;
const LOW_RATE_LIMIT = 10;
const MAX_RETRY_WAIT_MS = 10_000;

type Target = { id: Id<"catalogEntries">; href: string; starsFetchedAt?: number };
type Group = { key: string; owner: string; repo: string; targets: Target[] };
type Update = { id: Id<"catalogEntries">; href: string; stars: number };
type SyncResult = {
  skipped: boolean;
  updated: number;
  notFound: number;
  failed: number;
  stopped: boolean;
};

export const targets = internalQuery({
  args: {},
  returns: v.array(v.object({
    id: v.id("catalogEntries"),
    href: v.string(),
    starsFetchedAt: v.optional(v.number()),
  })),
  handler: async (ctx) => {
    const rows = await ctx.db.query("catalogEntries").collect();
    return rows.flatMap((row) => {
      const href = starLink(row);
      if (!href) return [];
      return [{
        id: row._id,
        href,
        ...(row.starsFetchedAt !== undefined ? { starsFetchedAt: row.starsFetchedAt } : {}),
      }];
    });
  },
});

export const save = internalMutation({
  args: {
    fetchedAt: v.number(),
    updates: v.array(v.object({
      id: v.id("catalogEntries"),
      href: v.string(),
      stars: v.number(),
    })),
  },
  returns: v.number(),
  handler: async (ctx, args) => {
    if (args.updates.length > 100) throw new Error("Too many star updates in one batch.");
    let saved = 0;
    for (const update of args.updates) {
      if (!Number.isSafeInteger(update.stars) || update.stars < 0) throw new Error("Invalid star count.");
      const entry = await ctx.db.get(update.id);
      if (!entry) continue;
      const href = starLink(entry);
      if (!href || href !== update.href) continue;
      if (entry.starsFetchedAt !== undefined && entry.starsFetchedAt > args.fetchedAt) continue;
      await ctx.db.patch(entry._id, { stars: update.stars, starsFetchedAt: args.fetchedAt });
      saved++;
    }
    return saved;
  },
});

export const clearIneligible = internalMutation({
  args: {},
  returns: v.array(v.object({
    name: v.string(),
    repo: v.union(v.string(), v.null()),
    demo: v.union(v.string(), v.null()),
    previousStars: v.union(v.number(), v.null()),
  })),
  handler: async (ctx) => {
    const rows = await ctx.db.query("catalogEntries").collect();
    const cleared = [];
    for (const row of rows) {
      if (row.stars === undefined && row.starsFetchedAt === undefined) continue;
      if (starLink(row)) continue;
      await ctx.db.patch(row._id, { stars: undefined, starsFetchedAt: undefined });
      cleared.push({
        name: row.name,
        repo: row.repo?.href ?? null,
        demo: row.demo?.href ?? null,
        previousStars: row.stars ?? null,
      });
    }
    return cleared;
  },
});

function retryAfterMs(value: string | null): number | null {
  if (value === null) return null;
  const seconds = Number(value);
  if (value.trim() !== "" && Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(value);
  return Number.isFinite(date) ? Math.max(0, date - Date.now()) : null;
}

async function fetchRepo(owner: string, repo: string, token: string): Promise<Response> {
  let url = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  for (let redirects = 0; redirects <= 3; redirects++) {
    const response = await fetch(url, {
      method: "GET",
      redirect: "manual",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "User-Agent": "bloodbath.sh",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      signal: AbortSignal.timeout(15_000),
    });
    const location = response.headers.get("Location");
    if ([301, 302, 303, 307, 308].includes(response.status) && location) {
      await response.body?.cancel();
      const next = new URL(location, url);
      // Only send the token to the GitHub API.
      if (next.origin !== "https://api.github.com") throw new Error("Unexpected GitHub redirect.");
      url = next.toString();
      continue;
    }
    return response;
  }
  throw new Error("Too many GitHub redirects.");
}

export const sync = internalAction({
  args: {},
  returns: v.object({
    skipped: v.boolean(),
    updated: v.number(),
    notFound: v.number(),
    failed: v.number(),
    stopped: v.boolean(),
  }),
  handler: async (ctx): Promise<SyncResult> => {
    const token = (globalThis as typeof globalThis & { process?: { env?: Record<string, string | undefined> } }).process?.env?.GITHUB_TOKEN?.trim();
    const result: SyncResult = { skipped: false, updated: 0, notFound: 0, failed: 0, stopped: false };
    if (!token) {
      console.info("GitHub star sync skipped: GITHUB_TOKEN is not set.");
      return { ...result, skipped: true };
    }

    const entries: Target[] = await ctx.runQuery(internal.githubStars.targets, {});
    const groups = new Map<string, Group>();
    for (const entry of entries) {
      const parsed = parseGithubRepo(entry.href);
      if (!parsed) continue;
      const key = `${parsed.owner}/${parsed.repo}`.toLowerCase();
      const group = groups.get(key);
      if (group) group.targets.push(entry);
      else groups.set(key, { key, ...parsed, targets: [entry] });
    }
    // Refresh never-fetched and oldest entries first if a previous run stopped early.
    const oldest = (g: Group) => Math.min(...g.targets.map((t) => t.starsFetchedAt ?? 0));
    const queue = [...groups.values()].sort((a, b) => oldest(a) - oldest(b));

    let stop = false;
    let pending: Update[] = [];
    const startedAt = Date.now();
    const fetchedAt = startedAt;

    const flush = async () => {
      while (pending.length > 0) {
        const batch = pending.splice(0, WRITE_BATCH);
        result.updated += await ctx.runMutation(internal.githubStars.save, { fetchedAt, updates: batch });
      }
    };

    try {
      for (let i = 0; i < queue.length && !stop; i += CONCURRENCY) {
        if (Date.now() - startedAt > 8 * 60_000) {
          stop = true;
          console.info("GitHub star sync stopped: approaching the action time limit.");
          break;
        }
        const batch = queue.slice(i, i + CONCURRENCY);
        await Promise.all(batch.map(async (group) => {
          for (let attempt = 0; attempt < 2; attempt++) {
            if (stop) return;
            try {
              const response = await fetchRepo(group.owner, group.repo, token);
              const remainingHeader = response.headers.get("X-RateLimit-Remaining");
              const remaining = remainingHeader !== null && remainingHeader.trim() !== "" ? Number(remainingHeader) : null;
              const retryHeader = response.headers.get("Retry-After");
              const retry = retryAfterMs(retryHeader);

              if (response.status === 401) {
                await response.body?.cancel();
                stop = true;
                result.failed++;
                console.info("GitHub star sync stopped: GitHub rejected GITHUB_TOKEN.");
                return;
              }

              if (response.status === 403 || response.status === 429) {
                const body = await response.text();
                if (retry !== null || retryHeader !== null || remaining === 0 || response.status === 429 || /rate limit/i.test(body)) {
                  if (attempt === 0 && retry !== null && retry <= MAX_RETRY_WAIT_MS && remaining !== 0) {
                    await new Promise((resolve) => setTimeout(resolve, retry));
                    continue;
                  }
                  stop = true;
                  console.info(`GitHub star sync stopped: rate limited${retry !== null ? ` (retry after ${Math.ceil(retry / 1000)} seconds)` : ""}.`);
                  return;
                }
                result.failed++;
                return;
              }

              if (remaining !== null && Number.isFinite(remaining) && remaining <= LOW_RATE_LIMIT) {
                if (!stop) console.info(`GitHub star sync stopping: ${remaining} GitHub API requests remaining.`);
                stop = true;
              }
              if (retry !== null) {
                // Honor a Retry-After received on another response by ending this run.
                stop = true;
              }

              if (response.status === 404 || response.status === 410) {
                await response.body?.cancel();
                result.notFound++;
                return;
              }
              if (!response.ok) {
                await response.body?.cancel();
                result.failed++;
                return;
              }
              const data = (await response.json()) as { stargazers_count?: unknown };
              const stars = data.stargazers_count;
              if (typeof stars !== "number" || !Number.isSafeInteger(stars) || stars < 0) {
                result.failed++;
                return;
              }
              for (const target of group.targets) {
                pending.push({ id: target.id, href: target.href, stars });
              }
              return;
            } catch {
              result.failed++;
              return;
            }
          }
        }));
        if (pending.length >= WRITE_BATCH) await flush();
      }
    } finally {
      await flush();
    }
    result.stopped = stop;
    console.info(`GitHub star sync finished: ${result.updated} updated, ${result.notFound} not found, ${result.failed} failed${stop ? ", stopped early" : ""}.`);
    return result;
  },
});

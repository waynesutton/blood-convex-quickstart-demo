import type { Doc } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { normalizeUrl } from "./urls";

export function submissionUrls(submission: { normalizedUrl: string; repo?: string }): string[] {
  return [...new Set(submission.repo ? [submission.normalizedUrl, submission.repo] : [submission.normalizedUrl])];
}

export function matchesCatalog(entry: Doc<"catalogEntries">, urls: string[]): boolean {
  const known = new Set(entry.normalizedUrls);
  for (const href of [entry.repo?.href, entry.demo?.href]) {
    if (!href) continue;
    const normalized = normalizeUrl(href);
    known.add(normalized ?? href);
  }
  return urls.some((url) => known.has(url));
}

export async function findPriorSubmissions(ctx: QueryCtx, urls: string[]): Promise<Doc<"submissions">[]> {
  const groups = await Promise.all(
    [...new Set(urls)].flatMap((url) => [
      ctx.db.query("submissions").withIndex("by_normalizedUrl", (q) => q.eq("normalizedUrl", url)).collect(),
      ctx.db.query("submissions").withIndex("by_repo", (q) => q.eq("repo", url)).collect(),
    ]),
  );
  const rows = new Map<string, Doc<"submissions">>();
  for (const group of groups) for (const row of group) rows.set(row._id, row);
  return [...rows.values()];
}

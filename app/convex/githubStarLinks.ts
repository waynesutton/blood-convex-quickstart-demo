export function parseGithubRepo(href: string): { owner: string; repo: string } | null {
  try {
    const url = new URL(href);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (!["github.com", "www.github.com"].includes(url.hostname.toLowerCase())) return null;
    if (url.username || url.password || url.port) return null;
    // Match the original path so URL normalization cannot turn a subpath into a root.
    const raw = /^https?:\/\/[^/?#]+(\/.*)$/i.exec(href.trim().split(/[?#]/, 1)[0]);
    if (!raw) return null;
    const match = /^\/([^/]+)\/([^/]+)\/?$/.exec(raw[1]);
    if (!match) return null;
    const owner = decodeURIComponent(match[1]);
    const repo = decodeURIComponent(match[2]).replace(/\.git$/i, "");
    if (!/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(owner)) return null;
    if (!/^[A-Za-z0-9._-]+$/.test(repo) || repo === "." || repo === "..") return null;
    return { owner, repo };
  } catch {
    return null;
  }
}

type EntryLinks = {
  repo?: { href: string } | null;
  demo?: { href: string } | null;
};

// Prefer a GitHub repo root in the repo link, then in the demo link.
export function starLink(entry: EntryLinks): string | undefined {
  for (const link of [entry.repo, entry.demo]) {
    if (link && parseGithubRepo(link.href)) return link.href;
  }
  return undefined;
}


// URL normalization shared by submissions, seeding, and duplicate checks.

const TRACKING = new Set(["ref", "fbclid", "gclid", "mc_cid", "mc_eid"]);

export const MAX_URL_LENGTH = 500;

export function normalizeUrl(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  if (url.username || url.password) return null;
  url.hash = "";
  let host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (host.startsWith("www.")) host = host.slice(4);
  if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local")) return null;
  // Block literal private and loopback addresses.
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host) || host.includes(":")) {
    if (
      /^(127\.|10\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host) ||
      host === "::1" ||
      host.startsWith("fc") ||
      host.startsWith("fd") ||
      host.startsWith("fe80")
    ) {
      return null;
    }
  }

  let path = url.pathname.replace(/\/+$/, "");
  if (host === "github.com") {
    const parts = path.split("/").filter(Boolean);
    if (parts.length >= 2) {
      parts[0] = parts[0].toLowerCase();
      parts[1] = parts[1].replace(/\.git$/i, "").toLowerCase();
      if (parts.length === 2) path = "/" + parts.join("/");
      else path = "/" + parts.join("/");
    }
  }

  const params = new URLSearchParams(url.search);
  const keys: string[] = [];
  params.forEach((_value, key) => keys.push(key));
  for (const key of keys) {
    const lower = key.toLowerCase();
    if (lower.startsWith("utm_") || TRACKING.has(lower)) params.delete(key);
  }
  const search = params.toString();
  return `https://${host}${path}${search ? "?" + search : ""}`;
}

export function githubRepo(normalized: string): { owner: string; repo: string } | null {
  try {
    const url = new URL(normalized);
    if (url.hostname !== "github.com") return null;
    const parts = url.pathname.split("/").filter(Boolean);
    if (parts.length < 2) return null;
    return { owner: parts[0], repo: parts[1] };
  } catch {
    return null;
  }
}

export const GITHUB_REPO_ERROR = "Enter a GitHub repo link like https://github.com/owner/repo.";

/** Strict validation for the optional repo field. Returns the same canonical form as normalizeUrl. */
export function normalizeGithubRepo(raw: string): string | null {
  const value = raw.trim();
  if (value.length > MAX_URL_LENGTH) return null;
  const match = /^https:\/\/github\.com\/([A-Za-z0-9][A-Za-z0-9_-]*)\/([A-Za-z0-9._-]+)\/?$/.exec(value);
  if (!match) return null;
  const repo = match[2].replace(/\.git$/i, "");
  if (!repo || repo === "." || repo === "..") return null;
  return normalizeUrl(value);
}

export function plainText(value: string, max: number): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

export function normalizeHandle(raw: string): string | null {
  const handle = raw.trim().replace(/^@/, "");
  if (!handle) return "";
  if (!/^[A-Za-z0-9_]{1,15}$/.test(handle)) return null;
  return handle;
}

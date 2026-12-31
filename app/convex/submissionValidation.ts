import {
  GITHUB_REPO_ERROR,
  MAX_URL_LENGTH,
  normalizeGithubRepo,
  normalizeHandle,
  normalizeUrl,
  plainText,
} from "./urls";

export const MAX_NOTE_LENGTH = 280;

type ValidSubmission = {
  ok: true;
  rawUrl: string;
  normalizedUrl: string;
  repo: string | undefined;
  note: string;
  xHandle: string | undefined;
};

export function validateSubmissionContent(args: {
  url: string;
  repo?: string;
  note?: string;
  xHandle?: string;
}): ValidSubmission | { ok: false; code: "invalid"; message: string } {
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
  return { ok: true, rawUrl, normalizedUrl, repo, note, xHandle };
}

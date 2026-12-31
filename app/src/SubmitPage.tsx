import { useEffect, useState, type FormEvent, type MouseEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { GITHUB_REPO_ERROR, normalizeGithubRepo } from "../convex/urls";

export function SubmitPage({ onNavigate }: { onNavigate: (e: MouseEvent<HTMLAnchorElement>, to: string) => void }) {
  const issueFormToken = useMutation(api.submissions.issueFormToken);
  const [token, setToken] = useState("");
  const [url, setUrl] = useState("");
  const [repo, setRepo] = useState("");
  const [note, setNote] = useState("");
  const [xHandle, setXHandle] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const statusResult = useQuery(api.submissions.status, refresh === 0 ? {} : { refresh });
  const [lastStatus, setLastStatus] = useState(statusResult);
  if (statusResult !== undefined && statusResult !== lastStatus) {
    setLastStatus(statusResult);
  }
  const status = statusResult ?? lastStatus;

  useEffect(() => {
    if (!status || status.open) return;
    const remaining = status.resetsAt - Date.now();
    const delay = remaining > 0 ? Math.min(remaining + 500, 2_147_000_000) : 3000;
    const refetch = () => setRefresh((n) => n + 1);
    const timer = window.setTimeout(refetch, delay);
    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() >= status.resetsAt) refetch();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [status, refresh]);

  useEffect(() => {
    let cancelled = false;
    void issueFormToken({}).then((result) => {
      if (!cancelled) setToken(result.token);
    });
    return () => {
      cancelled = true;
    };
  }, [issueFormToken]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!status || !status.open) return;
    setError("");
    const normalizedRepo = repo === "" ? "" : normalizeGithubRepo(repo);
    if (normalizedRepo === null) {
      setError(GITHUB_REPO_ERROR);
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, repo: normalizedRepo, note, xHandle, website, token }),
      });
      const body = (await response.json()) as { ok?: boolean; message?: string; code?: string };
      if (body.ok) {
        setDone(true);
        return;
      }
      setError(body.message || "Could not submit this project.");
      if (body.code === "daily_cap") setRefresh((n) => n + 1);
      if (body.message?.includes("expired")) {
        const next = await issueFormToken({});
        setToken(next.token);
      }
    } catch {
      setError("Could not submit this project. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="submit-page">
      <div className="hero">
        <h1>Submit a project</h1>
        <p>
          Suggest an app, tool, or resource built with Blood. Submissions are reviewed before anything is published.
        </p>
        <p className="index-scan-note index-scan-note-submit">
          The index checks X for new Blood projects every 6 hours.{" "}
          {status && !status.open && !done
            ? "You can come back and submit one here when submissions reopen."
            : "You can also submit one here anytime."}
        </p>
      </div>

      <div className="panel-stack">
        {status && !status.open && !done ? (
          <section className="submit-closed" role="status">
            <h2>Submissions are closed for today</h2>
            <p>
              They reopen on{" "}
              <time dateTime={new Date(status.resetsAt).toISOString()}>
                {new Intl.DateTimeFormat(undefined, {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                  timeZoneName: "short",
                }).format(status.resetsAt)}
              </time>{" "}
              (your local time).
            </p>
          </section>
        ) : (
        <section className="section-card" aria-labelledby="submit-form-heading">
          <h2 id="submit-form-heading">Project details</h2>
          {done ? (
            <p className="submit-success" role="status">Thanks, it'll be reviewed</p>
          ) : status === undefined ? (
            <p className="sub" role="status">Checking whether submissions are open…</p>
          ) : (
            <form className="submit-form" onSubmit={(event) => void onSubmit(event)}>
              <label className="submit-field">
                <span>Link</span>
                <input
                  type="url"
                  name="url"
                  required
                  maxLength={500}
                  placeholder="https://"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  autoComplete="url"
                />
              </label>
              <label className="submit-field">
                <span>GitHub repo <span className="submit-optional">optional</span></span>
                <input
                  type="url"
                  name="repo"
                  maxLength={500}
                  placeholder="https://github.com/owner/repo"
                  value={repo}
                  onChange={(e) => setRepo(e.target.value)}
                  autoComplete="off"
                />
              </label>
              <label className="submit-field">
                <span>Note <span className="submit-optional">optional</span></span>
                <textarea
                  name="note"
                  maxLength={280}
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </label>
              <label className="submit-field">
                <span>X handle <span className="submit-optional">optional</span></span>
                <input
                  type="text"
                  name="xHandle"
                  maxLength={16}
                  placeholder="@handle"
                  value={xHandle}
                  onChange={(e) => setXHandle(e.target.value)}
                  autoComplete="off"
                />
              </label>
              <div className="submit-hp" aria-hidden="true">
                <label>
                  Website
                  <input
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </label>
              </div>
              {error && <p className="submit-error" role="alert">{error}</p>}
              <button type="submit" className="submit-button" disabled={busy || !token}>
                {busy ? "Submitting" : "Submit for review"}
              </button>
              <p className="sub">
                Nothing is published until it is reviewed. See the{" "}
                <a href="/" onClick={(e) => onNavigate(e, "/")}>homepage</a> for the current list.
              </p>
            </form>
          )}
        </section>
        )}
      </div>
    </div>
  );
}

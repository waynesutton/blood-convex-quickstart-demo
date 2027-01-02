import { useEffect, useState, type MouseEvent } from "react";
import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { DemoPanel } from "./DemoPanel";
import { MarkdownView } from "./MarkdownView";
import { DemosResourcesPage } from "./DemosResourcesPage";
import { XPostsGallery } from "./XPostsGallery";
import { GothicAsciiCanvas } from "./GothicAsciiCanvas";
import { FooterAsciiCanvas } from "./FooterAsciiCanvas";
import { AGENT_PROMPT } from "./agentPrompt";
import { AgentsPage } from "./AgentsPage";
import { SubmitPage } from "./SubmitPage";
import quickstartMd from "../../QUICKSTART.md?raw";
import docsMd from "../../DOCS.md?raw";
import resourcesMd from "../../RESOURCES.md?raw";

type PageId = "home" | "convex" | "agents" | "submit";
type ThemeId = "blood" | "light";
type ConvexSectionId = "live" | "quickstart" | "docs" | "resources";

const SITE_ORIGIN = "https://bloodbath.sh";

const PAGE_META: Record<PageId, { title: string; description: string; path: string }> = {
  home: {
    title: "bloodbath: Blood apps, tools and resources",
    description:
      "bloodbath is a community index of apps, tools and resources built with Anomaly's Blood programming language, plus an unofficial Convex Quickstart for calling Convex from Blood.",
    path: "/",
  },
  convex: {
    title: "Convex Quickstart | bloodbath",
    description:
      "Unofficial alpha Convex Quickstart: call Convex from Blood over the HTTP API or subscribe over WebSocket through the convex-rs C FFI, with a live tasks demo and benchmarks.",
    path: "/convex",
  },
  submit: {
    title: "Submit a project | bloodbath",
    description: "Suggest an app, tool, or resource built with Blood for bloodbath. Submissions are reviewed before anything is published.",
    path: "/submit",
  },
  agents: {
    title: "For agents | bloodbath",
    description:
      "How AI agents can read bloodbath: llms.txt, catalog.json and llms-full.txt generated from the catalog.",
    path: "/agents",
  },
};

const CONVEX_SECTIONS: { id: ConvexSectionId; label: string }[] = [
  { id: "live", label: "Live demo" },
  { id: "quickstart", label: "Quickstart steps" },
  { id: "docs", label: "Docs & FFI" },
  { id: "resources", label: "Resources" },
];

const LEGACY_CONVEX_PATHS: Record<string, string> = {
  "/quickstart": "#quickstart",
  "/docs": "#docs",
  "/resources": "#resources",
  "/convex-quickstart": "",
};

function currentPath(): string {
  return window.location.pathname.replace(/\/+$/, "").toLowerCase() || "/";
}

function currentHash(): string {
  return window.location.hash.replace(/^#\/?/, "").toLowerCase();
}

function readPage(): PageId {
  const path = currentPath();
  const hash = currentHash();
  if (path === "/agents") return "agents";
  if (path === "/submit") return "submit";
  if (path === "/convex" || path in LEGACY_CONVEX_PATHS) return "convex";
  if (path === "/" && ["convex", "quickstart", "docs", "resources", "live"].includes(hash)) return "convex";
  return "home";
}

/** Rewrites legacy URLs in place: /demos -> / (query kept), old doc tabs -> /convex#section. */
function canonicalizeUrl() {
  const path = currentPath();
  const hash = currentHash();
  const search = window.location.search;
  let target: string | null = null;
  if (path === "/demos") {
    target = "/" + search + (hash && hash !== "demos" ? "#" + hash : hash === "demos" ? "#demos" : "");
  } else if (path in LEGACY_CONVEX_PATHS) {
    target = "/convex" + search + (window.location.hash || LEGACY_CONVEX_PATHS[path]);
  } else if (path === "/" && ["convex", "quickstart", "docs", "resources", "live"].includes(hash)) {
    target = "/convex" + search + (hash === "convex" ? "" : "#" + hash);
  } else if (path !== window.location.pathname && path !== "/") {
    target = path + search + window.location.hash;
  }
  if (target !== null) window.history.replaceState(window.history.state, "", target);
}

function applyMeta(page: PageId) {
  const meta = PAGE_META[page];
  document.title = meta.title;
  const url = SITE_ORIGIN + meta.path;
  const set = (selector: string, attr: string, value: string) => {
    document.querySelector(selector)?.setAttribute(attr, value);
  };
  set('meta[name="description"]', "content", meta.description);
  set('link[rel="canonical"]', "href", url);
  set('meta[property="og:url"]', "content", url);
  set('meta[property="og:title"]', "content", meta.title);
  set('meta[property="og:description"]', "content", meta.description);
  set('meta[name="twitter:title"]', "content", meta.title);
  set('meta[name="twitter:description"]', "content", meta.description);
}

function readTheme(): ThemeId {
  try {
    return localStorage.getItem("blood-convex-theme") === "light" ? "light" : "blood";
  } catch {
    return "blood";
  }
}

function scrollToHash() {
  const hash = currentHash();
  if (!hash) return;
  // Wait a frame so the target page has rendered.
  window.requestAnimationFrame(() => {
    document.getElementById(hash)?.scrollIntoView({ block: "start" });
  });
}

const REPO_ICON = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 1.5C6.2 1.5 1.5 6.2 1.5 12c0 4.64 3.01 8.58 7.18 9.97.52.1.72-.23.72-.5 0-.25-.01-.92-.01-1.8-2.92.63-3.54-1.41-3.54-1.41-.48-1.21-1.16-1.53-1.16-1.53-.95-.65.07-.64.07-.64 1.05.07 1.6 1.08 1.6 1.08.93 1.6 2.45 1.14 3.05.87.09-.68.36-1.14.66-1.4-2.33-.27-4.78-1.17-4.78-5.19 0-1.15.41-2.09 1.08-2.82-.11-.27-.47-1.33.1-2.78 0 0 .88-.28 2.89 1.08a10.04 10.04 0 0 1 5.26 0c2-1.36 2.88-1.08 2.88-1.08.58 1.45.22 2.51.11 2.78.67.73 1.08 1.67 1.08 2.82 0 4.03-2.46 4.92-4.8 5.18.38.33.71.97.71 1.95 0 1.41-.01 2.55-.01 2.9 0 .28.19.61.72.5A10.51 10.51 0 0 0 22.5 12c0-5.8-4.7-10.5-10.5-10.5Z" />
  </svg>
);

export function App() {
  const [page, setPage] = useState<PageId>(() => {
    canonicalizeUrl();
    return readPage();
  });
  const [theme, setTheme] = useState<ThemeId>(readTheme);
  const [copied, setCopied] = useState(false);
  const [heroSearchHost, setHeroSearchHost] = useState<HTMLDivElement | null>(null);

  function navigate(e: MouseEvent<HTMLAnchorElement>, to: string) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    const url = new URL(to, window.location.origin);
    if (window.location.pathname + window.location.search + window.location.hash !== url.pathname + url.search + url.hash) {
      window.history.pushState(null, "", url.pathname + url.search + url.hash);
    }
    setPage(readPage());
    if (url.hash) scrollToHash();
    else window.scrollTo(0, 0);
  }

  useEffect(() => {
    const onPop = () => {
      canonicalizeUrl();
      setPage(readPage());
      scrollToHash();
    };
    window.addEventListener("popstate", onPop);
    window.addEventListener("hashchange", onPop);
    scrollToHash();
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("hashchange", onPop);
    };
  }, []);

  useEffect(() => {
    applyMeta(page);
  }, [page]);

  async function copyPrompt() {
    let ok = false;
    try {
      await navigator.clipboard.writeText(AGENT_PROMPT);
      ok = true;
    } catch {
      const area = document.createElement("textarea");
      area.value = AGENT_PROMPT;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.left = "-9999px";
      document.body.appendChild(area);
      area.select();
      try {
        ok = document.execCommand("copy");
      } catch {
        ok = false;
      }
      document.body.removeChild(area);
    }
    if (!ok) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("blood-convex-theme", theme);
    } catch {
      // Ignore storage failures; the theme still applies for this visit.
    }
  }, [theme]);

  const catalog = useQuery(api.catalog.list);
  const official = (catalog ?? []).filter((e) => e.source === "Official").length;
  const community = (catalog ?? []).length - official;
  const fresh = (catalog ?? []).filter((e) => e.isNew).length;
  const total = catalog?.length;

  return (
    <>
      <GothicAsciiCanvas theme={theme} />

      <header className="site-header">
        <div className="site-header-inner">
          <a href="/" className="brand" onClick={(e) => navigate(e, "/")} aria-label="bloodbath home">
            <span className="brand-drop" aria-hidden="true">🩸</span>
            <span className="brand-name">bloodbath</span>
          </a>

          <nav className="nav-links" aria-label="Primary">
            <a
              href="/"
              className={page === "home" ? "nav-tab active" : "nav-tab"}
              aria-current={page === "home" ? "page" : undefined}
              onClick={(e) => navigate(e, "/")}
            >
              Demos
            </a>
            <a
              href="/convex"
              className={page === "convex" ? "nav-tab active" : "nav-tab"}
              aria-current={page === "convex" ? "page" : undefined}
              onClick={(e) => navigate(e, "/convex")}
            >
              Convex Quickstart
            </a>
            <a
              href="/agents"
              className={page === "agents" ? "nav-tab active" : "nav-tab"}
              aria-current={page === "agents" ? "page" : undefined}
              onClick={(e) => navigate(e, "/agents")}
            >
              For agents
            </a>
            <a
              href="/submit"
              className={page === "submit" ? "nav-tab active" : "nav-tab"}
              aria-current={page === "submit" ? "page" : undefined}
              onClick={(e) => navigate(e, "/submit")}
            >
              Submit a project
            </a>
          </nav>
          <div className="header-actions">
            <a
              className="header-repo"
              href="https://github.com/waynesutton/blood-convex-quickstart-demo"
              target="_blank"
              rel="noreferrer"
              aria-label="Open blood-convex-quickstart-demo repository on GitHub"
            >
              {REPO_ICON}
              <span>Repo</span>
            </a>
            <button
              type="button"
              className="theme-toggle"
              onClick={() => setTheme(theme === "blood" ? "light" : "blood")}
              aria-label={theme === "blood" ? "Switch to light mode" : "Switch to Blood theme"}
            >
              {theme === "blood" ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 14.5A8.5 8.5 0 0 1 9.5 3 7 7 0 1 0 21 14.5z" />
                </svg>
              )}
              <span className="theme-toggle-label">{theme === "blood" ? "Light mode" : "Blood theme"}</span>
            </button>
          </div>
        </div>
      </header>

      <a className="skip-link" href="#panel-main">Skip to content</a>
      <main className="main-wrap" id="top">
        <div id="panel-main" tabIndex={-1}>
          {page === "home" && (
            <>
              <section className="bath-hero" aria-labelledby="bath-title">
                <h1 id="bath-title" className="sr-only">bloodbath</h1>
                <div className="bath-hero-center">
                  <p className="bath-pitch">
                    A community index of apps, tools and resources built with{" "}
                    <a href="https://github.com/anomalyco/blood" target="_blank" rel="noopener noreferrer">Anomaly's Blood language</a>.
                  </p>
                  <dl className="bath-counts" aria-label="Catalog totals">
                    <div className="bath-count bath-count-total">
                      <dd>{total ?? ""}</dd>
                      <dt>Total</dt>
                    </div>
                    <div className="bath-count">
                      <dd>{official}</dd>
                      <dt>Official</dt>
                    </div>
                    <div className="bath-count">
                      <dd>{community}</dd>
                      <dt>Community</dt>
                    </div>
                    <div className="bath-count">
                      <dd>{fresh}</dd>
                      <dt>New since Dec 27</dt>
                    </div>
                  </dl>
                  <p className="index-scan-note index-scan-note-home">
                    The index checks X for new Blood projects every 6 hours. You can also{" "}
                    <a href="/submit" onClick={(e) => navigate(e, "/submit")}>submit one anytime</a>.
                  </p>
                  <div className="bath-search-host" ref={setHeroSearchHost} />
                  <p className="bath-links">
                    <a href="#demos" onClick={(e) => navigate(e, "/#demos")}>Browse the list</a>
                    <a href="/convex" onClick={(e) => navigate(e, "/convex")}>Convex Quickstart</a>
                  </p>
                </div>
              </section>
              <XPostsGallery />
              <DemosResourcesPage home onNavigate={navigate} heroSearchHost={heroSearchHost} />
            </>
          )}

          {page === "agents" && <AgentsPage />}

          {page === "submit" && <SubmitPage onNavigate={navigate} />}

          {page === "convex" && (
            <div className="convex-page">
              <div className="alpha-banner" role="status">
                <div className="alpha-banner-inner">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                    <line x1="12" y1="9" x2="12" y2="13" />
                    <line x1="12" y1="17" x2="12.01" y2="17" />
                  </svg>
                  <span>
                    <strong>ALPHA, NOT FOR PRODUCTION USE, UNOFFICIAL.</strong> Community experimental guide and demo for Blood + Convex. Not affiliated with Convex, Anomaly or the Blood team. Blood is pre-alpha. AWS-LC is audited; Blood's wrapper isn't separately audited, and pure-Blood TLS is unaudited.
                  </span>
                </div>
              </div>

              <div className="hero convex-hero">
                <h1>Convex Quickstart</h1>
                <p>
                  Call Convex from Blood over the HTTP API, or subscribe over WebSocket through the <code>convex-rs</code> C FFI bridge.
                  The live demo, quickstart steps, docs and Blood + Convex resources are all on this page.
                </p>
                <div className="convex-hero-actions">
                  <button
                    type="button"
                    className="copy-prompt"
                    onClick={() => void copyPrompt()}
                    aria-label={copied ? "Agent prompt copied" : "Copy agent prompt"}
                  >
                    {copied ? (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    ) : (
                      <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12 2 C12 2 20 11 20 15.5 C20 19.6 16.4 22 12 22 C7.6 22 4 19.6 4 15.5 C4 11 12 2 12 2 Z" fill="#dc1f3a" />
                      </svg>
                    )}
                    <span>{copied ? "Copied" : "Copy prompt"}</span>
                  </button>
                  <span className="sr-only" aria-live="polite">{copied ? "Agent prompt copied" : ""}</span>
                </div>
              </div>

              <nav className="convex-sections" aria-label="Convex Quickstart sections">
                {CONVEX_SECTIONS.map((s) => (
                  <a key={s.id} href={"#" + s.id} onClick={(e) => navigate(e, "/convex#" + s.id)}>
                    {s.label}
                  </a>
                ))}
              </nav>

              <section id="live" className="convex-section" aria-label="Live demo and benchmarks">
                <DemoPanel onOpenCatalog={(e) => navigate(e, "/")} />
              </section>

              <section id="quickstart" className="convex-section" aria-label="Quickstart steps">
                <MarkdownView markdown={quickstartMd} />
              </section>

              <section id="docs" className="convex-section" aria-label="Docs and FFI">
                <MarkdownView markdown={docsMd} />
              </section>

              <section id="resources" className="convex-section" aria-label="Blood and Convex resources">
                <MarkdownView markdown={resourcesMd} />
              </section>
            </div>
          )}
        </div>
      </main>

      <footer className="site-footer">
        <FooterAsciiCanvas theme={theme} />
        <div className="site-footer-inner">
          <div className="footer-about">
            <span className="footer-credit">
              Made by{" "}
              <a href="https://waynesutton.ai" target="_blank" rel="noopener noreferrer">
                waynesutton.ai
              </a>{" "}
              with{" "}
              <a href="https://x.com/bot" target="_blank" rel="noopener noreferrer">
                Grok Bot
              </a>
            </span>
            <span className="footer-note">Unofficial, not affiliated with Anomaly or the Blood team.</span>
            <a
              className="footer-blood-badge"
              href="https://github.com/build-on-blood"
              target="_blank"
              rel="noopener noreferrer"
            >
              <img src="/badges/written-in-blood.svg" alt="written in Blood — Build on Blood on GitHub" width={116} height={20} />
            </a>
          </div>
          <div className="footer-links">
            <a href="/" onClick={(e) => navigate(e, "/")}>Demos</a>
            <a href="/convex" onClick={(e) => navigate(e, "/convex")}>Convex Quickstart</a>
            <a href="/agents" onClick={(e) => navigate(e, "/agents")}>For agents</a>
            <a href="/llms.txt">llms.txt</a>
            <a href="https://www.convex.dev" target="_blank" rel="noopener noreferrer">
              Convex
            </a>
            <a href="https://docs.convex.dev" target="_blank" rel="noopener noreferrer">
              Convex Docs
            </a>
            <a href="https://github.com/anomalyco/blood" target="_blank" rel="noopener noreferrer">
              Blood on GitHub
            </a>
            <a
              className="footer-repo"
              href="https://github.com/waynesutton/blood-convex-quickstart-demo"
              target="_blank"
              rel="noreferrer"
            >
              {REPO_ICON}
              Repo
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}

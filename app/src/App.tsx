import { useEffect, useState } from "react";
import { DemoPanel } from "./DemoPanel";
import { MarkdownView } from "./MarkdownView";
import { DemosResourcesPage } from "./DemosResourcesPage";
import { GothicAsciiCanvas } from "./GothicAsciiCanvas";
import { FooterAsciiCanvas } from "./FooterAsciiCanvas";
import { AGENT_PROMPT } from "./agentPrompt";
import quickstartMd from "../../QUICKSTART.md?raw";
import docsMd from "../../DOCS.md?raw";
import resourcesMd from "../../RESOURCES.md?raw";

type TabId = "demo" | "catalog" | "quickstart" | "docs" | "resources";

const TABS: { id: TabId; label: string }[] = [
  { id: "demo", label: "Live Demo & Benchmarks" },
  { id: "catalog", label: "Demos & Resources" },
  { id: "quickstart", label: "Quickstart" },
  { id: "docs", label: "Docs & FFI" },
  { id: "resources", label: "Resources" },
];

type ThemeId = "blood" | "light";

const TAB_PATHS: Record<TabId, string> = {
  demo: "/",
  catalog: "/demos",
  quickstart: "/quickstart",
  docs: "/docs",
  resources: "/resources",
};

function readTab(): TabId {
  const path = window.location.pathname.replace(/\/+$/, "").toLowerCase() || "/";
  const hash = window.location.hash.replace(/^#\/?/, "").toLowerCase();
  if (path === "/demos" || hash === "demos") return "catalog";
  for (const id of ["quickstart", "docs", "resources"] as const) {
    if (path === TAB_PATHS[id] || hash === id) return id;
  }
  return "demo";
}

function readTheme(): ThemeId {
  try {
    return localStorage.getItem("blood-convex-theme") === "light" ? "light" : "blood";
  } catch {
    return "blood";
  }
}

export function App() {
  const [tab, setTabState] = useState<TabId>(readTab);

  function setTab(next: TabId) {
    setTabState(next);
    const target = TAB_PATHS[next];
    if (next === "catalog" && tab === "catalog") {
      window.scrollTo(0, 0);
      return;
    }
    if (window.location.pathname !== target || window.location.hash) {
      window.history.pushState(null, "", target);
    }
    window.scrollTo(0, 0);
  }

  useEffect(() => {
    const onPop = () => setTabState(readTab());
    window.addEventListener("popstate", onPop);
    window.addEventListener("hashchange", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("hashchange", onPop);
    };
  }, []);
  const [theme, setTheme] = useState<ThemeId>(readTheme);
  const [copied, setCopied] = useState(false);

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

  return (
    <>
      <GothicAsciiCanvas theme={theme} />
      <div className="alpha-banner" role="status">
        <div className="alpha-banner-inner">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          <span>
            <strong>ALPHA — NOT FOR PRODUCTION USE — UNOFFICIAL.</strong> Community experimental guide and demo for Blood + Convex. Blood is pre-alpha with unaudited TLS/crypto.
          </span>
        </div>
      </div>

      <header className="site-header">
        <div className="site-header-inner">
          <a
            href="#top"
            className="brand"
            onClick={(e) => {
              e.preventDefault();
              setTab("demo");
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="16 18 22 12 16 6" />
              <polyline points="8 6 2 12 8 18" />
            </svg>
            Blood + Convex
          </a>

          <nav className="nav-links" aria-label="Primary">
            <div className="tablist" role="tablist" aria-label="Sections">
              {TABS.map((t, index) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  id={`tab-${t.id}`}
                  aria-selected={tab === t.id}
                  aria-controls="panel-main"
                  tabIndex={tab === t.id ? 0 : -1}
                  className={tab === t.id ? "nav-tab active" : "nav-tab"}
                  onClick={() => setTab(t.id)}
                  onKeyDown={(e) => {
                    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft" && e.key !== "Home" && e.key !== "End") return;
                    e.preventDefault();
                    let next = index;
                    if (e.key === "ArrowRight") next = (index + 1) % TABS.length;
                    if (e.key === "ArrowLeft") next = (index - 1 + TABS.length) % TABS.length;
                    if (e.key === "Home") next = 0;
                    if (e.key === "End") next = TABS.length - 1;
                    setTab(TABS[next].id);
                    const el = document.getElementById(`tab-${TABS[next].id}`);
                    el?.focus();
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </nav>
          <div className="header-actions">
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
            <a
              className="header-repo"
              href="https://github.com/waynesutton/blood-convex-quickstart-demo"
              target="_blank"
              rel="noreferrer"
              aria-label="Open blood-convex-quickstart-demo repository on GitHub"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 1.5C6.2 1.5 1.5 6.2 1.5 12c0 4.64 3.01 8.58 7.18 9.97.52.1.72-.23.72-.5 0-.25-.01-.92-.01-1.8-2.92.63-3.54-1.41-3.54-1.41-.48-1.21-1.16-1.53-1.16-1.53-.95-.65.07-.64.07-.64 1.05.07 1.6 1.08 1.6 1.08.93 1.6 2.45 1.14 3.05.87.09-.68.36-1.14.66-1.4-2.33-.27-4.78-1.17-4.78-5.19 0-1.15.41-2.09 1.08-2.82-.11-.27-.47-1.33.1-2.78 0 0 .88-.28 2.89 1.08a10.04 10.04 0 0 1 5.26 0c2-1.36 2.88-1.08 2.88-1.08.58 1.45.22 2.51.11 2.78.67.73 1.08 1.67 1.08 2.82 0 4.03-2.46 4.92-4.8 5.18.38.33.71.97.71 1.95 0 1.41-.01 2.55-.01 2.9 0 .28.19.61.72.5A10.51 10.51 0 0 0 22.5 12c0-5.8-4.7-10.5-10.5-10.5Z" />
              </svg>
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
            {theme === "blood" ? "Light mode" : "Blood theme"}
            </button>
          </div>
        </div>
      </header>

      <a className="skip-link" href="#panel-main">Skip to content</a>
      <main className="main-wrap" id="top">
        <div id="panel-main" role="tabpanel" aria-labelledby={`tab-${tab}`} tabIndex={0}>
          {tab === "demo" && (
            <>
              <div className="hero">
                <h1>Blood + Convex Guide &amp; Live Demo</h1>
                <p>
                  Call Convex from Blood over the HTTP API, or subscribe over WebSocket through the <code>convex-rs</code> C FFI bridge.
                </p>
              </div>
              <DemoPanel onOpenCatalog={() => setTab("catalog")} />
            </>
          )}
          {tab === "catalog" && <DemosResourcesPage />}
          {tab === "quickstart" && <MarkdownView markdown={quickstartMd} />}
          {tab === "docs" && <MarkdownView markdown={docsMd} />}
          {tab === "resources" && <MarkdownView markdown={resourcesMd} />}
        </div>
      </main>

      <footer className="site-footer">
        <FooterAsciiCanvas theme={theme} />
        <div className="site-footer-inner">
          <span>
            Made with{" "}
            <a href="https://x.com/bot" target="_blank" rel="noopener noreferrer">
              Grok Bot
            </a>
          </span>
          <div className="footer-links">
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
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.52 2.87 8.35 6.84 9.7.5.1.68-.22.68-.49 0-.24-.01-.87-.01-1.71-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.7 0 0 .84-.27 2.75 1.05A9.3 9.3 0 0 1 12 6.84c.85 0 1.71.12 2.51.34 1.91-1.32 2.75-1.05 2.75-1.05.55 1.4.2 2.44.1 2.7.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.8-4.57 5.06.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.81 0 .27.18.6.69.49A10.05 10.05 0 0 0 22 12.26C22 6.58 17.52 2 12 2z" />
              </svg>
              Repo
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}

import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { parseGithubRepo, starLink } from "../convex/githubStarLinks";
import {
  CATALOG_CATEGORIES,
  type CatalogCategoryId,
  type CatalogEntry,
  type CatalogKind,
  type CatalogSource,
} from "./catalog";

const PAGE_SIZE = 50;

type SortId = "default" | "newest" | "stars" | "name" | "name-desc" | "source" | "category";
type Facet = "cat" | "src" | "kind" | "stars";
type StarsFilter = "" | "10" | "100" | "1000";
const STARS_FILTERS: { id: StarsFilter; label: string }[] = [
  { id: "", label: "Any" },
  { id: "10", label: "10+" },
  { id: "100", label: "100+" },
  { id: "1000", label: "1000+" },
];

const hasStars = (entry: CatalogEntry): entry is CatalogEntry & { stars: number } =>
  typeof entry.stars === "number" && Number.isFinite(entry.stars);

function formatStars(stars: number): string {
  const compact = (n: number) => String(Math.round(n * 10) / 10);
  if (stars >= 999_950_000) return `${compact(stars / 1_000_000_000)}b`;
  if (stars >= 999_950) return `${compact(stars / 1_000_000)}m`;
  if (stars >= 1000) return `${compact(stars / 1000)}k`;
  return String(stars);
}

function StarCount({ stars }: { stars?: number }) {
  if (typeof stars !== "number" || !Number.isFinite(stars)) return null;
  return (
    <span className="catalog-stars">
      <svg width="12" height="14" viewBox="0 0 16 18" fill="currentColor" aria-hidden="true" focusable="false">
        <path d="M8 1C6.7 3.5 2.5 8.2 2.5 11.5a5.5 5.5 0 0 0 11 0C13.5 8.2 9.3 3.5 8 1Z" />
      </svg>
      <span aria-hidden="true">{formatStars(stars)}</span>
      <span className="sr-only">{stars.toLocaleString("en-US")} GitHub {stars === 1 ? "star" : "stars"}</span>
    </span>
  );
}

interface CatalogView {
  cat: CatalogCategoryId | "";
  src: "Official" | "Community" | "";
  kind: CatalogKind | "";
  fresh: boolean;
  q: string;
  sort: SortId;
  stars: StarsFilter;
}

const DEFAULT_VIEW: CatalogView = { cat: "", src: "", kind: "", fresh: false, q: "", sort: "default", stars: "" };

const SORTS: { id: SortId; label: string }[] = [
  { id: "default", label: "Default order" },
  { id: "newest", label: "Newest first" },
  { id: "stars", label: "Most stars" },
  { id: "name", label: "Name A–Z" },
  { id: "name-desc", label: "Name Z–A" },
  { id: "source", label: "Source (Official first)" },
  { id: "category", label: "Category" },
];

const SOURCES: { id: CatalogSource | ""; label: string }[] = [
  { id: "", label: "All" },
  { id: "Official", label: "Official" },
  { id: "Community", label: "Community" },
];

const categoryId = (entry: CatalogEntry): CatalogCategoryId =>
  CATALOG_CATEGORIES.find((c) => c.label === entry.category)!.id;

function readView(): CatalogView {
  const p = new URLSearchParams(window.location.search);
  const cat = CATALOG_CATEGORIES.find((c) => c.id === p.get("cat"))?.id ?? "";
  const src = p.get("src");
  const kind = p.get("kind");
  const sort = SORTS.find((s) => s.id === p.get("sort"))?.id ?? "default";
  return {
    cat,
    src: src === "official" ? "Official" : src === "community" ? "Community" : "",
    kind: kind === "demo" ? "Demo" : kind === "resource" ? "Resource" : "",
    fresh: p.get("new") === "1",
    q: p.get("q") ?? "",
    sort,
    stars: STARS_FILTERS.find((f) => f.id !== "" && f.id === p.get("stars"))?.id ?? "",
  };
}

function writeView(view: CatalogView) {
  const url = new URL(window.location.href);
  const values: Record<string, string> = {
    cat: view.cat,
    src: view.src.toLowerCase(),
    kind: view.kind.toLowerCase(),
    new: view.fresh ? "1" : "",
    q: view.q,
    sort: view.sort === "default" ? "" : view.sort,
    stars: view.stars,
  };
  for (const [key, value] of Object.entries(values)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
}

function matcher(view: CatalogView) {
  const terms = view.q.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return (entry: CatalogEntry, skip?: Facet) => {
    if (skip !== "cat" && view.cat && categoryId(entry) !== view.cat) return false;
    if (skip !== "src" && view.src && entry.source !== view.src) return false;
    if (skip !== "kind" && view.kind && entry.kind !== view.kind) return false;
    if (skip !== "stars" && view.stars && !(hasStars(entry) && entry.stars >= Number(view.stars))) return false;
    if (view.fresh && !entry.isNew) return false;
    const text = `${entry.name} ${entry.description}`.toLowerCase();
    return terms.every((term) => text.includes(term));
  };
}

const collator = new Intl.Collator("en", { sensitivity: "base", numeric: true });
const categoryOrder = (entry: CatalogEntry) =>
  CATALOG_CATEGORIES.findIndex((c) => c.label === entry.category);

function LinkCell({ entry, field }: { entry: CatalogEntry; field: "repo" | "demo" }) {
  const value = entry[field];
  const starField = entry.demo && starLink(entry) !== undefined && !(entry.repo && parseGithubRepo(entry.repo.href)) ? "demo" : "repo";
  return (
    <td className={value ? "catalog-link-cell" : "catalog-link-cell missing"} role="cell">
      {value ? (
        <>
          <span className="catalog-mobile-label">{field === "repo" ? "Repo: " : "Demo: "}</span>
          <a href={value.href} target="_blank" rel="noopener noreferrer">{value.label}</a>
          {field === starField && <StarCount stars={entry.stars} />}
        </>
      ) : (
        <span className="catalog-empty">—</span>
      )}
    </td>
  );
}

type ListedEntry = CatalogEntry & { slug: string; submittedBy?: string | null; featured?: boolean; featuredAt?: number };

export function DemosResourcesPage({
  home = false,
  onNavigate,
  heroSearchHost,
}: {
  home?: boolean;
  heroSearchHost?: HTMLDivElement | null;
  onNavigate?: (e: MouseEvent<HTMLAnchorElement>, to: string) => void;
}) {
  const loaded = useQuery(api.catalog.list);
  const CATALOG: ListedEntry[] = (loaded ?? []).map((entry) => ({
    slug: entry.slug,
    name: entry.name,
    kind: entry.kind,
    category: entry.category as CatalogEntry["category"],
    repo: entry.repo ?? undefined,
    demo: entry.demo ?? undefined,
    description: entry.description,
    source: entry.source,
    isNew: entry.isNew,
    submittedBy: entry.submittedBy,
    stars: entry.stars,
    featured: entry.featured,
    featuredAt: entry.featuredAt,
  }));
  const featured = home
    ? CATALOG.filter((e) => e.featured).sort((a, b) => (b.featuredAt ?? 0) - (a.featuredAt ?? 0)).slice(0, 3)
    : [];
  const [view, setView] = useState<CatalogView>(readView);
  const [paging, setPaging] = useState(() => ({ key: "", count: PAGE_SIZE }));
  const searchRef = useRef<HTMLInputElement>(null);
  const [narrowSearch, setNarrowSearch] = useState(() => window.matchMedia("(max-width: 360px)").matches);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 360px)");
    const sync = () => setNarrowSearch(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const sync = () => setView(readView());
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
    };
  }, []);

  function update(patch: Partial<CatalogView>) {
    const next = { ...view, ...patch };
    setView(next);
    writeView(next);
  }

  function reset(focusSearch = false) {
    setView(DEFAULT_VIEW);
    writeView(DEFAULT_VIEW);
    if (focusSearch) searchRef.current?.focus();
  }

  const viewKey = JSON.stringify(view);
  if (paging.count !== PAGE_SIZE && paging.key !== viewKey) {
    setPaging({ key: viewKey, count: PAGE_SIZE });
  }
  const visibleCount = paging.key === viewKey ? paging.count : PAGE_SIZE;

  const matches = useMemo(() => matcher(view), [view]);
  const rows = useMemo(() => {
    const result = CATALOG.filter((e) => matches(e));
    if (view.sort === "newest") result.sort((a, b) => Number(Boolean(b.isNew)) - Number(Boolean(a.isNew)));
    if (view.sort === "name") result.sort((a, b) => collator.compare(a.name, b.name));
    if (view.sort === "name-desc") result.sort((a, b) => collator.compare(b.name, a.name));
    if (view.sort === "source")
      result.sort((a, b) => Number(b.source === "Official") - Number(a.source === "Official"));
    if (view.sort === "category") result.sort((a, b) => categoryOrder(a) - categoryOrder(b));
    if (view.sort === "stars") {
      result.sort((a, b) => {
        const aHas = hasStars(a);
        const bHas = hasStars(b);
        if (aHas && bHas) return b.stars - a.stars || collator.compare(a.name, b.name);
        if (aHas) return -1;
        if (bHas) return 1;
        return collator.compare(a.name, b.name);
      });
    }
    return result;
  }, [matches, view.sort, loaded]);

  const rowKeys = useMemo(() => {
    const keys = new Map<ListedEntry, string>();
    const seen = new Map<string, number>();
    for (const entry of rows) {
      const n = seen.get(entry.name) ?? 0;
      seen.set(entry.name, n + 1);
      keys.set(entry, JSON.stringify([entry.name, n]));
    }
    return keys;
  }, [rows]);

  const paged = home;
  const visibleRows = paged ? rows.slice(0, visibleCount) : rows;
  const hasMore = paged && visibleRows.length < rows.length;

  const official = CATALOG.filter((e) => e.source === "Official").length;
  const community = CATALOG.length - official;
  const fresh = CATALOG.filter((e) => e.isNew).length;
  const filtered = Boolean(view.cat || view.src || view.kind || view.stars || view.fresh || view.q.trim());
  const changed = filtered || Boolean(view.q) || view.sort !== "default";
  const count = (skip: Facet, test: (e: CatalogEntry) => boolean = () => true) =>
    CATALOG.filter((e) => matches(e, skip) && test(e)).length;

  function showResults() {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("demos")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }

  const heroSearch = home && heroSearchHost ? createPortal(
    <form
      className="bath-search"
      role="search"
      aria-label="Search Blood apps, tools and resources"
      onSubmit={(e) => {
        e.preventDefault();
        searchRef.current?.blur();
        showResults();
      }}
    >
      <label htmlFor="catalog-search" className="sr-only">Search apps, tools and resources</label>
      <div className="bath-search-box">
        <svg className="bath-search-icon" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-4-4" />
        </svg>
        <input
          ref={searchRef}
          id="catalog-search"
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          placeholder={loaded === undefined ? "Search apps, tools and resources" : narrowSearch ? `Search ${CATALOG.length} projects` : `Search ${CATALOG.length} apps, tools and resources`}
          value={view.q}
          onChange={(e) => update({ q: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === "Escape" && view.q) {
              e.preventDefault();
              update({ q: "" });
            }
          }}
        />
        {view.q && (
          <button
            type="button"
            className="bath-search-clear"
            aria-label="Clear search"
            onClick={() => {
              update({ q: "" });
              searchRef.current?.focus();
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
      {view.q.trim() && loaded !== undefined && (
        <div className="bath-search-preview">
          <div className="bath-search-summary">
            <span>
              {rows.length === 0
                ? "No demos or resources match these filters."
                : `${rows.length} ${rows.length === 1 ? "match" : "matches"}`}
            </span>
            <button type="button" className="catalog-reset" onClick={showResults}>
              View results
            </button>
          </div>
          {rows.length > 0 && (
            <ul>
              {rows.slice(0, 3).map((entry) => {
                const link = entry.repo ?? entry.demo;
                return (
                  <li key={rowKeys.get(entry)}>
                    {link ? (
                      <a href={link.href} target="_blank" rel="noopener noreferrer">{entry.name}</a>
                    ) : (
                      <span>{entry.name}</span>
                    )}
                    <span className="bath-search-category">{entry.category}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </form>,
    heroSearchHost,
  ) : null;

  return (
    <div className="catalog-page" id="demos">
      {heroSearch}
      {!home && (
        <div className="hero">
          <h1>Blood Demos &amp; Resources</h1>
          <p>
            Every Blood demo and resource collected on this site. Entries marked New were created or announced since Dec 27, 2026 (as of the Dec 29, 2026 scan).
            Official means published by the Blood team. Everything else is Community.
          </p>
          <p className="catalog-total" aria-live="polite">
            <strong className="catalog-total-number">{CATALOG.length} total</strong>
            <span className="catalog-total-breakdown">
              {official} Official · {community} Community · {fresh} New since Dec 27
            </span>
            {filtered ? (
              <span className="catalog-total-showing">
                Showing {rows.length} of {CATALOG.length} total
              </span>
            ) : (
              <span className="sr-only">Showing {rows.length} of {CATALOG.length} total</span>
            )}
          </p>
        </div>
      )}

      {featured.length > 0 && (
        <section className="catalog-featured" aria-labelledby="featured-heading">
          <h2 id="featured-heading">Featured</h2>
          <div className="catalog-featured-list">
            {featured.map((entry) => {
              const starField = entry.demo && starLink(entry) !== undefined && !(entry.repo && parseGithubRepo(entry.repo.href)) ? "demo" : "repo";
              return (
                <article className="catalog-featured-card" key={entry.slug}>
                  <div className="catalog-featured-head">
                    <h3>{entry.name}</h3>
                    <span className={entry.source === "Official" ? "catalog-source official" : "catalog-source"}>
                      {entry.source}
                    </span>
                  </div>
                  <p className="catalog-entry-category">{entry.category}</p>
                  <p className="catalog-featured-desc">{entry.description}</p>
                  {(entry.repo || entry.demo) && (
                    <div className="catalog-featured-links">
                      {(["repo", "demo"] as const).map((field) => {
                        const link = entry[field];
                        return link ? (
                          <div key={field}>
                            {field === "repo" ? "Repo: " : "Demo: "}
                            <a href={link.href} target="_blank" rel="noopener noreferrer">{link.label}</a>
                            {field === starField && <StarCount stars={entry.stars} />}
                          </div>
                        ) : null;
                      })}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      <section className="section-card" aria-labelledby="catalog-heading">
        <div className="catalog-toolbar">
          <h2 id="catalog-heading" aria-live="polite">
            {loaded === undefined ? "Loading the list" : `Showing ${visibleRows.length} of ${CATALOG.length} total`}
          </h2>
          <a
            className="catalog-submit-link"
            href="/submit"
            onClick={(e) => onNavigate?.(e, "/submit")}
          >
            Submit a project
          </a>
          <div className="catalog-filters" role="group" aria-label="Filter by source">
            {SOURCES.map((f) => (
              <button
                key={f.label}
                type="button"
                className={view.src === f.id ? "catalog-filter active" : "catalog-filter"}
                aria-pressed={view.src === f.id}
                onClick={() => update({ src: f.id })}
              >
                {f.label}{" "}
                <span className="catalog-count">
                  {count("src", (e) => !f.id || e.source === f.id)}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="catalog-controls" role="search" aria-label="Search and filter Blood demos and resources">
          <div className={home ? "catalog-control-grid catalog-control-grid-home" : "catalog-control-grid"}>
            {!home && (
              <div className="catalog-field catalog-search">
                <label htmlFor="catalog-search">Search</label>
                <input
                  ref={searchRef}
                  id="catalog-search"
                  type="search"
                  placeholder="Search by name or description"
                  value={view.q}
                  onChange={(e) => update({ q: e.target.value })}
                />
              </div>
            )}
            <div className="catalog-field catalog-mobile-category">
              <label htmlFor="catalog-category">Category</label>
              <select
                id="catalog-category"
                value={view.cat}
                onChange={(e) => update({ cat: e.target.value as CatalogView["cat"] })}
              >
                <option value="">All categories ({count("cat")})</option>
                {CATALOG_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label} ({count("cat", (e) => e.category === c.label)})
                  </option>
                ))}
              </select>
            </div>
            <div className="catalog-field">
              <label htmlFor="catalog-kind">Type</label>
              <select
                id="catalog-kind"
                value={view.kind}
                onChange={(e) => update({ kind: e.target.value as CatalogView["kind"] })}
              >
                <option value="">All types ({count("kind")})</option>
                <option value="Demo">Demos ({count("kind", (e) => e.kind === "Demo")})</option>
                <option value="Resource">Resources ({count("kind", (e) => e.kind === "Resource")})</option>
              </select>
            </div>
            <div className="catalog-field">
              <label htmlFor="catalog-stars">GitHub stars</label>
              <select
                id="catalog-stars"
                value={view.stars}
                onChange={(e) => update({ stars: e.target.value as StarsFilter })}
              >
                {STARS_FILTERS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label} ({count("stars", (e) => !f.id || (hasStars(e) && e.stars >= Number(f.id)))})
                  </option>
                ))}
              </select>
            </div>
            <div className="catalog-field catalog-sort">
              <label htmlFor="catalog-sort">Sort by</label>
              <select
                id="catalog-sort"
                value={view.sort}
                onChange={(e) => update({ sort: e.target.value as SortId })}
              >
                {SORTS.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="catalog-categories" role="group" aria-labelledby="catalog-categories-label">
            <span id="catalog-categories-label" className="catalog-control-label">Category</span>
            <div className="catalog-category-list">
              <button
                type="button"
                className={"catalog-category" + (!view.cat ? " active" : "")}
                aria-pressed={!view.cat}
                onClick={() => update({ cat: "" })}
              >
                All categories <span className="catalog-category-count">{count("cat")}</span>
              </button>
              {CATALOG_CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={"catalog-category" + (view.cat === c.id ? " active" : "")}
                  aria-pressed={view.cat === c.id}
                  onClick={() => update({ cat: view.cat === c.id ? "" : c.id })}
                >
                  {c.label}{" "}
                  <span className="catalog-category-count">
                    {count("cat", (e) => e.category === c.label)}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="catalog-control-actions">
            <label className="catalog-new-toggle">
              <input
                type="checkbox"
                checked={view.fresh}
                onChange={(e) => update({ fresh: e.target.checked })}
              />
              New only ({fresh})
            </label>
            {changed && (
              <button type="button" className="catalog-reset" onClick={() => reset(true)}>
                Clear filters and sorting
              </button>
            )}
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="catalog-no-results">
            <p>
              {view.stars && loaded !== undefined && !CATALOG.some(hasStars)
                ? "GitHub star counts are coming soon. Choose Any under GitHub stars to see all entries."
                : "No demos or resources match these filters."}
            </p>
            <button type="button" className="catalog-reset-empty" onClick={() => reset(true)}>
              Reset filters
            </button>
          </div>
        ) : (
          <div className="table-scroll catalog-scroll">
            <table className="catalog-table" role="table" aria-labelledby="catalog-heading">
              <thead role="rowgroup">
                <tr role="row">
                  <th scope="col" role="columnheader">Name</th>
                  <th scope="col" role="columnheader">Repo</th>
                  <th scope="col" role="columnheader">Demo</th>
                  <th scope="col" role="columnheader">Description</th>
                  <th scope="col" role="columnheader">Source</th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                {visibleRows.map((entry) => (
                  <tr key={rowKeys.get(entry)} role="row">
                    <td className="catalog-name" role="cell">
                      <span className="catalog-entry-name">{entry.name}</span>
                      {entry.featured && <span className="catalog-featured-tag">Featured</span>}
                      {entry.isNew && <span className="catalog-new" title="New since Dec 27, 2026">New</span>}
                      {entry.submittedBy && (
                        <span className="catalog-submitted">Submitted by @{entry.submittedBy}</span>
                      )}
                      <span className="catalog-entry-category">
                        <span className="sr-only">Category: </span>
                        {entry.category}
                      </span>
                    </td>
                    <LinkCell entry={entry} field="repo" />
                    <LinkCell entry={entry} field="demo" />
                    <td className="catalog-desc" role="cell">{entry.description}</td>
                    <td role="cell">
                      <span className={entry.source === "Official" ? "catalog-source official" : "catalog-source"}>
                        {entry.source}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {hasMore && (
          <div className="catalog-load-more">
            <button
              type="button"
              className="catalog-reset-empty"
              onClick={() => setPaging({ key: viewKey, count: visibleCount + PAGE_SIZE })}
            >
              Load more
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

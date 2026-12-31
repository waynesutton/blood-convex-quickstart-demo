import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import {
  CATALOG_CATEGORIES,
  type CatalogCategoryId,
  type CatalogEntry,
  type CatalogKind,
  type CatalogSource,
} from "./catalog";

const PAGE_SIZE = 50;

type SortId = "default" | "newest" | "name" | "name-desc" | "source" | "category";
type Facet = "cat" | "src" | "kind";

interface CatalogView {
  cat: CatalogCategoryId | "";
  src: "Official" | "Community" | "";
  kind: CatalogKind | "";
  fresh: boolean;
  q: string;
  sort: SortId;
}

const DEFAULT_VIEW: CatalogView = { cat: "", src: "", kind: "", fresh: false, q: "", sort: "default" };

const SORTS: { id: SortId; label: string }[] = [
  { id: "default", label: "Default order" },
  { id: "newest", label: "Newest first" },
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
  return (
    <td className={value ? "catalog-link-cell" : "catalog-link-cell missing"} role="cell">
      {value ? (
        <>
          <span className="catalog-mobile-label">{field === "repo" ? "Repo: " : "Demo: "}</span>
          <a href={value.href} target="_blank" rel="noopener noreferrer">{value.label}</a>
        </>
      ) : (
        <span className="catalog-empty">—</span>
      )}
    </td>
  );
}

type ListedEntry = CatalogEntry & { submittedBy?: string | null };

export function DemosResourcesPage({
  home = false,
  onNavigate,
}: {
  home?: boolean;
  onNavigate?: (e: MouseEvent<HTMLAnchorElement>, to: string) => void;
}) {
  const loaded = useQuery(api.catalog.list);
  const CATALOG: ListedEntry[] = (loaded ?? []).map((entry) => ({
    name: entry.name,
    kind: entry.kind,
    category: entry.category as CatalogEntry["category"],
    repo: entry.repo ?? undefined,
    demo: entry.demo ?? undefined,
    description: entry.description,
    source: entry.source,
    isNew: entry.isNew,
    submittedBy: entry.submittedBy,
  }));
  const [view, setView] = useState<CatalogView>(readView);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const searchRef = useRef<HTMLInputElement>(null);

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
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [viewKey]);

  const matches = useMemo(() => matcher(view), [view]);
  const rows = useMemo(() => {
    const result = CATALOG.filter((e) => matches(e));
    if (view.sort === "newest") result.sort((a, b) => Number(Boolean(b.isNew)) - Number(Boolean(a.isNew)));
    if (view.sort === "name") result.sort((a, b) => collator.compare(a.name, b.name));
    if (view.sort === "name-desc") result.sort((a, b) => collator.compare(b.name, a.name));
    if (view.sort === "source")
      result.sort((a, b) => Number(b.source === "Official") - Number(a.source === "Official"));
    if (view.sort === "category") result.sort((a, b) => categoryOrder(a) - categoryOrder(b));
    return result;
  }, [matches, view.sort, loaded]);

  const paged = home;
  const visibleRows = paged ? rows.slice(0, visibleCount) : rows;
  const hasMore = paged && visibleRows.length < rows.length;

  const official = CATALOG.filter((e) => e.source === "Official").length;
  const community = CATALOG.length - official;
  const fresh = CATALOG.filter((e) => e.isNew).length;
  const filtered = Boolean(view.cat || view.src || view.kind || view.fresh || view.q.trim());
  const changed = filtered || Boolean(view.q) || view.sort !== "default";
  const count = (skip: Facet, test: (e: CatalogEntry) => boolean = () => true) =>
    CATALOG.filter((e) => matches(e, skip) && test(e)).length;

  return (
    <div className="catalog-page" id="demos">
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
          <div className="catalog-control-grid">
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
            <p>No demos or resources match these filters.</p>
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
                  <tr key={entry.name} role="row">
                    <td className="catalog-name" role="cell">
                      <span className="catalog-entry-name">{entry.name}</span>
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
              onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
            >
              Load more
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

import { useMemo, useState } from "react";
import { CATALOG, type CatalogEntry, type CatalogSource } from "./catalog";

type SourceFilter = "All" | CatalogSource;

const FILTERS: SourceFilter[] = ["All", "Official", "Community"];

function LinkCell({ entry, field }: { entry: CatalogEntry; field: "repo" | "demo" }) {
  const value = entry[field];
  if (!value) return <span className="catalog-empty">—</span>;
  return (
    <a href={value.href} target="_blank" rel="noopener noreferrer">
      {value.label}
    </a>
  );
}

export function DemosResourcesPage() {
  const [filter, setFilter] = useState<SourceFilter>("All");
  const rows = useMemo(
    () => (filter === "All" ? CATALOG : CATALOG.filter((e) => e.source === filter)),
    [filter],
  );
  const official = CATALOG.filter((e) => e.source === "Official").length;
  const community = CATALOG.length - official;
  const fresh = CATALOG.filter((e) => e.isNew).length;

  return (
    <div className="catalog-page">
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
          {filter !== "All" && (
            <span className="catalog-total-showing">
              Showing {rows.length} of {CATALOG.length} total
            </span>
          )}
        </p>
      </div>

      <section className="section-card" aria-labelledby="catalog-heading">
        <div className="catalog-toolbar">
          <h2 id="catalog-heading">
            {filter === "All"
              ? `${CATALOG.length} total`
              : `Showing ${rows.length} of ${CATALOG.length} total`}
          </h2>
          <div className="catalog-filters" role="group" aria-label="Filter by source">
            {FILTERS.map((f) => {
              const count = f === "All" ? CATALOG.length : f === "Official" ? official : community;
              return (
                <button
                  key={f}
                  type="button"
                  className={filter === f ? "catalog-filter active" : "catalog-filter"}
                  aria-pressed={filter === f}
                  onClick={() => setFilter(f)}
                >
                  {f} <span className="catalog-count">{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="table-scroll catalog-scroll">
          <table className="catalog-table">
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Repo</th>
                <th scope="col">Demo</th>
                <th scope="col">Description</th>
                <th scope="col">Source</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((entry) => (
                <tr key={entry.name}>
                  <td className="catalog-name">
                    {entry.name}
                    {entry.isNew && <span className="catalog-new" title="New since Dec 27, 2026">New</span>}
                  </td>
                  <td><LinkCell entry={entry} field="repo" /></td>
                  <td><LinkCell entry={entry} field="demo" /></td>
                  <td className="catalog-desc">{entry.description}</td>
                  <td>
                    <span className={entry.source === "Official" ? "catalog-source official" : "catalog-source"}>
                      {entry.source}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

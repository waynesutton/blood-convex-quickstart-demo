import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";

export function AgentsPage() {
  const catalog = useQuery(api.catalog.list) ?? [];
  const official = catalog.filter((e) => e.source === "Official").length;
  return (
    <div className="agents-page">
      <div className="hero">
        <h1>For agents</h1>
        <p>
          Agents can read bloodbath as plain text or JSON. These files come from the same
          catalog as the homepage, currently {catalog.length} entries ({official} Official, {catalog.length - official} Community),
          and update whenever the catalog changes.
        </p>
      </div>

      <div className="panel-stack">
        <section className="section-card" aria-labelledby="agents-text">
          <h2 id="agents-text">Catalog files</h2>
          <p className="sub">
            These files are generated from the catalog table on each request.
          </p>
          <ul className="agents-list">
            <li>
              <a href="/llms.txt"><code>/llms.txt</code></a>: a short index with one line per entry, grouped by category, plus the site pages and Convex Quickstart docs.
            </li>
            <li>
              <a href="/catalog.json"><code>/catalog.json</code></a>: Full catalog as JSON.
            </li>
            <li>
              <a href="/llms-full.txt"><code>/llms-full.txt</code></a>: every entry with all of its fields, followed by the full Convex Quickstart content and the agent prompt.
            </li>
          </ul>
        </section>

      </div>
    </div>
  );
}

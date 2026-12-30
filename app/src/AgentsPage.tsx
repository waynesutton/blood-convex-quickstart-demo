import { useState, type MouseEvent } from "react";
import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";

const MCP_URL = "https://bloodbath.sh/mcp";

const MCP_CONFIG = JSON.stringify(
  { mcpServers: { bloodbath: { type: "http", url: MCP_URL } } },
  null,
  2,
);

const CURL_EXAMPLE = [
  "# Start a session",
  `curl -s ${MCP_URL} \\`,
  '  -H "Content-Type: application/json" \\',
  '  -H "Accept: application/json, text/event-stream" \\',
  `  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"curl","version":"1.0"}}}'`,
  "",
  "# Search for browser projects",
  `curl -s ${MCP_URL} \\`,
  '  -H "Content-Type: application/json" \\',
  '  -H "Accept: application/json, text/event-stream" \\',
  `  -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"search_entries","arguments":{"query":"browser","limit":5}}}'`,
].join("\n");

const TOOLS: { name: string; args: string; description: string }[] = [
  {
    name: "search_entries",
    args: "query, category, source, kind, isNew, limit",
    description:
      "List or search Blood demos and resources. Filter by category (id or label), source (Official or Community), kind (Demo or Resource), and isNew. limit defaults to 20, max 100.",
  },
  {
    name: "get_entry",
    args: "name",
    description:
      "Get one entry by name, case-insensitive. If nothing matches, it returns close name suggestions.",
  },
  {
    name: "list_categories",
    args: "none",
    description:
      "List categories with ids, entry counts, Official, Community, and New counts, and filter links, plus catalog totals.",
  },
  {
    name: "get_convex_quickstart",
    args: "section (optional)",
    description:
      "Get the unofficial Convex Quickstart as markdown: quickstart steps, docs and FFI, resources, and the agent prompt. Pass section to get one of them.",
  },
];

function CopyBlock({ id, label, code }: { id: string; label: string; code: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const area = document.createElement("textarea");
      area.value = code;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.left = "-9999px";
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand("copy");
      } catch {
        return;
      } finally {
        document.body.removeChild(area);
      }
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }
  return (
    <div className="agents-snippet">
      <div className="agents-snippet-head">
        <span id={id} className="agents-snippet-label">{label}</span>
        <button type="button" className="copy-prompt" onClick={() => void copy()} aria-describedby={id}>
          {copied ? "Copied" : "Copy"}
        </button>
        <span className="sr-only" aria-live="polite">{copied ? label + " copied" : ""}</span>
      </div>
      <pre tabIndex={0}><code>{code}</code></pre>
    </div>
  );
}

export function AgentsPage({ onNavigate }: { onNavigate: (e: MouseEvent<HTMLAnchorElement>, to: string) => void }) {
  const catalog = useQuery(api.catalog.list) ?? [];
  const official = catalog.filter((e) => e.source === "Official").length;
  return (
    <div className="agents-page">
      <div className="hero">
        <h1>For agents</h1>
        <p>
          Agents can read bloodbath as plain text or through a read-only MCP server. Both come from the same
          catalog as the homepage, currently {catalog.length} entries ({official} Official, {catalog.length - official} Community),
          and update whenever the catalog changes.
        </p>
      </div>

      <div className="panel-stack">
        <section className="section-card" aria-labelledby="agents-text">
          <h2 id="agents-text">Plain text files</h2>
          <p className="sub">
            Both files are generated from the catalog table on each request and served as text/plain.
          </p>
          <ul className="agents-list">
            <li>
              <a href="/llms.txt"><code>/llms.txt</code></a>: a short index with one line per entry, grouped by category, plus the site pages and Convex Quickstart docs.
            </li>
            <li>
              <a href="/llms-full.txt"><code>/llms-full.txt</code></a>: every entry with all of its fields, followed by the full Convex Quickstart content and the agent prompt.
            </li>
          </ul>
        </section>

        <section className="section-card" aria-labelledby="agents-mcp">
          <h2 id="agents-mcp">MCP server</h2>
          <p className="sub">
            A read-only MCP server built with the Convex MCP component. It speaks Streamable HTTP, needs no sign-in or API key, and has no write tools.
          </p>
          <p className="agents-endpoint">
            Endpoint: <a href={MCP_URL}><code>{MCP_URL}</code></a>
          </p>
          <CopyBlock id="agents-config-label" label="Claude, Cursor, and other MCP clients (mcpServers JSON)" code={MCP_CONFIG} />
          <p className="sub agents-cli">
            Claude Code: <code>claude mcp add --transport http bloodbath {MCP_URL}</code>
          </p>
          <CopyBlock id="agents-curl-label" label="curl" code={CURL_EXAMPLE} />
          <p className="sub">
            A GET request to <a href={MCP_URL}><code>/mcp</code></a> returns a short plain-text guide.
          </p>
        </section>

        <section className="section-card" aria-labelledby="agents-tools">
          <h2 id="agents-tools">Tools</h2>
          <div className="table-scroll">
            <table className="agents-tools">
              <thead>
                <tr>
                  <th scope="col">Tool</th>
                  <th scope="col">Arguments</th>
                  <th scope="col">What it returns</th>
                </tr>
              </thead>
              <tbody>
                {TOOLS.map((t) => (
                  <tr key={t.name}>
                    <td><code>{t.name}</code></td>
                    <td><code>{t.args}</code></td>
                    <td>{t.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="section-card" aria-labelledby="agents-limits">
          <h2 id="agents-limits">Rate limits</h2>
          <ul className="agents-list">
            <li>60 requests per minute per client IP, using a token bucket with a burst of 20.</li>
            <li>Every POST to <code>/mcp</code> counts, including initialize and tools/list.</li>
            <li>Over the limit, the server returns HTTP 429 with JSON-RPC error <code>-32029</code> and a <code>Retry-After</code> header saying how many seconds to wait.</li>
          </ul>
          <p className="sub">
            The catalog on the <a href="/" onClick={(e) => onNavigate(e, "/")}>homepage</a> and the{" "}
            <a href="/convex" onClick={(e) => onNavigate(e, "/convex")}>Convex Quickstart</a> stay available without limits.
          </p>
        </section>
      </div>
    </div>
  );
}

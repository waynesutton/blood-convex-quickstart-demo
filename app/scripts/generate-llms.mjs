// Generates /llms.txt and /llms-full.txt from app/src/catalog.ts, and copies the
// Convex Quickstart markdown into app/convex/quickstartContent.ts for the MCP server.
// Runs automatically before every `npm run build`.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const SITE = "https://bloodbath.sh";
const REPO = "https://github.com/waynesutton/blood-convex-quickstart-demo";

const { CATALOG, CATALOG_CATEGORIES } = await import(here("../src/catalog.ts"));

const quickstart = readFileSync(here("../../QUICKSTART.md"), "utf8");
const docs = readFileSync(here("../../DOCS.md"), "utf8");
const resources = readFileSync(here("../../RESOURCES.md"), "utf8");
const promptSrc = readFileSync(here("../src/agentPrompt.ts"), "utf8");
const promptMatch = promptSrc.match(/AGENT_PROMPT = `([\s\S]*?)`;/);
if (!promptMatch) throw new Error("Could not read AGENT_PROMPT");
const agentPrompt = promptMatch[1].replace(/\\`/g, "`").replace(/\\\\/g, "\\");

const total = CATALOG.length;
const official = CATALOG.filter((e) => e.source === "Official").length;
const community = total - official;
const fresh = CATALOG.filter((e) => e.isNew).length;
const totals = `${total} entries: ${official} Official, ${community} Community, ${fresh} marked New.`;

const categoryOf = (e) => CATALOG_CATEGORIES.find((c) => c.label === e.category);
const primaryUrl = (e) => e.demo?.href ?? e.repo?.href;

function shortLine(e) {
  const url = primaryUrl(e);
  const extra = [];
  if (e.repo && e.repo.href !== url) extra.push(`repo: ${e.repo.href}`);
  if (e.demo && e.demo.href !== url) extra.push(`demo: ${e.demo.href}`);
  const tags = [e.kind, e.source, e.isNew ? "New" : null].filter(Boolean).join(", ");
  return `- [${e.name}](${url}): ${e.description} (${tags}${extra.length ? "; " + extra.join("; ") : ""})`;
}

const header = [
  "# bloodbath",
  "",
  "> bloodbath is a community index of apps, tools and resources built with Anomaly's Blood programming language, plus an unofficial Convex Quickstart for calling Convex from Blood. Official means published by the Blood team; everything else is Community.",
  "",
  totals,
  "",
  "bloodbath is unofficial and not affiliated with Anomaly or the Blood team. The Convex Quickstart is alpha and not for production use.",
  "",
];

const siteSection = [
  "## Site and agent access",
  "",
  `- [bloodbath homepage](${SITE}/): the full Blood demos and resources table, with category, source, type, and New filters, search, and sorting`,
  `- [Convex Quickstart](${SITE}/convex): guide, live tasks demo, benchmarks, quickstart steps, docs, and Blood + Convex resources`,
  `- [For agents](${SITE}/agents): how agents can read bloodbath through llms.txt and the read-only MCP server`,
  `- [llms.txt](${SITE}/llms.txt): this file`,
  `- [llms-full.txt](${SITE}/llms-full.txt): every entry with all of its fields`,
  `- [MCP server](${SITE}/mcp): read-only, rate-limited MCP endpoint (Streamable HTTP, no auth)`,
  `- [Source repository](${REPO}): site source, QUICKSTART.md, DOCS.md, RESOURCES.md, and the Blood clients`,
  "",
  "## Convex Quickstart docs",
  "",
  `- [Convex Quickstart steps](${SITE}/convex#quickstart): install Blood, create the Convex backend, and call Convex from Blood over the HTTP API`,
  `- [Docs and FFI](${SITE}/convex#docs): architecture, type mapping, benchmarks, and realtime WebSocket subscriptions through convex-rs`,
  `- [Blood and Convex resources](${SITE}/convex#resources): official Convex and Blood documentation links and the catalog by category`,
  `- [QUICKSTART.md](${REPO}/blob/main/QUICKSTART.md): the quickstart steps as markdown`,
  `- [DOCS.md](${REPO}/blob/main/DOCS.md): the technical docs as markdown`,
  `- [RESOURCES.md](${REPO}/blob/main/RESOURCES.md): the curated resource list as markdown`,
  "",
];

const categorySections = [];
for (const c of CATALOG_CATEGORIES) {
  const entries = CATALOG.filter((e) => e.category === c.label);
  if (!entries.length) continue;
  categorySections.push(`## ${c.label} (${entries.length})`, "");
  for (const e of entries) categorySections.push(shortLine(e));
  categorySections.push("");
}
categorySections.push(
  "## Category filters",
  "",
  ...CATALOG_CATEGORIES.map((c) => `- [${c.label}](${SITE}/?cat=${c.id}): ${CATALOG.filter((e) => e.category === c.label).length} entries`),
  "",
);

const llms = [...header, ...siteSection, ...categorySections].join("\n");

const full = [...header, ...siteSection];
full.push("## All entries", "");
for (const c of CATALOG_CATEGORIES) {
  const entries = CATALOG.filter((e) => e.category === c.label);
  if (!entries.length) continue;
  full.push(`### ${c.label} (${entries.length})`, "");
  for (const e of entries) {
    full.push(`#### ${e.name}`, "");
    full.push(`- Category: ${e.category} (${categoryOf(e)?.id ?? ""})`);
    full.push(`- Type: ${e.kind}`);
    full.push(`- Source: ${e.source}`);
    full.push(`- New: ${e.isNew ? "yes" : "no"}`);
    full.push(`- Repo: ${e.repo ? `[${e.repo.label}](${e.repo.href})` : "none"}`);
    full.push(`- Demo: ${e.demo ? `[${e.demo.label}](${e.demo.href})` : "none"}`);
    full.push(`- Description: ${e.description}`, "");
  }
}
full.push(
  "## Convex Quickstart",
  "",
  `The Convex Quickstart page is ${SITE}/convex. Its content follows.`,
  "",
  "### Quickstart steps (QUICKSTART.md)",
  "",
  quickstart.trim(),
  "",
  "### Docs and FFI (DOCS.md)",
  "",
  docs.trim(),
  "",
  "### Resources (RESOURCES.md)",
  "",
  resources.trim(),
  "",
  "### Agent prompt",
  "",
  "The Copy prompt button on the Convex Quickstart page copies this prompt:",
  "",
  "```text",
  agentPrompt.trim(),
  "```",
  "",
);

mkdirSync(here("../public"), { recursive: true });
writeFileSync(here("../public/llms.txt"), llms);
writeFileSync(here("../public/llms-full.txt"), full.join("\n"));

const contentModule = `// Generated by app/scripts/generate-llms.mjs from QUICKSTART.md, DOCS.md,
// RESOURCES.md, and app/src/agentPrompt.ts. Do not edit by hand.
export const QUICKSTART_MD = ${JSON.stringify(quickstart)};

export const DOCS_MD = ${JSON.stringify(docs)};

export const RESOURCES_MD = ${JSON.stringify(resources)};

export const AGENT_PROMPT_TEXT = ${JSON.stringify(agentPrompt)};
`;
writeFileSync(here("../convex/quickstartContent.ts"), contentModule);

console.log(`Generated llms.txt and llms-full.txt for ${total} entries (${official} Official, ${community} Community, ${fresh} New).`);

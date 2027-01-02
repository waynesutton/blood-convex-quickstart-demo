import { CATALOG_CATEGORIES, SITE, featuredEntries, sortByOrder, type StoredEntry } from "./catalogData";
import {
  AGENT_PROMPT_TEXT,
  DOCS_MD,
  QUICKSTART_MD,
  RESOURCES_MD,
} from "./quickstartContent";

const REPO = "https://github.com/waynesutton/blood-convex-quickstart-demo";

function primaryUrl(e: StoredEntry) {
  return e.demo?.href ?? e.repo?.href ?? SITE;
}

function credit(e: StoredEntry) {
  return e.submittedBy ? `, Submitted by @${e.submittedBy}` : "";
}

function shortLine(e: StoredEntry, markFeatured = true) {
  const url = primaryUrl(e);
  const extra: string[] = [];
  if (e.repo && e.repo.href !== url) extra.push(`repo: ${e.repo.href}`);
  if (e.demo && e.demo.href !== url) extra.push(`demo: ${e.demo.href}`);
  const tags = [e.kind, e.source, e.isNew ? "New" : null].filter(Boolean).join(", ");
  return `- [${e.name}](${url}): ${e.description} (${tags}${extra.length ? "; " + extra.join("; ") : ""}${credit(e)})` + (markFeatured && e.featured ? " (featured)" : "");
}

function header(catalog: StoredEntry[]) {
  const total = catalog.length;
  const official = catalog.filter((e) => e.source === "Official").length;
  const community = total - official;
  const fresh = catalog.filter((e) => e.isNew).length;
  return [
    "# bloodbath",
    "",
    "> bloodbath is a community index of apps, tools and resources built with Anomaly's Blood programming language, plus an unofficial Convex Quickstart for calling Convex from Blood. Official means published by the Blood team; everything else is Community.",
    "",
    `${total} entries: ${official} Official, ${community} Community, ${fresh} marked New.`,
    "",
    "bloodbath is unofficial and not affiliated with Anomaly or the Blood team. The Convex Quickstart is alpha and not for production use.",
    "",
    `Full catalog as JSON: ${SITE}/catalog.json`,
    "",
  ];
}

function siteSection() {
  return [
    "## Site and agent access",
    "",
    `- [bloodbath homepage](${SITE}/): the full Blood demos and resources table, with category, source, type, and New filters, search, and sorting`,
    `- [Convex Quickstart](${SITE}/convex): guide, live tasks demo, benchmarks, quickstart steps, docs, and Blood + Convex resources`,
    `- [For agents](${SITE}/agents): how agents can read bloodbath through llms.txt, catalog.json and llms-full.txt`,
    `- [Submit a project](${SITE}/submit): suggest a Blood project for review`,
    `- [llms.txt](${SITE}/llms.txt): this file`,
    `- [llms-full.txt](${SITE}/llms-full.txt): every entry with all of its fields`,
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
}

function featuredSection(catalog: StoredEntry[]): string[] {
  const featured = featuredEntries(catalog);
  if (featured.length === 0) return [];
  return ["## Featured", "", ...featured.map((e) => shortLine(e, false)), ""];
}

export function renderLlmsTxt(entries: StoredEntry[]): string {
  const catalog = sortByOrder(entries);
  const categorySections: string[] = [];
  for (const c of CATALOG_CATEGORIES) {
    const group = catalog.filter((e) => e.categoryId === c.id);
    if (!group.length) continue;
    categorySections.push(`## ${c.label} (${group.length})`, "");
    for (const e of group) categorySections.push(shortLine(e));
    categorySections.push("");
  }
  categorySections.push(
    "## Category filters",
    "",
    ...CATALOG_CATEGORIES.map(
      (c) => `- [${c.label}](${SITE}/?cat=${c.id}): ${catalog.filter((e) => e.categoryId === c.id).length} entries`,
    ),
    "",
  );
  return [...header(catalog), ...featuredSection(catalog), ...siteSection(), ...categorySections].join("\n");
}

export function renderLlmsFullTxt(entries: StoredEntry[]): string {
  const catalog = sortByOrder(entries);
  const full = [...header(catalog), ...featuredSection(catalog), ...siteSection()];
  full.push("## All entries", "");
  for (const c of CATALOG_CATEGORIES) {
    const group = catalog.filter((e) => e.categoryId === c.id);
    if (!group.length) continue;
    full.push(`### ${c.label} (${group.length})`, "");
    for (const e of group) {
      full.push(`#### ${e.name}`, "");
      full.push(`- Category: ${e.category} (${e.categoryId})`);
      full.push(`- Type: ${e.kind}`);
      full.push(`- Source: ${e.source}`);
      full.push(`- New: ${e.isNew ? "yes" : "no"}`);
      if (e.featured) full.push("- Featured: yes");
      full.push(`- Repo: ${e.repo ? `[${e.repo.label}](${e.repo.href})` : "none"}`);
      full.push(`- Demo: ${e.demo ? `[${e.demo.label}](${e.demo.href})` : "none"}`);
      if (e.submittedBy) full.push(`- Submitted by: @${e.submittedBy}`);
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
    QUICKSTART_MD.trim(),
    "",
    "### Docs and FFI (DOCS.md)",
    "",
    DOCS_MD.trim(),
    "",
    "### Resources (RESOURCES.md)",
    "",
    RESOURCES_MD.trim(),
    "",
    "### Agent prompt",
    "",
    "The Copy prompt button on the Convex Quickstart page copies this prompt:",
    "",
    "```text",
    AGENT_PROMPT_TEXT.trim(),
    "```",
    "",
  );
  return full.join("\n");
}

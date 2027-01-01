import { v } from "convex/values";
import { CATALOG_CATEGORIES } from "../src/catalog";
import {
  AGENT_PROMPT_TEXT,
  DOCS_MD,
  QUICKSTART_MD,
  RESOURCES_MD,
} from "./quickstartContent";

export const SITE = "https://bloodbath.sh";

export { CATALOG_CATEGORIES };

export const linkValidator = v.object({ href: v.string(), label: v.string() });

export const entryValidator = v.object({
  name: v.string(),
  kind: v.union(v.literal("Demo"), v.literal("Resource")),
  category: v.string(),
  categoryId: v.string(),
  repo: v.union(linkValidator, v.null()),
  demo: v.union(linkValidator, v.null()),
  description: v.string(),
  source: v.union(v.literal("Official"), v.literal("Community")),
  isNew: v.boolean(),
  submittedBy: v.union(v.string(), v.null()),
  stars: v.optional(v.number()),
  starsFetchedAt: v.optional(v.number()),
});

export type PublicEntry = {
  name: string;
  kind: "Demo" | "Resource";
  category: string;
  categoryId: string;
  repo: { href: string; label: string } | null;
  demo: { href: string; label: string } | null;
  description: string;
  source: "Official" | "Community";
  isNew: boolean;
  submittedBy: string | null;
  stars?: number;
  starsFetchedAt?: number;
};

export type StoredEntry = {
  featured?: boolean;
  featuredAt?: number;
  slug: string;
  order: number;
  name: string;
  kind: "Demo" | "Resource";
  category: string;
  categoryId: string;
  repo?: { href: string; label: string };
  demo?: { href: string; label: string };
  description: string;
  source: "Official" | "Community";
  isNew: boolean;
  addedAt: number;
  submittedBy?: string;
  normalizedUrls: string[];
  stars?: number;
  starsFetchedAt?: number;
};

export function toPublicEntry(entry: StoredEntry): PublicEntry {
  return {
    name: entry.name,
    kind: entry.kind,
    category: entry.category,
    categoryId: entry.categoryId,
    repo: entry.repo ?? null,
    demo: entry.demo ?? null,
    description: entry.description,
    source: entry.source,
    isNew: Boolean(entry.isNew),
    submittedBy: entry.submittedBy ?? null,
    ...(entry.stars !== undefined ? { stars: entry.stars } : {}),
    ...(entry.starsFetchedAt !== undefined ? { starsFetchedAt: entry.starsFetchedAt } : {}),
  };
}

export function featuredEntries<T extends { featured?: boolean; featuredAt?: number }>(entries: T[]): T[] {
  return entries.filter((e) => e.featured).sort((a, b) => (b.featuredAt ?? 0) - (a.featuredAt ?? 0));
}

export function sortByOrder<T extends { order: number }>(entries: T[]): T[] {
  return [...entries].sort((a, b) => a.order - b.order);
}

export const DEFAULT_LIMIT = 20;
export const MAX_LIMIT = 100;

export interface SearchFilters {
  query?: string;
  category?: string;
  source?: "Official" | "Community";
  kind?: "Demo" | "Resource";
  isNew?: boolean;
  limit?: number;
}

export function searchCatalog(catalog: StoredEntry[], filters: SearchFilters) {
  const ordered = sortByOrder(catalog);
  const category = filters.category?.trim().toLowerCase();
  const categoryMatch = category
    ? CATALOG_CATEGORIES.find(
        (c) => c.id === category || c.label.toLowerCase() === category,
      )
    : undefined;
  if (category && !categoryMatch) {
    throw new Error(
      `Unknown category "${filters.category}". Use one of: ${CATALOG_CATEGORIES.map((c) => c.id).join(", ")}.`,
    );
  }
  const terms = (filters.query ?? "").toLowerCase().trim().split(/\s+/).filter(Boolean);
  const matched = ordered.filter((entry) => {
    if (categoryMatch && entry.categoryId !== categoryMatch.id) return false;
    if (filters.source && entry.source !== filters.source) return false;
    if (filters.kind && entry.kind !== filters.kind) return false;
    if (filters.isNew !== undefined && Boolean(entry.isNew) !== filters.isNew) return false;
    if (!terms.length) return true;
    const text = [
      entry.name,
      entry.description,
      entry.category,
      entry.repo?.label ?? "",
      entry.demo?.label ?? "",
      entry.submittedBy ?? "",
    ]
      .join(" ")
      .toLowerCase();
    return terms.every((term) => text.includes(term));
  });
  const limit = Math.min(Math.max(Math.floor(filters.limit ?? DEFAULT_LIMIT), 1), MAX_LIMIT);
  return {
    total: ordered.length,
    matched: matched.length,
    returned: Math.min(limit, matched.length),
    limit,
    entries: matched.slice(0, limit).map(toPublicEntry),
  };
}

const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");

export function findEntry(catalog: StoredEntry[], name: string) {
  const wanted = name.trim().toLowerCase();
  const exact = catalog.find((e) => e.name.toLowerCase() === wanted);
  if (exact) return { entry: toPublicEntry(exact), suggestions: [] as string[] };
  const loose = normalize(name);
  const candidates = loose
    ? catalog.filter((e) => {
        const n = normalize(e.name);
        return n === loose || n.includes(loose) || loose.includes(n);
      })
    : [];
  if (candidates.length === 1) return { entry: toPublicEntry(candidates[0]), suggestions: [] as string[] };
  return { entry: null, suggestions: candidates.slice(0, 10).map((e) => e.name) };
}

export function listCategories(catalog: StoredEntry[]) {
  const official = catalog.filter((e) => e.source === "Official").length;
  return {
    total: catalog.length,
    official,
    community: catalog.length - official,
    new: catalog.filter((e) => e.isNew).length,
    categories: CATALOG_CATEGORIES.map((c) => {
      const entries = catalog.filter((e) => e.categoryId === c.id);
      const officialInCategory = entries.filter((e) => e.source === "Official").length;
      return {
        id: c.id,
        label: c.label,
        count: entries.length,
        official: officialInCategory,
        community: entries.length - officialInCategory,
        new: entries.filter((e) => e.isNew).length,
        url: `${SITE}/?cat=${c.id}`,
      };
    }),
  };
}

export const QUICKSTART_SECTIONS = ["quickstart", "docs", "resources", "prompt"] as const;
export type QuickstartSection = (typeof QUICKSTART_SECTIONS)[number];

export function quickstartContent(section?: QuickstartSection) {
  const sections = {
    quickstart: { title: "Convex Quickstart steps", url: `${SITE}/convex#quickstart`, markdown: QUICKSTART_MD },
    docs: { title: "Docs and FFI", url: `${SITE}/convex#docs`, markdown: DOCS_MD },
    resources: { title: "Blood and Convex resources", url: `${SITE}/convex#resources`, markdown: RESOURCES_MD },
    prompt: { title: "Agent prompt", url: `${SITE}/convex`, markdown: AGENT_PROMPT_TEXT },
  };
  const ids = section ? [section] : [...QUICKSTART_SECTIONS];
  return {
    page: `${SITE}/convex`,
    notice:
      "ALPHA, NOT FOR PRODUCTION USE, UNOFFICIAL. Community guide for calling Convex from Blood. Blood is pre-alpha. AWS-LC is audited; Blood's wrapper isn't separately audited, and pure-Blood TLS is unaudited.",
    sections: ids.map((id) => ({ id, ...sections[id] })),
  };
}

export function categoryLabel(id: string): string | undefined {
  return CATALOG_CATEGORIES.find((c) => c.id === id)?.label;
}

export function resolveCategory(value: string): { id: (typeof CATALOG_CATEGORIES)[number]["id"]; label: string } | null {
  const wanted = value.trim().toLowerCase();
  const found = CATALOG_CATEGORIES.find(
    (c) => c.id === wanted || c.label.toLowerCase() === wanted,
  );
  return found ? { id: found.id, label: found.label } : null;
}

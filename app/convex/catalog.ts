import { v } from "convex/values";
import { internalMutation, internalQuery, query } from "./_generated/server";
import { CATALOG, CATALOG_CATEGORIES } from "../src/catalog";
import { normalizeUrl } from "./urls";
import { sortByOrder, type StoredEntry } from "./catalogData";

const NEW_ADDED_AT = Date.parse("2026-12-27T20:00:00.000Z"); // Dec 27, 2026, 12:00 PM PT
const OLDER_ADDED_AT = Date.parse("2026-12-25T08:00:00.000Z");

export function slugify(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return slug || "entry";
}

function seedUrls(entry: (typeof CATALOG)[number]): string[] {
  const urls = [entry.repo?.href, entry.demo?.href]
    .filter((href): href is string => Boolean(href))
    .map((href) => normalizeUrl(href) ?? href);
  return [...new Set(urls)];
}

/** Inserts any seed entries that are not already in the table. Safe to run more than once. */
export const seed = internalMutation({
  args: {},
  returns: v.object({
    inserted: v.number(),
    skipped: v.number(),
    total: v.number(),
  }),
  handler: async (ctx) => {
    let inserted = 0;
    let skipped = 0;
    for (const [index, entry] of CATALOG.entries()) {
      const slug = slugify(entry.name);
      const existing = await ctx.db
        .query("catalogEntries")
        .withIndex("by_slug", (q) => q.eq("slug", slug))
        .unique();
      if (existing) {
        skipped += 1;
        continue;
      }
      const category = CATALOG_CATEGORIES.find((c) => c.label === entry.category);
      if (!category) throw new Error(`Unknown category for ${entry.name}`);
      await ctx.db.insert("catalogEntries", {
        slug,
        order: index,
        name: entry.name,
        kind: entry.kind,
        category: category.label,
        categoryId: category.id,
        repo: entry.repo,
        demo: entry.demo,
        description: entry.description,
        source: entry.source,
        isNew: Boolean(entry.isNew),
        addedAt: entry.isNew ? NEW_ADDED_AT : OLDER_ADDED_AT,
        normalizedUrls: seedUrls(entry),
        origin: "seed",
      });
      inserted += 1;
    }
    const total = (await ctx.db.query("catalogEntries").collect()).length;
    return { inserted, skipped, total };
  },
});

export const list = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query("catalogEntries").withIndex("by_order").collect();
    return sortByOrder(rows).map((row) => ({
      slug: row.slug,
      name: row.name,
      kind: row.kind,
      category: row.category,
      categoryId: row.categoryId,
      repo: row.repo ?? null,
      demo: row.demo ?? null,
      description: row.description,
      source: row.source,
      isNew: row.isNew,
      submittedBy: row.submittedBy ?? null,
      ...(row.stars !== undefined ? { stars: row.stars } : {}),
      ...(row.starsFetchedAt !== undefined ? { starsFetchedAt: row.starsFetchedAt } : {}),
      ...(row.featured ? { featured: true, featuredAt: row.featuredAt ?? row.addedAt } : {}),
    }));
  },
});

export const allInternal = internalQuery({
  args: {},
  handler: async (ctx): Promise<StoredEntry[]> => {
    const rows = await ctx.db.query("catalogEntries").withIndex("by_order").collect();
    return sortByOrder(rows).map((row) => ({
      slug: row.slug,
      order: row.order,
      name: row.name,
      kind: row.kind,
      category: row.category,
      categoryId: row.categoryId,
      repo: row.repo,
      demo: row.demo,
      description: row.description,
      source: row.source,
      isNew: row.isNew,
      addedAt: row.addedAt,
      submittedBy: row.submittedBy,
      normalizedUrls: row.normalizedUrls,
      ...(row.stars !== undefined ? { stars: row.stars } : {}),
      ...(row.starsFetchedAt !== undefined ? { starsFetchedAt: row.starsFetchedAt } : {}),
      ...(row.featured ? { featured: true, featuredAt: row.featuredAt ?? row.addedAt } : {}),
    }));
  },
});

// catalogEntries contains only published entries. Pending and rejected submissions stay in submissions.
export const publicJson = internalQuery({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query("catalogEntries").collect();
    rows.sort((a, b) => b.addedAt - a.addedAt || b._creationTime - a._creationTime);
    const entries = rows.map((row) => ({
      slug: row.slug,
      name: row.name,
      url: row.demo?.href ?? row.repo?.href ?? "https://bloodbath.sh",
      repo: row.repo?.href ?? null,
      description: row.description,
      category: row.categoryId,
      kind: row.kind,
      source: row.source,
      featured: Boolean(row.featured),
      submitted_by: row.submittedBy || null,
      github_stars: row.stars ?? null,
      added_at: new Date(row.addedAt).toISOString(),
    }));
    return {
      schema_version: 1,
      name: "bloodbath",
      url: "https://bloodbath.sh",
      note: "bloodbath is an unofficial community index and is not affiliated with Anomaly.",
      updated_at: new Date(Date.now()).toISOString(),
      count: entries.length,
      categories: CATALOG_CATEGORIES.map(({ id, label }) => ({ id, label })),
      entries,
    };
  },
});

import { ConvexError, v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";
import { categoryLabel, resolveCategory } from "./catalogData";
import { categoryIdValidator, submissionSourceValidator } from "./schema";
import { findPriorSubmissions, matchesCatalog, submissionUrls } from "./duplicates";
import { GITHUB_REPO_ERROR, MAX_URL_LENGTH, normalizeGithubRepo, normalizeHandle, normalizeUrl, plainText, githubRepo } from "./urls";
import { slugify } from "./catalog";

const submissionView = v.object({
  id: v.id("submissions"),
  url: v.string(),
  normalizedUrl: v.string(),
  repo: v.union(v.string(), v.null()),
  note: v.union(v.string(), v.null()),
  xHandle: v.union(v.string(), v.null()),
  status: v.string(),
  origin: v.string(),
  source: submissionSourceValidator,
  postUrl: v.union(v.string(), v.null()),
  postId: v.union(v.string(), v.null()),
  text: v.union(v.string(), v.null()),
  createdAt: v.number(),
  draftStatus: v.string(),
  draftName: v.union(v.string(), v.null()),
  draftAuthor: v.union(v.string(), v.null()),
  draftDescription: v.union(v.string(), v.null()),
  draftCategoryId: v.union(v.string(), v.null()),
  draftErrors: v.array(v.string()),
  fetchedTitle: v.union(v.string(), v.null()),
  fetchedDescription: v.union(v.string(), v.null()),
  rejectReason: v.union(v.string(), v.null()),
  catalogSlug: v.union(v.string(), v.null()),
});

export const getSubmission = internalQuery({
  args: { submissionId: v.id("submissions") },
  handler: async (ctx, args) => {
    const row = await ctx.db.get(args.submissionId);
    if (!row) return null;
    return {
      url: row.url,
      normalizedUrl: row.normalizedUrl,
      repo: row.repo,
      note: row.note,
      ...(row.text !== undefined ? { text: row.text } : {}),
      publishOnDraft: row.publishOnDraft,
      status: row.status,
    };
  },
});

export const listPending = internalQuery({
  args: {},
  returns: v.array(submissionView),
  handler: async (ctx) => {
    const rows = await ctx.db
      .query("submissions")
      .withIndex("by_status", (q) => q.eq("status", "pending"))
      .collect();
    return rows
      .sort((a, b) => a.createdAt - b.createdAt)
      .map((row) => ({
        id: row._id,
        url: row.url,
        normalizedUrl: row.normalizedUrl,
        repo: row.repo ?? null,
        note: row.note ?? null,
        xHandle: row.xHandle ?? null,
        status: row.status,
        origin: row.origin,
        source: row.source ?? (row.origin === "direct" ? ("manual" as const) : ("form" as const)),
        postUrl: row.postUrl ?? null,
        postId: row.postId ?? null,
        text: row.text ?? null,
        createdAt: row.createdAt,
        draftStatus: row.draftStatus,
        draftName: row.draftName ?? null,
        draftAuthor: row.draftAuthor ?? null,
        draftDescription: row.draftDescription ?? null,
        draftCategoryId: row.draftCategoryId ?? null,
        draftErrors: row.draftErrors ?? [],
        fetchedTitle: row.fetchedTitle ?? null,
        fetchedDescription: row.fetchedDescription ?? null,
        rejectReason: row.rejectReason ?? null,
        catalogSlug: row.catalogSlug ?? null,
      }));
  },
});

export const saveDraft = internalMutation({
  args: {
    submissionId: v.id("submissions"),
    draftStatus: v.union(v.literal("ready"), v.literal("error")),
    draftName: v.optional(v.string()),
    draftAuthor: v.optional(v.string()),
    draftDescription: v.optional(v.string()),
    draftCategoryId: v.optional(categoryIdValidator),
    draftErrors: v.optional(v.array(v.string())),
    fetchedTitle: v.optional(v.string()),
    fetchedDescription: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const row = await ctx.db.get(args.submissionId);
    if (!row) return null;
    await ctx.db.patch(args.submissionId, {
      draftStatus: args.draftStatus,
      draftName: args.draftName,
      draftAuthor: args.draftAuthor,
      draftDescription: args.draftDescription,
      draftCategoryId: args.draftCategoryId,
      draftErrors: args.draftErrors,
      fetchedTitle: args.fetchedTitle,
      fetchedDescription: args.fetchedDescription,
    });
    return null;
  },
});

async function uniqueSlug(ctx: { db: any }, name: string): Promise<string> {
  const base = slugify(name);
  let slug = base;
  let n = 2;
  while (true) {
    const existing = await ctx.db.query("catalogEntries").withIndex("by_slug", (q: any) => q.eq("slug", slug)).unique();
    if (!existing) return slug;
    slug = `${base}-${n}`;
    n += 1;
  }
}

async function publishSubmission(
  ctx: any,
  submission: any,
  overrides: { name?: string; description?: string; category?: string },
) {
  if (submission.status === "approved" && submission.catalogSlug) {
    const existing = await ctx.db
      .query("catalogEntries")
      .withIndex("by_slug", (q: any) => q.eq("slug", submission.catalogSlug))
      .unique();
    return {
      ok: true,
      alreadyApproved: true,
      removed: !existing,
      slug: submission.catalogSlug,
      name: existing?.name ?? submission.draftName ?? null,
    };
  }
  if (submission.status === "rejected") {
    return { ok: false, error: "This submission was rejected." };
  }

  const name = plainText(overrides.name ?? submission.draftName ?? submission.fetchedTitle ?? "", 80);
  const description = plainText(
    overrides.description ?? submission.draftDescription ?? submission.fetchedDescription ?? "",
    240,
  );
  const categoryInput = overrides.category ?? submission.draftCategoryId ?? "";
  const category = categoryInput ? resolveCategory(categoryInput) : null;
  if (!name || !description || !category) {
    return {
      ok: false,
      error: "Need a name, description, and one of the 9 categories. Pass overrides if the draft is missing.",
    };
  }

  const catalog = await ctx.db.query("catalogEntries").collect();
  const urls = submissionUrls(submission);
  const duplicate = catalog.find((entry: any) => matchesCatalog(entry, urls));
  if (duplicate) {
    await ctx.db.patch(submission._id, {
      status: "approved",
      reviewedAt: Date.now(),
      catalogSlug: duplicate.slug,
    });
    return { ok: true, alreadyApproved: true, slug: duplicate.slug, name: duplicate.name };
  }

  const maxOrder = catalog.reduce((max: number, entry: any) => Math.max(max, entry.order), -1);
  const slug = await uniqueSlug(ctx, name);
  const repoInfo = githubRepo(submission.normalizedUrl);
  const link = { href: submission.url, label: repoInfo ? `${repoInfo.owner}/${repoInfo.repo}` : new URL(submission.normalizedUrl).hostname };
  const isRepo = Boolean(repoInfo) && new URL(submission.normalizedUrl).pathname.split("/").filter(Boolean).length === 2;
  const suppliedRepo = submission.repo ? githubRepo(submission.repo) : null;
  const repoLink = suppliedRepo
    ? { href: submission.repo as string, label: `${suppliedRepo.owner}/${suppliedRepo.repo}` }
    : isRepo ? link : undefined;
  const demoLink = suppliedRepo
    ? (submission.normalizedUrl === submission.repo ? undefined : link)
    : (isRepo ? undefined : link);
  await ctx.db.insert("catalogEntries", {
    slug,
    order: maxOrder + 1,
    name,
    kind: "Demo",
    category: category.label,
    categoryId: category.id,
    repo: repoLink,
    demo: demoLink,
    description,
    source: "Community",
    isNew: true,
    addedAt: Date.now(),
    submittedBy: submission.xHandle,
    normalizedUrls: urls,
    origin: submission.origin === "direct" ? "direct" : "submission",
    submissionId: submission._id,
  });
  await ctx.db.patch(submission._id, {
    status: "approved",
    reviewedAt: Date.now(),
    catalogSlug: slug,
  });
  return { ok: true, alreadyApproved: false, slug, name, categoryId: category.id };
}

export const approve = internalMutation({
  args: {
    submissionId: v.id("submissions"),
    category: v.optional(v.string()),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const submission = await ctx.db.get(args.submissionId);
    if (!submission) return { ok: false, error: "Submission not found." };
    return await publishSubmission(ctx, submission, {
      name: args.name,
      description: args.description,
      category: args.category,
    });
  },
});

export const reject = internalMutation({
  args: {
    submissionId: v.id("submissions"),
    reason: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const submission = await ctx.db.get(args.submissionId);
    if (!submission) return { ok: false, error: "Submission not found." };
    if (submission.status === "rejected") {
      return { ok: true, alreadyRejected: true, submissionId: submission._id, reason: submission.rejectReason ?? null };
    }
    if (submission.status === "approved") {
      return { ok: false, error: "This submission is already approved. Remove the catalog entry instead." };
    }
    const reason = args.reason ? plainText(args.reason, 280) : undefined;
    await ctx.db.patch(submission._id, {
      status: "rejected",
      reviewedAt: Date.now(),
      rejectReason: reason,
    });
    return { ok: true, alreadyRejected: false, submissionId: submission._id, reason: reason ?? null };
  },
});

export const publishDirect = internalMutation({
  args: { submissionId: v.id("submissions") },
  handler: async (ctx, args) => {
    const submission = await ctx.db.get(args.submissionId);
    if (!submission || !submission.publishOnDraft) return { ok: false, error: "Not a direct add." };
    if (submission.source === "x-mention") return { ok: false, error: "X mentions require manual approval." };
    if (submission.status !== "pending") {
      return { ok: true, status: submission.status, slug: submission.catalogSlug ?? null };
    }
    return await publishSubmission(ctx, submission, {});
  },
});

export const addFromUrl = internalMutation({
  args: {
    url: v.string(),
    repo: v.optional(v.string()),
    xHandle: v.optional(v.string()),
    note: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const rawUrl = args.url.trim();
    if (!rawUrl || rawUrl.length > MAX_URL_LENGTH) return { ok: false, error: "Enter an https link." };
    const normalizedUrl = normalizeUrl(rawUrl);
    if (!normalizedUrl) return { ok: false, error: "Enter an https link." };
    let repo: string | undefined;
    if (args.repo !== undefined && args.repo !== "") {
      const parsed = normalizeGithubRepo(args.repo);
      if (!parsed) return { ok: false, error: GITHUB_REPO_ERROR };
      repo = parsed;
    }
    let xHandle: string | undefined;
    if (args.xHandle?.trim()) {
      const handle = normalizeHandle(args.xHandle);
      if (!handle) return { ok: false, error: "Invalid X handle." };
      xHandle = handle;
    }

    const catalog = await ctx.db.query("catalogEntries").collect();
    const urls = submissionUrls({ normalizedUrl, repo });
    const existing = catalog.find((entry) => matchesCatalog(entry, urls));
    if (existing) {
      return { ok: true, duplicate: true, slug: existing.slug, name: existing.name, published: true };
    }
    const prior = await findPriorSubmissions(ctx, urls);
    const xMention = prior.find((row) => row.source === "x-mention");
    if (xMention) {
      return { ok: false, error: "This X mention already exists as a submission. Use review:approve to publish a pending one." };
    }
    const pending = prior.find((row) => row.status === "pending");
    if (pending) {
      if (repo) {
        const conflict = prior.some((row) => row.status !== "rejected" && row._id !== pending._id);
        if (conflict || (pending.repo && pending.repo !== repo)) {
          return { ok: false, error: "These links match different projects or a different GitHub repo. Review the pending submission first." };
        }
      }
      const attachedRepo = pending.repo ?? repo;
      if (!pending.publishOnDraft || attachedRepo !== pending.repo) {
        await ctx.db.patch("submissions", pending._id, { publishOnDraft: true, origin: "direct", repo: attachedRepo });
      }
      if (pending.draftStatus !== "queued") {
        const published = await publishSubmission(ctx, { ...pending, repo: attachedRepo, publishOnDraft: true, origin: "direct" }, {});
        return { submissionId: pending._id, ...published };
      }
      return { ok: true, submissionId: pending._id, status: "pending", draftStatus: pending.draftStatus };
    }
    const approved = prior.find((row) => row.status === "approved");
    if (approved) {
      return { ok: true, duplicate: true, submissionId: approved._id, slug: approved.catalogSlug ?? null, published: false };
    }

    const submissionId = await ctx.db.insert("submissions", {
      url: rawUrl,
      normalizedUrl,
      repo,
      note: args.note ? plainText(args.note, 280) : undefined,
      xHandle,
      status: "pending",
      origin: "direct",
      publishOnDraft: true,
      createdAt: Date.now(),
      draftStatus: "queued",
    });
    await ctx.scheduler.runAfter(0, internal.draft.draftSubmission, { submissionId });
    return { ok: true, submissionId, status: "pending", draftStatus: "queued" };
  },
});

export const editEntry = internalMutation({
  args: {
    slug: v.string(),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    category: v.optional(v.string()),
    kind: v.optional(v.union(v.literal("Demo"), v.literal("Resource"))),
    source: v.optional(v.union(v.literal("Official"), v.literal("Community"))),
    isNew: v.optional(v.boolean()),
    submittedBy: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const entry = await ctx.db.query("catalogEntries").withIndex("by_slug", (q) => q.eq("slug", args.slug)).unique();
    if (!entry) return { ok: false, error: "Entry not found." };
    const patch: Record<string, unknown> = {};
    if (args.name !== undefined) patch.name = plainText(args.name, 80);
    if (args.description !== undefined) patch.description = plainText(args.description, 240);
    if (args.kind !== undefined) patch.kind = args.kind;
    if (args.source !== undefined) patch.source = args.source;
    if (args.isNew !== undefined) patch.isNew = args.isNew;
    if (args.submittedBy !== undefined) {
      const handle = normalizeHandle(args.submittedBy);
      if (handle === null) return { ok: false, error: "Invalid X handle." };
      patch.submittedBy = handle || undefined;
    }
    if (args.category !== undefined) {
      const category = resolveCategory(args.category);
      if (!category) return { ok: false, error: "Unknown category." };
      patch.category = category.label;
      patch.categoryId = category.id;
    }
    if (Object.keys(patch).length) await ctx.db.patch(entry._id, patch);
    const updated = await ctx.db.get(entry._id);
    return { ok: true, slug: entry.slug, name: updated?.name, categoryId: updated?.categoryId, description: updated?.description };
  },
});

export const setFeatured = internalMutation({
  args: { slug: v.string(), featured: v.boolean() },
  returns: v.object({ slug: v.string(), featured: v.boolean() }),
  handler: async (ctx, args) => {
    const entry = await ctx.db.query("catalogEntries").withIndex("by_slug", (q) => q.eq("slug", args.slug)).unique();
    if (!entry) throw new ConvexError("Catalog entry not found for slug: " + args.slug);
    await ctx.db.patch(entry._id, args.featured
      ? { featured: true, featuredAt: Date.now() }
      : { featured: undefined, featuredAt: undefined });
    return { slug: entry.slug, featured: args.featured };
  },
});

export const removeEntry = internalMutation({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const entry = await ctx.db.query("catalogEntries").withIndex("by_slug", (q) => q.eq("slug", args.slug)).unique();
    if (!entry) return { ok: true, alreadyRemoved: true, slug: args.slug };
    await ctx.db.delete(entry._id);
    const total = (await ctx.db.query("catalogEntries").collect()).length;
    return { ok: true, alreadyRemoved: false, slug: args.slug, name: entry.name, total };
  },
});

void categoryLabel;

export { queueFromX } from "./xIntake";

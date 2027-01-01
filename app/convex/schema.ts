import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const linkValidator = v.object({ href: v.string(), label: v.string() });

export const categoryIdValidator = v.union(
  v.literal("apps"),
  v.literal("web"),
  v.literal("devtools"),
  v.literal("ui"),
  v.literal("games"),
  v.literal("ai"),
  v.literal("libraries"),
  v.literal("docs"),
  v.literal("directories"),
);

export const submissionSourceValidator = v.union(
  v.literal("form"),
  v.literal("x-mention"),
  v.literal("manual"),
);

export default defineSchema({
  tasks: defineTable({
    text: v.string(),
    isCompleted: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_createdAt", ["createdAt"])
    .index("by_completed", ["isCompleted"]),

  // Published catalog. Seeded from app/src/catalog.ts; approved submissions are added here.
  catalogEntries: defineTable({
    slug: v.string(),
    order: v.number(),
    name: v.string(),
    kind: v.union(v.literal("Demo"), v.literal("Resource")),
    category: v.string(),
    categoryId: categoryIdValidator,
    repo: v.optional(linkValidator),
    demo: v.optional(linkValidator),
    description: v.string(),
    source: v.union(v.literal("Official"), v.literal("Community")),
    isNew: v.boolean(),
    addedAt: v.number(),
    submittedBy: v.optional(v.string()),
    normalizedUrls: v.array(v.string()),
    origin: v.union(v.literal("seed"), v.literal("submission"), v.literal("direct")),
    submissionId: v.optional(v.id("submissions")),
    stars: v.optional(v.number()),
    starsFetchedAt: v.optional(v.number()),
    featured: v.optional(v.boolean()),
    featuredAt: v.optional(v.number()),
  })
    .index("by_slug", ["slug"])
    .index("by_order", ["order"]),

  submissions: defineTable({
    url: v.string(),
    normalizedUrl: v.string(),
    repo: v.optional(v.string()),
    note: v.optional(v.string()),
    xHandle: v.optional(v.string()),
    status: v.union(v.literal("pending"), v.literal("approved"), v.literal("rejected")),
    origin: v.union(v.literal("public"), v.literal("direct")),
    source: v.optional(submissionSourceValidator),
    postUrl: v.optional(v.string()),
    postId: v.optional(v.string()),
    text: v.optional(v.string()),
    publishOnDraft: v.boolean(),
    createdAt: v.number(),
    reviewedAt: v.optional(v.number()),
    rejectReason: v.optional(v.string()),
    draftStatus: v.union(
      v.literal("queued"),
      v.literal("ready"),
      v.literal("error"),
    ),
    draftName: v.optional(v.string()),
    draftAuthor: v.optional(v.string()),
    draftDescription: v.optional(v.string()),
    draftCategoryId: v.optional(categoryIdValidator),
    draftErrors: v.optional(v.array(v.string())),
    fetchedTitle: v.optional(v.string()),
    fetchedDescription: v.optional(v.string()),
    catalogSlug: v.optional(v.string()),
    clientKey: v.optional(v.string()),
  })
    .index("by_status", ["status", "createdAt"])
    .index("by_normalizedUrl", ["normalizedUrl"])
    .index("by_repo", ["repo"])
    .index("by_createdAt", ["createdAt"])
    .index("by_postId", ["postId"]),

  // X posts shown on the homepage. Each set is replaced as a whole by xPosts:replaceSet.
  xPosts: defineTable({
    set: v.union(v.literal("popular"), v.literal("recent")),
    rank: v.number(),
    postId: v.string(),
    url: v.string(),
    text: v.string(),
    authorName: v.string(),
    authorHandle: v.string(),
    avatarUrl: v.optional(v.string()),
    createdAt: v.number(),
    likeCount: v.optional(v.number()),
    repostCount: v.optional(v.number()),
    replyCount: v.optional(v.number()),
    viewCount: v.optional(v.number()),
    fetchedAt: v.number(),
  }).index("by_set_rank", ["set", "rank"]),

  submissionCapMigrations: defineTable({
    name: v.string(),
    appliedAt: v.number(),
    credited: v.number(),
  }).index("by_name", ["name"]),

  formTokens: defineTable({
    token: v.string(),
    issuedAt: v.number(),
    used: v.boolean(),
  }).index("by_token", ["token"]),
});

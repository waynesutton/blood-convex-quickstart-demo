import { v } from "convex/values";
import { internalMutation, query } from "./_generated/server";

const setValidator = v.union(v.literal("popular"), v.literal("recent"));

const postInput = v.object({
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
});

const postView = v.object({
  set: setValidator,
  rank: v.number(),
  postId: v.string(),
  url: v.string(),
  text: v.string(),
  authorName: v.string(),
  authorHandle: v.string(),
  avatarUrl: v.union(v.string(), v.null()),
  createdAt: v.number(),
  likeCount: v.union(v.number(), v.null()),
  repostCount: v.union(v.number(), v.null()),
  replyCount: v.union(v.number(), v.null()),
  viewCount: v.union(v.number(), v.null()),
});

function decodeEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

/** Replaces every post in one set. Rank follows the array order, starting at 1. */
export const replaceSet = internalMutation({
  args: {
    set: setValidator,
    posts: v.array(postInput),
    fetchedAt: v.optional(v.number()),
  },
  returns: v.object({ set: setValidator, removed: v.number(), inserted: v.number() }),
  handler: async (ctx, args) => {
    if (args.posts.length > 5) throw new Error("A set can have at most 5 posts.");
    const ids = new Set<string>();
    for (const post of args.posts) {
      if (!/^\d{1,25}$/.test(post.postId)) throw new Error(`Invalid post id: ${post.postId}`);
      if (ids.has(post.postId)) throw new Error(`Duplicate post id: ${post.postId}`);
      ids.add(post.postId);
      const url = new URL(post.url);
      if (url.protocol !== "https:" || !["x.com", "twitter.com", "www.x.com"].includes(url.hostname)) {
        throw new Error(`Post URL must be an https x.com link: ${post.url}`);
      }
      if (!post.text.trim()) throw new Error(`Post ${post.postId} has no text.`);
      if (!post.authorHandle.trim() || !post.authorName.trim()) {
        throw new Error(`Post ${post.postId} is missing the author.`);
      }
    }

    const existing = await ctx.db
      .query("xPosts")
      .withIndex("by_set_rank", (q) => q.eq("set", args.set))
      .collect();
    await Promise.all(existing.map((row) => ctx.db.delete("xPosts", row._id)));

    const fetchedAt = args.fetchedAt ?? Date.now();
    await Promise.all(
      args.posts.map((post, index) =>
        ctx.db.insert("xPosts", {
          set: args.set,
          rank: index + 1,
          postId: post.postId,
          url: `https://x.com/${post.authorHandle.replace(/^@/, "")}/status/${post.postId}`,
          text: decodeEntities(post.text).trim(),
          authorName: decodeEntities(post.authorName).trim(),
          authorHandle: post.authorHandle.replace(/^@/, "").trim(),
          avatarUrl: post.avatarUrl,
          createdAt: post.createdAt,
          likeCount: post.likeCount,
          repostCount: post.repostCount,
          replyCount: post.replyCount,
          viewCount: post.viewCount,
          fetchedAt,
        }),
      ),
    );
    return { set: args.set, removed: existing.length, inserted: args.posts.length };
  },
});

export const list = query({
  args: {},
  returns: v.object({ popular: v.array(postView), recent: v.array(postView) }),
  handler: async (ctx) => {
    const [popular, recent] = await Promise.all([
      ctx.db.query("xPosts").withIndex("by_set_rank", (q) => q.eq("set", "popular")).collect(),
      ctx.db.query("xPosts").withIndex("by_set_rank", (q) => q.eq("set", "recent")).collect(),
    ]);
    const view = (row: (typeof popular)[number]) => ({
      set: row.set,
      rank: row.rank,
      postId: row.postId,
      url: row.url,
      text: row.text,
      authorName: row.authorName,
      authorHandle: row.authorHandle,
      avatarUrl: row.avatarUrl ?? null,
      createdAt: row.createdAt,
      likeCount: row.likeCount ?? null,
      repostCount: row.repostCount ?? null,
      replyCount: row.replyCount ?? null,
      viewCount: row.viewCount ?? null,
    });
    return {
      popular: popular.sort((a, b) => a.rank - b.rank).map(view),
      recent: recent.sort((a, b) => a.rank - b.rank).map(view),
    };
  },
});

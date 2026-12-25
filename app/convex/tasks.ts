import { v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";

export const list = query({
  args: {
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const requested = args.limit ?? 50;
    const cap = Math.min(Math.max(Number.isFinite(requested) ? requested : 50, 1), 100);
    return await ctx.db
      .query("tasks")
      .withIndex("by_createdAt")
      .order("desc")
      .take(cap);
  },
});

export const stats = query({
  args: {},
  handler: async (ctx) => {
    const all = await ctx.db.query("tasks").collect();
    let completed = 0;
    for (const t of all) {
      if (t.isCompleted) completed += 1;
    }
    return {
      total: all.length,
      open: all.length - completed,
      completed,
    };
  },
});

export const add = mutation({
  args: {
    text: v.string(),
  },
  handler: async (ctx, args) => {
    const text = args.text.trim();
    if (text.length === 0) {
      throw new Error("Task text cannot be empty");
    }
    if (text.length > 280) {
      throw new Error("Task text must be 280 characters or fewer");
    }
    const id = await ctx.db.insert("tasks", {
      text,
      isCompleted: false,
      createdAt: Date.now(),
    });
    return { id };
  },
});

export const toggle = mutation({
  args: {
    id: v.id("tasks"),
  },
  handler: async (ctx, args) => {
    const task = await ctx.db.get(args.id);
    if (!task) {
      throw new Error("Task not found");
    }
    await ctx.db.patch(args.id, { isCompleted: !task.isCompleted });
    return { id: args.id, isCompleted: !task.isCompleted };
  },
});

export const remove = mutation({
  args: {
    id: v.id("tasks"),
  },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.id);
    return { deleted: true };
  },
});

export const clearBench = mutation({
  args: {
    prefix: v.string(),
  },
  handler: async (ctx, args) => {
    const prefix = args.prefix.trim();
    if (prefix.length === 0 || !prefix.startsWith("bench-")) {
      throw new Error('Benchmark cleanup prefix must start with "bench-"');
    }
    const all = await ctx.db.query("tasks").collect();
    const toDelete = all.filter((t) => t.text.startsWith(prefix));
    await Promise.all(toDelete.map((t) => ctx.db.delete(t._id)));
    return { deleted: toDelete.length };
  },
});

// Hourly cleanup run by convex/crons.ts at :00 UTC. Internal only.
export const clearAll = internalMutation({
  args: {},
  handler: async (ctx) => {
    const tasks = await ctx.db.query("tasks").collect();
    await Promise.all(tasks.map((t) => ctx.db.delete(t._id)));
    return { deleted: tasks.length };
  },
});

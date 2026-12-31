import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { newId, requireText } from "./lib/common";

/** itemCategories — kategori barang (consumable); code unik. */

export const list = query({
  args: {},
  handler: async (ctx) => ctx.db.query("itemCategories").collect(),
});

export const get = query({
  args: { id: v.string() },
  handler: async (ctx, args) =>
    ctx.db
      .query("itemCategories")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique(),
});

async function assertCodeFree(
  ctx: MutationCtx | QueryCtx,
  code: string,
  excludeId?: string
) {
  const clashes = await ctx.db
    .query("itemCategories")
    .withIndex("by_code", (q) => q.eq("code", code))
    .collect();
  if (clashes.some((row) => row.id !== excludeId)) {
    throw new ConvexError(`Code kategori barang ${code} sudah dipakai`);
  }
}

export const create = mutation({
  args: {
    id: v.optional(v.string()),
    code: v.string(),
    name: v.string(),
  },
  handler: async (ctx, args) => {
    const code = requireText(args.code, "Code kategori");
    const name = requireText(args.name, "Nama kategori");
    const id = args.id ?? newId("icat");
    const dupId = await ctx.db
      .query("itemCategories")
      .withIndex("by_appId", (q) => q.eq("id", id))
      .unique();
    if (dupId) throw new ConvexError(`ID ${id} sudah dipakai`);
    await assertCodeFree(ctx, code);
    const doc: Omit<Doc<"itemCategories">, "_id" | "_creationTime"> = { id, code, name };
    await ctx.db.insert("itemCategories", doc);
    return id;
  },
});

export const update = mutation({
  args: {
    id: v.string(),
    code: v.optional(v.string()),
    name: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("itemCategories")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Kategori barang ${args.id} tidak ditemukan`);
    const patch: Partial<Omit<Doc<"itemCategories">, "_id" | "_creationTime">> = {};
    if (args.code !== undefined) {
      const code = requireText(args.code, "Code kategori");
      if (code !== existing.code) await assertCodeFree(ctx, code, args.id);
      patch.code = code;
    }
    if (args.name !== undefined) patch.name = requireText(args.name, "Nama kategori");
    await ctx.db.patch("itemCategories", existing._id, patch);
    return args.id;
  },
});

export const remove = mutation({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("itemCategories")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Kategori barang ${args.id} tidak ditemukan`);
    await ctx.db.delete("itemCategories", existing._id);
    return args.id;
  },
});

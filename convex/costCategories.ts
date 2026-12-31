import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { costCategoryGroup } from "./schema";
import { newId, requireText } from "./lib/common";

/** costCategories — kategori biaya per budget line; code unik. */

export const list = query({
  args: { group: v.optional(costCategoryGroup) },
  handler: async (ctx, args) => {
    if (args.group) {
      return ctx.db
        .query("costCategories")
        .withIndex("by_group", (q) => q.eq("group", args.group!))
        .collect();
    }
    return ctx.db.query("costCategories").collect();
  },
});

export const get = query({
  args: { id: v.string() },
  handler: async (ctx, args) =>
    ctx.db
      .query("costCategories")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique(),
});

async function assertCodeFree(
  ctx: MutationCtx | QueryCtx,
  code: string,
  excludeId?: string
) {
  const clashes = await ctx.db
    .query("costCategories")
    .withIndex("by_code", (q) => q.eq("code", code))
    .collect();
  if (clashes.some((row) => row.id !== excludeId)) {
    throw new ConvexError(`Code kategori ${code} sudah dipakai`);
  }
}

export const create = mutation({
  args: {
    id: v.optional(v.string()),
    code: v.string(),
    name: v.string(),
    group: costCategoryGroup,
  },
  handler: async (ctx, args) => {
    const code = requireText(args.code, "Code kategori");
    const name = requireText(args.name, "Nama kategori");
    const id = args.id ?? newId("cc");
    const dupId = await ctx.db
      .query("costCategories")
      .withIndex("by_appId", (q) => q.eq("id", id))
      .unique();
    if (dupId) throw new ConvexError(`ID ${id} sudah dipakai`);
    await assertCodeFree(ctx, code);
    const doc: Omit<Doc<"costCategories">, "_id" | "_creationTime"> = {
      id,
      code,
      name,
      group: args.group,
    };
    await ctx.db.insert("costCategories", doc);
    return id;
  },
});

export const update = mutation({
  args: {
    id: v.string(),
    code: v.optional(v.string()),
    name: v.optional(v.string()),
    group: v.optional(costCategoryGroup),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("costCategories")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Kategori ${args.id} tidak ditemukan`);
    const patch: Partial<Omit<Doc<"costCategories">, "_id" | "_creationTime">> = {};
    if (args.code !== undefined) {
      const code = requireText(args.code, "Code kategori");
      if (code !== existing.code) await assertCodeFree(ctx, code, args.id);
      patch.code = code;
    }
    if (args.name !== undefined) patch.name = requireText(args.name, "Nama kategori");
    if (args.group !== undefined) patch.group = args.group;
    await ctx.db.patch("costCategories", existing._id, patch);
    return args.id;
  },
});

export const remove = mutation({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("costCategories")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Kategori ${args.id} tidak ditemukan`);
    // Referensi ke costCategories bersifat embedded (events.budgetLines[].categoryId)
    // — tidak ada index, jadi scan seluruh events (QA-062).
    const events = await ctx.db.query("events").collect();
    const usedBy = events.filter((event) =>
      event.budgetLines.some((line) => line.categoryId === args.id)
    );
    if (usedBy.length > 0) {
      throw new ConvexError(
        `Kategori masih dipakai ${usedBy.length} budget line event — tidak bisa dihapus`
      );
    }
    await ctx.db.delete("costCategories", existing._id);
    return args.id;
  },
});

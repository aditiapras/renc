import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { locationType } from "./schema";
import { newId, requireText } from "./lib/common";

/** locations — gudang (warehouse) atau lokasi event; code unik. */

export const list = query({
  args: { type: v.optional(locationType) },
  handler: async (ctx, args) => {
    const rows = await ctx.db.query("locations").collect();
    return args.type ? rows.filter((row) => row.type === args.type) : rows;
  },
});

export const get = query({
  args: { id: v.string() },
  handler: async (ctx, args) =>
    ctx.db
      .query("locations")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique(),
});

async function assertCodeFree(
  ctx: MutationCtx | QueryCtx,
  code: string,
  excludeId?: string
) {
  const clashes = await ctx.db
    .query("locations")
    .withIndex("by_code", (q) => q.eq("code", code))
    .collect();
  if (clashes.some((row) => row.id !== excludeId)) {
    throw new ConvexError(`Code lokasi ${code} sudah dipakai`);
  }
}

export const create = mutation({
  args: {
    id: v.optional(v.string()),
    code: v.string(),
    name: v.string(),
    type: locationType,
  },
  handler: async (ctx, args) => {
    const code = requireText(args.code, "Code lokasi");
    const name = requireText(args.name, "Nama lokasi");
    const id = args.id ?? newId("loc");
    const dupId = await ctx.db
      .query("locations")
      .withIndex("by_appId", (q) => q.eq("id", id))
      .unique();
    if (dupId) throw new ConvexError(`ID ${id} sudah dipakai`);
    await assertCodeFree(ctx, code);
    const doc: Omit<Doc<"locations">, "_id" | "_creationTime"> = {
      id,
      code,
      name,
      type: args.type,
    };
    await ctx.db.insert("locations", doc);
    return id;
  },
});

export const update = mutation({
  args: {
    id: v.string(),
    code: v.optional(v.string()),
    name: v.optional(v.string()),
    type: v.optional(locationType),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("locations")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Lokasi ${args.id} tidak ditemukan`);
    const patch: Partial<Omit<Doc<"locations">, "_id" | "_creationTime">> = {};
    if (args.code !== undefined) {
      const code = requireText(args.code, "Code lokasi");
      if (code !== existing.code) await assertCodeFree(ctx, code, args.id);
      patch.code = code;
    }
    if (args.name !== undefined) patch.name = requireText(args.name, "Nama lokasi");
    if (args.type !== undefined) patch.type = args.type;
    await ctx.db.patch("locations", existing._id, patch);
    return args.id;
  },
});

export const remove = mutation({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("locations")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Lokasi ${args.id} tidak ditemukan`);
    const assets = await ctx.db
      .query("assets")
      .withIndex("by_locationId", (q) => q.eq("locationId", args.id))
      .collect();
    if (assets.length > 0) {
      throw new ConvexError(`Lokasi masih dipakai ${assets.length} aset`);
    }
    await ctx.db.delete("locations", existing._id);
    return args.id;
  },
});

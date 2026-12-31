import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { newId, requireText } from "./lib/common";

/** units — satuan & konversi; baseUnitId opsional menunjuk unit induk. */

export const list = query({
  args: {},
  handler: async (ctx) => ctx.db.query("units").collect(),
});

export const get = query({
  args: { id: v.string() },
  handler: async (ctx, args) =>
    ctx.db
      .query("units")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique(),
});

async function assertCodeFree(
  ctx: MutationCtx | QueryCtx,
  code: string,
  excludeId?: string
) {
  const clashes = await ctx.db
    .query("units")
    .withIndex("by_code", (q) => q.eq("code", code))
    .collect();
  if (clashes.some((row) => row.id !== excludeId)) {
    throw new ConvexError(`Code satuan ${code} sudah dipakai`);
  }
}

async function assertBaseUnit(
  ctx: MutationCtx | QueryCtx,
  baseUnitId: string | undefined,
  selfId?: string
) {
  if (baseUnitId === undefined) return;
  if (baseUnitId === selfId) {
    throw new ConvexError("Unit tidak boleh menjadi induk dirinya sendiri");
  }
  const base = await ctx.db
    .query("units")
    .withIndex("by_appId", (q) => q.eq("id", baseUnitId))
    .unique();
  if (!base) throw new ConvexError(`Unit induk ${baseUnitId} tidak ditemukan`);
}

function assertConversion(factor: number | undefined) {
  if (factor !== undefined && (!Number.isFinite(factor) || factor <= 0)) {
    throw new ConvexError("Conversion factor harus lebih dari 0");
  }
}

export const create = mutation({
  args: {
    id: v.optional(v.string()),
    code: v.string(),
    name: v.string(),
    baseUnitId: v.optional(v.string()),
    conversionFactor: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const code = requireText(args.code, "Code satuan");
    const name = requireText(args.name, "Nama satuan");
    assertConversion(args.conversionFactor);
    const id = args.id ?? newId("unit");
    const dupId = await ctx.db
      .query("units")
      .withIndex("by_appId", (q) => q.eq("id", id))
      .unique();
    if (dupId) throw new ConvexError(`ID ${id} sudah dipakai`);
    await assertCodeFree(ctx, code);
    await assertBaseUnit(ctx, args.baseUnitId, id);
    const doc: Omit<Doc<"units">, "_id" | "_creationTime"> = {
      id,
      code,
      name,
      ...(args.baseUnitId !== undefined ? { baseUnitId: args.baseUnitId } : {}),
      ...(args.conversionFactor !== undefined
        ? { conversionFactor: args.conversionFactor }
        : {}),
    };
    await ctx.db.insert("units", doc);
    return id;
  },
});

export const update = mutation({
  args: {
    id: v.string(),
    code: v.optional(v.string()),
    name: v.optional(v.string()),
    baseUnitId: v.optional(v.string()),
    conversionFactor: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("units")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Satuan ${args.id} tidak ditemukan`);
    assertConversion(args.conversionFactor);
    await assertBaseUnit(ctx, args.baseUnitId, args.id);
    const patch: Partial<Omit<Doc<"units">, "_id" | "_creationTime">> = {};
    if (args.code !== undefined) {
      const code = requireText(args.code, "Code satuan");
      if (code !== existing.code) await assertCodeFree(ctx, code, args.id);
      patch.code = code;
    }
    if (args.name !== undefined) patch.name = requireText(args.name, "Nama satuan");
    if (args.baseUnitId !== undefined) patch.baseUnitId = args.baseUnitId;
    if (args.conversionFactor !== undefined) patch.conversionFactor = args.conversionFactor;
    await ctx.db.patch("units", existing._id, patch);
    return args.id;
  },
});

export const remove = mutation({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("units")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Satuan ${args.id} tidak ditemukan`);
    // units adalah tabel master kecil — collect aman untuk cek referensi
    // baseUnitId (tidak punya index sendiri).
    const dependents = (await ctx.db.query("units").collect()).filter(
      (row) => row.baseUnitId === args.id
    );
    if (dependents.length > 0) {
      throw new ConvexError(`Satuan masih dipakai ${dependents.length} unit lain sebagai induk`);
    }
    await ctx.db.delete("units", existing._id);
    return args.id;
  },
});

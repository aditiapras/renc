import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { assetClass, assetCondition, assetTracking } from "./schema";
import { newId, requireDate, requireText, round2 } from "./lib/common";

/** assets — bookValue & monthlyDepreciation dihitung server (docs §4). */

export const list = query({
  args: {
    class: v.optional(assetClass),
    category: v.optional(v.string()),
    locationId: v.optional(v.string()),
    condition: v.optional(assetCondition),
  },
  handler: async (ctx, args) => {
    if (args.locationId) {
      return ctx.db
        .query("assets")
        .withIndex("by_locationId", (q) => q.eq("locationId", args.locationId!))
        .collect();
    }
    if (args.class) {
      return ctx.db
        .query("assets")
        .withIndex("by_class", (q) => q.eq("class", args.class!))
        .collect();
    }
    if (args.category) {
      return ctx.db
        .query("assets")
        .withIndex("by_category", (q) => q.eq("category", args.category!))
        .collect();
    }
    return ctx.db.query("assets").collect();
  },
});

export const get = query({
  args: { id: v.string() },
  handler: async (ctx, args) =>
    ctx.db
      .query("assets")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique(),
});

/** Parity normalizeAssetForBooks: monthlyDepreciation & bookValue selalu diturunkan. */
function deriveAssetFields(
  acquisitionCost: number,
  residualValue: number,
  usefulLifeMonths: number,
  accumulatedDepreciation: number
) {
  const life = usefulLifeMonths || 0;
  const monthlyDepreciation =
    life > 0
      ? round2(Math.max(0, acquisitionCost - residualValue) / life)
      : 0;
  const bookValue = acquisitionCost - accumulatedDepreciation;
  return { monthlyDepreciation, bookValue };
}

/** BETA-030: kode aset unik case-insensitive, kecuali record sendiri saat edit. */
async function assertCodeFree(
  ctx: { db: MutationCtx["db"] },
  code: string,
  excludeId?: string
) {
  const clashes = await ctx.db.query("assets").collect();
  if (
    clashes.some(
      (row) =>
        row.id !== excludeId &&
        row.code.trim().toLowerCase() === code.trim().toLowerCase()
    )
  ) {
    throw new ConvexError(`Kode aset ${code} sudah dipakai`);
  }
}

async function assertLocationExists(ctx: { db: MutationCtx["db"] }, locationId: string) {
  if (!locationId) return;
  const location = await ctx.db
    .query("locations")
    .withIndex("by_appId", (q) => q.eq("id", locationId))
    .unique();
  if (!location) throw new ConvexError(`Lokasi ${locationId} tidak ditemukan`);
}

const input = {
  id: v.optional(v.string()),
  code: v.string(),
  name: v.string(),
  class: assetClass,
  tracking: assetTracking,
  category: v.optional(v.string()),
  acquisitionDate: v.optional(v.string()),
  acquisitionCost: v.optional(v.number()),
  residualValue: v.optional(v.number()),
  usefulLifeMonths: v.optional(v.number()),
  locationId: v.optional(v.string()),
  condition: v.optional(assetCondition),
  quantity: v.optional(v.number()),
  unit: v.optional(v.string()),
  lot: v.optional(v.string()),
  serialUnits: v.optional(
    v.array(
      v.object({
        serial: v.string(),
        condition: assetCondition,
        locationId: v.string(),
      })
    )
  ),
  durasiPakai: v.optional(v.number()),
  unitPrice: v.optional(v.number()),
};

export const create = mutation({
  args: input,
  handler: async (ctx, args) => {
    const code = requireText(args.code, "Kode aset");
    const name = requireText(args.name, "Nama aset");
    const id = args.id ?? newId("ast");
    const dupId = await ctx.db
      .query("assets")
      .withIndex("by_appId", (q) => q.eq("id", id))
      .unique();
    if (dupId) throw new ConvexError(`ID ${id} sudah dipakai`);
    await assertCodeFree(ctx, code);
    const acquisitionCost = round2(args.acquisitionCost ?? 0);
    const residualValue = round2(args.residualValue ?? 0);
    const usefulLifeMonths = args.usefulLifeMonths ?? 0;
    if (acquisitionCost < 0 || residualValue < 0 || usefulLifeMonths < 0) {
      throw new ConvexError("Nilai aset tidak boleh negatif");
    }
    const quantity = args.quantity ?? 0;
    if (quantity < 0) throw new ConvexError("Qty tidak boleh negatif");
    const locationId = args.locationId ?? "";
    await assertLocationExists(ctx, locationId);
    const { monthlyDepreciation, bookValue } = deriveAssetFields(
      acquisitionCost,
      residualValue,
      usefulLifeMonths,
      0
    );
    const doc: Omit<Doc<"assets">, "_id" | "_creationTime"> = {
      id,
      code,
      name,
      class: args.class,
      tracking: args.tracking,
      category: args.category ?? "",
      acquisitionDate: args.acquisitionDate
        ? requireDate(args.acquisitionDate, "Tanggal perolehan")
        : "",
      acquisitionCost,
      residualValue,
      usefulLifeMonths,
      bookValue,
      accumulatedDepreciation: 0,
      monthlyDepreciation,
      locationId,
      condition: args.condition ?? "available",
      quantity,
      unit: args.unit ?? "",
      lot: args.lot || undefined,
      serialUnits: args.serialUnits,
      durasiPakai: args.durasiPakai,
      unitPrice: args.unitPrice !== undefined ? round2(args.unitPrice) : undefined,
    };
    await ctx.db.insert("assets", doc);
    return id;
  },
});

export const update = mutation({
  args: {
    id: v.string(),
    code: v.optional(v.string()),
    name: v.optional(v.string()),
    class: v.optional(assetClass),
    tracking: v.optional(assetTracking),
    category: v.optional(v.string()),
    acquisitionDate: v.optional(v.string()),
    acquisitionCost: v.optional(v.number()),
    residualValue: v.optional(v.number()),
    usefulLifeMonths: v.optional(v.number()),
    locationId: v.optional(v.string()),
    condition: v.optional(assetCondition),
    quantity: v.optional(v.number()),
    unit: v.optional(v.string()),
    lot: v.optional(v.string()),
    serialUnits: v.optional(
      v.array(
        v.object({
          serial: v.string(),
          condition: assetCondition,
          locationId: v.string(),
        })
      )
    ),
    durasiPakai: v.optional(v.number()),
    unitPrice: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("assets")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Aset ${args.id} tidak ditemukan`);
    const patch: Partial<Omit<Doc<"assets">, "_id" | "_creationTime">> = {};
    if (args.code !== undefined) {
      const code = requireText(args.code, "Kode aset");
      if (code.toLowerCase() !== existing.code.toLowerCase()) {
        await assertCodeFree(ctx, code, args.id);
      }
      patch.code = code;
    }
    if (args.name !== undefined) patch.name = requireText(args.name, "Nama aset");
    if (args.class !== undefined) patch.class = args.class;
    if (args.tracking !== undefined) patch.tracking = args.tracking;
    if (args.category !== undefined) patch.category = args.category;
    if (args.acquisitionDate !== undefined) {
      patch.acquisitionDate = args.acquisitionDate
        ? requireDate(args.acquisitionDate, "Tanggal perolehan")
        : "";
    }
    if (args.acquisitionCost !== undefined) {
      if (args.acquisitionCost < 0) throw new ConvexError("Nilai perolehan tidak boleh negatif");
      patch.acquisitionCost = round2(args.acquisitionCost);
    }
    if (args.residualValue !== undefined) {
      if (args.residualValue < 0) throw new ConvexError("Nilai residu tidak boleh negatif");
      patch.residualValue = round2(args.residualValue);
    }
    if (args.usefulLifeMonths !== undefined) {
      if (args.usefulLifeMonths < 0) throw new ConvexError("Umur ekonomis tidak boleh negatif");
      patch.usefulLifeMonths = args.usefulLifeMonths;
    }
    if (args.locationId !== undefined) {
      await assertLocationExists(ctx, args.locationId);
      patch.locationId = args.locationId;
    }
    if (args.condition !== undefined) patch.condition = args.condition;
    if (args.quantity !== undefined) {
      if (args.quantity < 0) throw new ConvexError("Qty tidak boleh negatif");
      patch.quantity = args.quantity;
    }
    if (args.unit !== undefined) patch.unit = args.unit;
    if (args.lot !== undefined) patch.lot = args.lot || undefined;
    if (args.serialUnits !== undefined) patch.serialUnits = args.serialUnits;
    if (args.durasiPakai !== undefined) patch.durasiPakai = args.durasiPakai;
    if (args.unitPrice !== undefined) patch.unitPrice = round2(args.unitPrice);
    // Field turunan selalu dihitung ulang dari nilai akhir.
    const merged = { ...existing, ...patch };
    const derived = deriveAssetFields(
      merged.acquisitionCost,
      merged.residualValue,
      merged.usefulLifeMonths,
      merged.accumulatedDepreciation
    );
    patch.monthlyDepreciation = derived.monthlyDepreciation;
    patch.bookValue = derived.bookValue;
    await ctx.db.patch("assets", existing._id, patch);
    return args.id;
  },
});

export const remove = mutation({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("assets")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Aset ${args.id} tidak ditemukan`);
    const blockers: string[] = [];
    const usages = await ctx.db
      .query("assetUsages")
      .withIndex("by_assetId", (q) => q.eq("assetId", args.id))
      .collect();
    if (usages.length > 0) blockers.push(`assetUsages (${usages.length})`);
    const maintenance = await ctx.db
      .query("maintenanceJobs")
      .withIndex("by_assetId", (q) => q.eq("assetId", args.id))
      .collect();
    if (maintenance.length > 0) blockers.push(`maintenanceJobs (${maintenance.length})`);
    const target = await ctx.db
      .query("recoveryTargets")
      .withIndex("by_assetId", (q) => q.eq("assetId", args.id))
      .unique();
    if (target) blockers.push("recoveryTargets");
    const depreciation = await ctx.db
      .query("depreciationEntries")
      .withIndex("by_asset_period", (q) => q.eq("assetId", args.id))
      .collect();
    if (depreciation.length > 0) blockers.push(`depreciationEntries (${depreciation.length})`);
    if (blockers.length > 0) {
      throw new ConvexError(`Aset masih dirujuk oleh: ${blockers.join(", ")}`);
    }
    await ctx.db.delete("assets", existing._id);
    return args.id;
  },
});

import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { newId, round2 } from "./lib/common";
import { isClosedPeriod, requirePeriod } from "./lib/finance";
import { paginationOptsValidator } from "convex/server";

/**
 * depreciationEntries — entri penyusutan per aset per periode.
 * pembuatan massal lewat runDepreciation (parity DepreciationDialog);
 * entries tidak punya create/update manual — koreksi lewat run ulang
 * tidak dimungkinkan, jadi remove membalik accumulatedDepreciation aset.
 */

export const list = query({
  args: {
    assetId: v.optional(v.string()),
    period: v.optional(v.string()),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, args) => {
    if (args.assetId && args.period) {
      return ctx.db
        .query("depreciationEntries")
        .withIndex("by_asset_period", (q) =>
          q.eq("assetId", args.assetId!).eq("period", args.period!)
        )
        .paginate(args.paginationOpts);
    }
    if (args.assetId) {
      return ctx.db
        .query("depreciationEntries")
        .withIndex("by_asset_period", (q) => q.eq("assetId", args.assetId!))
        .paginate(args.paginationOpts);
    }
    if (args.period) {
      return ctx.db
        .query("depreciationEntries")
        .withIndex("by_period", (q) => q.eq("period", args.period!))
        .paginate(args.paginationOpts);
    }
    return ctx.db.query("depreciationEntries").paginate(args.paginationOpts);
  },
});

export const get = query({
  args: { id: v.string() },
  handler: async (ctx, args) =>
    ctx.db
      .query("depreciationEntries")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique(),
});

/**
 * Run Depreciation — port DepreciationDialog di forms.tsx.
 * Satu aset hanya diposting sekali per periode (idempoten, BETA-026).
 * Period tertutup ditolak.
 */
export const runDepreciation = mutation({
  args: {
    period: v.string(),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const period = requirePeriod(args.period, "Periode depresiasi");
    if (await isClosedPeriod(ctx, period)) {
      throw new ConvexError(`Periode ${period} sudah ditutup`);
    }
    const assets = await ctx.db.query("assets").collect();
    const existing = await ctx.db
      .query("depreciationEntries")
      .withIndex("by_period", (q) => q.eq("period", period))
      .collect();
    const postedAssetIds = new Set(existing.map((entry) => entry.assetId));
    // BETA-061: bookValue = acq − akumulasi penyusutan − biaya pakai aset.
    const usages = await ctx.db.query("assetUsages").collect();
    const usageCostByAsset = new Map<string, number>();
    for (const usage of usages) {
      const cost = usage.allocatedCost ?? 0;
      if (cost > 0) {
        usageCostByAsset.set(
          usage.assetId,
          round2((usageCostByAsset.get(usage.assetId) ?? 0) + cost)
        );
      }
    }
    const notes = args.notes?.trim() || undefined;
    const created: string[] = [];
    for (const asset of assets) {
      if (asset.monthlyDepreciation <= 0 || postedAssetIds.has(asset.id)) continue;
      const accumulatedDepreciation = round2(
        Math.min(
          asset.accumulatedDepreciation + asset.monthlyDepreciation,
          asset.acquisitionCost - asset.residualValue
        )
      );
      const amount = round2(accumulatedDepreciation - asset.accumulatedDepreciation);
      if (amount <= 0) continue;
      const bookValueAfter = round2(
        asset.acquisitionCost -
          accumulatedDepreciation -
          (usageCostByAsset.get(asset.id) ?? 0)
      );
      const entryId = newId("dep");
      const doc: Omit<Doc<"depreciationEntries">, "_id" | "_creationTime"> = {
        id: entryId,
        assetId: asset.id,
        period,
        amount,
        accumulatedAfter: accumulatedDepreciation,
        bookValueAfter,
        notes,
      };
      await ctx.db.insert("depreciationEntries", doc);
      await ctx.db.patch("assets", asset._id, {
        accumulatedDepreciation,
        bookValue: bookValueAfter,
      });
      created.push(entryId);
    }
    if (created.length === 0) {
      throw new ConvexError("Semua aset sudah diposting untuk periode ini");
    }
    return { period, posted: created.length, entryIds: created };
  },
});

/**
 * Hapus entri depresiasi dan balik accumulatedDepreciation/bookValue aset
 * sebesar amount entri (floor 0). Tidak mengubah monthlyDepreciation.
 */
export const remove = mutation({
  args: { id: v.string() },
  handler: async (ctx: MutationCtx, args) => {
    const existing = await ctx.db
      .query("depreciationEntries")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Entri depresiasi ${args.id} tidak ditemukan`);
    // Entri di periode Closed membeku bersama jurnalnya (QA-064).
    if (await isClosedPeriod(ctx, existing.period)) {
      throw new ConvexError(`Periode ${existing.period} sudah ditutup`);
    }
    const asset = await ctx.db
      .query("assets")
      .withIndex("by_appId", (q) => q.eq("id", existing.assetId))
      .unique();
    await ctx.db.delete("depreciationEntries", existing._id);
    if (asset) {
      const accumulatedDepreciation = round2(
        Math.max(0, asset.accumulatedDepreciation - existing.amount)
      );
      // BETA-061: bookValue juga memperhitungkan biaya pemakaian aset.
      const usages = await ctx.db
        .query("assetUsages")
        .withIndex("by_assetId", (q) => q.eq("assetId", asset.id))
        .collect();
      const usageCost = round2(
        usages.reduce((total, usage) => total + (usage.allocatedCost ?? 0), 0)
      );
      await ctx.db.patch("assets", asset._id, {
        accumulatedDepreciation,
        bookValue: round2(
          asset.acquisitionCost - accumulatedDepreciation - usageCost
        ),
      });
    }
    return args.id;
  },
});

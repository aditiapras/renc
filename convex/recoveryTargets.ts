import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import {
  ensureRecoveryTarget,
  recoveryProgress,
  syncRecoveryTarget,
} from "./lib/recovery";
import { round2 } from "./lib/common";

/**
 * recoveryTargets — satu target per aset (kunci assetId, tanpa id bisnis).
 * Field kemajuan SELALU diturunkan dari assetUsages di server (docs §4);
 * input hanya targetAmount, targetUses, tariffPerUse.
 * Parity deriveRecoveryTargets: actualUses = total qty unit terpakai (BETA-061).
 */

export const list = query({
  args: {},
  handler: async (ctx) => ctx.db.query("recoveryTargets").collect(),
});

export const get = query({
  args: { assetId: v.string() },
  handler: async (ctx, args) =>
    ctx.db
      .query("recoveryTargets")
      .withIndex("by_assetId", (q) => q.eq("assetId", args.assetId))
      .unique(),
});

async function derivedFields(
  ctx: MutationCtx,
  assetId: string,
  targetAmount: number,
  tariffPerUse: number
) {
  const [usages, completed] = await Promise.all([
    ctx.db
      .query("assetUsages")
      .withIndex("by_assetId", (q) => q.eq("assetId", assetId))
      .collect(),
    ctx.db
      .query("events")
      .withIndex("by_operationalStatus", (q) => q.eq("operationalStatus", "Completed"))
      .collect(),
  ]);
  return recoveryProgress(
    usages,
    new Set(completed.map((event) => event.id)),
    targetAmount,
    tariffPerUse
  );
}

/**
 * Set/timpa target cost recovery untuk satu aset — parity RecoveryTargetSheet
 * (satu baris per assetId). Idempotent: memanggil ulang dengan assetId sama
 * menimpa baris yang ada.
 */
export const upsert = mutation({
  args: {
    assetId: v.string(),
    targetAmount: v.number(),
    targetUses: v.number(),
    tariffPerUse: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const asset = await ctx.db
      .query("assets")
      .withIndex("by_appId", (q) => q.eq("id", args.assetId))
      .unique();
    if (!asset) throw new ConvexError(`Aset ${args.assetId} tidak ditemukan`);
    if (args.targetAmount <= 0) {
      throw new ConvexError("Target amount harus lebih dari 0");
    }
    if (args.targetUses < 0) {
      throw new ConvexError("Target usage tidak boleh negatif");
    }
    const tariffPerUse = round2(args.tariffPerUse ?? 0);
    if (tariffPerUse < 0) throw new ConvexError("Tarif per pakai tidak boleh negatif");
    const derived = await derivedFields(ctx, args.assetId, args.targetAmount, tariffPerUse);
    const existing = await ctx.db
      .query("recoveryTargets")
      .withIndex("by_assetId", (q) => q.eq("assetId", args.assetId))
      .unique();
    const doc = {
      assetId: args.assetId,
      targetAmount: round2(args.targetAmount),
      targetUses: args.targetUses,
      tariffPerUse,
      ...derived,
    };
    if (existing) {
      await ctx.db.patch("recoveryTargets", existing._id, doc);
    } else {
      await ctx.db.insert("recoveryTargets", doc);
    }
    return args.assetId;
  },
});

/**
 * Backfill (BETA-061): untuk semua aset —
 * 1. buat recovery target default dari durasiPakai/biaya perolehan bila
 *    belum punya target (idempotent, target manual tidak disentuh);
 * 2. tulis ulang bookValue & monthlyDepreciation tersimpan supaya ikut
 *    biaya pemakaian terakumulasi (Σ allocatedCost) — parity
 *    normalizeAssetForBooks di derive.
 */
export const backfillFromAssets = mutation({
  args: {},
  handler: async (ctx) => {
    const assets = await ctx.db.query("assets").collect();
    let targets = 0;
    let bookValues = 0;
    for (const asset of assets) {
      if (await ensureRecoveryTarget(ctx, asset)) targets += 1;
      const usages = await ctx.db
        .query("assetUsages")
        .withIndex("by_assetId", (q) => q.eq("assetId", asset.id))
        .collect();
      const usageCost = round2(
        usages.reduce((total, usage) => total + (usage.allocatedCost ?? 0), 0)
      );
      const life = asset.usefulLifeMonths || 0;
      const monthlyDepreciation =
        life > 0
          ? round2(Math.max(0, asset.acquisitionCost - asset.residualValue) / life)
          : asset.monthlyDepreciation;
      const bookValue = round2(
        asset.acquisitionCost - asset.accumulatedDepreciation - usageCost
      );
      if (
        bookValue !== asset.bookValue ||
        monthlyDepreciation !== asset.monthlyDepreciation
      ) {
        await ctx.db.patch("assets", asset._id, {
          bookValue,
          monthlyDepreciation,
        });
        bookValues += 1;
      }
    }
    return { targets, bookValues };
  },
});

/** Hitung ulang field turunan tanpa mengubah input target. */
export const recompute = mutation({
  args: { assetId: v.string() },
  handler: async (ctx, args) => {
    await syncRecoveryTarget(ctx, args.assetId);
    return args.assetId;
  },
});

export const remove = mutation({
  args: { assetId: v.string() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("recoveryTargets")
      .withIndex("by_assetId", (q) => q.eq("assetId", args.assetId))
      .unique();
    if (!existing) throw new ConvexError(`Target recovery ${args.assetId} tidak ditemukan`);
    await ctx.db.delete("recoveryTargets", existing._id);
    return args.assetId;
  },
});

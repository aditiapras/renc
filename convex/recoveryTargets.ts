import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import { syncRecoveryTarget } from "./lib/recovery";
import { round2 } from "./lib/common";

/**
 * recoveryTargets — satu target per aset (kunci assetId, tanpa id bisnis).
 * Field kemajuan SELALU diturunkan dari assetUsages di server (docs §4);
 * input hanya targetAmount, targetUses, tariffPerUse.
 * Parity deriveRecoveryTargets: actualUses hanya menghitung usage yang
 * benar-benar terpakai (outDate/returnDate/status out/event Completed).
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
  const completedIds = new Set(completed.map((event) => event.id));
  const actualUses = usages.filter(
    (usage) =>
      !!(
        usage.outDate ||
        usage.returnDate ||
        usage.status === "out" ||
        completedIds.has(usage.eventId) ||
        (usage.status === "returned" && !usage.statusBeforeRelease)
      )
  ).length;
  const accumulatedRecovery = round2(actualUses * tariffPerUse);
  const remaining = Math.max(0, round2(targetAmount - accumulatedRecovery));
  const progressPercent =
    targetAmount > 0
      ? Math.min(100, Math.round((accumulatedRecovery / targetAmount) * 100))
      : 0;
  const status =
    targetAmount > 0 && accumulatedRecovery >= targetAmount
      ? ("achieved" as const)
      : ("in_progress" as const);
  return { actualUses, accumulatedRecovery, remaining, progressPercent, status };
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

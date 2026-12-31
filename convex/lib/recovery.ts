import type { MutationCtx } from "../_generated/server";
import { round2 } from "./common";

/**
 * Sinkron recoveryTargets setelah assetUsages berubah.
 * Dipanggil dari mutation assetUsages (tahap 2) dan nanti dari derive (tahap 3).
 * Parity deriveRecoveryTargets di lib/derive.ts: actualUses hanya menghitung
 * usage yang benar-benar terpakai.
 */
export async function syncRecoveryTarget(ctx: MutationCtx, assetId: string) {
  const target = await ctx.db
    .query("recoveryTargets")
    .withIndex("by_assetId", (q) => q.eq("assetId", assetId))
    .unique();
  if (!target) return;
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
  const accumulatedRecovery = round2(actualUses * target.tariffPerUse);
  const remaining = Math.max(0, round2(target.targetAmount - accumulatedRecovery));
  const progressPercent =
    target.targetAmount > 0
      ? Math.min(100, Math.round((accumulatedRecovery / target.targetAmount) * 100))
      : 0;
  const status =
    target.targetAmount > 0 && accumulatedRecovery >= target.targetAmount
      ? ("achieved" as const)
      : ("in_progress" as const);
  if (
    actualUses === target.actualUses &&
    accumulatedRecovery === target.accumulatedRecovery &&
    status === target.status
  ) {
    return;
  }
  await ctx.db.patch("recoveryTargets", target._id, {
    actualUses,
    accumulatedRecovery,
    remaining,
    progressPercent,
    status,
  });
}

import type { MutationCtx } from "../_generated/server";
import type { Doc } from "../_generated/dataModel";
import { round2 } from "./common";

/**
 * Sinkron recoveryTargets setelah assetUsages berubah.
 * Dipanggil dari mutation assetUsages (tahap 2) dan nanti dari derive (tahap 3).
 * Parity deriveRecoveryTargets di lib/derive.ts: actualUses hanya menghitung
 * usage yang benar-benar terpakai — sebesar qty unit terpakai (BETA-061).
 */

type UsageLike = Pick<
  Doc<"assetUsages">,
  "outDate" | "returnDate" | "status" | "statusBeforeRelease" | "eventId" | "qty"
>;

/** Predikat "benar-benar terpakai" — parity wasUsed di derive/costing. */
export function wasUsageUsed(
  usage: UsageLike,
  completedEventIds: ReadonlySet<string>
): boolean {
  return !!(
    usage.outDate ||
    usage.returnDate ||
    usage.status === "out" ||
    completedEventIds.has(usage.eventId) ||
    (usage.status === "returned" && !usage.statusBeforeRelease)
  );
}

export type RecoveryProgress = {
  actualUses: number;
  accumulatedRecovery: number;
  remaining: number;
  progressPercent: number;
  status: "in_progress" | "achieved";
};

/**
 * Field kemajuan recovery target — SATU-SATUNYA rumus, dipakai mutation,
 * derive, dan backfill supaya tidak drift. actualUses = total qty unit
 * terpakai (bukan jumlah baris) supaya sebanding dengan targetUses.
 */
export function recoveryProgress(
  usages: UsageLike[],
  completedEventIds: ReadonlySet<string>,
  targetAmount: number,
  tariffPerUse: number
): RecoveryProgress {
  const actualUses = round2(
    usages
      .filter((usage) => wasUsageUsed(usage, completedEventIds))
      .reduce((total, usage) => total + Math.max(usage.qty || 0, 0), 0)
  );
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

type AssetCostingFields = {
  acquisitionCost: number;
  quantity: number;
  durasiPakai?: number;
  unitPrice?: number;
};

/**
 * Default target cost recovery dari field master aset (BETA-061):
 * targetAmount = biaya perolehan, targetUses = kapasitas pakai total
 * (durasiPakai × qty), tariffPerUse = costPerUse yang sama dengan
 * computeAllocatedCosts. null bila aset tidak memenuhi syarat.
 */
export function defaultRecoveryTarget(
  asset: AssetCostingFields
): { targetAmount: number; targetUses: number; tariffPerUse: number } | null {
  const durasi = asset.durasiPakai ?? 0;
  const acquisitionCost = round2(asset.acquisitionCost);
  if (durasi <= 0 || acquisitionCost <= 0) return null;
  const qtyUnit = Math.max(asset.quantity || 1, 1);
  const unitCost =
    (asset.unitPrice ?? 0) > 0
      ? (asset.unitPrice as number)
      : acquisitionCost / qtyUnit;
  const tariffPerUse = round2(unitCost / durasi);
  if (tariffPerUse <= 0) return null;
  return {
    targetAmount: acquisitionCost,
    targetUses: round2(durasi * qtyUnit),
    tariffPerUse,
  };
}

async function completedEventIdSet(ctx: MutationCtx): Promise<Set<string>> {
  const completed = await ctx.db
    .query("events")
    .withIndex("by_operationalStatus", (q) => q.eq("operationalStatus", "Completed"))
    .collect();
  return new Set(completed.map((event) => event.id));
}

/**
 * Buat recovery target default untuk aset yang memenuhi syarat dan belum
 * punya target. Dipanggil dari assets.create/update dan backfill — idempoten.
 */
export async function ensureRecoveryTarget(
  ctx: MutationCtx,
  asset: AssetCostingFields & { id: string }
): Promise<boolean> {
  const defaults = defaultRecoveryTarget(asset);
  if (!defaults) return false;
  const existing = await ctx.db
    .query("recoveryTargets")
    .withIndex("by_assetId", (q) => q.eq("assetId", asset.id))
    .unique();
  if (existing) return false;
  const usages = await ctx.db
    .query("assetUsages")
    .withIndex("by_assetId", (q) => q.eq("assetId", asset.id))
    .collect();
  const progress = recoveryProgress(
    usages,
    await completedEventIdSet(ctx),
    defaults.targetAmount,
    defaults.tariffPerUse
  );
  await ctx.db.insert("recoveryTargets", {
    assetId: asset.id,
    targetAmount: defaults.targetAmount,
    targetUses: defaults.targetUses,
    tariffPerUse: defaults.tariffPerUse,
    ...progress,
  });
  return true;
}

export async function syncRecoveryTarget(ctx: MutationCtx, assetId: string) {
  const target = await ctx.db
    .query("recoveryTargets")
    .withIndex("by_assetId", (q) => q.eq("assetId", assetId))
    .unique();
  if (!target) return;
  const [usages, completedIds] = await Promise.all([
    ctx.db
      .query("assetUsages")
      .withIndex("by_assetId", (q) => q.eq("assetId", assetId))
      .collect(),
    completedEventIdSet(ctx),
  ]);
  const progress = recoveryProgress(
    usages,
    completedIds,
    target.targetAmount,
    target.tariffPerUse
  );
  if (
    progress.actualUses === target.actualUses &&
    progress.accumulatedRecovery === target.accumulatedRecovery &&
    progress.status === target.status
  ) {
    return;
  }
  await ctx.db.patch("recoveryTargets", target._id, progress);
}

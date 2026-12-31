import { round2 } from "./common";

/**
 * Port applyAssetUsageCosts + markConflicts dari lib/event-costing.ts.
 * File lib/ FE tidak disentuh (tahap 3); logika yang sama dipakai ulang di sini
 * supaya mutation assetUsages menulis allocatedCost/status yang konsisten.
 *
 * Versi ini bekerja per-assetId: alokasi biaya & cek konflik di data lama
 * bergantung hanya pada usage satu aset (state dihitung per assetId), jadi
 * subset per aset ekuivalen dengan input penuh.
 */

type UsageLike = {
  id: string;
  assetId: string;
  eventId: string;
  startDate?: string;
  endDate?: string;
  status?: "reserved" | "out" | "returned" | "conflict";
  statusBeforeRelease?: "reserved" | "out" | "conflict";
  outDate?: string;
  returnDate?: string;
  qty: number;
  allocatedCost?: number;
};

type AssetLike = {
  id: string;
  acquisitionCost: number;
  quantity: number;
  durasiPakai?: number;
  unitPrice?: number;
};

export type UsagePatch = {
  allocatedCost: number;
  status?: "reserved" | "out" | "returned" | "conflict";
};

/**
 * Hitung ulang allocatedCost untuk semua usage satu aset.
 * `completedEventIds` = id event berstatus Completed (parity usedEventIds).
 */
export function computeAllocatedCosts(
  usages: UsageLike[],
  asset: AssetLike | undefined,
  completedEventIds: ReadonlySet<string>
): Map<string, number> {
  const costs = new Map<string, number>();
  const durasi = asset?.durasiPakai ?? 0;
  const qtyUnit = Math.max(asset?.quantity || 1, 1);
  const unitCost =
    asset && (asset.unitPrice ?? 0) > 0
      ? (asset.unitPrice as number)
      : asset
        ? asset.acquisitionCost / qtyUnit
        : 0;
  const costPerUse = durasi > 0 ? unitCost / durasi : 0;
  const maxUses = durasi * qtyUnit;
  const isUsed = (usage: UsageLike) =>
    !!(
      usage.outDate ||
      usage.returnDate ||
      usage.status === "out" ||
      completedEventIds.has(usage.eventId) ||
      (usage.status === "returned" && !usage.statusBeforeRelease)
    );
  const effectiveDate = (usage: UsageLike) =>
    usage.outDate ?? usage.returnDate ?? usage.startDate ?? usage.endDate ?? "";
  const ordered = [...usages].sort((a, b) => {
    const aDate = effectiveDate(a);
    const bDate = effectiveDate(b);
    return aDate === bDate ? a.id.localeCompare(b.id) : aDate.localeCompare(bDate);
  });
  let usedQty = 0;
  let allocatedTotal = 0;
  for (const usage of ordered) {
    const qty = Math.max(usage.qty || 0, 0);
    let allocatedCost = 0;
    if (asset && durasi > 0 && qty > 0 && isUsed(usage)) {
      const remainingUses = Math.max(0, maxUses - usedQty);
      const remainingCost = Math.max(0, asset.acquisitionCost - allocatedTotal);
      const billableQty = Math.min(
        qty,
        remainingUses,
        remainingCost > 0 ? remainingCost / costPerUse : 0
      );
      allocatedCost = round2(costPerUse * billableQty);
      usedQty += billableQty;
      allocatedTotal += allocatedCost;
    }
    costs.set(usage.id, allocatedCost);
  }
  return costs;
}

function usagePeriod(usage: UsageLike) {
  const start = usage.startDate ?? usage.outDate ?? "";
  const end = usage.endDate ?? usage.returnDate ?? start;
  return { start, end };
}

/**
 * Port markConflicts: usage reserved/conflict yang total qty-nya (sesama aset,
 * periode overlap, belum returned) melebihi kapasitas asset.quantity menjadi
 * "conflict"; conflict yang sudah muat kembali menjadi "reserved".
 */
export function computeConflictStatuses(
  usages: UsageLike[],
  capacity: number
): Map<string, "reserved" | "conflict"> {
  const result = new Map<string, "reserved" | "conflict">();
  const counts = (usage: UsageLike) => usage.status !== "returned";
  for (const usage of usages) {
    if (!counts(usage) || (usage.status !== "reserved" && usage.status !== "conflict")) {
      continue;
    }
    const period = usagePeriod(usage);
    const total = usages
      .filter((other) => {
        if (!counts(other)) return false;
        const otherPeriod = usagePeriod(other);
        return otherPeriod.start <= period.end && period.start <= otherPeriod.end;
      })
      .reduce((sum, other) => sum + other.qty, 0);
    if (total > capacity) result.set(usage.id, "conflict");
    else if (usage.status === "conflict") result.set(usage.id, "reserved");
  }
  return result;
}

/**
 * Gabungkan kedua perhitungan untuk satu aset. Mengembalikan patch per usage id:
 * allocatedCost selalu ditulis ulang; status hanya ditulis bila berubah oleh
 * markConflicts (status lifecycle out/returned tidak disentuh).
 */
export function computeUsagePatches(
  usages: UsageLike[],
  asset: AssetLike | undefined,
  completedEventIds: ReadonlySet<string>
): Map<string, UsagePatch> {
  const costs = computeAllocatedCosts(usages, asset, completedEventIds);
  const conflicts = computeConflictStatuses(usages, asset?.quantity ?? 0);
  const patches = new Map<string, UsagePatch>();
  for (const usage of usages) {
    const patch: UsagePatch = { allocatedCost: costs.get(usage.id) ?? 0 };
    const conflictStatus = conflicts.get(usage.id);
    if (conflictStatus) patch.status = conflictStatus;
    patches.set(usage.id, patch);
  }
  return patches;
}

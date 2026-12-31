import type { Doc } from "../_generated/dataModel";
import { round2 } from "./common";

/**
 * Port lib/event-costing.ts — fungsi murni perhitungan biaya event & alokasi
 * pemakaian aset. Dipakai convex/lib/derive.ts dan convex/eventActions.ts.
 * Versi per-asset untuk mutation incremental tetap di ./costing.ts.
 */

export type UsageDoc = Doc<"assetUsages">;
export type AssetDoc = Doc<"assets">;
export type EventDoc = Doc<"events">;
export type RentalDoc = Doc<"rentalOrders">;
export type ReceiptDoc = Doc<"receipts">;

export function budgetLineActual(
  line: EventDoc["budgetLines"][number],
  event: EventDoc,
  rentalOrders: RentalDoc[]
) {
  const directCosts = (event.directCosts ?? [])
    .filter((cost) => cost.budgetLineId === line.id)
    .reduce((total, cost) => total + round2(cost.amount), 0);
  const consumables = (event.consumables ?? [])
    .filter((item) => item.budgetLineId === line.id)
    .reduce((total, item) => total + round2(item.amount), 0);
  const rentals = rentalOrders
    .filter((order) => order.eventId === event.id && order.budgetLineId === line.id)
    .reduce((total, order) => total + round2(order.total), 0);
  return round2(round2(line.actualAmount) + directCosts + consumables + rentals);
}

export function eventAssetCost(event: EventDoc, assetUsages: UsageDoc[]) {
  return round2(
    assetUsages
      .filter((usage) => usage.eventId === event.id)
      .reduce((total, usage) => total + round2(usage.allocatedCost ?? 0), 0)
  );
}

/**
 * Biaya level-event di luar budget lines — parity eventExtraCosts:
 * potongan deposit rental yang sudah kembali + receipt accrued/billed.
 */
export function eventExtraCosts(
  event: EventDoc,
  rentalOrders: RentalDoc[],
  receipts: ReceiptDoc[] = []
) {
  const deductions = rentalOrders
    .filter(
      (order) =>
        order.eventId === event.id &&
        !!order.returnDate &&
        (order.depositDeduction ?? 0) > 0
    )
    .reduce((total, order) => total + round2(order.depositDeduction ?? 0), 0);
  const accrued = receipts
    .filter(
      (receipt) =>
        receipt.eventId === event.id &&
        (receipt.status === "accrued" || receipt.status === "billed") &&
        receipt.total > 0
    )
    .reduce((total, receipt) => total + round2(receipt.total), 0);
  return round2(deductions + accrued);
}

export function eventActual(
  event: EventDoc,
  assetUsages: UsageDoc[],
  rentalOrders: RentalDoc[],
  receipts: ReceiptDoc[] = []
) {
  const lines = event.budgetLines.reduce(
    (total, line) => total + budgetLineActual(line, event, rentalOrders),
    0
  );
  return round2(
    round2(lines) +
      eventAssetCost(event, assetUsages) +
      eventExtraCosts(event, rentalOrders, receipts)
  );
}

/** HPP event dengan pembulatan 2 desimal — parity roundedEventActual. */
export function roundedEventActual(
  event: EventDoc,
  usages: UsageDoc[],
  rentals: RentalDoc[],
  receipts: ReceiptDoc[] = []
) {
  return eventActual(event, usages, rentals, receipts);
}

/**
 * Alokasi HPP pemakaian aset (BETA-012) — parity applyAssetUsageCosts.
 * Versi array-penuh (bukan per-asset seperti ./costing.ts) supaya output
 * identik dengan lib/derive.ts untuk uji pembanding.
 */
export function applyAssetUsageCosts(
  usages: UsageDoc[],
  assets: AssetDoc[],
  options?: { usedEventIds?: ReadonlySet<string> }
): UsageDoc[] {
  const assetById = new Map(assets.map((asset) => [asset.id, asset]));
  const usedQty = new Map<string, number>();
  const allocatedTotal = new Map<string, number>();
  const isUsed = (usage: UsageDoc) =>
    !!(
      usage.outDate ||
      usage.returnDate ||
      usage.status === "out" ||
      options?.usedEventIds?.has(usage.eventId) ||
      (usage.status === "returned" && !usage.statusBeforeRelease)
    );
  const effectiveDate = (usage: UsageDoc) =>
    usage.outDate ?? usage.returnDate ?? usage.startDate ?? usage.endDate ?? "";
  const ordered = [...usages].sort((a, b) => {
    const aDate = effectiveDate(a);
    const bDate = effectiveDate(b);
    return aDate === bDate ? a.id.localeCompare(b.id) : aDate.localeCompare(bDate);
  });
  const costs = new Map<string, number>();
  for (const usage of ordered) {
    const asset = assetById.get(usage.assetId);
    const durasi = asset?.durasiPakai ?? 0;
    const qty = Math.max(usage.qty || 0, 0);
    let allocatedCost = 0;
    if (asset && durasi > 0 && qty > 0 && isUsed(usage)) {
      const unitCount = Math.max(asset.quantity || 1, 1);
      const unitCost =
        (asset.unitPrice ?? 0) > 0 ? (asset.unitPrice as number) : asset.acquisitionCost / unitCount;
      const costPerUse = unitCost / durasi;
      const maxUses = durasi * unitCount;
      const used = usedQty.get(usage.assetId) ?? 0;
      const remainingUses = Math.max(0, maxUses - used);
      const remainingCost = Math.max(
        0,
        asset.acquisitionCost - (allocatedTotal.get(usage.assetId) ?? 0)
      );
      const billableQty = Math.min(
        qty,
        remainingUses,
        remainingCost > 0 ? remainingCost / costPerUse : 0
      );
      allocatedCost = round2(costPerUse * billableQty);
      usedQty.set(usage.assetId, used + billableQty);
      allocatedTotal.set(
        usage.assetId,
        (allocatedTotal.get(usage.assetId) ?? 0) + allocatedCost
      );
    }
    costs.set(usage.id, allocatedCost);
  }
  return usages.map((usage) => ({
    ...usage,
    allocatedCost: costs.get(usage.id) ?? 0,
  }));
}

function usagePeriod(usage: UsageDoc) {
  const start = usage.startDate ?? usage.outDate ?? "";
  const end = usage.endDate ?? usage.returnDate ?? start;
  return { start, end };
}

/** Parity markConflicts — reserved/conflict yang kelebihan kapasitas → conflict. */
export function markConflicts(usages: UsageDoc[], assets: AssetDoc[]): UsageDoc[] {
  const counts = (usage: UsageDoc) => usage.status !== "returned";
  return usages.map((usage) => {
    if (!counts(usage) || (usage.status !== "reserved" && usage.status !== "conflict")) {
      return usage;
    }
    const capacity = assets.find((asset) => asset.id === usage.assetId)?.quantity ?? 0;
    const period = usagePeriod(usage);
    const total = usages
      .filter((other) => {
        if (other.assetId !== usage.assetId || !counts(other)) return false;
        const otherPeriod = usagePeriod(other);
        return otherPeriod.start <= period.end && period.start <= otherPeriod.end;
      })
      .reduce((sum, other) => sum + other.qty, 0);
    if (total > capacity) return { ...usage, status: "conflict" as const };
    if (usage.status === "conflict") return { ...usage, status: "reserved" as const };
    return usage;
  });
}

import type { AssetRecord, AssetUsage, BudgetLine, EventRecord, Receipt, RentalOrder } from "@/lib/dummy-data/types"

/** Pembulatan uang eksplisit: 2 desimal (sen) untuk nilai turunan/biaya aset. */
export function roundMoney(value: number) {
  return Math.round(value * 100) / 100
}

export function budgetLineActual(
  line: BudgetLine,
  event: EventRecord,
  rentalOrders: RentalOrder[]
) {
  const directCosts = (event.directCosts ?? [])
    .filter((cost) => cost.budgetLineId === line.id)
    .reduce((total, cost) => total + roundMoney(cost.amount), 0)
  const consumables = (event.consumables ?? [])
    .filter((item) => item.budgetLineId === line.id)
    .reduce((total, item) => total + roundMoney(item.amount), 0)
  const rentals = rentalOrders
    .filter((order) => order.eventId === event.id && order.budgetLineId === line.id)
    .reduce((total, order) => total + roundMoney(order.total), 0)
  return roundMoney(roundMoney(line.actualAmount) + directCosts + consumables + rentals)
}

export function eventAssetCost(event: EventRecord, assetUsages: AssetUsage[]) {
  return roundMoney(
    assetUsages
      .filter((usage) => usage.eventId === event.id)
      .reduce((total, usage) => total + roundMoney(usage.allocatedCost ?? 0), 0)
  )
}

/**
 * Biaya level-event di luar budget lines (konsisten dengan jurnal derivasi):
 * - potongan deposit rental yang sudah kembali (kerusakan) — didebit ke PDP lalu
 *   tersapu ke HPP/ WIP hangus, bukan overhead (BETA-040);
 * - receipt accrued (PO tanpa invoice) milik event — tetap di PDP sampai event
 *   diakui, lalu masuk HPP (BETA-046). Receipt billed tetap dihitung: biayanya
 *   sudah diakui saat penerimaan dan hanya liabilitasnya yang berpindah ke utang
 *   vendor. Event belum selesai tidak berubah.
 */
export function eventExtraCosts(
  event: EventRecord,
  rentalOrders: RentalOrder[],
  receipts: Receipt[] = []
) {
  const deductions = rentalOrders
    .filter(
      (order) =>
        order.eventId === event.id &&
        !!order.returnDate &&
        (order.depositDeduction ?? 0) > 0
    )
    .reduce((total, order) => total + roundMoney(order.depositDeduction ?? 0), 0)
  const accrued = receipts
    .filter(
      (receipt) =>
        receipt.eventId === event.id &&
        (receipt.status === "accrued" || receipt.status === "billed") &&
        receipt.total > 0
    )
    .reduce((total, receipt) => total + roundMoney(receipt.total), 0)
  return roundMoney(deductions + accrued)
}

export function eventActual(
  event: EventRecord,
  assetUsages: AssetUsage[],
  rentalOrders: RentalOrder[],
  receipts: Receipt[] = []
) {
  const lines = event.budgetLines.reduce(
    (total, line) => total + budgetLineActual(line, event, rentalOrders),
    0
  )
  return roundMoney(
    roundMoney(lines) + eventAssetCost(event, assetUsages) + eventExtraCosts(event, rentalOrders, receipts)
  )
}

/** Live HPP: completed events use the current cost records, not a stale snapshot. */
export function liveEventHpp(
  event: EventRecord,
  assetUsages: AssetUsage[],
  rentalOrders: RentalOrder[],
  receipts: Receipt[] = []
) {
  if (event.recognizedRevenue > 0) {
    return eventActual(event, assetUsages, rentalOrders, receipts)
  }
  return event.actualHpp
}

/**
 * Alokasi HPP pemakaian aset (BETA-012), per unit × qty:
 *   unitCost   = unitPrice > 0 ? unitPrice : acquisitionCost / quantity
 *   costPerUse = unitCost / durasiPakai          (durasiPakai = jumlah pakai per unit)
 *   allocated  = costPerUse × qty
 * Kapasitas total = durasiPakai × quantity unit-pakai per aset; alokasi dihentikan
 * saat kapasitas habis dan tidak pernah melebihi acquisitionCost. Usage dianggap
 * terpakai bila punya tanggal aktual (outDate/returnDate) atau status out/returned.
 * Urutan alokasi mengikuti tanggal aktual lalu id agar deterministik.
 */
export function applyAssetUsageCosts(
  usages: AssetUsage[],
  assets: AssetRecord[],
  options?: { usedEventIds?: Set<string> }
): AssetUsage[] {
  const assetById = new Map(assets.map((asset) => [asset.id, asset]))
  const usedQty = new Map<string, number>()
  const allocatedTotal = new Map<string, number>()
  const isUsed = (usage: AssetUsage) =>
    !!(
      usage.outDate ||
      usage.returnDate ||
      usage.status === "out" ||
      options?.usedEventIds?.has(usage.eventId) ||
      (usage.status === "returned" && !usage.statusBeforeRelease)
    )
  const effectiveDate = (usage: AssetUsage) =>
    usage.outDate ?? usage.returnDate ?? usage.startDate ?? usage.endDate ?? ""
  const ordered = [...usages].sort((a, b) => {
    const aDate = effectiveDate(a)
    const bDate = effectiveDate(b)
    return aDate === bDate ? a.id.localeCompare(b.id) : aDate.localeCompare(bDate)
  })
  const costs = new Map<string, number>()
  for (const usage of ordered) {
    const asset = assetById.get(usage.assetId)
    const durasi = asset?.durasiPakai ?? 0
    const qty = Math.max(usage.qty || 0, 0)
    let allocatedCost = 0
    if (asset && durasi > 0 && qty > 0 && isUsed(usage)) {
      const unitCount = Math.max(asset.quantity || 1, 1)
      const unitCost =
        (asset.unitPrice ?? 0) > 0 ? (asset.unitPrice as number) : asset.acquisitionCost / unitCount
      const costPerUse = unitCost / durasi
      const maxUses = durasi * unitCount
      const used = usedQty.get(usage.assetId) ?? 0
      const remainingUses = Math.max(0, maxUses - used)
      const remainingCost = Math.max(0, asset.acquisitionCost - (allocatedTotal.get(usage.assetId) ?? 0))
      const billableQty = Math.min(qty, remainingUses, remainingCost > 0 ? remainingCost / costPerUse : 0)
      allocatedCost = roundMoney(costPerUse * billableQty)
      usedQty.set(usage.assetId, used + billableQty)
      allocatedTotal.set(usage.assetId, (allocatedTotal.get(usage.assetId) ?? 0) + allocatedCost)
    }
    costs.set(usage.id, allocatedCost)
  }
  return usages.map((usage) => ({
    ...usage,
    allocatedCost: costs.get(usage.id) ?? 0,
  }))
}

function usagePeriod(usage: AssetUsage) {
  const start = usage.startDate ?? usage.outDate ?? ""
  const end = usage.endDate ?? usage.returnDate ?? start
  return { start, end }
}

export function markConflicts(usages: AssetUsage[], assets: AssetRecord[]): AssetUsage[] {
  const counts = (usage: AssetUsage) => usage.status !== "returned"
  return usages.map((usage) => {
    if (!counts(usage) || (usage.status !== "reserved" && usage.status !== "conflict")) return usage
    const capacity = assets.find((asset) => asset.id === usage.assetId)?.quantity ?? 0
    const period = usagePeriod(usage)
    const total = usages
      .filter((other) => {
        if (other.assetId !== usage.assetId || !counts(other)) return false
        const otherPeriod = usagePeriod(other)
        return otherPeriod.start <= period.end && period.start <= otherPeriod.end
      })
      .reduce((sum, other) => sum + other.qty, 0)
    if (total > capacity) return { ...usage, status: "conflict" as const }
    if (usage.status === "conflict") return { ...usage, status: "reserved" as const }
    return usage
  })
}

import type { AssetRecord, AssetUsage, BudgetLine, EventRecord, RentalOrder } from "@/lib/dummy-data/types"

export function budgetLineActual(
  line: BudgetLine,
  event: EventRecord,
  rentalOrders: RentalOrder[]
) {
  const directCosts = (event.directCosts ?? [])
    .filter((cost) => cost.budgetLineId === line.id)
    .reduce((total, cost) => total + cost.amount, 0)
  const consumables = (event.consumables ?? [])
    .filter((item) => item.budgetLineId === line.id)
    .reduce((total, item) => total + item.amount, 0)
  const rentals = rentalOrders
    .filter((order) => order.eventId === event.id && order.budgetLineId === line.id)
    .reduce((total, order) => total + order.total, 0)
  return line.actualAmount + directCosts + consumables + rentals
}

export function eventAssetCost(event: EventRecord, assetUsages: AssetUsage[]) {
  return assetUsages
    .filter((usage) => usage.eventId === event.id)
    .reduce((total, usage) => total + (usage.allocatedCost ?? 0), 0)
}

export function eventActual(
  event: EventRecord,
  assetUsages: AssetUsage[],
  rentalOrders: RentalOrder[]
) {
  const lines = event.budgetLines.reduce(
    (total, line) => total + budgetLineActual(line, event, rentalOrders),
    0
  )
  return lines + eventAssetCost(event, assetUsages)
}

export function applyAssetUsageCosts(
  usages: AssetUsage[],
  assets: AssetRecord[]
): AssetUsage[] {
  const assetById = new Map(assets.map((asset) => [asset.id, asset]))
  const usedCount = new Map<string, number>()
  const ordered = [...usages].sort((a, b) => {
    const aDate = a.outDate ?? ""
    const bDate = b.outDate ?? ""
    return aDate === bDate ? a.id.localeCompare(b.id) : aDate.localeCompare(bDate)
  })
  const costs = new Map<string, number>()
  for (const usage of ordered) {
    const asset = assetById.get(usage.assetId)
    const durasi = asset?.durasiPakai ?? 0
    let allocatedCost = 0
    if (usage.outDate && asset && durasi > 0) {
      const used = usedCount.get(usage.assetId) ?? 0
      if (used < durasi) allocatedCost = asset.acquisitionCost / durasi
      usedCount.set(usage.assetId, used + 1)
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

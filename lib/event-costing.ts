import type { AssetRecord, AssetUsage, BudgetLine, EventRecord, RentalOrder } from "@/lib/dummy-data/types"

export function budgetLineActual(
  line: BudgetLine,
  event: EventRecord,
  assetUsages: AssetUsage[],
  rentalOrders: RentalOrder[]
) {
  const consumables = (event.consumables ?? [])
    .filter((item) => item.budgetLineId === line.id)
    .reduce((total, item) => total + item.amount, 0)
  const assets = assetUsages
    .filter((usage) => usage.eventId === event.id && usage.budgetLineId === line.id)
    .reduce((total, usage) => total + (usage.allocatedCost ?? 0), 0)
  const rentals = rentalOrders
    .filter((order) => order.eventId === event.id && order.budgetLineId === line.id)
    .reduce((total, order) => total + order.total, 0)
  return line.actualAmount + consumables + assets + rentals
}

export function eventActual(
  event: EventRecord,
  assetUsages: AssetUsage[],
  rentalOrders: RentalOrder[]
) {
  return event.budgetLines.reduce(
    (total, line) => total + budgetLineActual(line, event, assetUsages, rentalOrders),
    0
  )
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

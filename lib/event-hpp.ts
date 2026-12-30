import { roundedEventActual } from "@/lib/derive"
import { getDbSnapshot, updateCollection } from "@/lib/store"

/**
 * Recalculate the stored HPP snapshot for a completed event.
 * Reports compute HPP from journals (diturunkan dari biaya aktual); fungsi ini
 * menjaga `EventRecord.actualHpp` tetap sinkron setelah biaya berubah.
 */
export function syncEventHpp(eventId: string) {
  const db = getDbSnapshot()
  const event = db.events.find((row) => row.id === eventId)
  if (!event || event.recognizedRevenue <= 0) return
  const actualHpp = roundedEventActual(
    event,
    db.assetUsages,
    db.rentalOrders,
    db.receipts
  )
  if (actualHpp === event.actualHpp) return
  updateCollection("events", (rows) =>
    rows.map((row) => (row.id === eventId ? { ...row, actualHpp } : row))
  )
}

export function syncCompletedEventsHpp() {
  const db = getDbSnapshot()
  for (const event of db.events) {
    if (event.recognizedRevenue > 0) syncEventHpp(event.id)
  }
}

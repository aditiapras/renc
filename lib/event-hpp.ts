import { syncDerived } from "@/lib/convex-client"

/**
 * Hitung ulang field turunan (termasuk actualHpp event yang sudah diakui)
 * di server Convex — pengganti prepareDb localStorage.
 */
export async function syncEventHpp(_eventId: string) {
  void _eventId
  await syncDerived()
}

export async function syncCompletedEventsHpp() {
  await syncDerived()
}

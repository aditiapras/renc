import type { Db } from "@/lib/store"

const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/

const BUSINESS_TIME_ZONE = "Asia/Jakarta"

/** Tanggal bisnis hari ini (YYYY-MM-DD) dalam zona waktu Asia/Jakarta, bukan UTC. */
export function todayLocal(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: BUSINESS_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date())
}

export function isPeriod(value: string | null | undefined): value is string {
  return !!value && PERIOD_PATTERN.test(value)
}

export function currentPeriod(): string {
  return todayLocal().slice(0, 7)
}

export function periodOf(date: string | undefined): string | undefined {
  if (!date || date.length < 7) return undefined
  const period = date.slice(0, 7)
  return isPeriod(period) ? period : undefined
}

export function lastDayOfMonth(period: string): string {
  const [year, month] = period.split("-").map(Number)
  if (!year || !month) return `${period}-28`
  const day = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return `${period}-${String(day).padStart(2, "0")}`
}

export function monthRange(period: string): { from: string; to: string } {
  return { from: `${period}-01`, to: lastDayOfMonth(period) }
}

function shiftPeriod(period: string, months: number): string {
  const [year, month] = period.split("-").map(Number)
  const date = new Date(Date.UTC(year, month - 1 + months, 1))
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`
}

/** Periode (YYYY-MM) yang punya aktivitas data di db. */
export function activityPeriods(db: Db): string[] {
  const values: Array<string | undefined> = []
  for (const item of db.accountingPeriods) values.push(item.period)
  for (const item of db.journalEntries) values.push(periodOf(item.date))
  for (const item of db.cashTransactions) values.push(periodOf(item.date))
  for (const item of db.events) {
    values.push(periodOf(item.eventDate))
    if (item.recognizedRevenue > 0) {
      const date = item.recognizedDate ?? item.eventDate
      values.push(periodOf(date))
      if (date && date.slice(0, 7) > item.eventDate.slice(0, 7)) {
        values.push(periodOf(item.eventDate))
      }
    }
  }
  for (const item of db.vendorBills) values.push(periodOf(item.date))
  for (const item of db.customerInvoices) values.push(periodOf(item.date))
  for (const item of db.purchaseOrders) values.push(periodOf(item.date))
  for (const item of db.receipts) values.push(periodOf(item.date))
  for (const item of db.rentalOrders) values.push(periodOf(item.startDate))
  for (const item of db.depreciationEntries) values.push(periodOf(item.period))
  return values.filter((value): value is string => isPeriod(value))
}

/**
 * Periode data keuangan terakhir: utamakan tanggal event (acara), bukan tanggal
 * input biaya/aktivitas yang bisa memakai jam hari ini.
 */
export function latestDataPeriod(db: Db): string | undefined {
  const fromEvents = db.events
    .map((item) => periodOf(item.eventDate))
    .filter((value): value is string => isPeriod(value))
  if (fromEvents.length > 0) return fromEvents.sort().at(-1)
  const periods = activityPeriods(db)
  if (periods.length === 0) return undefined
  return periods.sort().at(-1)
}

export function latestPeriodWithActivity(db: Db): string | undefined {
  return latestDataPeriod(db)
}

export function resolvePeriod(db: Db, requested?: string | null): string {
  if (isPeriod(requested)) return requested
  return latestPeriodWithActivity(db) ?? currentPeriod()
}

export function periodOptions(db: Db): string[] {
  const set = new Set<string>(activityPeriods(db))
  const today = currentPeriod()
  for (let index = 11; index >= 0; index--) set.add(shiftPeriod(today, -index))
  return Array.from(set).sort().reverse()
}

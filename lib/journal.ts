import type { JournalEntry, JournalLine } from "@/lib/dummy-data/types"
import { defaultLedgerAccounts } from "@/lib/coa"
import {
  ACC,
  deriveJournalsFromTransactions,
  isAutoJournal,
  isClosedPeriod,
  periodOfDate,
  prepareDb,
} from "@/lib/derive"
import { getDbSnapshot, updateCollection, type Db } from "@/lib/store"

/**
 * Auto-journal helper. One place that turns business actions into balanced
 * double-entry journals. Reports read the prepared DB (`prepareDb`) so manual
 * entries and derived auto-journals are always merged as one source of truth.
 */

export { ACC }
export type JournalSourceType = NonNullable<JournalEntry["sourceType"]>
export type JournalLineInput = {
  accountId: string
  debit?: number
  credit?: number
  description?: string
}
export type JournalInput = {
  date: string
  description: string
  sourceType: JournalSourceType
  sourceId: string
  eventId?: string
  lines: JournalLineInput[]
}

export { isAutoJournal, periodOfDate }
export { isClosedPeriod as isClosedPeriodDb }

function ledgerAccount(db: Db, id: string) {
  return (
    db.ledgerAccounts.find((account) => account.id === id) ??
    defaultLedgerAccounts.find((account) => account.id === id)
  )
}

function toLine(db: Db, input: JournalLineInput): JournalLine {
  const account = ledgerAccount(db, input.accountId)
  const round2 = (value: number) => Math.round(value * 100) / 100
  return {
    accountId: input.accountId,
    accountCode: account?.code ?? "",
    accountName: account?.name ?? input.accountId,
    debit: round2(input.debit ?? 0),
    credit: round2(input.credit ?? 0),
    description: input.description,
  }
}

function nextJournalNumber(db: Db, period: string) {
  const prefix = `J${period.replace("-", "")}`
  const numbers = db.journalEntries.map((entry) => entry.number)
  let sequence = db.journalEntries.filter((entry) => entry.period === period).length + 1
  while (numbers.includes(`${prefix}${String(sequence).padStart(4, "0")}`)) sequence++
  return `${prefix}${String(sequence).padStart(4, "0")}`
}

/**
 * Post one balanced MANUAL journal entry. Returns the created entry, an
 * existing entry when the same source was already posted (idempotent), or
 * undefined when the entry is empty/unbalanced or the period is locked.
 */
export function postJournal(input: JournalInput): JournalEntry | undefined {
  const db = getDbSnapshot()
  const period = periodOfDate(input.date)

  const existing = db.journalEntries.find(
    (entry) =>
      entry.sourceType === input.sourceType &&
      entry.sourceId === input.sourceId &&
      entry.status !== "Reversed" &&
      !isAutoJournal(entry)
  )
  if (existing) return existing

  const lines = input.lines.filter(
    (line) => (line.debit ?? 0) > 0 || (line.credit ?? 0) > 0
  )
  if (lines.length === 0) return undefined

  const totalDebit = lines.reduce((total, line) => total + (line.debit ?? 0), 0)
  const totalCredit = lines.reduce((total, line) => total + (line.credit ?? 0), 0)
  if (Math.abs(totalDebit - totalCredit) > 0.005) return undefined

  if (isClosedPeriod(db, period)) return undefined

  const entry: JournalEntry = {
    id: `je-${input.sourceType}-${input.sourceId}-${Date.now().toString(36)}`,
    number: nextJournalNumber(db, period),
    date: input.date,
    period,
    description: input.description,
    sourceType: input.sourceType,
    sourceId: input.sourceId,
    eventId: input.eventId,
    status: "Posted",
    lines: lines.map((line) => toLine(db, line)),
  }

  updateCollection("journalEntries", (rows) => {
    if (
      rows.some(
        (row) =>
          row.sourceType === input.sourceType &&
          row.sourceId === input.sourceId &&
          row.status !== "Reversed" &&
          !isAutoJournal(row)
      )
    ) {
      return rows
    }
    return [...rows, entry]
  })

  return entry
}

/**
 * Reverse every active manual journal for a source. The original entry stays in
 * the audit trail as "Reversed" and an offsetting entry is appended.
 */
export function reverseJournalsFor(
  sourceType: JournalSourceType,
  sourceId: string,
  options: { date: string; reason: string }
): JournalEntry | undefined {
  const db = getDbSnapshot()
  const originals = db.journalEntries.filter(
    (entry) =>
      entry.sourceType === sourceType &&
      entry.sourceId === sourceId &&
      entry.status === "Posted" &&
      !isAutoJournal(entry)
  )
  if (originals.length === 0) return undefined

  const period = periodOfDate(options.date)
  if (isClosedPeriod(db, period)) return undefined

  const lines = originals.flatMap((entry) =>
    entry.lines.map((line) => ({
      ...line,
      debit: line.credit,
      credit: line.debit,
    }))
  )

  const reversal: JournalEntry = {
    id: `je-rev-${sourceType}-${sourceId}-${Date.now().toString(36)}`,
    number: nextJournalNumber(db, period),
    date: options.date,
    period,
    description: `Reversal: ${options.reason}`,
    sourceType: "reversal",
    sourceId: `${sourceId}`,
    eventId: originals[0]?.eventId,
    status: "Posted",
    lines,
  }

  updateCollection("journalEntries", (rows) => {
    const ids = new Set(originals.map((entry) => entry.id))
    return rows
      .map((row) =>
        ids.has(row.id)
          ? { ...row, status: "Reversed" as const, reversedBy: reversal.id }
          : row
      )
      .concat(reversal)
  })

  return reversal
}

// ---------- Sinkronisasi: jurnal otomatis & turunan ditulis ke store ----------

function arraysEqual(a: unknown[], b: unknown[]) {
  return a.length === b.length && a.every((item, index) => item === b[index])
}

export function syncAutoJournals() {
  const db = getDbSnapshot()
  const prepared = prepareDb(db)
  const manual = db.journalEntries.filter(
    (entry) => !isAutoJournal(entry) || entry.status === "Reversed"
  )
  const auto = prepared.journalEntries.filter(
    (entry) => isAutoJournal(entry) && !manual.some((item) => item.id === entry.id)
  )
  const nextJournals = [...manual, ...auto]
  const journalChanged =
    nextJournals.length !== db.journalEntries.length ||
    nextJournals.some((entry, index) => entry !== db.journalEntries[index])

  const billsChanged =
    !arraysEqual(prepared.vendorBills, db.vendorBills) ||
    prepared.vendorBills.some((bill, index) => bill !== db.vendorBills[index])
  const depositsChanged =
    !arraysEqual(prepared.vendorDeposits, db.vendorDeposits) ||
    prepared.vendorDeposits.some((deposit, index) => deposit !== db.vendorDeposits[index])
  const invoicesChanged =
    !arraysEqual(prepared.customerInvoices, db.customerInvoices) ||
    prepared.customerInvoices.some((invoice, index) => invoice !== db.customerInvoices[index])
  const customerDepositsChanged =
    !arraysEqual(prepared.customerDeposits, db.customerDeposits) ||
    prepared.customerDeposits.some((deposit, index) => deposit !== db.customerDeposits[index])
  const ledgerChanged =
    prepared.ledgerAccounts.length !== db.ledgerAccounts.length ||
    prepared.ledgerAccounts.some((account, index) => account !== db.ledgerAccounts[index])

  if (ledgerChanged) updateCollection("ledgerAccounts", () => prepared.ledgerAccounts)
  if (journalChanged) updateCollection("journalEntries", () => nextJournals)
  if (billsChanged) updateCollection("vendorBills", () => prepared.vendorBills)
  if (depositsChanged) updateCollection("vendorDeposits", () => prepared.vendorDeposits)
  if (invoicesChanged) updateCollection("customerInvoices", () => prepared.customerInvoices)
  if (customerDepositsChanged) {
    updateCollection("customerDeposits", () => prepared.customerDeposits)
  }
}

/** Sinkronkan store + catat sumber transaksi yang memicu turunan. */
export function syncAfterMutation() {
  syncAutoJournals()
}

export function refreshDerivedData() {
  syncAutoJournals()
}

// ---------- Helper kompatibilitas untuk form ----------

export function postCustomerReceipt(input: {
  cashId: string
  date: string
  amount: number
  eventId: string
  eventCode?: string
  label: string
  recognized: boolean
}) {
  syncAutoJournals()
  return getDbSnapshot().journalEntries.find(
    (entry) => entry.sourceType === "receipt" && entry.sourceId === input.cashId
  )
}

export function postCashPayment(input: {
  cashId: string
  date: string
  amount: number
  description: string
  debitAccountId: string
  creditAccountId?: string
  eventId?: string
  sourceType?: JournalSourceType
}) {
  syncAutoJournals()
  return getDbSnapshot().journalEntries.find(
    (entry) =>
      entry.sourceType === (input.sourceType ?? "payment") &&
      entry.sourceId === input.cashId
  )
}

export function postEventCostAccrual(input: {
  date: string
  amount: number
  description: string
  sourceId: string
  eventId: string
  sourceType?: JournalSourceType
  capitalize?: boolean
}) {
  syncAutoJournals()
  return getDbSnapshot().journalEntries.find((entry) => entry.sourceId === input.sourceId)
}

export function postVendorPayment(input: {
  cashId: string
  date: string
  amount: number
  description: string
  eventId?: string
}) {
  syncAutoJournals()
  return getDbSnapshot().journalEntries.find(
    (entry) => entry.sourceType === "payment" && entry.sourceId === input.cashId
  )
}

export function postRentalDeposit(input: {
  cashId: string
  date: string
  amount: number
  description: string
  eventId?: string
}) {
  syncAutoJournals()
  return getDbSnapshot().journalEntries.find(
    (entry) => entry.sourceType === "payment" && entry.sourceId === input.cashId
  )
}

export function postServiceCompletion(input: {
  eventId: string
  eventCode: string
  date: string
  contractValue: number
  hpp: number
  paidBeforeRecognition: number
}) {
  syncAutoJournals()
  return getDbSnapshot().journalEntries.find(
    (entry) => entry.sourceType === "service" && entry.sourceId === `complete:${input.eventId}`
  )
}

export function postEventCancellation(input: {
  eventId: string
  eventCode: string
  date: string
  forfeitedDp: number
}) {
  syncAutoJournals()
  return getDbSnapshot().journalEntries.find(
    (entry) => entry.sourceType === "service" && entry.sourceId === `cancel:${input.eventId}`
  )
}

export function postDepreciation(input: {
  period: string
  date: string
  amount: number
}) {
  syncAutoJournals()
  return getDbSnapshot().journalEntries.find(
    (entry) => entry.sourceType === "depreciation" && entry.sourceId === `dep:${input.period}`
  )
}

export { deriveJournalsFromTransactions }

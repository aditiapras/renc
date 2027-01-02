import type {
  AssetUsage,
  CashTransaction,
  CustomerDeposit,
  CustomerInvoice,
  EventRecord,
  JournalEntry,
  JournalLine,
  LedgerAccount,
  RecoveryTarget,
  VendorBill,
  VendorDeposit,
} from "@/lib/dummy-data/types"
import { defaultLedgerAccounts } from "@/lib/coa"
import {
  applyAssetUsageCosts,
  budgetLineActual,
  eventActual,
  markConflicts,
} from "@/lib/event-costing"
import { lastDayOfMonth, periodOf, todayLocal } from "@/lib/period"
import type { Db } from "@/lib/store"

/**
 * Mesin derivasi murni (tanpa efek samping). Sumber angka tunggal untuk
 * jurnal otomatis, utang vendor, deposit, invoice/DP customer, dan laporan.
 * Data lama yang belum punya jurnal/utang diturunkan di sini.
 */

export const ACC = {
  kas: "acckas",
  piutang: "accpiutang",
  jaminan: "accjaminan",
  pdp: "accpdp",
  aset: "accaset",
  akumPenyusutan: "accakumpenyusutan",
  dp: "accdp",
  utangVendor: "accutangvendor",
  akrual: "accakrual",
  modal: "accmodal",
  prive: "accprive",
  pendapatan: "accpendapatan",
  diskon: "accdiskon",
  pembatalan: "accpembatalan",
  pendapatanLain: "accpendapatanlain",
  hpp: "acchpp",
  penyusutan: "accpenyusutan",
  overhead: "accoverhead",
  bebanBank: "accoverhead",
  perawatan: "accperawatan",
  wipHangus: "accwiphangus",
} as const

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

type Draft = {
  sourceType: JournalSourceType
  sourceId: string
  date: string
  description: string
  eventId?: string
  lines: JournalLineInput[]
}

const round2 = (value: number) => Math.round(value * 100) / 100

export function periodOfDate(date: string): string {
  return date.slice(0, 7)
}

function normalizeDate(date: string | undefined, fallback: string) {
  return date && /^\d{4}-\d{2}/.test(date) ? date : fallback
}

function todayIso() {
  return todayLocal()
}

export function isClosedPeriod(db: Db, period: string) {
  return db.accountingPeriods.some(
    (item) => item.period === period && item.status === "Closed"
  )
}

function ledgerAccount(db: Db, id: string): LedgerAccount | undefined {
  return (
    db.ledgerAccounts.find((account) => account.id === id) ??
    defaultLedgerAccounts.find((account) => account.id === id)
  )
}

function toLine(db: Db, input: JournalLineInput): JournalLine {
  const account = ledgerAccount(db, input.accountId)
  return {
    accountId: input.accountId,
    accountCode: account?.code ?? "",
    accountName: account?.name ?? input.accountId,
    debit: round2(input.debit ?? 0),
    credit: round2(input.credit ?? 0),
    description: input.description,
  }
}

export function isAutoJournal(entry: JournalEntry) {
  return entry.id.startsWith("auto:")
}

export const AUTO_BILL_PREFIX = "auto-vb:"
export const AUTO_DEPOSIT_PREFIX = "auto-vd:"
export const AUTO_INVOICE_PREFIX = "auto-ci:"
export const AUTO_CUSTOMER_DEPOSIT_PREFIX = "auto-cd:"

export function isAutoBill(bill: VendorBill) {
  return bill.id.startsWith(AUTO_BILL_PREFIX)
}
export function isAutoVendorDeposit(deposit: VendorDeposit) {
  return deposit.id.startsWith(AUTO_DEPOSIT_PREFIX)
}
export function isAutoInvoice(invoice: CustomerInvoice) {
  return invoice.id.startsWith(AUTO_INVOICE_PREFIX)
}
export function isAutoCustomerDeposit(deposit: CustomerDeposit) {
  return deposit.id.startsWith(AUTO_CUSTOMER_DEPOSIT_PREFIX)
}

function eventRecognizedDate(event: EventRecord) {
  return event.recognizedDate ?? (event.eventDate || todayIso())
}

function eventCancelledDate(event: EventRecord) {
  return event.cancelledDate ?? (event.eventDate || todayIso())
}

/**
 * Tanggal atribusi biaya: biaya yang diinput terlambat (setelah event selesai /
 * dibatalkan) tetap dibebankan ke tanggal pengakuan/pembatalan event, supaya
 * PDP event yang sudah ditutup tidak menjadi negatif dan HPP jatuh di periode
 * event yang benar.
 */
function costAttributionDate(date: string | undefined, event: EventRecord) {
  const fallback = event.eventDate || todayIso()
  const normalized = normalizeDate(date, fallback)
  if (event.operationalStatus === "Cancelled" && event.cancellationRevenue) {
    const closedAt = eventCancelledDate(event)
    return normalized > closedAt ? closedAt : normalized
  }
  if (event.recognizedRevenue > 0) {
    const recognizedAt = eventRecognizedDate(event)
    return normalized > recognizedAt ? recognizedAt : normalized
  }
  return normalized
}

function postedReceiptsForEvent(db: Db, eventId: string) {
  return db.cashTransactions.filter(
    (tx) =>
      tx.status === "posted" &&
      tx.type === "receipt" &&
      tx.eventId === eventId &&
      // Refund deposit vendor bukan pembayaran customer; jangan dihitung ke totalPaid/piutang.
      !tx.description.startsWith("Pengembalian deposit")
  )
}

function paidForEvent(db: Db, eventId: string) {
  return postedReceiptsForEvent(db, eventId).reduce((total, tx) => total + tx.amount, 0)
}

function billNumberForDirect(event: EventRecord, index: number) {
  return `TAG-${event.code}-D${String(index + 1).padStart(2, "0")}`
}

function billNumberForConsumable(event: EventRecord, index: number) {
  return `TAG-${event.code}-C${String(index + 1).padStart(2, "0")}`
}

export function rentalBillNumber(rentalNumber: string) {
  return `VB-${rentalNumber}`
}

/** HPP event dengan pembulatan eksplisit 2 desimal per komponen biaya. */
export function roundedEventActual(
  event: EventRecord,
  usages: ReturnType<typeof applyAssetUsageCosts>,
  rentals: Db["rentalOrders"],
  receipts: Db["receipts"] = []
) {
  return eventActual(event, usages, rentals, receipts)
}

function paidAmountForBill(db: Db, billId: string, number: string) {
  return db.cashTransactions
    .filter(
      (tx) =>
        tx.status === "posted" &&
        tx.type === "payment" &&
        !tx.description.startsWith("Deposit rental") &&
        !tx.description.startsWith("Deposit vendor") &&
        (tx.billId === billId || tx.description === `Bayar tagihan ${number}`)
    )
    .reduce((total, tx) => total + tx.amount, 0)
}

function billStatus(amount: number, paid: number): VendorBill["status"] {
  if (paid >= amount - 0.005) return "paid"
  if (paid > 0) return "partial"
  return "unpaid"
}

function addDays(date: string, days: number) {
  const value = new Date(`${date}T00:00:00Z`)
  value.setUTCDate(value.getUTCDate() + days)
  return value.toISOString().slice(0, 10)
}

// ---------- Koleksi turunan ----------

function billDueDaysOf(db: Db): number {
  const value = db.policy?.dividendPolicy?.billDueDays;
  return Number.isFinite(value) && (value ?? 0) >= 0 ? (value as number) : 15;
}

export function deriveVendorBills(db: Db): VendorBill[] {
  // Satu aturan jatuh tempo tagihan otomatis: date + billDueDays (default 15).
  const billDueDays = billDueDaysOf(db);
  const storedManual = db.vendorBills
    .filter(
      (bill) =>
        !isAutoBill(bill) && !bill.rentalOrderId && !bill.directCostId && !bill.consumableId
    )
    .map((bill) => {
      const paid = Math.min(
        bill.amount,
        Math.max(bill.paidAmount, paidAmountForBill(db, bill.id, bill.number))
      )
      return { ...bill, paidAmount: paid, status: billStatus(bill.amount, paid) }
    })
  const storedManualByRental = new Map(
    db.vendorBills
      .filter((bill) => !isAutoBill(bill) && bill.rentalOrderId)
      .map((bill) => [bill.rentalOrderId as string, bill])
  )
  const storedManualNumbers = new Set(db.vendorBills.filter((b) => !isAutoBill(b)).map((b) => b.number))
  const result: VendorBill[] = [...storedManual]

  for (const order of db.rentalOrders) {
    if (order.total <= 0) continue
    const number = rentalBillNumber(order.number)
    if (storedManualByRental.has(order.id) || storedManualNumbers.has(number)) continue
    const id = `${AUTO_BILL_PREFIX}rental:${order.id}`
    const paid = Math.min(order.total, paidAmountForBill(db, id, number))
    const event = db.events.find((row) => row.id === order.eventId)
    const attributed = event
      ? costAttributionDate(order.startDate, event)
      : normalizeDate(order.startDate, todayIso())
    result.push({
      id,
      number,
      vendorId: order.vendorId,
      eventId: order.eventId,
      date: attributed,
      dueDate: addDays(attributed, billDueDays),
      amount: order.total,
      paidAmount: paid,
      status: billStatus(order.total, paid),
      rentalOrderId: order.id,
      auto: true,
    })
  }

  for (const event of db.events) {
    const fallbackDate = event.eventDate || todayIso()
    const directCosts = event.directCosts ?? []
    directCosts.forEach((cost, index) => {
      if (cost.amount <= 0) return
      const id = `${AUTO_BILL_PREFIX}direct:${cost.id}`
      const number = billNumberForDirect(event, index)
      if (storedManualNumbers.has(number)) return
      const paid = Math.min(cost.amount, paidAmountForBill(db, id, number))
      const attributed = costAttributionDate(cost.date, event)
      result.push({
        id,
        number,
        vendorId: cost.vendorId ?? "",
        eventId: event.id,
        date: attributed,
        // Tidak ada termin vendor eksplisit: ikut billDueDays kebijakan dividen.
        dueDate: addDays(attributed, billDueDays),
        amount: cost.amount,
        paidAmount: paid,
        status: billStatus(cost.amount, paid),
        directCostId: cost.id,
        auto: true,
      })
    })
    const consumables = event.consumables ?? []
    consumables.forEach((item, index) => {
      if (item.amount <= 0) return
      const id = `${AUTO_BILL_PREFIX}consumable:${item.id}`
      const number = billNumberForConsumable(event, index)
      if (storedManualNumbers.has(number)) return
      const paid = Math.min(item.amount, paidAmountForBill(db, id, number))
      const attributed = costAttributionDate(item.date, event)
      result.push({
        id,
        number,
        vendorId: item.vendorId ?? "",
        eventId: event.id,
        date: attributed,
        // Tidak ada termin vendor eksplisit: ikut billDueDays kebijakan dividen.
        dueDate: addDays(attributed, billDueDays),
        amount: item.amount,
        paidAmount: paid,
        status: billStatus(item.amount, paid),
        consumableId: item.id,
        auto: true,
      })
    })
  }

  // Receipt yang sudah ditagih vendor menghasilkan tagihan utang (BETA-046).
  // Biaya & akrual ditangani jurnal receipt, jadi bill ini murni penagih:
  // pembayaran lewat VendorPaymentDialog bekerja seperti bill biasa.
  const receiptBillNumbers = new Set<string>()
  for (const receipt of db.receipts) {
    if (receipt.status !== "billed" || receipt.total <= 0) continue
    const receiptDate = normalizeDate(receipt.date, todayIso())
    const billDate =
      receipt.billedDate && receipt.billedDate > receiptDate
        ? receipt.billedDate
        : receiptDate
    const number = receipt.invoiceNumber?.trim() || `BIL-${receipt.number}`
    if (storedManualNumbers.has(number) || receiptBillNumbers.has(number)) continue
    receiptBillNumbers.add(number)
    const id = `${AUTO_BILL_PREFIX}receipt:${receipt.id}`
    const paid = Math.min(receipt.total, paidAmountForBill(db, id, number))
    result.push({
      id,
      number,
      vendorId: receipt.vendorId,
      eventId: receipt.eventId,
      date: billDate,
      dueDate: addDays(billDate, billDueDays),
      amount: receipt.total,
      paidAmount: paid,
      status: billStatus(receipt.total, paid),
      receiptId: receipt.id,
      auto: true,
    })
  }

  return result
}

export function deriveVendorDeposits(db: Db): VendorDeposit[] {
  const manual = db.vendorDeposits.filter((deposit) => !isAutoVendorDeposit(deposit))
  const result: VendorDeposit[] = [...manual]
  const coveredRentalIds = new Set<string>()
  for (const deposit of manual) {
    if (deposit.rentalOrderId) coveredRentalIds.add(deposit.rentalOrderId)
  }
  const rentalByNumber = new Map(db.rentalOrders.map((order) => [order.number, order]))
  const rentalByVendor = db.rentalOrders
  // Deposit hanya diakui bila uangnya benar-benar keluar dari kas.
  for (const tx of db.cashTransactions) {
    if (tx.status !== "posted" || tx.type !== "payment") continue
    const isRentalDeposit = /^Deposit rental\b/.test(tx.description)
    const isVendorDeposit = /^Deposit vendor\b/.test(tx.description)
    if (!isRentalDeposit && !isVendorDeposit) continue
    const number = isRentalDeposit ? tx.description.replace(/^Deposit rental\s+/, "").trim() : ""
    const order = rentalByNumber.get(number)
    const rental =
      order ??
      (isRentalDeposit
        ? rentalByVendor.find(
            (row) =>
              row.vendorId === tx.vendorId &&
              (row.eventId === tx.eventId || !tx.eventId) &&
              row.deposit >= tx.amount
          )
        : undefined)
    if (rental) coveredRentalIds.add(rental.id)
    const id = `${AUTO_DEPOSIT_PREFIX}cash:${tx.id}`
    if (manual.some((deposit) => deposit.id === id)) continue
    const closed = rental
      ? rental.status === "returned" || rental.status === "completed" || !!rental.returnDate
      : false
    result.push({
      id,
      vendorId: tx.vendorId ?? rental?.vendorId ?? "",
      rentalOrderId: rental?.id,
      date: tx.date,
      amount: tx.amount,
      status: closed ? (rental?.depositStatus ?? "returned") : "held",
      auto: true,
    })
  }
  // Deposit kontraktual dari rental order: data lama tidak punya transaksi kas
  // "Deposit ...", jadi status deposit dicatat di rental.depositStatus.
  for (const order of db.rentalOrders) {
    if (order.deposit <= 0) continue
    if (coveredRentalIds.has(order.id)) continue
    if (result.some((deposit) => deposit.rentalOrderId === order.id)) continue
    result.push({
      id: `${AUTO_DEPOSIT_PREFIX}rental:${order.id}`,
      vendorId: order.vendorId,
      rentalOrderId: order.id,
      date: normalizeDate(order.startDate, todayIso()),
      amount: order.deposit,
      status: order.depositStatus,
      auto: true,
    })
  }
  return result
}

export function deriveCustomerInvoices(db: Db): CustomerInvoice[] {
  const manual = db.customerInvoices.filter((invoice) => !isAutoInvoice(invoice))
  const manualEventIds = new Set(manual.map((invoice) => invoice.eventId))
  const result: CustomerInvoice[] = [...manual]
  for (const event of db.events) {
    if (event.recognizedRevenue <= 0) continue
    if (manualEventIds.has(event.id)) continue
    const amount = event.recognizedRevenue
    const paid = Math.min(paidForEvent(db, event.id), amount)
    const status: CustomerInvoice["status"] =
      paid >= amount - 0.005 ? "paid" : paid > 0 ? "partial" : "unpaid"
    const invoiceDate = eventRecognizedDate(event)
    // Jatuh tempo invoice mengikuti termin terakhir (pelunasan); fallback tanggal event.
    const termDueDate =
      event.paymentTerms.at(-1)?.dueDate || event.eventDate || invoiceDate
    // BETA-028: jatuh tempo invoice tidak boleh mendahului tanggal invoice, tetapi
    // dueDate termin asli tetap dicatat di termDueDate supaya klaim tidak hilang.
    const dueDate = termDueDate < invoiceDate ? invoiceDate : termDueDate
    result.push({
      id: `${AUTO_INVOICE_PREFIX}${event.id}`,
      number: `INV-${event.code}`,
      eventId: event.id,
      customerId: event.customerId,
      date: invoiceDate,
      dueDate,
      termDueDate: termDueDate !== dueDate ? termDueDate : undefined,
      amount,
      paidAmount: paid,
      status,
    })
  }
  return result
}

export function deriveCustomerDeposits(db: Db): CustomerDeposit[] {
  const manual = db.customerDeposits.filter((deposit) => !isAutoCustomerDeposit(deposit))
  const manualEventIds = new Set(manual.map((deposit) => deposit.eventId))
  const defaultAccount = db.cashAccounts[0]?.id ?? "acckas"
  const result: CustomerDeposit[] = [...manual]
  for (const event of db.events) {
    if (event.dpReceived <= 0) continue
    if (manualEventIds.has(event.id)) continue
    const receipts = postedReceiptsForEvent(db, event.id)
    const date =
      receipts.find((tx) => /^DP\b/i.test(tx.description))?.date ??
      receipts[0]?.date ??
      event.eventDate ??
      todayIso()
    const accountId =
      receipts.find((tx) => tx.accountId)?.accountId ?? defaultAccount
    const applied =
      event.operationalStatus === "Completed"
        ? Math.min(event.dpReceived, event.recognizedRevenue)
        : event.operationalStatus === "Cancelled"
          ? Math.min(event.dpReceived, event.cancellationRevenue ?? event.dpReceived)
          : 0
    const status: CustomerDeposit["status"] =
      event.operationalStatus === "Completed"
        ? "applied"
        : event.operationalStatus === "Cancelled"
          ? "forfeited"
          : "open"
    result.push({
      id: `${AUTO_CUSTOMER_DEPOSIT_PREFIX}${event.id}`,
      eventId: event.id,
      customerId: event.customerId,
      date,
      amount: event.dpReceived,
      appliedAmount: applied,
      status,
      accountId,
      auto: true,
    })
  }
  return result
}

// ---------- Jurnal ----------

export function deriveJournalsFromTransactions(db: Db): JournalEntry[] {
  const preparedBills = db.vendorBills
  const preparedDeposits = db.vendorDeposits
  const drafts: Draft[] = []
  const usedEventIds = new Set(
    db.events
      .filter((event) => event.operationalStatus === "Completed")
      .map((event) => event.id)
  )
  const usages = applyAssetUsageCosts(db.assetUsages, db.assets, { usedEventIds })
  const eventsById = new Map(db.events.map((event) => [event.id, event]))
  const reversedAutoIds = new Set(
    db.journalEntries
      .filter((entry) => entry.sourceType === "reversal" && entry.status === "Posted")
      .map((entry) => entry.sourceId ?? "")
  )

  const add = (draft: Draft) => {
    const autoId = `auto:${draft.sourceType}:${draft.sourceId}`
    if (reversedAutoIds.has(autoId)) return
    const lines = draft.lines.filter(
      (line) => (line.debit ?? 0) > 0 || (line.credit ?? 0) > 0
    )
    if (lines.length === 0) return
    const totalDebit = lines.reduce((total, line) => total + (line.debit ?? 0), 0)
    const totalCredit = lines.reduce((total, line) => total + (line.credit ?? 0), 0)
    if (Math.abs(totalDebit - totalCredit) > 0.005) return
    if (isClosedPeriod(db, periodOfDate(draft.date))) return
    drafts.push({ ...draft, lines })
  }

  // 0. Saldo awal kas/bank -> modal
  const opening = db.cashAccounts.reduce((total, account) => total + account.openingBalance, 0)
  if (opening > 0) {
    const earliest = db.cashAccounts
      .map((account) => account.openingDate)
      .filter((date): date is string => !!date)
      .sort()[0]
    add({
      sourceType: "opening",
      sourceId: "cash-opening",
      date: earliest ?? `${db.cashAccounts[0]?.openingPeriod ?? "2026-01"}-01`,
      description: "Saldo awal kas & bank",
      lines: [
        { accountId: ACC.kas, debit: opening, description: "Saldo awal kas" },
        { accountId: ACC.modal, credit: opening, description: "Modal awal" },
      ],
    })
  }

  // 1. Penerimaan kas customer / modal / lain-lain
  for (const tx of db.cashTransactions) {
    if (tx.status !== "posted") continue
    if (tx.type === "capital") {
      add({
        sourceType: "receipt",
        sourceId: tx.id,
        date: tx.date,
        description: tx.description,
        lines: [
          { accountId: ACC.kas, debit: tx.amount },
          { accountId: ACC.modal, credit: tx.amount, description: tx.description },
        ],
      })
      continue
    }
    if (tx.type !== "receipt") continue
    const isAllocation = tx.description.startsWith("Alokasi pembayaran")
    const isDepositRefund = tx.description.startsWith("Pengembalian deposit")
    if (isDepositRefund) {
      add({
        sourceType: "receipt",
        sourceId: tx.id,
        date: tx.date,
        description: tx.description,
        eventId: tx.eventId,
        lines: [
          { accountId: ACC.kas, debit: tx.amount, description: "Deposit vendor kembali" },
          { accountId: ACC.jaminan, credit: tx.amount, description: "Uang jaminan vendor" },
        ],
      })
      continue
    }
    const event = tx.eventId ? eventsById.get(tx.eventId) : undefined
    if (event) {
      const recognized = event.recognizedRevenue > 0 && tx.date >= eventRecognizedDate(event)
      const toReceivable = recognized || isAllocation
      add({
        sourceType: "receipt",
        sourceId: tx.id,
        date: tx.date,
        description: tx.description,
        eventId: event.id,
        lines: [
          { accountId: ACC.kas, debit: tx.amount, description: tx.description },
          {
            accountId: toReceivable ? ACC.piutang : ACC.dp,
            credit: tx.amount,
            description: toReceivable
              ? "Pelunasan piutang pelanggan"
              : "Uang muka pelanggan (DP)",
          },
        ],
      })
      continue
    }
    if (isAllocation) {
      add({
        sourceType: "receipt",
        sourceId: tx.id,
        date: tx.date,
        description: tx.description,
        lines: [
          { accountId: ACC.kas, debit: tx.amount },
          { accountId: ACC.piutang, credit: tx.amount, description: "Pelunasan piutang" },
        ],
      })
      continue
    }
    const creditAccount = /(bunga|pendapatan lain)/i.test(tx.description)
      ? ACC.pendapatanLain
      : ACC.pendapatan
    add({
      sourceType: "receipt",
      sourceId: tx.id,
      date: tx.date,
      description: tx.description,
      lines: [
        { accountId: ACC.kas, debit: tx.amount },
        { accountId: creditAccount, credit: tx.amount, description: tx.description },
      ],
    })
  }

  // 2. Kas keluar: deposit vendor, biaya bank/operasional, dividen
  for (const tx of db.cashTransactions) {
    if (tx.status !== "posted") continue
    if (tx.type === "payment") {
      if (
        tx.description.startsWith("Deposit rental") ||
        tx.description.startsWith("Deposit vendor")
      ) {
        add({
          sourceType: "payment",
          sourceId: tx.id,
          date: tx.date,
          description: tx.description,
          eventId: tx.eventId,
          lines: [
            { accountId: ACC.jaminan, debit: tx.amount, description: "Deposit / jaminan vendor" },
            { accountId: ACC.kas, credit: tx.amount },
          ],
        })
        continue
      }
      // assetId = pembelian aset tetap — dijurnal Dr 1500 / Cr 1100 di seksi 2c,
      // bukan overhead (BETA-054).
      if (tx.billId || tx.assetId || /^Bayar tagihan\b/i.test(tx.description)) continue // ditangani di bagian utang vendor
      const isBankFee = /(biaya transfer|admin bank|biaya bank)/i.test(tx.description)
      add({
        sourceType: "payment",
        sourceId: tx.id,
        date: tx.date,
        description: tx.description,
        eventId: tx.eventId,
        lines: [
          {
            accountId: isBankFee ? ACC.bebanBank : ACC.overhead,
            debit: tx.amount,
            description: tx.description,
          },
          { accountId: ACC.kas, credit: tx.amount },
        ],
      })
    }
    if (tx.type === "dividend") {
      add({
        sourceType: "payment",
        sourceId: tx.id,
        date: tx.date,
        description: tx.description,
        lines: [
          { accountId: ACC.prive, debit: tx.amount },
          { accountId: ACC.kas, credit: tx.amount },
        ],
      })
    }
    if (tx.type === "dividend_reversal") {
      // Reversal dividen = uang masuk kembali, jurnal mirror Dr 1100 / Cr 3200.
      add({
        sourceType: "payment",
        sourceId: tx.id,
        date: tx.date,
        description: tx.description,
        lines: [
          { accountId: ACC.kas, debit: tx.amount },
          { accountId: ACC.prive, credit: tx.amount },
        ],
      })
    }
  }

  // 2c. Pembelian aset tetap (BETA-054): kas keluar -> Aset Tetap / Kas.
  for (const tx of db.cashTransactions) {
    if (tx.status !== "posted" || tx.type !== "payment" || !tx.assetId) continue
    add({
      sourceType: "payment",
      sourceId: tx.id,
      date: tx.date,
      description: tx.description,
      lines: [
        { accountId: ACC.aset, debit: tx.amount, description: tx.description },
        { accountId: ACC.kas, credit: tx.amount },
      ],
    })
  }

  // 2b. Penerimaan vendor tanpa invoice (accrued) -> PDP / biaya akrual.
  // Receipt billed tetap membentuk jurnal biaya yang sama (biaya timbul saat
  // penerimaan), ditambah reklasifikasi akrual -> utang vendor saat invoice datang.
  for (const receipt of db.receipts) {
    if (
      (receipt.status !== "accrued" && receipt.status !== "billed") ||
      receipt.total <= 0
    ) {
      continue
    }
    const receiptEvent = receipt.eventId ? eventsById.get(receipt.eventId) : undefined
    const receiptDate = normalizeDate(receipt.date, todayIso())
    add({
      sourceType: "inventory",
      sourceId: `receipt:${receipt.id}`,
      date: receiptEvent ? costAttributionDate(receiptDate, receiptEvent) : receiptDate,
      description:
        receipt.status === "billed"
          ? `Penerimaan ${receipt.number}${receipt.invoiceNumber ? ` — invoice ${receipt.invoiceNumber}` : ""}`
          : `Penerimaan tanpa invoice ${receipt.number}`,
      eventId: receipt.eventId,
      lines: [
        {
          accountId: receipt.eventId ? ACC.pdp : ACC.overhead,
          debit: receipt.total,
          description: receipt.number,
        },
        { accountId: ACC.akrual, credit: receipt.total, description: "Biaya akrual" },
      ],
    })
    if (receipt.status === "billed") {
      const billDate = normalizeDate(receipt.billedDate, receiptDate)
      add({
        sourceType: "inventory",
        sourceId: `receipt-billed:${receipt.id}`,
        date: billDate > receiptDate ? billDate : receiptDate,
        description: `Tagihan vendor untuk ${receipt.number}`,
        eventId: receipt.eventId,
        lines: [
          { accountId: ACC.akrual, debit: receipt.total, description: "Akrual dilunasi tagihan" },
          { accountId: ACC.utangVendor, credit: receipt.total, description: "Utang vendor" },
        ],
      })
    }
  }

  // 3. Biaya eksternal event -> PDP / utang vendor
  for (const event of db.events) {
    const fallbackDate = event.eventDate || todayIso()
    for (const item of event.consumables ?? []) {
      if (item.amount <= 0) continue
      add({
        sourceType: "inventory",
        sourceId: `consumable:${item.id}`,
        date: costAttributionDate(item.date, event),
        description: `Consumable ${item.name} ${event.code}`,
        eventId: event.id,
        lines: [
          { accountId: ACC.pdp, debit: item.amount, description: item.name },
          { accountId: ACC.utangVendor, credit: item.amount, description: "Utang vendor" },
        ],
      })
    }
    for (const cost of event.directCosts ?? []) {
      if (cost.amount <= 0) continue
      add({
        sourceType: "inventory",
        sourceId: `direct:${cost.id}`,
        date: costAttributionDate(cost.date, event),
        description: `Biaya langsung ${cost.description} ${event.code}`,
        eventId: event.id,
        lines: [
          { accountId: ACC.pdp, debit: cost.amount, description: cost.description },
          { accountId: ACC.utangVendor, credit: cost.amount, description: "Utang vendor" },
        ],
      })
    }
  }

  for (const order of db.rentalOrders) {
    const event = eventsById.get(order.eventId)
    const fallbackDate = event?.eventDate || todayIso()
    if (order.total > 0) {
      add({
        sourceType: "inventory",
        sourceId: order.id,
        date: event ? costAttributionDate(order.startDate, event) : normalizeDate(order.startDate, fallbackDate),
        description: `Rental ${order.number}${event ? ` ${event.code}` : ""}`,
        eventId: order.eventId,
        lines: [
          { accountId: ACC.pdp, debit: order.total, description: `Rental ${order.number}` },
          { accountId: ACC.utangVendor, credit: order.total, description: "Utang vendor" },
        ],
      })
    }
  }

  // 3b. Biaya pemakaian aset sendiri -> PDP / akumulasi penyusutan (per unit usage)
  for (const usage of usages) {
    const cost = usage.allocatedCost ?? 0
    if (cost <= 0) continue
    const event = eventsById.get(usage.eventId)
    add({
      sourceType: "inventory",
      sourceId: `asset-usage:${usage.id}`,
      date: event
        ? costAttributionDate(usage.outDate ?? usage.startDate, event)
        : normalizeDate(usage.outDate ?? usage.startDate, todayIso()),
      description: `Pemakaian aset ${db.assets.find((asset) => asset.id === usage.assetId)?.name ?? usage.assetId}${event ? ` ${event.code}` : ""}`,
      eventId: usage.eventId,
      lines: [
        { accountId: ACC.pdp, debit: cost, description: "Biaya pemakaian aset" },
        {
          accountId: ACC.akumPenyusutan,
          credit: cost,
          description: "Akumulasi penyusutan aset",
        },
      ],
    })
  }

  // 3c. Potongan deposit rental (hanya bila deposit memang sudah dibayar via kas).
  // Biaya kerusakan milik event -> PDP (tersapu ke HPP/WIP hangus saat event
  // diakui/dibatalkan), sama seperti biaya langsung — bukan overhead (BETA-040).
  for (const order of db.rentalOrders) {
    const deduction = order.depositDeduction ?? 0
    if (!order.returnDate || deduction <= 0) continue
    const depositPaid = depositPaidForRental(db, order)
    if (depositPaid <= 0) continue
    const deductionEvent = eventsById.get(order.eventId)
    add({
      sourceType: "inventory",
      sourceId: `deposit-deduction:${order.id}`,
      date: deductionEvent
        ? costAttributionDate(order.returnDate, deductionEvent)
        : order.returnDate,
      description: `Potongan deposit rental ${order.number}`,
      eventId: order.eventId,
      lines: [
        {
          accountId: deductionEvent ? ACC.pdp : ACC.perawatan,
          debit: deduction,
          description: "Potongan deposit (kerusakan)",
        },
        { accountId: ACC.jaminan, credit: deduction, description: "Uang jaminan vendor" },
      ],
    })
  }

  // (Deposit vendor manual sudah ditangani dari transaksi kas keluar di langkah 2)

  // 4. Pengakuan pendapatan & HPP saat Complete Service, serta pembatalan
  for (const event of db.events) {
    // Event Cancelled tidak boleh lolos ke sini — pengakuannya diambil dari
    // snapshot recognitionBeforeCancel di blok cancel-ar/cancel-reverse
    // supaya sourceId complete:* tidak dobel.
    if (event.recognizedRevenue > 0 && event.operationalStatus !== "Cancelled") {
      const date = eventRecognizedDate(event)
      const hpp = roundedEventActual(event, usages, db.rentalOrders, db.receipts)
      // Hanya penerimaan SEBELUM tanggal pengakuan yang mengendap di 2100 (DP)
      // dan boleh direklasifikasi ke piutang di jurnal ini. Penerimaan di/tanggal
      // sesudah pengakuan sudah mengkredit 1200 langsung di jurnal receipt, dan
      // alokasi pembayaran selalu ke 1200 — memasukkannya ke `applied` akan
      // menghitung piutang dua kali (BETA-052).
      const paidBefore = postedReceiptsForEvent(db, event.id)
        .filter(
          (tx) => tx.date < date && !tx.description.startsWith("Alokasi pembayaran")
        )
        .reduce((total, tx) => total + tx.amount, 0)
      const applied = Math.min(paidBefore, event.recognizedRevenue)
      add({
        sourceType: "service",
        sourceId: `complete:${event.id}`,
        date,
        description: `Pengakuan pendapatan & HPP ${event.code}`,
        eventId: event.id,
        lines: [
          { accountId: ACC.piutang, debit: event.recognizedRevenue, description: "Piutang usaha" },
          { accountId: ACC.pendapatan, credit: event.recognizedRevenue, description: "Pendapatan event" },
          { accountId: ACC.dp, debit: applied, description: "Penerapan DP ke piutang" },
          { accountId: ACC.piutang, credit: applied, description: "Penerapan DP ke piutang" },
          { accountId: ACC.hpp, debit: hpp, description: "HPP event dari PDP" },
          { accountId: ACC.pdp, credit: hpp, description: "PDP ke HPP" },
        ],
      })
    }
    // QA-059: event yang di-cancel SETELAH diakui tetap menampilkan jurnal
    // pengakuan & HPP (diambil dari snapshot recognitionBeforeCancel) plus
    // jurnal pembalik eksplisit — jejak audit, bukan hapus diam-diam.
    const cancelSnapshot =
      event.operationalStatus === "Cancelled"
        ? event.recognitionBeforeCancel
        : undefined
    if (cancelSnapshot && cancelSnapshot.recognizedRevenue > 0) {
      const recognizedAt =
        cancelSnapshot.recognizedDate ?? (event.eventDate || todayIso())
      const hpp = cancelSnapshot.actualHpp
      const paidBefore = postedReceiptsForEvent(db, event.id)
        .filter(
          (tx) =>
            tx.date < recognizedAt &&
            !tx.description.startsWith("Alokasi pembayaran")
        )
        .reduce((total, tx) => total + tx.amount, 0)
      const applied = Math.min(paidBefore, cancelSnapshot.recognizedRevenue)
      const completeLines: JournalLineInput[] = [
        {
          accountId: ACC.piutang,
          debit: cancelSnapshot.recognizedRevenue,
          description: "Piutang usaha",
        },
        {
          accountId: ACC.pendapatan,
          credit: cancelSnapshot.recognizedRevenue,
          description: "Pendapatan event",
        },
        {
          accountId: ACC.dp,
          debit: applied,
          description: "Penerapan DP ke piutang",
        },
        {
          accountId: ACC.piutang,
          credit: applied,
          description: "Penerapan DP ke piutang",
        },
        { accountId: ACC.hpp, debit: hpp, description: "HPP event dari PDP" },
        { accountId: ACC.pdp, credit: hpp, description: "PDP ke HPP" },
      ]
      add({
        sourceType: "service",
        sourceId: `complete:${event.id}`,
        date: recognizedAt,
        description: `Pengakuan pendapatan & HPP ${event.code}`,
        eventId: event.id,
        lines: completeLines,
      })
      const cancelledAt = eventCancelledDate(event)
      add({
        sourceType: "service",
        sourceId: `cancel-reverse:${event.id}`,
        date: cancelledAt,
        description: `Pembalikan pengakuan ${event.code}`,
        eventId: event.id,
        lines: completeLines
          .filter((line) => (line.debit ?? 0) > 0 || (line.credit ?? 0) > 0)
          .map((line) => ({
            accountId: line.accountId,
            debit: line.credit,
            credit: line.debit,
            description: line.description,
          })),
      })
      // Alokasi yang invoice tujuannya sudah tidak ada (mis. auto-ci ikut
      // hilang saat cancel) tetap mengkredit 1200 tanpa pasangan — pindahkan
      // ke liabilitas customer (2100) supaya dana bisa dikembalikan.
      const survivingInvoiceKeys = new Set(
        db.customerInvoices
          .filter((invoice) => invoice.eventId === event.id)
          .map((invoice) => `Alokasi pembayaran ${invoice.number}`)
      )
      const orphanAr = postedReceiptsForEvent(db, event.id)
        .filter(
          (tx) =>
            tx.description.startsWith("Alokasi pembayaran ") &&
            !survivingInvoiceKeys.has(tx.description)
        )
        .reduce((total, tx) => total + tx.amount, 0)
      if (orphanAr > 0) {
        add({
          sourceType: "service",
          sourceId: `cancel-ar:${event.id}`,
          date: cancelledAt,
          description: `Pelunasan piutang ${event.code} — event dibatalkan`,
          eventId: event.id,
          lines: [
            {
              accountId: ACC.piutang,
              debit: orphanAr,
              description: "Piutang ditutup",
            },
            {
              accountId: ACC.dp,
              credit: orphanAr,
              description: "Dana customer dikembalikan",
            },
          ],
        })
      }
    }
    if (event.operationalStatus === "Cancelled") {
      const date = eventCancelledDate(event)
      if (event.cancellationRevenue && event.cancellationRevenue > 0) {
        add({
          sourceType: "service",
          sourceId: `cancel:${event.id}`,
          date,
          description: `Pembatalan ${event.code} — DP hangus`,
          eventId: event.id,
          lines: [
            { accountId: ACC.dp, debit: event.cancellationRevenue, description: "DP hangus" },
            {
              accountId: ACC.pembatalan,
              credit: event.cancellationRevenue,
              description: "Pendapatan pembatalan",
            },
          ],
        })
      }
      // BETA-059: WIP hangus dibebankan untuk SEMUA event batal — termasuk
      // yang tanpa DP hangus (cancellationRevenue = 0).
      const wip = roundedEventActual(event, usages, db.rentalOrders, db.receipts)
      if (wip > 0) {
        add({
          sourceType: "service",
          sourceId: `cancel-wip:${event.id}`,
          date,
          description: `WIP hangus ${event.code}`,
          eventId: event.id,
          lines: [
            { accountId: ACC.wipHangus, debit: wip, description: "WIP hangus" },
            { accountId: ACC.pdp, credit: wip, description: "PDP dibebankan" },
          ],
        })
      }
    }
  }

  // 5. Penyusutan bulanan (bila ada entri)
  const depreciationByPeriod = new Map<string, number>()
  for (const entry of db.depreciationEntries) {
    depreciationByPeriod.set(
      entry.period,
      (depreciationByPeriod.get(entry.period) ?? 0) + entry.amount
    )
  }
  for (const [period, amount] of depreciationByPeriod) {
    if (amount <= 0) continue
    add({
      sourceType: "depreciation",
      sourceId: `dep:${period}`,
      date: lastDayOfMonth(period),
      description: `Penyusutan aset periode ${period}`,
      lines: [
        { accountId: ACC.penyusutan, debit: amount },
        { accountId: ACC.akumPenyusutan, credit: amount },
      ],
    })
  }

  // 6. Tagihan vendor manual (tanpa rental/direct/consumable/receipt)
  const billedReceiptNumbers = new Set(
    db.receipts
      .filter((receipt) => receipt.status === "billed" && !!receipt.invoiceNumber?.trim())
      .map((receipt) => receipt.invoiceNumber!.trim())
  )
  for (const bill of preparedBills) {
    if (
      bill.rentalOrderId ||
      bill.directCostId ||
      bill.consumableId ||
      bill.receiptId ||
      billedReceiptNumbers.has(bill.number)
    ) {
      // Bill dari receipt billed: biaya sudah diakui jurnal receipt dan akrual
      // sudah direklasifikasi ke 2200 — jangan debit biaya/utang dua kali.
      continue
    }
    if (bill.amount <= 0) continue
    add({
      sourceType: "inventory",
      sourceId: `vendor-bill:${bill.id}`,
      date: normalizeDate(bill.date, todayIso()),
      description: `Tagihan vendor ${bill.number}${bill.eventId ? ` ${eventsById.get(bill.eventId)?.code ?? ""}` : ""}`.trim(),
      eventId: bill.eventId,
      lines: [
        {
          accountId: bill.eventId ? ACC.pdp : ACC.overhead,
          debit: bill.amount,
          description: bill.number,
        },
        { accountId: ACC.utangVendor, credit: bill.amount, description: "Utang vendor" },
      ],
    })
  }

  // 7. Pembayaran tagihan vendor (kas keluar, mengurangi utang vendor)
  for (const tx of db.cashTransactions) {
    if (tx.status !== "posted" || tx.type !== "payment") continue
    const linkedBill = tx.billId
      ? preparedBills.find((bill) => bill.id === tx.billId)
      : /^Bayar tagihan\b/i.test(tx.description)
        ? preparedBills.find((bill) => tx.description === `Bayar tagihan ${bill.number}`)
        : undefined
    if (!linkedBill) continue
    add({
      sourceType: "payment",
      sourceId: tx.id,
      date: tx.date,
      description: tx.description,
      eventId: tx.eventId ?? linkedBill.eventId,
      lines: [
        { accountId: ACC.utangVendor, debit: tx.amount, description: tx.description },
        { accountId: ACC.kas, credit: tx.amount },
      ],
    })
  }

  return materializeDrafts(db, drafts)
}

export function depositPaidForRental(db: Db, order: { id: string; vendorId: string; eventId?: string; deposit: number; number?: string }) {
  return db.cashTransactions
    .filter(
      (tx) =>
        tx.status === "posted" &&
        tx.type === "payment" &&
        (tx.description === `Deposit rental ${order.number}` ||
          (tx.description.startsWith("Deposit rental") && tx.vendorId === order.vendorId && tx.amount <= order.deposit))
    )
    .reduce((total, tx) => total + tx.amount, 0)
}

function materializeDrafts(db: Db, drafts: Draft[]): JournalEntry[] {
  const entries: JournalEntry[] = []
  const counters = new Map<string, number>()
  // Hanya nomor yang benar-benar bertahan di store yang mengunci penomoran:
  // jurnal manual dan jurnal auto berstatus Reversed (jejak audit). Jurnal auto
  // yang akan diturunkan ulang TIDAK ikut — nomornya dipertahankan per id di
  // bawah supaya prepareDb idempoten (tidak ada write-loop lintas tab).
  const usedNumbers = new Set(
    db.journalEntries
      .filter((entry) => !isAutoJournal(entry) || entry.status === "Reversed")
      .map((entry) => entry.number)
  )
  const storedAutoNumbers = new Map<string, string>(
    db.journalEntries
      .filter((entry) => isAutoJournal(entry) && entry.status !== "Reversed")
      .map((entry) => [`auto:${entry.sourceType}:${entry.sourceId}`, entry.number])
  )
  for (const draft of drafts) {
    const period = periodOfDate(draft.date)
    const prefix = `J${period.replace("-", "")}`
    const autoId = `auto:${draft.sourceType}:${draft.sourceId}`
    const kept = storedAutoNumbers.get(autoId)
    let number = ""
    if (kept && kept.startsWith(prefix) && !usedNumbers.has(kept)) {
      number = kept
      usedNumbers.add(number)
    } else {
      let sequence = counters.get(period) ?? 0
      do {
        sequence++
        number = `${prefix}${String(sequence).padStart(4, "0")}`
      } while (usedNumbers.has(number))
      counters.set(period, sequence)
      usedNumbers.add(number)
    }
    entries.push({
      id: `auto:${draft.sourceType}:${draft.sourceId}`,
      number,
      date: draft.date,
      period,
      description: draft.description,
      sourceType: draft.sourceType,
      sourceId: draft.sourceId,
      eventId: draft.eventId,
      status: "Posted",
      lines: draft.lines.map((line) => toLine(db, line)),
    })
  }
  return entries
}

// ---------- Normalisasi status pemakaian aset & recovery target ----------

/**
 * Status lifecycle pemakaian aset (BETA-004/013), diturunkan — bukan disimpan:
 * - returnDate terisi            → returned (alat benar-benar kembali)
 * - event Completed/Cancelled    → released: status returned, status sebelumnya
 *   disimpan di statusBeforeRelease supaya undoComplete/undoCancel memulihkan.
 * - event kembali aktif          → statusBeforeRelease dipulihkan.
 * - reserved + outDate terisi    → out (tanggal keluar aktual selalu menang).
 */
function normalizeAssetUsageStatuses(
  events: EventRecord[],
  usages: AssetUsage[]
): AssetUsage[] {
  const eventsById = new Map(events.map((event) => [event.id, event]))
  return usages.map((usage) => {
    const event = eventsById.get(usage.eventId)
    const closed =
      event?.operationalStatus === "Completed" || event?.operationalStatus === "Cancelled"
    let status = usage.status ?? "reserved"
    let statusBeforeRelease = usage.statusBeforeRelease
    if (usage.returnDate) {
      status = "returned"
      statusBeforeRelease = undefined
    } else if (closed && status !== "returned") {
      statusBeforeRelease = statusBeforeRelease ?? (status as NonNullable<AssetUsage["statusBeforeRelease"]>)
      status = "returned"
    } else if (!closed && statusBeforeRelease) {
      status = statusBeforeRelease
      statusBeforeRelease = undefined
    } else if (status === "reserved" && usage.outDate) {
      status = "out"
    }
    if (status === usage.status && statusBeforeRelease === usage.statusBeforeRelease) {
      return usage
    }
    return { ...usage, status, statusBeforeRelease }
  })
}

/** Event Completed: semua pemakaian tercatat dianggap benar-benar terpakai (HPP). */
export function usedEventIdsForCosting(db: Db): Set<string> {
  return new Set(
    db.events
      .filter((event) => event.operationalStatus === "Completed")
      .map((event) => event.id)
  )
}

/** Cost recovery selalu dihitung ulang dari pemakaian aktual (BETA-018). */
function deriveRecoveryTargets(db: Db): RecoveryTarget[] {
  const completedEventIds = new Set(
    db.events
      .filter((event) => event.operationalStatus === "Completed")
      .map((event) => event.id)
  )
  // Sama dengan predikat costing: usage yang dilepas dari event Cancelled tanpa
  // tanggal aktual tidak dianggap pernah dipakai.
  const wasUsed = (usage: AssetUsage) =>
    !!(
      usage.outDate ||
      usage.returnDate ||
      usage.status === "out" ||
      completedEventIds.has(usage.eventId) ||
      (usage.status === "returned" && !usage.statusBeforeRelease)
    )
  const usagesByAsset = new Map<string, AssetUsage[]>()
  for (const usage of db.assetUsages) {
    const list = usagesByAsset.get(usage.assetId) ?? []
    list.push(usage)
    usagesByAsset.set(usage.assetId, list)
  }
  return db.recoveryTargets.map((target) => {
    const used = usagesByAsset.get(target.assetId) ?? []
    // BETA-061: actualUses = total qty unit terpakai (bukan jumlah baris),
    // parity recoveryProgress di convex/lib/recovery.
    const actualUses = round2(
      used
        .filter((usage) => wasUsed(usage))
        .reduce((total, usage) => total + Math.max(usage.qty || 0, 0), 0)
    )
    const accumulatedRecovery = round2(actualUses * target.tariffPerUse)
    const remaining = Math.max(0, round2(target.targetAmount - accumulatedRecovery))
    const progressPercent =
      target.targetAmount > 0
        ? Math.min(100, Math.round((accumulatedRecovery / target.targetAmount) * 100))
        : 0
    const status: RecoveryTarget["status"] =
      target.targetAmount > 0 && accumulatedRecovery >= target.targetAmount
        ? "achieved"
        : "in_progress"
    if (
      actualUses === target.actualUses &&
      accumulatedRecovery === target.accumulatedRecovery &&
      status === target.status
    ) {
      return target
    }
    return { ...target, actualUses, accumulatedRecovery, remaining, progressPercent, status }
  })
}

/**
 * monthlyDepreciation & bookValue selalu diturunkan dari field master (BETA-018).
 * BETA-061: bookValue = acquisitionCost − accumulatedDepreciation − biaya
 * pemakaian aset terakumulasi (Σ allocatedCost), parity convex/lib/derive.
 */
function normalizeAssetForBooks(
  asset: Db["assets"][number],
  usageCost = 0
): Db["assets"][number] {
  const life = asset.usefulLifeMonths || 0
  const monthlyDepreciation =
    life > 0
      ? round2(Math.max(0, asset.acquisitionCost - asset.residualValue) / life)
      : asset.monthlyDepreciation
  const bookValue = round2(
    asset.acquisitionCost - asset.accumulatedDepreciation - usageCost
  )
  if (monthlyDepreciation === asset.monthlyDepreciation && bookValue === asset.bookValue) {
    return asset
  }
  return { ...asset, monthlyDepreciation, bookValue }
}

// ---------- Gabungkan sumber manual + turunan ----------

/**
 * Satu pintu: gabungkan data tersimpan (manual) dengan hasil derivasi
 * (jurnal, utang vendor, deposit, invoice/DP customer). Murni & idempoten.
 */
function earliestActivityDate(db: Db): string {
  const dates: string[] = []
  for (const tx of db.cashTransactions) dates.push(tx.date)
  for (const event of db.events) {
    dates.push(event.eventDate)
    for (const cost of event.directCosts ?? []) dates.push(cost.date)
    for (const item of event.consumables ?? []) dates.push(item.date)
  }
  for (const order of db.rentalOrders) dates.push(order.startDate)
  for (const usage of db.assetUsages) dates.push(usage.outDate ?? usage.startDate ?? "")
  for (const receipt of db.receipts) dates.push(receipt.date)
  for (const order of db.purchaseOrders) dates.push(order.date)
  for (const entry of db.depreciationEntries) dates.push(`${entry.period}-01`)
  const valid = dates.filter((date) => /^\d{4}-\d{2}/.test(date)).sort()
  return valid[0] ?? todayIso()
}

/** Sinkronkan totalPaid, paymentStatus, dan status termin dari transaksi kas. */
function withPaymentState(event: EventRecord, db: Db): EventRecord {
  const fromCash = paidForEvent(db, event.id)
  // BETA-023: kas adalah satu-satunya sumber kebenaran; nilai totalPaid tersimpan
  // yang basi/dobel tidak lagi dipertahankan.
  const totalPaid = fromCash
  // BETA-044: untuk event yang revenue-nya sudah diakui, status termin mengikuti
  // termin kontrak saat pengakuan (recognizedTerms), bukan termin hasil revisi
  // kontrak setelah selesai. Data lama tanpa snapshot: termin terakhir menampung
  // selisih recognizedRevenue terhadap termin sebelumnya.
  const recognized = event.recognizedRevenue > 0
  const termBasis = recognized
    ? event.recognizedTerms?.length
      ? event.recognizedTerms
      : event.paymentTerms.map((term, index, terms) =>
          index === terms.length - 1
            ? {
                ...term,
                amount: Math.max(
                  0,
                  round2(
                    event.recognizedRevenue -
                      terms.slice(0, -1).reduce((total, row) => total + row.amount, 0)
                  )
                ),
              }
            : term
        )
    : event.paymentTerms
  let remaining = totalPaid
  const basisStatuses = termBasis.map((term) => {
    if (remaining <= 0) return "Unpaid" as const
    if (remaining >= term.amount - 0.005) {
      remaining -= term.amount
      return "Paid" as const
    }
    remaining = 0
    return "Partial" as const
  })
  const paymentTerms = event.paymentTerms.map((term, index) => ({
    ...term,
    status: basisStatuses[index] ?? "Unpaid",
  }))
  // BETA-044: patokan lunas = pendapatan yang diakui (bukan contractValue yang
  // bisa direvisi naik setelah Completed). Kontrak 250→280 jt dengan pembayaran
  // 250 jt tetap Paid; selisih revisi tidak menagih piutang fiktif.
  const expectedAmount =
    event.recognizedRevenue > 0 ? event.recognizedRevenue : event.contractValue
  const paymentStatus: EventRecord["paymentStatus"] =
    event.operationalStatus === "Cancelled"
      ? event.paymentStatus
      : expectedAmount > 0 && totalPaid >= expectedAmount - 0.005
        ? "Paid"
        : totalPaid > 0
          ? "Partial"
          : "Unpaid"
  return { ...event, totalPaid, paymentStatus, paymentTerms }
}

export function prepareDb(db: Db): Db {
  // BETA-041: tanggal saldo awal selalu diturunkan dari periode aktivitas
  // paling awal (bukan tanggal hari ini / nilai basi tersimpan), supaya jurnal
  // opening masuk periode yang benar dan Neraca memuat Kas & Modal sejak awal.
  const earliest = earliestActivityDate(db)
  const openingPeriod = earliest.slice(0, 7)
  const cashAccounts = db.cashAccounts.map((account) => ({
    ...account,
    openingPeriod,
    openingDate: `${openingPeriod}-01`,
  }))
  const ledgerAccounts: LedgerAccount[] = [
    ...db.ledgerAccounts,
    ...defaultLedgerAccounts.filter(
      (account) => !db.ledgerAccounts.some((item) => item.id === account.id)
    ),
  ]
  const events = db.events.map((event) => {
    const withState = withPaymentState(event, db)
    // BETA-019: baseline event selalu sama dengan total baseline budget lines.
    const baseline =
      withState.budgetLines.length > 0
        ? round2(
            withState.budgetLines.reduce(
              (total, line) => total + (line.baselineAmount || 0),
              0
            )
          )
        : withState.budgetBaseline
    return baseline === withState.budgetBaseline
      ? withState
      : { ...withState, budgetBaseline: baseline }
  })
  const cancelledEventIds = new Set(
    events.filter((event) => event.operationalStatus === "Cancelled").map((event) => event.id)
  )
  const completedEventIds = new Set(
    events.filter((event) => event.operationalStatus === "Completed").map((event) => event.id)
  )
  const rentalOrders = db.rentalOrders.map((order) =>
    cancelledEventIds.has(order.eventId) && (order.status === "reserved" || order.status === "active")
      ? { ...order, status: "returned" as const }
      : order
  )
  const normalizedUsages = normalizeAssetUsageStatuses(events, db.assetUsages)
  const assetUsages = markConflicts(
    applyAssetUsageCosts(normalizedUsages, db.assets, { usedEventIds: completedEventIds }),
    db.assets
  )
  // BETA-061: total biaya pemakaian per aset untuk bookValue.
  const usageCostByAsset = new Map<string, number>()
  for (const usage of assetUsages) {
    const cost = usage.allocatedCost ?? 0
    if (cost > 0) {
      usageCostByAsset.set(
        usage.assetId,
        round2((usageCostByAsset.get(usage.assetId) ?? 0) + cost)
      )
    }
  }
  const assets = db.assets.map((asset) =>
    normalizeAssetForBooks(asset, usageCostByAsset.get(asset.id) ?? 0)
  )
  // actualHpp event yang revenue-nya sudah diakui selalu sinkron dengan biaya
  // aktual; actualTotal per budget line = padanan budgetLineActual (BETA-057 —
  // actualAmount tetap input manual, jangan ditimpa).
  const syncedEvents = events.map((event) => {
    const withActuals: EventRecord = {
      ...event,
      budgetLines: event.budgetLines.map((line) => ({
        ...line,
        actualTotal: budgetLineActual(line, event, rentalOrders),
      })),
    }
    return event.recognizedRevenue > 0
      ? {
          ...withActuals,
          actualHpp: roundedEventActual(withActuals, assetUsages, rentalOrders, db.receipts),
        }
      : withActuals
  })
  const base: Db = {
    ...db,
    ledgerAccounts,
    cashAccounts,
    events: syncedEvents,
    rentalOrders,
    assetUsages,
    assets,
  }

  const vendorBills = deriveVendorBills(base)
  const vendorDeposits = deriveVendorDeposits(base)
  const customerInvoices = deriveCustomerInvoices(base)
  const customerDeposits = deriveCustomerDeposits(base)
  const recoveryTargets = deriveRecoveryTargets(base)
  const withCollections: Db = {
    ...base,
    vendorBills,
    vendorDeposits,
    customerInvoices,
    customerDeposits,
    recoveryTargets,
  }

  // Jurnal manual + jurnal otomatis yang sudah dibalik (status Reversed) tetap disimpan sebagai jejak audit.
  const manualJournals = db.journalEntries.filter(
    (entry) => !isAutoJournal(entry) || entry.status === "Reversed"
  )
  // Jurnal auto Posted di periode Closed dibekukan: draft-nya tidak
  // diregenerasi (add() meng-skip), jadi salin apa adanya dari simpanan
  // — parity deriveSync.syncJournals. Tanpa ini laporan menjadi Rp 0.
  const frozenAutoJournals = db.journalEntries.filter(
    (entry) =>
      isAutoJournal(entry) &&
      entry.status !== "Reversed" &&
      isClosedPeriod(db, entry.period)
  )
  const frozenIds = new Set(frozenAutoJournals.map((entry) => entry.id))
  const autoJournals = deriveJournalsFromTransactions(withCollections).filter(
    (entry) =>
      !manualJournals.some((manual) => manual.id === entry.id) &&
      !frozenIds.has(entry.id)
  )
  return {
    ...withCollections,
    journalEntries: [...manualJournals, ...frozenAutoJournals, ...autoJournals],
  }
}

export function deriveAllJournals(db: Db): JournalEntry[] {
  return prepareDb(db).journalEntries
}

export function cashAccountFallback(db: Db, accountId: string | undefined) {
  if (accountId && db.cashAccounts.some((account) => account.id === accountId)) return accountId
  return db.cashAccounts[0]?.id ?? ""
}

export function receiptEffectiveAccount(db: Db, tx: CashTransaction) {
  return cashAccountFallback(db, tx.accountId)
}

export function eventRecognitionDate(event: EventRecord) {
  return periodOf(eventRecognizedDate(event))
}

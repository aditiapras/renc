import { formatMargin } from "@/lib/format"
import { liveEventHpp } from "@/lib/event-costing"
import { prepareDb } from "@/lib/derive"
import { lastDayOfMonth, resolvePeriod } from "@/lib/period"
import type { Db } from "@/lib/store"
import type { JournalEntry, LedgerAccount } from "./types"

const ACTIVE_JOURNAL_STATUSES = new Set(["Posted", "Reversed"])

const roundMoney = (value: number) => Math.round(value * 100) / 100

function isPosted(journal: JournalEntry) {
  return ACTIVE_JOURNAL_STATUSES.has(journal.status)
}

function accountById(db: Db, id: string) {
  return db.ledgerAccounts.find((account) => account.id === id)
}

function effectiveJournals(db: Db): JournalEntry[] {
  return prepareDb(db).journalEntries
}

function journalLinesUpTo(db: Db, asOf: string) {
  return effectiveJournals(db)
    .filter((journal) => isPosted(journal) && journal.date <= asOf)
    .flatMap((journal) => journal.lines)
}

function journalLinesForPeriod(db: Db, period: string) {
  return effectiveJournals(db)
    .filter((journal) => isPosted(journal) && journal.period === period)
    .flatMap((journal) => journal.lines)
}

function accountBalance(db: Db, accountId: string, asOf: string) {
  const account = accountById(db, accountId)
  if (!account) return 0
  const lines = journalLinesUpTo(db, asOf).filter((line) => line.accountId === accountId)
  const debit = lines.reduce((total, line) => total + line.debit, 0)
  const credit = lines.reduce((total, line) => total + line.credit, 0)
  if (account.type === "asset" || account.type === "expense") {
    return roundMoney(debit - credit)
  }
  return roundMoney(credit - debit)
}

function periodAmount(db: Db, accountId: string, period: string) {
  const account = accountById(db, accountId)
  if (!account) return 0
  const lines = journalLinesForPeriod(db, period).filter((line) => line.accountId === accountId)
  const debit = lines.reduce((total, line) => total + line.debit, 0)
  const credit = lines.reduce((total, line) => total + line.credit, 0)
  return roundMoney(account.normalBalance === "debit" ? debit - credit : credit - debit)
}

export function getProfitLoss(db: Db, requestedPeriod?: string) {
  db = prepareDb(db)
  const period = resolvePeriod(db, requestedPeriod)
  const revenue = db.ledgerAccounts
    .filter((account) => account.type === "revenue")
    .reduce((total, account) => total + periodAmount(db, account.id, period), 0)

  const cogs = periodAmount(db, "acchpp", period)

  const overhead = db.ledgerAccounts
    .filter(
      (account) =>
        account.type === "expense" &&
        account.id !== "acchpp" &&
        account.id !== "accpenyusutan"
    )
    .reduce((total, account) => total + periodAmount(db, account.id, period), 0)

  const depreciation = periodAmount(db, "accpenyusutan", period)
  const grossProfit = roundMoney(revenue - cogs)
  const netProfit = roundMoney(grossProfit - overhead - depreciation)

  return {
    period,
    revenue: roundMoney(revenue),
    cogs: roundMoney(cogs),
    grossProfit,
    overhead: roundMoney(overhead),
    depreciation: roundMoney(depreciation),
    netProfit,
    margin: formatMargin(revenue, cogs),
  }
}

export function getBalanceSheet(db: Db, requestedAsOf?: string) {
  db = prepareDb(db)
  const asOf = requestedAsOf ?? lastDayOfMonth(resolvePeriod(db))
  const linesOf = (type: LedgerAccount["type"]) =>
    db.ledgerAccounts
      .filter((account) => account.type === type)
      .map((account) => ({
        accountId: account.id,
        code: account.code,
        name: account.name,
        balance: accountBalance(db, account.id, asOf),
      }))
      .filter((line) => line.balance !== 0)

  const assetLines = linesOf("asset")
  const liabilityLines = linesOf("liability")
  const equityAccountLines = linesOf("equity")

  const revenueToDate = db.ledgerAccounts
    .filter((account) => account.type === "revenue")
    .reduce((total, account) => total + accountBalance(db, account.id, asOf), 0)
  const expenseToDate = db.ledgerAccounts
    .filter((account) => account.type === "expense")
    .reduce((total, account) => total + accountBalance(db, account.id, asOf), 0)
  const earningsToDate = roundMoney(revenueToDate - expenseToDate)

  const totalAssets = roundMoney(assetLines.reduce((total, line) => total + line.balance, 0))
  const totalLiabilities = roundMoney(liabilityLines.reduce((total, line) => total + line.balance, 0))
  const totalEquity = roundMoney(equityAccountLines.reduce((total, line) => total + line.balance, 0) + earningsToDate)

  const equityLines = [
    ...equityAccountLines,
    {
      accountId: "accearnings",
      code: "39999",
      name: "Laba Kumulatif (s.d. periode)",
      balance: roundMoney(earningsToDate),
    },
  ]
  const difference = roundMoney(totalAssets - (totalLiabilities + totalEquity))

  return {
    asOf,
    assets: { total: totalAssets, lines: assetLines },
    liabilities: { total: totalLiabilities, lines: liabilityLines },
    equity: { total: totalEquity, lines: equityLines },
    isBalanced: Math.abs(difference) < 0.01,
    difference,
  }
}

function signedCashFlow(tx: Db["cashTransactions"][number]) {
  if (tx.status !== "posted") return 0
  if (tx.type === "transfer") return 0
  // dividend_reversal = uang masuk kembali (reversal dividen), bukan keluar.
  return tx.type === "receipt" || tx.type === "capital" || tx.type === "dividend_reversal"
    ? tx.amount
    : -tx.amount
}

function effectiveCashAccountId(db: Db, accountId: string | undefined) {
  if (accountId && db.cashAccounts.some((account) => account.id === accountId)) {
    return accountId
  }
  return db.cashAccounts[0]?.id ?? ""
}

export function getCashBalanceByAccount(db: Db, requestedAsOf?: string) {
  const asOf = requestedAsOf ?? lastDayOfMonth(resolvePeriod(db))
  return db.cashAccounts.map((account) => {
    const transactions = db.cashTransactions.filter(
      (tx) => tx.status === "posted" && tx.date <= asOf
    )
    const delta = transactions.reduce((total, tx) => {
      if (tx.type === "transfer") {
        if (effectiveCashAccountId(db, tx.accountId) === account.id) return total - tx.amount
        if (tx.toAccountId === account.id) return total + tx.amount
        return total
      }
      if (effectiveCashAccountId(db, tx.accountId) !== account.id) return total
      return total + signedCashFlow(tx)
    }, 0)
    return { account, balance: roundMoney(account.openingBalance + delta) }
  })
}

export function getCashBalance(db: Db, asOf?: string) {
  return getCashBalanceByAccount(db, asOf).reduce((total, item) => total + item.balance, 0)
}

export function getCashFlow(db: Db, requestedPeriod?: string) {
  const period = resolvePeriod(db, requestedPeriod)
  const startOfPeriod = `${period}-01`
  const posted = db.cashTransactions.filter((tx) => tx.status === "posted")

  const openingCash = posted
    .filter((tx) => tx.date < startOfPeriod)
    .reduce(
      (total, tx) => total + signedCashFlow(tx),
      db.cashAccounts.reduce((sum, account) => sum + account.openingBalance, 0)
    )

  const periodTransactions = posted.filter((tx) => tx.date.slice(0, 7) === period)

  const sumByCategory = (category: Db["cashTransactions"][number]["cashFlowCategory"]) =>
    periodTransactions
      .filter((tx) => tx.cashFlowCategory === category)
      .reduce((total, tx) => total + signedCashFlow(tx), 0)
  // transfer antar rekening bukan arus kas keluar/masuk


  const operating = sumByCategory("operating")
  const investing = sumByCategory("investing")
  const financing = sumByCategory("financing")
  const netChange = roundMoney(operating + investing + financing)

  return {
    period,
    openingCash: roundMoney(openingCash),
    operating: roundMoney(operating),
    investing: roundMoney(investing),
    financing: roundMoney(financing),
    netChange,
    closingCash: roundMoney(openingCash + netChange),
  }
}

function paidTermsTotal(event: Db["events"][number]) {
  return event.paymentTerms
    .filter((term) => term.status === "Paid")
    .reduce((total, term) => total + term.amount, 0)
}

export function getCashProjection(db: Db, requestedAsOf?: string) {
  db = prepareDb(db)
  const asOf = requestedAsOf ?? lastDayOfMonth(resolvePeriod(db))
  const currentCash = getCashBalance(db, asOf)
  const inflows = db.events
    .filter((event) => event.operationalStatus !== "Cancelled")
    .flatMap((event) =>
      event.paymentTerms
        .filter((term) => term.status !== "Paid" && term.dueDate > asOf)
        .map((term) => ({
          date: term.dueDate,
          label: `${event.code} — ${term.label}`,
          amount:
            term.status === "Partial"
              ? Math.max(0, term.amount - (event.totalPaid - paidTermsTotal(event)))
              : term.amount,
          type: "inflow" as const,
        }))
        .filter((item) => item.amount > 0)
    )
  const outflows = db.vendorBills
    .filter((bill) => bill.status !== "paid" && bill.dueDate > asOf)
    .map((bill) => ({
      date: bill.dueDate,
      label: `Tagihan vendor ${bill.number}`,
      amount: bill.amount - bill.paidAmount,
      type: "outflow" as const,
    }))
    .filter((item) => item.amount > 0)

  const projectedInflows = inflows.reduce((total, item) => total + item.amount, 0)
  const projectedOutflows = outflows.reduce((total, item) => total + item.amount, 0)

  return {
    asOf,
    currentCash,
    projectedInflows,
    projectedOutflows,
    projectedBalance: currentCash + projectedInflows - projectedOutflows,
    items: [...inflows, ...outflows].sort((a, b) => a.date.localeCompare(b.date)),
  }
}

export function getEventSummary(
  db: Db,
  requestedPeriod?: string,
  opts?: { eventBasis?: boolean }
) {
  db = prepareDb(db)
  const period = requestedPeriod
  const events = period
    ? db.events.filter((event) => event.eventDate.slice(0, 7) === period)
    : db.events
  const activeEvents = events.filter(
    (event) => event.operationalStatus !== "Completed" && event.operationalStatus !== "Cancelled"
  )
  const totalContractValue = events.reduce((total, event) => total + event.contractValue, 0)
  const hasJournals = effectiveJournals(db).length > 0
  // eventBasis: kartu = jumlah baris event di periode (konsisten dengan tabel By Event);
  // default tetap basis jurnal untuk dashboard/laporan akuntansi.
  const useJournals = !opts?.eventBasis && hasJournals && !!period
  const periodEvents = events.filter((event) => event.recognizedRevenue > 0)
  const recognizedRevenue = useJournals && period
    ? periodAmount(db, "accpendapatan", period)
    : periodEvents.reduce((total, event) => total + event.recognizedRevenue, 0)
  const recognizedHpp = useJournals && period
    ? periodAmount(db, "acchpp", period)
    : periodEvents.reduce(
        (total, event) =>
          total + liveEventHpp(event, db.assetUsages, db.rentalOrders, db.receipts),
        0
      )
  const cancellationRevenue = useJournals && period
    ? periodAmount(db, "accpembatalan", period)
    : events.reduce((total, event) => total + (event.cancellationRevenue ?? 0), 0)

  return {
    totalEvents: events.length,
    activeEvents: activeEvents.length,
    totalContractValue,
    recognizedRevenue: roundMoney(recognizedRevenue),
    recognizedHpp: roundMoney(recognizedHpp),
    grossProfit: roundMoney(recognizedRevenue - recognizedHpp),
    cancellationRevenue: roundMoney(cancellationRevenue),
    margin: formatMargin(recognizedRevenue, recognizedHpp),
  }
}

export function getEventMargin(event: Db["events"][number], liveHpp?: number) {
  if (event.operationalStatus === "Cancelled") return "—"
  if (event.recognizedRevenue > 0) {
    return formatMargin(event.recognizedRevenue, liveHpp ?? event.actualHpp)
  }
  const plannedHpp = event.budgetBaseline
  return formatMargin(event.contractValue, plannedHpp)
}

export function getAssetSummary(db: Db, requestedAsOf?: string) {
  db = prepareDb(db)
  const assets = db.assets
  const fixedAssets = assets.filter((asset) => asset.class === "fixed_asset")
  const grossValue = fixedAssets.reduce((total, asset) => total + asset.acquisitionCost, 0)
  // BETA-045: akumulasi penyusutan = saldo akun 1510 Neraca (penyusutan periodik
  // + biaya pemakaian aset yang dikreditkan ke 1510), bukan hanya field aset.
  const asOf = requestedAsOf ?? "9999-12-31"
  const accumulatedDepreciation = roundMoney(-accountBalance(db, "accakumpenyusutan", asOf))
  const bookValue = roundMoney(grossValue - accumulatedDepreciation)
  // Komponen biaya pemakaian aset per aset (untuk tie-out ke 1510).
  const usageCostByAsset = new Map<string, number>()
  for (const usage of db.assetUsages) {
    const cost = usage.allocatedCost ?? 0
    if (cost > 0) {
      usageCostByAsset.set(
        usage.assetId,
        roundMoney((usageCostByAsset.get(usage.assetId) ?? 0) + cost)
      )
    }
  }
  const accumulatedByAsset = new Map<string, number>()
  for (const asset of assets) {
    accumulatedByAsset.set(
      asset.id,
      roundMoney(
        asset.accumulatedDepreciation + (usageCostByAsset.get(asset.id) ?? 0)
      )
    )
  }

  return {
    totalAssets: assets.length,
    fixedAssetCount: fixedAssets.length,
    operationalItemCount: assets.filter((asset) => asset.class === "operational").length,
    grossValue,
    accumulatedDepreciation,
    bookValue,
    accumulatedByAsset,
    conflictReservations: db.assetUsages.filter((usage) => usage.status === "conflict").length,
    activeReservations: db.assetUsages.filter((usage) => usage.status === "reserved")
      .length,
    assetsOut: db.assetUsages.filter((usage) => usage.status === "out").length,
    plannedMaintenance: db.maintenanceJobs.filter((job) => job.status === "planned").length,
    achievedRecoveryTargets: db.recoveryTargets.filter((target) => target.status === "achieved")
      .length,
    activeRentals: db.rentalOrders.filter((order) => order.status === "active").length,
    openPurchaseOrders: db.purchaseOrders.filter(
      (order) => order.status === "partial" || order.status === "ordered"
    ).length,
    accruedReceipts: db.receipts.filter((receipt) => receipt.status === "accrued"),
  }
}

export function getReceivableSummary(db: Db, requestedAsOf?: string) {
  db = prepareDb(db)
  const asOf = requestedAsOf ?? lastDayOfMonth(resolvePeriod(db))
  const openInvoices = prepareDb(db).customerInvoices
    .filter((invoice) => invoice.date <= asOf && invoice.status !== "paid")
    .map((invoice) => ({
      ...invoice,
      outstanding: invoice.amount - invoice.paidAmount,
    }))
  const openDeposits = prepareDb(db).customerDeposits.filter(
    (deposit) => deposit.date <= asOf && deposit.status === "open"
  )

  return {
    openInvoices,
    openInvoiceTotal: openInvoices.reduce((total, invoice) => total + invoice.outstanding, 0),
    openDeposits,
    openDepositTotal: openDeposits.reduce(
      (total, deposit) => total + (deposit.amount - deposit.appliedAmount),
      0
    ),
  }
}

export function getPayableSummary(db: Db, requestedAsOf?: string) {
  db = prepareDb(db)
  const asOf = requestedAsOf ?? lastDayOfMonth(resolvePeriod(db))
  const prepared = prepareDb(db)
  const openBills = prepared.vendorBills
    .filter((bill) => bill.date <= asOf && bill.status !== "paid")
    .map((bill) => ({
      ...bill,
      outstanding: bill.amount - bill.paidAmount,
    }))
  const openDeposits = prepared.vendorDeposits.filter(
    (deposit) => deposit.date <= asOf && deposit.status === "held"
  )
  const accrued = db.receipts
    .filter((receipt) => receipt.date <= asOf && receipt.status === "accrued")
    .map((receipt) => ({ ...receipt, outstanding: receipt.total }))

  return {
    openBills,
    openBillTotal: openBills.reduce((total, bill) => total + bill.outstanding, 0),
    accrued,
    accruedTotal: accrued.reduce((total, item) => total + item.outstanding, 0),
    openDeposits,
    openDepositTotal: openDeposits.reduce((total, deposit) => total + deposit.amount, 0),
  }
}

export function getReconciliationSummary(db: Db) {
  const matched = db.bankStatementLines.filter((line) => line.status === "matched")
  const unmatched = db.bankStatementLines.filter((line) => line.status === "unmatched")
  return {
    totalLines: db.bankStatementLines.length,
    matchedCount: matched.length,
    unmatchedCount: unmatched.length,
    unmatchedLines: unmatched,
    oneToManyCount: matched.filter((line) => line.matchedTransactionIds.length > 1).length,
  }
}

export function getPeriodStatus(db: Db, requestedPeriod?: string) {
  db = prepareDb(db)
  const period = resolvePeriod(db, requestedPeriod)
  return db.accountingPeriods.find((item) => item.period === period)
}

export function getDashboardSummary(db: Db, requestedPeriod?: string, requestedAsOf?: string) {
  db = prepareDb(db)
  const period = resolvePeriod(db, requestedPeriod)
  const asOf = requestedAsOf ?? lastDayOfMonth(period)
  const profitLoss = getProfitLoss(db, period)
  const cashFlow = getCashFlow(db, period)
  const balanceSheet = getBalanceSheet(db, asOf)
  const receivable = getReceivableSummary(db, asOf)
  const payable = getPayableSummary(db, asOf)

  return {
    period,
    asOf,
    events: getEventSummary(db, period),
    finance: {
      profitLoss,
      cashFlow,
      balanceSheet,
      cashBalance: getCashBalance(db, asOf),
      cashByAccount: getCashBalanceByAccount(db, asOf),
      receivable,
      payable,
      reconciliation: getReconciliationSummary(db),
      periodStatus: getPeriodStatus(db, period),
    },
    assets: getAssetSummary(db, asOf),
    projection: getCashProjection(db, asOf),
  }
}

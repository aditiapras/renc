import { formatMargin } from "@/lib/format"
import type { Db } from "@/lib/store"
import type { JournalEntry, LedgerAccount } from "./types"

const ACTIVE_JOURNAL_STATUSES = new Set(["Posted", "Reversed"])

function isPosted(journal: JournalEntry) {
  return ACTIVE_JOURNAL_STATUSES.has(journal.status)
}

function accountById(db: Db, id: string) {
  return db.ledgerAccounts.find((account) => account.id === id)
}

function journalLinesUpTo(db: Db, asOf: string) {
  return db.journalEntries
    .filter((journal) => isPosted(journal) && journal.date <= asOf)
    .flatMap((journal) => journal.lines)
}

function journalLinesForPeriod(db: Db, period: string) {
  return db.journalEntries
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
    return debit - credit
  }
  return credit - debit
}

function periodAmount(db: Db, accountId: string, period: string) {
  const account = accountById(db, accountId)
  if (!account) return 0
  const lines = journalLinesForPeriod(db, period).filter((line) => line.accountId === accountId)
  const debit = lines.reduce((total, line) => total + line.debit, 0)
  const credit = lines.reduce((total, line) => total + line.credit, 0)
  return account.normalBalance === "debit" ? debit - credit : credit - debit
}

export function getProfitLoss(db: Db, period = "2026-07") {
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
  const grossProfit = revenue - cogs
  const netProfit = grossProfit - overhead - depreciation

  return {
    period,
    revenue,
    cogs,
    grossProfit,
    overhead,
    depreciation,
    netProfit,
    margin: formatMargin(revenue, cogs),
  }
}

export function getBalanceSheet(db: Db, asOf = "2026-07-31") {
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
  const earningsToDate = revenueToDate - expenseToDate

  const totalAssets = assetLines.reduce((total, line) => total + line.balance, 0)
  const totalLiabilities = liabilityLines.reduce((total, line) => total + line.balance, 0)
  const totalEquity =
    equityAccountLines.reduce((total, line) => total + line.balance, 0) + earningsToDate

  const equityLines = [
    ...equityAccountLines,
    {
      accountId: "accearnings",
      code: "39999",
      name: "Laba Periode Berjalan",
      balance: earningsToDate,
    },
  ]

  return {
    asOf,
    assets: { total: totalAssets, lines: assetLines },
    liabilities: { total: totalLiabilities, lines: liabilityLines },
    equity: { total: totalEquity, lines: equityLines },
    isBalanced: totalAssets === totalLiabilities + totalEquity,
  }
}

function signedCashFlow(tx: Db["cashTransactions"][number]) {
  if (tx.status !== "posted") return 0
  if (tx.type === "transfer") return 0
  return tx.type === "receipt" || tx.type === "capital" ? tx.amount : -tx.amount
}

export function getCashBalanceByAccount(db: Db, asOf = "2026-07-31") {
  return db.cashAccounts.map((account) => {
    const transactions = db.cashTransactions.filter(
      (tx) => tx.status === "posted" && tx.date <= asOf
    )
    const delta = transactions.reduce((total, tx) => {
      if (tx.type === "transfer") {
        if (tx.accountId === account.id) return total - tx.amount
        if (tx.toAccountId === account.id) return total + tx.amount
        return total
      }
      if (tx.accountId !== account.id) return total
      return total + signedCashFlow(tx)
    }, 0)
    return { account, balance: account.openingBalance + delta }
  })
}

export function getCashBalance(db: Db, asOf = "2026-07-31") {
  return getCashBalanceByAccount(db, asOf).reduce((total, item) => total + item.balance, 0)
}

export function getCashFlow(db: Db, period = "2026-07") {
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

  const operating = sumByCategory("operating")
  const investing = sumByCategory("investing")
  const financing = sumByCategory("financing")
  const netChange = operating + investing + financing

  return {
    period,
    openingCash,
    operating,
    investing,
    financing,
    netChange,
    closingCash: openingCash + netChange,
  }
}

export function getCashProjection(db: Db, asOf = "2026-07-31") {
  const currentCash = getCashBalance(db, asOf)
  const inflows = db.events.flatMap((event) =>
    event.paymentTerms
      .filter((term) => term.status !== "Paid" && term.dueDate > asOf)
      .map((term) => ({
        date: term.dueDate,
        label: `${event.code} — ${term.label}`,
        amount: term.amount,
        type: "inflow" as const,
      }))
  )
  const outflows = db.vendorBills
    .filter((bill) => bill.status !== "paid" && bill.dueDate > asOf)
    .map((bill) => ({
      date: bill.dueDate,
      label: `Tagihan vendor ${bill.number}`,
      amount: bill.amount - bill.paidAmount,
      type: "outflow" as const,
    }))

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

export function getEventSummary(db: Db) {
  const events = db.events
  const activeEvents = events.filter(
    (event) => event.operationalStatus !== "Completed" && event.operationalStatus !== "Cancelled"
  )
  const totalContractValue = events.reduce((total, event) => total + event.contractValue, 0)
  const recognizedRevenue = events.reduce((total, event) => total + event.recognizedRevenue, 0)
  const recognizedHpp = events.reduce(
    (total, event) => total + (event.recognizedRevenue > 0 ? event.actualHpp : 0),
    0
  )
  const cancellationRevenue = events.reduce(
    (total, event) => total + (event.cancellationRevenue ?? 0),
    0
  )

  return {
    totalEvents: events.length,
    activeEvents: activeEvents.length,
    totalContractValue,
    recognizedRevenue,
    recognizedHpp,
    grossProfit: recognizedRevenue - recognizedHpp,
    cancellationRevenue,
    margin: formatMargin(recognizedRevenue, recognizedHpp),
  }
}

export function getEventMargin(event: Db["events"][number]) {
  if (event.operationalStatus === "Cancelled") return "—"
  if (event.recognizedRevenue > 0) {
    return formatMargin(event.recognizedRevenue, event.actualHpp)
  }
  const plannedHpp = event.budgetBaseline
  return formatMargin(event.contractValue, plannedHpp)
}

export function getAssetSummary(db: Db) {
  const assets = db.assets
  const fixedAssets = assets.filter((asset) => asset.class === "fixed_asset")
  const grossValue = fixedAssets.reduce((total, asset) => total + asset.acquisitionCost, 0)
  const accumulatedDepreciation = fixedAssets.reduce(
    (total, asset) => total + asset.accumulatedDepreciation,
    0
  )
  const bookValue = fixedAssets.reduce((total, asset) => total + asset.bookValue, 0)

  return {
    totalAssets: assets.length,
    fixedAssetCount: fixedAssets.length,
    operationalItemCount: assets.filter((asset) => asset.class === "operational").length,
    grossValue,
    accumulatedDepreciation,
    bookValue,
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

export function getReceivableSummary(db: Db, asOf = "2026-07-31") {
  const openInvoices = db.customerInvoices
    .filter((invoice) => invoice.date <= asOf && invoice.status !== "paid")
    .map((invoice) => ({
      ...invoice,
      outstanding: invoice.amount - invoice.paidAmount,
    }))
  const openDeposits = db.customerDeposits.filter(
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

export function getPayableSummary(db: Db, asOf = "2026-07-31") {
  const openBills = db.vendorBills
    .filter((bill) => bill.date <= asOf && bill.status !== "paid")
    .map((bill) => ({
      ...bill,
      outstanding: bill.amount - bill.paidAmount,
    }))
  const openDeposits = db.vendorDeposits.filter(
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

export function getPeriodStatus(db: Db, period = "2026-07") {
  return db.accountingPeriods.find((item) => item.period === period)
}

export function getDashboardSummary(db: Db, period = "2026-07", asOf = "2026-07-31") {
  const profitLoss = getProfitLoss(db, period)
  const cashFlow = getCashFlow(db, period)
  const balanceSheet = getBalanceSheet(db, asOf)
  const receivable = getReceivableSummary(db, asOf)
  const payable = getPayableSummary(db, asOf)

  return {
    period,
    asOf,
    events: getEventSummary(db),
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
    assets: getAssetSummary(db),
    projection: getCashProjection(db, asOf),
  }
}

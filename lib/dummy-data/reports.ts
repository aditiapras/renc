import {
  assets,
  assetReservations,
  assetUsages,
  maintenanceJobs,
  recoveryTargets,
} from "./assets"
import { events } from "./events"
import {
  accountingPeriods,
  bankStatementLines,
  cashTransactions,
  customerDeposits,
  customerInvoices,
  journalEntries,
  vendorBills,
  vendorDeposits,
} from "./finance"
import { consumableItems, inventoryMovements, stockOpnames } from "./inventory"
import { cashAccounts, ledgerAccounts } from "./master"
import { purchaseOrders, receipts, rentalOrders } from "./purchasing"
import { formatMargin, QTY_SCALE } from "@/lib/format"
import type { JournalEntry, LedgerAccount } from "./types"

const ACTIVE_JOURNAL_STATUSES = new Set(["Posted", "Reversed"])

function isPosted(journal: JournalEntry) {
  return ACTIVE_JOURNAL_STATUSES.has(journal.status)
}

function accountById(id: string) {
  return ledgerAccounts.find((account) => account.id === id)
}

function journalLinesUpTo(asOf: string) {
  return journalEntries
    .filter((journal) => isPosted(journal) && journal.date <= asOf)
    .flatMap((journal) => journal.lines)
}

function journalLinesForPeriod(period: string) {
  return journalEntries
    .filter((journal) => isPosted(journal) && journal.period === period)
    .flatMap((journal) => journal.lines)
}

function accountBalance(accountId: string, asOf: string) {
  const account = accountById(accountId)
  if (!account) return 0
  const lines = journalLinesUpTo(asOf).filter(
    (line) => line.accountId === accountId
  )
  const debit = lines.reduce((total, line) => total + line.debit, 0)
  const credit = lines.reduce((total, line) => total + line.credit, 0)
  if (account.type === "asset" || account.type === "expense") {
    return debit - credit
  }
  return credit - debit
}

function periodAmount(accountId: string, period: string) {
  const account = accountById(accountId)
  if (!account) return 0
  const lines = journalLinesForPeriod(period).filter(
    (line) => line.accountId === accountId
  )
  const debit = lines.reduce((total, line) => total + line.debit, 0)
  const credit = lines.reduce((total, line) => total + line.credit, 0)
  return account.normalBalance === "debit" ? debit - credit : credit - debit
}

function sumAccounts(
  type: LedgerAccount["type"],
  asOf: string,
  sign: "normal" | "reverse" = "normal"
) {
  return ledgerAccounts
    .filter((account) => account.type === type)
    .reduce((total, account) => {
      const balance = accountBalance(account.id, asOf)
      if (sign === "normal") return total + balance
      return total - balance
    }, 0)
}

export function getProfitLoss(period = "2026-07") {
  const revenue = ledgerAccounts
    .filter((account) => account.type === "revenue")
    .reduce((total, account) => total + periodAmount(account.id, period), 0)

  const cogs = periodAmount("acchpp", period)

  const overhead = ledgerAccounts
    .filter(
      (account) =>
        account.type === "expense" &&
        account.id !== "acchpp" &&
        account.id !== "accpenyusutan"
    )
    .reduce((total, account) => total + periodAmount(account.id, period), 0)

  const depreciation = periodAmount("accpenyusutan", period)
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

export function getBalanceSheet(asOf = "2026-07-31") {
  const assetLines = ledgerAccounts
    .filter((account) => account.type === "asset")
    .map((account) => ({
      accountId: account.id,
      code: account.code,
      name: account.name,
      balance: accountBalance(account.id, asOf),
    }))
    .filter((line) => line.balance !== 0)

  const liabilityLines = ledgerAccounts
    .filter((account) => account.type === "liability")
    .map((account) => ({
      accountId: account.id,
      code: account.code,
      name: account.name,
      balance: accountBalance(account.id, asOf),
    }))
    .filter((line) => line.balance !== 0)

  const equityAccountLines = ledgerAccounts
    .filter((account) => account.type === "equity")
    .map((account) => ({
      accountId: account.id,
      code: account.code,
      name: account.name,
      balance: accountBalance(account.id, asOf),
    }))
    .filter((line) => line.balance !== 0)

  const revenueToDate = ledgerAccounts
    .filter((account) => account.type === "revenue")
    .reduce((total, account) => total + accountBalance(account.id, asOf), 0)
  const expenseToDate = ledgerAccounts
    .filter((account) => account.type === "expense")
    .reduce((total, account) => total + accountBalance(account.id, asOf), 0)
  const earningsToDate = revenueToDate - expenseToDate

  const totalAssets = assetLines.reduce((total, line) => total + line.balance, 0)
  const totalLiabilities = liabilityLines.reduce(
    (total, line) => total + line.balance,
    0
  )
  const totalEquity =
    equityAccountLines.reduce((total, line) => total + line.balance, 0) +
    earningsToDate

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

function signedCashFlow(tx: (typeof cashTransactions)[number]) {
  if (tx.status !== "posted") return 0
  if (tx.type === "transfer") return 0
  return tx.type === "receipt" || tx.type === "capital" ? tx.amount : -tx.amount
}

export function getCashBalanceByAccount(asOf = "2026-07-31") {
  return cashAccounts.map((account) => {
    const transactions = cashTransactions.filter(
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

export function getCashBalance(asOf = "2026-07-31") {
  return getCashBalanceByAccount(asOf).reduce(
    (total, item) => total + item.balance,
    0
  )
}

export function getCashFlow(period = "2026-07") {
  const startOfPeriod = `${period}-01`
  const posted = cashTransactions.filter((tx) => tx.status === "posted")

  const openingCash = posted
    .filter((tx) => tx.date < startOfPeriod)
    .reduce((total, tx) => total + signedCashFlow(tx), cashAccounts.reduce((sum, account) => sum + account.openingBalance, 0))

  const periodTransactions = posted.filter(
    (tx) => tx.date.slice(0, 7) === period
  )

  const sumByCategory = (category: (typeof cashTransactions)[number]["cashFlowCategory"]) =>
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

export function getCashProjection(asOf = "2026-07-31") {
  const currentCash = getCashBalance(asOf)
  const inflows = events.flatMap((event) =>
    event.paymentTerms
      .filter((term) => term.status !== "Paid" && term.dueDate > asOf)
      .map((term) => ({
        date: term.dueDate,
        label: `${event.code} — ${term.label}`,
        amount: term.amount,
        type: "inflow" as const,
      }))
  )
  const outflows = vendorBills
    .filter((bill) => bill.status !== "paid" && bill.dueDate > asOf)
    .map((bill) => ({
      date: bill.dueDate,
      label: `Tagihan vendor ${bill.number}`,
      amount: bill.amount - bill.paidAmount,
      type: "outflow" as const,
    }))

  const projectedInflows = inflows.reduce((total, item) => total + item.amount, 0)
  const projectedOutflows = outflows.reduce(
    (total, item) => total + item.amount,
    0
  )

  return {
    asOf,
    currentCash,
    projectedInflows,
    projectedOutflows,
    projectedBalance: currentCash + projectedInflows - projectedOutflows,
    items: [...inflows, ...outflows].sort((a, b) => a.date.localeCompare(b.date)),
  }
}

export function getEventSummary() {
  const activeEvents = events.filter(
    (event) =>
      event.operationalStatus !== "Completed" &&
      event.operationalStatus !== "Cancelled"
  )
  const totalContractValue = events.reduce(
    (total, event) => total + event.contractValue,
    0
  )
  const recognizedRevenue = events.reduce(
    (total, event) => total + event.recognizedRevenue,
    0
  )
  const recognizedHpp = events.reduce(
    (total, event) =>
      total + (event.recognizedRevenue > 0 ? event.actualHpp : 0),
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

export function getEventMargin(event: (typeof events)[number]) {
  if (event.operationalStatus === "Cancelled") return "—"
  if (event.recognizedRevenue > 0) {
    return formatMargin(event.recognizedRevenue, event.actualHpp)
  }
  const plannedHpp = event.budgetBaseline
  return formatMargin(event.contractValue, plannedHpp)
}

export function getInventorySummary() {
  const items = consumableItems.map((item) => {
    const qtyScaled = item.locations.reduce(
      (total, location) => total + location.qtyScaled,
      0
    )
    const value = (qtyScaled / QTY_SCALE) * item.averageCost
    return {
      item,
      qtyScaled,
      value,
      isLowStock: qtyScaled < item.minStockScaled,
    }
  })

  const totalValue = items.reduce((total, entry) => total + entry.value, 0)
  const lowStockItems = items.filter((entry) => entry.isLowStock)

  return {
    totalSku: consumableItems.length,
    totalValue,
    lowStockCount: lowStockItems.length,
    lowStockItems,
    movementCount: inventoryMovements.length,
    latestOpname: stockOpnames[stockOpnames.length - 1],
  }
}

export function getAssetSummary() {
  const fixedAssets = assets.filter((asset) => asset.class === "fixed_asset")
  const grossValue = fixedAssets.reduce(
    (total, asset) => total + asset.acquisitionCost,
    0
  )
  const accumulatedDepreciation = fixedAssets.reduce(
    (total, asset) => total + asset.accumulatedDepreciation,
    0
  )
  const bookValue = fixedAssets.reduce(
    (total, asset) => total + asset.bookValue,
    0
  )

  return {
    totalAssets: assets.length,
    fixedAssetCount: fixedAssets.length,
    operationalItemCount: assets.filter((asset) => asset.class === "operational")
      .length,
    grossValue,
    accumulatedDepreciation,
    bookValue,
    conflictReservations: assetReservations.filter(
      (reservation) => reservation.conflict
    ).length,
    activeReservations: assetReservations.filter(
      (reservation) => reservation.status === "reserved"
    ).length,
    assetsOut: assetUsages.filter((usage) => !usage.returnDate).length,
    plannedMaintenance: maintenanceJobs.filter((job) => job.status === "planned")
      .length,
    achievedRecoveryTargets: recoveryTargets.filter(
      (target) => target.status === "achieved"
    ).length,
    activeRentals: rentalOrders.filter((order) => order.status === "active")
      .length,
    openPurchaseOrders: purchaseOrders.filter(
      (order) => order.status === "partial" || order.status === "ordered"
    ).length,
    accruedReceipts: receipts.filter((receipt) => receipt.status === "accrued"),
  }
}

export function getReceivableSummary(asOf = "2026-07-31") {
  const openInvoices = customerInvoices
    .filter((invoice) => invoice.date <= asOf && invoice.status !== "paid")
    .map((invoice) => ({
      ...invoice,
      outstanding: invoice.amount - invoice.paidAmount,
    }))
  const openDeposits = customerDeposits.filter(
    (deposit) => deposit.date <= asOf && deposit.status === "open"
  )

  return {
    openInvoices,
    openInvoiceTotal: openInvoices.reduce(
      (total, invoice) => total + invoice.outstanding,
      0
    ),
    openDeposits,
    openDepositTotal: openDeposits.reduce(
      (total, deposit) => total + (deposit.amount - deposit.appliedAmount),
      0
    ),
  }
}

export function getPayableSummary(asOf = "2026-07-31") {
  const openBills = vendorBills
    .filter((bill) => bill.date <= asOf && bill.status !== "paid")
    .map((bill) => ({
      ...bill,
      outstanding: bill.amount - bill.paidAmount,
    }))
  const openDeposits = vendorDeposits.filter(
    (deposit) => deposit.date <= asOf && deposit.status === "held"
  )
  const accrued = receipts
    .filter((receipt) => receipt.date <= asOf && receipt.status === "accrued")
    .map((receipt) => ({ ...receipt, outstanding: receipt.total }))

  return {
    openBills,
    openBillTotal: openBills.reduce(
      (total, bill) => total + bill.outstanding,
      0
    ),
    accrued,
    accruedTotal: accrued.reduce((total, item) => total + item.outstanding, 0),
    openDeposits,
    openDepositTotal: openDeposits.reduce(
      (total, deposit) => total + deposit.amount,
      0
    ),
  }
}

export function getReconciliationSummary() {
  const matched = bankStatementLines.filter((line) => line.status === "matched")
  const unmatched = bankStatementLines.filter(
    (line) => line.status === "unmatched"
  )
  return {
    totalLines: bankStatementLines.length,
    matchedCount: matched.length,
    unmatchedCount: unmatched.length,
    unmatchedLines: unmatched,
    oneToManyCount: matched.filter(
      (line) => line.matchedTransactionIds.length > 1
    ).length,
  }
}

export function getPeriodStatus(period = "2026-07") {
  return accountingPeriods.find((item) => item.period === period)
}

export function getDashboardSummary(
  period = "2026-07",
  asOf = "2026-07-31"
) {
  const profitLoss = getProfitLoss(period)
  const cashFlow = getCashFlow(period)
  const balanceSheet = getBalanceSheet(asOf)
  const receivable = getReceivableSummary(asOf)
  const payable = getPayableSummary(asOf)

  return {
    period,
    asOf,
    events: getEventSummary(),
    finance: {
      profitLoss,
      cashFlow,
      balanceSheet,
      cashBalance: getCashBalance(asOf),
      cashByAccount: getCashBalanceByAccount(asOf),
      receivable,
      payable,
      reconciliation: getReconciliationSummary(),
      periodStatus: getPeriodStatus(period),
    },
    inventory: getInventorySummary(),
    assets: getAssetSummary(),
    projection: getCashProjection(asOf),
  }
}

"use client"

import { useDb } from "@/lib/convex-data"
import Link from "next/link"
import { getBadgeVariant } from "@/components/common/badge-variants"
import {
  ArrowLeft,
  Banknote,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  Circle,
  Info,
  Link2,
  RotateCcw,
  Receipt,
  Scale,
  Tag,
  TrendingUp,
  Wallet,
} from "lucide-react"

import { BankFeeDialog, ReopenPeriodDialog, ReversalDialog } from "@/components/forms/forms"
import { HeaderMeta } from "@/components/common/header-meta"
import { useReportPeriod } from "@/components/common/period-select"
import { SimpleTable } from "@/components/common/simple-table"
import { StatCard } from "@/components/common/stat-card"
import { StatusBadge } from "@/components/common/status-badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  getCashBalanceByAccount,
  getCashProjection,
  getDashboardSummary,
  getPayableSummary,
  getReceivableSummary,
  getReconciliationSummary,
} from "@/lib/dummy-data/reports"
import type { JournalEntry } from "@/lib/dummy-data/types"
import {
  formatCompactIDR,
  formatDate,
  formatIDR,
  formatLabel,
  formatPeriod,
} from "@/lib/format"
import {
  activityPeriods,
  currentPeriod,
  lastDayOfMonth,
} from "@/lib/period"

function useFinanceData() {
  const db = useDb()
  const getCashAccountById = (id: string) => db.cashAccounts.find((account) => account.id === id)
  const getVendorById = (id: string) => db.vendors.find((vendor) => vendor.id === id)
  const eventCode = (eventId: string) => db.events.find((event) => event.id === eventId)?.code ?? eventId
  const rentalNumber = (id?: string) =>
    id ? (db.rentalOrders.find((order) => order.id === id)?.number ?? id) : "-"
  return { ...db, getCashAccountById, getVendorById, eventCode, rentalNumber }
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <p className="text-sm font-medium">{children}</p>
}


export function FinanceOverviewSection() {
  const { accountingPeriods, bankStatementLines, cashTransactions, customerDeposits, customerInvoices, journalEntries, vendorBills, vendorDeposits, getCashAccountById, getVendorById, eventCode } = useFinanceData()
  const db = useDb()
  const { period: requestedPeriod } = useReportPeriod()
  const asOf = lastDayOfMonth(requestedPeriod)
  const summary = getDashboardSummary(db, requestedPeriod, asOf)
  const receivable = getReceivableSummary(db, asOf)
  const payable = getPayableSummary(db, asOf)
  const reconciliation = getReconciliationSummary(db)
  const period = accountingPeriods.find((item) => item.period === requestedPeriod)
  // QA-073: fresh deployment belum punya baris periode — tampilkan status efektif
  // periode berjalan (Open) supaya panel tidak kosong.
  const periodStatus = period?.status ?? "Open"
  const periodChecklist =
    period?.checklist ??
    [
      "Rekonsiliasi kas/bank",
      "Umur piutang & utang",
      "DP & deposit",
      "Stok & PDP",
      "Penyusutan",
      "Jurnal seimbang",
    ].map((label) => ({ label, done: false }))
  const recentTransactions = [...cashTransactions]
    .filter((transaction) => transaction.status === "posted")
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6)

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Total Cash Position"
          value={formatCompactIDR(summary.finance.cashBalance)}
          description={`Balance as of ${formatDate(asOf)}`}
          icon={Banknote}
        />
        <StatCard
          title="Recognized Revenue"
          value={formatCompactIDR(summary.finance.profitLoss.revenue)}
          description={`${formatPeriod(requestedPeriod)} period`}
          icon={Wallet}
        />
        <StatCard
          title="HPP"
          value={formatCompactIDR(summary.finance.profitLoss.cogs)}
          description="Direct event cost"
          icon={Receipt}
        />
        <StatCard
          title="Gross Profit"
          value={formatCompactIDR(summary.finance.profitLoss.grossProfit)}
          description={`Margin ${summary.finance.profitLoss.margin}`}
          icon={TrendingUp}
        />
        <StatCard
          title="Open Receivables & Payables"
          value={formatCompactIDR(
            receivable.openInvoiceTotal +
              payable.openBillTotal +
              payable.accruedTotal
          )}
          description={`Receivables ${formatCompactIDR(receivable.openInvoiceTotal)} · Payables ${formatCompactIDR(payable.openBillTotal + payable.accruedTotal)}`}
          icon={Scale}
        />
        <StatCard
          title="Open Customer Deposits"
          value={formatCompactIDR(receivable.openDepositTotal)}
          description={`${receivable.openDeposits.length} DP belum diterapkan`}
          icon={Wallet}
        />
      </div>

      {reconciliation.unmatchedLines.length > 0 && (
        <Alert variant="warning">
          <Receipt />
          <AlertTitle>Unmatched Bank Transaction</AlertTitle>
          <AlertDescription>
            {reconciliation.unmatchedCount} bank statement lines have no
            matching system transaction (e.g.{" "}
            {reconciliation.unmatchedLines[0].description}).{" "}
            <Link
              href="/finance?tabs=reconciliation"
              className="underline underline-offset-4"
            >
              Buka rekonsiliasi
            </Link>
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-2">
          <SectionTitle>Balance by Account</SectionTitle>
          <SimpleTable
            rows={getCashBalanceByAccount(db, asOf)}
            getRowKey={(row) => row.account.id}
            columns={[
              { key: "name", header: "Account", cell: (row) => row.account.name },
              { key: "type", header: "Type", cell: (row) => row.account.type },
              {
                key: "balance",
                header: "Balance",
                cell: (row) => formatIDR(row.balance),
                className: "text-right tabular-nums",
              },
            ]}
          />
        </div>

        <div className="flex flex-col gap-2">
          <SectionTitle>Current Period Status</SectionTitle>
          <div className="rounded-lg border p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="font-poppins text-lg">
                {formatPeriod(period?.period ?? requestedPeriod)}
              </p>
              <StatusBadge status={periodStatus} />
            </div>
            {!period && (
              <p className="mt-1 text-xs text-muted-foreground">
                Belum ada baris periode tersimpan — periode ini masih Open.
              </p>
            )}
            <div className="mt-3 flex flex-col gap-2">
              {periodChecklist.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-2 text-sm"
                >
                  {item.done ? (
                    <CheckCircle2 className="size-4 text-emerald-600" />
                  ) : (
                    <Circle className="size-4 text-muted-foreground" />
                  )}
                  <span
                    className={
                      item.done ? "text-foreground" : "text-muted-foreground"
                    }
                  >
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
            <Link
              href="/finance?tabs=periods"
              className={`${buttonVariants({ variant: "outline" })} mt-4`}
            >
              View Periods
            </Link>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Recent Transactions</SectionTitle>
        <SimpleTable
          rows={recentTransactions}
          getRowKey={(row) => row.id}
          columns={[
            { key: "date", header: "Date", cell: (row) => formatDate(row.date) },
            { key: "desc", header: "Description", cell: (row) => row.description },
            {
              key: "account",
              header: "Account",
              cell: (row) => getCashAccountById(row.accountId)?.name ?? row.accountId,
            },
            {
              key: "amount",
              header: "Amount",
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            { key: "status", header: "Status", cell: (row) => <StatusBadge status={row.status} /> },
          ]}
        />
      </div>
    </div>
  )
}

export function ReceivablesSection() {
  const { accountingPeriods, bankStatementLines, cashTransactions, customerDeposits, customerInvoices, journalEntries, vendorBills, vendorDeposits, getCashAccountById, getVendorById, eventCode } = useFinanceData()
  const db = useDb()
  const { period } = useReportPeriod()
  const asOf = lastDayOfMonth(period)
  const receivable = getReceivableSummary(db, asOf)
  const periodInvoices = customerInvoices.filter((invoice) => invoice.date <= asOf)
  const periodDeposits = customerDeposits.filter((deposit) => deposit.date <= asOf)

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard
          title="Open Customer Receivables"
          value={formatCompactIDR(receivable.openInvoiceTotal)}
          description={`${receivable.openInvoices.length} unpaid invoices`}
          icon={Scale}
        />
        <StatCard
          title="Customer Deposits — belum diterapkan"
          value={formatCompactIDR(receivable.openDepositTotal)}
          description={`${receivable.openDeposits.length} DP belum diterapkan (semua status DP ada di tabel)`}
          icon={Wallet}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Customer Invoices</SectionTitle>
        <SimpleTable
          rows={periodInvoices}
          getRowKey={(row) => row.id}
          emptyMessage={`Belum ada invoice customer sampai ${formatDate(asOf)}.`}
          columns={[
            { key: "number", header: "Invoice No.", cell: (row) => row.number },
            {
              key: "event",
              header: "Event",
              cell: (row) => (
                <Link
                  href={`/events/${row.eventId}`}
                  className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {eventCode(row.eventId)}
                </Link>
              ),
            },
            { key: "date", header: "Date", cell: (row) => formatDate(row.date) },
            {
              key: "due",
              header: "Due Date",
              cell: (row) => (
                <span className="inline-flex flex-col">
                  <span>{formatDate(row.dueDate)}</span>
                  {row.termDueDate && row.termDueDate !== row.dueDate && (
                    <span className="text-xs text-muted-foreground">
                      Termin asli {formatDate(row.termDueDate)}
                    </span>
                  )}
                </span>
              ),
            },
            {
              key: "amount",
              header: "Amount",
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            {
              key: "paid",
              header: "Paid",
              cell: (row) => formatIDR(row.paidAmount),
              className: "text-right tabular-nums",
            },
            {
              key: "outstanding",
              header: "Outstanding",
              cell: (row) => formatIDR(row.amount - row.paidAmount),
              className: "text-right tabular-nums",
            },
            {
              key: "status",
              header: "Status",
              cell: (row) => (
                <StatusBadge status={row.status} />
              ),
            },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Customer Deposits (DP)</SectionTitle>
        <SimpleTable
          rows={periodDeposits}
          getRowKey={(row) => row.id}
          emptyMessage={`Belum ada deposit / DP customer sampai ${formatDate(asOf)}.`}
          columns={[
            {
              key: "event",
              header: "Event",
              cell: (row) => (
                <Link
                  href={`/events/${row.eventId}`}
                  className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {eventCode(row.eventId)}
                </Link>
              ),
            },
            { key: "date", header: "Date", cell: (row) => formatDate(row.date) },
            {
              key: "amount",
              header: "Amount",
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            {
              key: "applied",
              header: "Diterapkan",
              cell: (row) => formatIDR(row.appliedAmount),
              className: "text-right tabular-nums",
            },
            {
              key: "account",
              header: "Account",
              cell: (row) => getCashAccountById(row.accountId)?.name ?? row.accountId,
            },
            {
              key: "status",
              header: "Status",
              cell: (row) => (
                <StatusBadge status={row.status} />
              ),
            },
          ]}
        />
      </div>
    </div>
  )
}

export function PayablesSection() {
  const { accountingPeriods, bankStatementLines, cashTransactions, customerDeposits, customerInvoices, journalEntries, vendorBills, vendorDeposits, getCashAccountById, getVendorById, eventCode, rentalNumber } = useFinanceData()
  const db = useDb()
  const { period } = useReportPeriod()
  const asOf = lastDayOfMonth(period)
  const payable = getPayableSummary(db, asOf)
  const periodBills = vendorBills.filter((bill) => bill.date <= asOf)
  const periodDeposits = vendorDeposits.filter((deposit) => deposit.date <= asOf)
  const cashOutTransactions = cashTransactions
    .filter(
      (transaction) =>
        transaction.status === "posted" &&
        transaction.type === "payment" &&
        transaction.date <= asOf
    )
    .sort((a, b) => b.date.localeCompare(a.date))

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Vendor Payables"
          value={formatCompactIDR(payable.openBillTotal)}
          description={`${payable.openBills.length} open bills`}
          icon={Receipt}
        />
        <StatCard
          title="Accrued Expenses"
          value={formatCompactIDR(payable.accruedTotal)}
          description={`${payable.accrued.length} unbilled receipts`}
          icon={Receipt}
        />
        <StatCard
          title="Vendor Deposits"
          value={formatCompactIDR(payable.openDepositTotal)}
          description={`${payable.openDeposits.length} held deposits`}
          icon={Wallet}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Vendor Bills</SectionTitle>
        <SimpleTable
          rows={periodBills}
          getRowKey={(row) => row.id}
          emptyMessage={`Belum ada tagihan vendor sampai ${formatDate(asOf)}.`}
          columns={[
            { key: "number", header: "Bill No.", cell: (row) => row.number },
            {
              key: "vendor",
              header: "Vendor",
              cell: (row) => {
                const name = row.vendorId ? getVendorById(row.vendorId)?.name : undefined
                return name ? name : <span className="text-muted-foreground">-</span>
              },
            },
            {
              key: "event",
              header: "Event",
              cell: (row) => (row.eventId ? eventCode(row.eventId) : "-"),
            },
            { key: "date", header: "Date", cell: (row) => formatDate(row.date) },
            {
              key: "due",
              header: "Due Date",
              cell: (row) => formatDate(row.dueDate),
            },
            {
              key: "amount",
              header: "Amount",
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            {
              key: "paid",
              header: "Paid",
              cell: (row) => formatIDR(row.paidAmount),
              className: "text-right tabular-nums",
            },
            {
              key: "status",
              header: "Status",
              cell: (row) => (
                <StatusBadge status={row.status} />
              ),
            },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Unbilled Receipts (Accrual)</SectionTitle>
        <SimpleTable
          rows={payable.accrued}
          getRowKey={(row) => row.id}
          emptyMessage="No accrued expenses."
          columns={[
            { key: "number", header: "Receipt No.", cell: (row) => row.number },
            {
              key: "vendor",
              header: "Vendor",
              cell: (row) => getVendorById(row.vendorId)?.name ?? row.vendorId,
            },
            { key: "date", header: "Date", cell: (row) => formatDate(row.date) },
            {
              key: "total",
              header: "Value",
              cell: (row) => formatIDR(row.total),
              className: "text-right tabular-nums",
            },
            { key: "status", header: "Status", cell: (row) => <StatusBadge status={row.status} /> },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Vendor Deposits</SectionTitle>
        <SimpleTable
          rows={periodDeposits}
          getRowKey={(row) => row.id}
          emptyMessage={`Belum ada deposit vendor sampai ${formatDate(asOf)}.`}
          columns={[
            {
              key: "vendor",
              header: "Vendor",
              cell: (row) => {
                const name = getVendorById(row.vendorId)?.name
                return name ? name : <span className="text-muted-foreground">-</span>
              },
            },
            { key: "date", header: "Date", cell: (row) => formatDate(row.date) },
            {
              key: "amount",
              header: "Amount",
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            { key: "rental", header: "Rental Order", cell: (row) => rentalNumber(row.rentalOrderId) },
            {
              key: "status",
              header: "Status",
              cell: (row) => (
                <StatusBadge status={row.status} />
              ),
            },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Transaksi Kas Keluar</SectionTitle>
        <SimpleTable
          rows={cashOutTransactions}
          getRowKey={(row) => row.id}
          emptyMessage={`Belum ada transaksi kas keluar sampai ${formatDate(asOf)}.`}
          columns={[
            { key: "date", header: "Date", cell: (row) => formatDate(row.date) },
            { key: "desc", header: "Description", cell: (row) => row.description },
            {
              key: "vendor",
              header: "Vendor",
              cell: (row) => {
                const name =
                  (row.vendorId ? getVendorById(row.vendorId)?.name : undefined) ??
                  row.counterparty
                return name ? name : <span className="text-muted-foreground">-</span>
              },
            },
            {
              key: "account",
              header: "Account",
              cell: (row) =>
                getCashAccountById(row.accountId)?.name ?? row.accountId,
            },
            {
              key: "amount",
              header: "Amount",
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            {
              key: "status",
              header: "Status",
              cell: (row) => <StatusBadge status={row.status} />,
            },
          ]}
        />
      </div>
    </div>
  )
}

export function ReconciliationSection() {
  const { accountingPeriods, bankStatementLines, cashTransactions, customerDeposits, customerInvoices, journalEntries, vendorBills, vendorDeposits, getCashAccountById, getVendorById, eventCode } = useFinanceData()
  const db = useDb()
  const { period } = useReportPeriod()
  const summary = getReconciliationSummary(db)
  const projection = getCashProjection(db, lastDayOfMonth(period))

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Bank Lines"
          value={summary.totalLines}
          icon={Receipt}
        />
        <StatCard
          title="Matched"
          value={summary.matchedCount}
          description={`${summary.oneToManyCount} pencocokan 1-ke-banyak`}
          icon={CheckCircle2}
        />
        <StatCard
          title="Unmatched"
          value={summary.unmatchedCount}
          description="Needs Finance review"
          icon={Circle}
        />
        <StatCard
          title="Cash Projection"
          value={formatCompactIDR(projection.projectedBalance)}
          description={`From cash ${formatCompactIDR(projection.currentCash)}`}
          icon={Banknote}
        />
      </div>

      <div className="flex justify-end">
        <BankFeeDialog />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Bank Statement Lines</SectionTitle>
        <SimpleTable
          rows={bankStatementLines}
          getRowKey={(row) => row.id}
          columns={[
            {
              key: "account",
              header: "Account",
              cell: (row) => getCashAccountById(row.accountId)?.name ?? row.accountId,
            },
            { key: "date", header: "Date", cell: (row) => formatDate(row.date) },
            { key: "desc", header: "Description", cell: (row) => row.description },
            { key: "ref", header: "Reference", cell: (row) => row.reference },
            {
              key: "amount",
              header: "Amount",
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            {
              key: "matched",
              header: "System Transaction",
              cell: (row) =>
                row.matchedTransactionIds.length > 0
                  ? row.matchedTransactionIds.join(", ")
                  : "-",
            },
            {
              key: "status",
              header: "Status",
              cell: (row) => (
                <StatusBadge status={row.status} />
              ),
            },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Cash Funding Projection</SectionTitle>
        <SimpleTable
          rows={projection.items}
          getRowKey={(row, index) => `${row.date}-${index}`}
          emptyMessage="No cash flow projection."
          columns={[
            { key: "date", header: "Date", cell: (row) => formatDate(row.date) },
            { key: "label", header: "Keterangan", cell: (row) => row.label },
            {
              key: "type",
              header: "Direction",
              cell: (row) => (
                <Badge variant={row.type === "inflow" ? "secondary-emerald" : "secondary-rose"}>
                  {row.type === "inflow" ? "Inflow" : "Sign out"}
                </Badge>
              ),
            },
            {
              key: "amount",
              header: "Amount",
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
          ]}
        />
      </div>
    </div>
  )
}

export function PeriodsSection() {
  const db = useFinanceData()
  const { accountingPeriods } = db
  // QA-073: daftar periode yang relevan = baris tersimpan + periode berjalan +
  // periode yang punya aktivitas data, diurutkan terbaru dulu.
  const periods = (() => {
    const map = new Map(accountingPeriods.map((item) => [item.period, item]))
    const extra = new Set<string>([currentPeriod(), ...activityPeriods(db)])
    const all = new Set<string>([...map.keys(), ...extra])
    return Array.from(all)
      .filter((period) => /^\d{4}-\d{2}$/.test(period))
      .sort()
      .reverse()
      .map((period) => ({
        period,
        row: map.get(period),
      }))
  })()

  return (
    <div className="flex flex-col gap-4">
      <Alert variant="info">
        <CalendarCheck />
        <AlertTitle>Close Period</AlertTitle>
        <AlertDescription>
          A period closes only after the cash/bank, receivables/payables, DP and
          deposit, stock and WIP, depreciation, and journal balance checklists are done.
          Periode yang ditutup membekukan jurnal; buka kembali dengan Reopen Period
          bila perlu koreksi.
        </AlertDescription>
      </Alert>
      {periods.map(({ period, row }) => {
        const status = row?.status ?? "Open"
        const checklist =
          row?.checklist ??
          [
            "Rekonsiliasi kas/bank",
            "Umur piutang & utang",
            "DP & deposit",
            "Stok & PDP",
            "Penyusutan",
            "Jurnal seimbang",
          ].map((label) => ({ label, done: false }))
        return (
          <div key={period} className="rounded-xl border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-poppins text-lg">{formatPeriod(period)}</p>
                <p className="text-xs text-muted-foreground">
                  {status === "Closed" && row?.closedAt
                    ? `Ditutup ${formatDate(row.closedAt)}`
                    : row
                      ? "Belum ditutup"
                      : "Belum ada baris periode — masih Open"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={status} />
                {status === "Closed" ? (
                  <ReopenPeriodDialog
                    period={period}
                    trigger={
                      <Button type="button" variant="outline" size="sm">
                        <RotateCcw />
                        Reopen Period
                      </Button>
                    }
                  />
                ) : null}
              </div>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {checklist.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-2 rounded-lg bg-muted/50 px-3 py-2 text-sm"
                >
                  {item.done ? (
                    <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                  ) : (
                    <Circle className="size-4 shrink-0 text-muted-foreground" />
                  )}
                  <span className={item.done ? "" : "text-muted-foreground"}>
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function JournalDetail({ journal }: { journal: JournalEntry }) {
  const { accountingPeriods, bankStatementLines, cashTransactions, customerDeposits, customerInvoices, journalEntries, vendorBills, vendorDeposits, getCashAccountById, getVendorById, eventCode } = useFinanceData()
  const totalDebit = journal.lines.reduce((total, line) => total + line.debit, 0)
  const totalCredit = journal.lines.reduce(
    (total, line) => total + line.credit,
    0
  )
  const relatedReversal = journal.reversedBy
    ? journalEntries.find((entry) => entry.id === journal.reversedBy)
    : undefined

  return (
    <div className="flex flex-col gap-4 mt-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-4">
          <h1 className="font-poppins text-2xl">{journal.number}</h1>
          <HeaderMeta
            rows={[
              {
                key: "info",
                icon: CalendarDays,
                children: (
                  <>
                    <span className="font-medium text-foreground">
                      {formatDate(journal.date)}
                    </span>{" "}
                    · Period {journal.period} · Source {formatLabel(journal.sourceType)} · {journal.description}
                  </>
                ),
              },
              {
                key: "labels",
                icon: Tag,
                label: "Status",
                children: (
                  <>
                    <StatusBadge dimension="posting" status={journal.status} />
                  </>
                ),
              },
            ]}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ReversalDialog journalId={journal.id} />
          <Link
            href="/finance?tabs=journals"
            className={buttonVariants({ variant: "outline" })}
          >
            <ArrowLeft />
            Return
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Debit"
          value={formatIDR(totalDebit)}
          icon={Scale}
        />
        <StatCard
          title="Total Credit"
          value={formatIDR(totalCredit)}
          icon={Scale}
        />
        <StatCard
          title="Keseimbangan"
          value={totalDebit === totalCredit ? "Balanced" : "Unbalanced"}
          description={`${journal.lines.length} journal lines`}
          icon={CheckCircle2}
        />
      </div>

      {journal.eventId && (
        <Alert variant="info">
          <Info />
          <AlertTitle>Dokumen sumber</AlertTitle>
          <AlertDescription>
            Related event:{" "}
            <Link
              href={`/events/${journal.eventId}`}
              className="underline underline-offset-4"
            >
              {eventCode(journal.eventId)}
            </Link>
            {journal.sourceId ? ` · Sumber: ${journal.sourceId}` : ""}
          </AlertDescription>
        </Alert>
      )}

      {relatedReversal && (
        <Alert variant="warning">
          <RotateCcw />
          <AlertTitle>Reversal Reference</AlertTitle>
          <AlertDescription>
            This journal was reversed by{" "}
            <Link
              href={`/finance/journals/${relatedReversal.id}`}
              className="underline underline-offset-4"
            >
              {relatedReversal.number}
            </Link>
            .
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-2">
        <SectionTitle>Baris Debit / Kredit</SectionTitle>
        <SimpleTable
          rows={journal.lines}
          getRowKey={(row, index) => `${row.accountId}-${index}`}
          columns={[
            {
              key: "account",
              header: "Account",
              cell: (row) => (
                <span>
                  <span className="font-medium">{row.accountCode}</span> -{" "}
                  {row.accountName}
                </span>
              ),
            },
            {
              key: "debit",
              header: "Debit",
              cell: (row) => (row.debit > 0 ? formatIDR(row.debit) : "-"),
              className: "text-right tabular-nums",
            },
            {
              key: "credit",
              header: "Kredit",
              cell: (row) => (row.credit > 0 ? formatIDR(row.credit) : "-"),
              className: "text-right tabular-nums",
            },
            {
              key: "description",
              header: "Keterangan",
              cell: (row) => row.description ?? "-",
            },
          ]}
        />
        <div className="flex justify-end gap-6 px-3 text-sm">
          <span className="text-muted-foreground">Total</span>
          <span className="w-32 text-right tabular-nums">
            {formatIDR(totalDebit)}
          </span>
          <span className="w-32 text-right tabular-nums">
            {formatIDR(totalCredit)}
          </span>
        </div>
      </div>
    </div>
  )
}

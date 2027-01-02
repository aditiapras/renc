"use client"

import { useState } from "react"
import { useDb, usePeriodChecklist } from "@/lib/convex-data"
import { api } from "@/convex/_generated/api"
import { errorMessage, mutate } from "@/lib/convex-client"
import Link from "next/link"
import { useTranslations } from "next-intl"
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
import type { JournalEntry, PeriodChecklistItem } from "@/lib/dummy-data/types"
import {
  formatCompactIDR,
  formatDate,
  formatIDR,
  formatPeriod,
} from "@/lib/format"
import { useJournalSourceLabel, useStatusLabel } from "@/lib/i18n-labels"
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

/** Key item checklist baku — label lain (item custom) tampil apa adanya. */
const CHECKLIST_KEYS = new Set([
  "reconciliation",
  "aging",
  "deposits",
  "stock",
  "depreciation",
  "journals",
])

/**
 * BETA-060: checklist tutup buku dengan status nyata — item auto dihitung
 * server dari data (rekonsiliasi, jurnal balance, penyusutan), item manual
 * bisa dicentang selama periode masih Open.
 */
function PeriodChecklistItems({
  period,
  locked,
}: {
  period: string
  locked: boolean
}) {
  const tChecklist = useTranslations("finance.checklist")
  const { items, loading } = usePeriodChecklist(period)
  const [pendingKey, setPendingKey] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const labelOf = (item: PeriodChecklistItem) =>
    item.key && CHECKLIST_KEYS.has(item.key)
      ? tChecklist(item.key as Parameters<typeof tChecklist>[0])
      : item.label

  const toggle = async (item: PeriodChecklistItem) => {
    if (!item.key || item.auto || locked || pendingKey) return
    setPendingKey(item.key)
    setError(null)
    try {
      await mutate(api.accountingPeriods.setChecklistItem, {
        period,
        key: item.key,
        done: !item.done,
      })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setPendingKey(null)
    }
  }

  if (loading || !items) {
    return <p className="text-xs text-muted-foreground">…</p>
  }
  return (
    <div className="flex flex-col gap-1.5">
      {items.map((item) => {
        const label = labelOf(item)
        const interactive = !item.auto && !locked && !!item.key
        const body = (
          <>
            {item.done ? (
              <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
            ) : (
              <Circle className="size-4 shrink-0 text-muted-foreground" />
            )}
            <span className="min-w-0">
              <span
                className={`block truncate text-sm ${
                  item.done ? "text-foreground" : "text-muted-foreground"
                }`}
              >
                {label}
              </span>
              {item.detail ? (
                <span className="block truncate text-xs text-amber-600">
                  {item.detail}
                </span>
              ) : null}
            </span>
            {item.auto ? (
              <span className="ml-auto shrink-0 rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                {tChecklist("autoBadge")}
              </span>
            ) : null}
          </>
        )
        return interactive ? (
          <button
            key={item.key}
            type="button"
            disabled={pendingKey === item.key}
            onClick={() => void toggle(item)}
            title={tChecklist("manualHint")}
            className="flex w-full items-center gap-2 rounded-lg bg-muted/50 px-3 py-2 text-left transition-colors hover:bg-muted disabled:opacity-60"
          >
            {body}
          </button>
        ) : (
          <div
            key={item.key ?? item.label}
            title={item.auto ? tChecklist("autoHint") : undefined}
            className="flex items-center gap-2 rounded-lg bg-muted/50 px-3 py-2"
          >
            {body}
          </div>
        )
      })}
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  )
}


export function FinanceOverviewSection() {
  const t = useTranslations("finance.overview")
  const statusLabel = useStatusLabel()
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
  const recentTransactions = [...cashTransactions]
    .filter((transaction) => transaction.status === "posted")
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6)

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title={t("totalCashPosition")}
          value={formatCompactIDR(summary.finance.cashBalance)}
          description={t("balanceAsOf", { date: formatDate(asOf) })}
          icon={Banknote}
        />
        <StatCard
          title={t("recognizedRevenue")}
          value={formatCompactIDR(summary.finance.profitLoss.revenue)}
          description={t("periodLabel", { period: formatPeriod(requestedPeriod) })}
          icon={Wallet}
        />
        <StatCard
          title={t("cogs")}
          value={formatCompactIDR(summary.finance.profitLoss.cogs)}
          description={t("cogsDescription")}
          icon={Receipt}
        />
        <StatCard
          title={t("grossProfit")}
          value={formatCompactIDR(summary.finance.profitLoss.grossProfit)}
          description={t("marginLabel", { margin: summary.finance.profitLoss.margin })}
          icon={TrendingUp}
        />
        <StatCard
          title={t("openBalances")}
          value={formatCompactIDR(
            receivable.openInvoiceTotal +
              payable.openBillTotal +
              payable.accruedTotal
          )}
          description={t("balancesDescription", {
            receivables: formatCompactIDR(receivable.openInvoiceTotal),
            payables: formatCompactIDR(payable.openBillTotal + payable.accruedTotal),
          })}
          icon={Scale}
        />
        <StatCard
          title={t("openDeposits")}
          value={formatCompactIDR(receivable.openDepositTotal)}
          description={t("depositsDescription", { count: receivable.openDeposits.length })}
          icon={Wallet}
        />
      </div>

      {reconciliation.unmatchedLines.length > 0 && (
        <Alert variant="warning">
          <Receipt />
          <AlertTitle>{t("unmatchedAlertTitle")}</AlertTitle>
          <AlertDescription>
            {t("unmatchedAlert", {
              count: reconciliation.unmatchedCount,
              example: reconciliation.unmatchedLines[0].description,
            })}{" "}
            <Link
              href="/finance?tabs=reconciliation"
              className="underline underline-offset-4"
            >
              {t("openReconciliation")}
            </Link>
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-2">
          <SectionTitle>{t("balanceByAccount")}</SectionTitle>
          <SimpleTable
            rows={getCashBalanceByAccount(db, asOf)}
            getRowKey={(row) => row.account.id}
            columns={[
              { key: "name", header: t("columns.account"), cell: (row) => row.account.name },
              { key: "type", header: t("columns.type"), cell: (row) => statusLabel(row.account.type) },
              {
                key: "balance",
                header: t("columns.balance"),
                cell: (row) => formatIDR(row.balance),
                className: "text-right tabular-nums",
              },
            ]}
          />
        </div>

        <div className="flex flex-col gap-2">
          <SectionTitle>{t("currentPeriodStatus")}</SectionTitle>
          <div className="rounded-lg border p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="font-poppins text-lg">
                {formatPeriod(period?.period ?? requestedPeriod)}
              </p>
              <StatusBadge status={periodStatus} />
            </div>
            {!period && (
              <p className="mt-1 text-xs text-muted-foreground">
                {t("noPeriodRow")}
              </p>
            )}
            <div className="mt-3">
              <PeriodChecklistItems
                period={requestedPeriod}
                locked={periodStatus === "Closed"}
              />
            </div>
            <Link
              href="/finance?tabs=periods"
              className={`${buttonVariants({ variant: "outline" })} mt-4`}
            >
              {t("viewPeriods")}
            </Link>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>{t("recentTransactions")}</SectionTitle>
        <SimpleTable
          rows={recentTransactions}
          getRowKey={(row) => row.id}
          columns={[
            { key: "date", header: t("columns.date"), cell: (row) => formatDate(row.date) },
            { key: "desc", header: t("columns.description"), cell: (row) => row.description },
            {
              key: "account",
              header: t("columns.account"),
              cell: (row) => getCashAccountById(row.accountId)?.name ?? row.accountId,
            },
            {
              key: "amount",
              header: t("columns.amount"),
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            { key: "status", header: t("columns.status"), cell: (row) => <StatusBadge status={row.status} /> },
          ]}
        />
      </div>
    </div>
  )
}

export function ReceivablesSection() {
  const t = useTranslations("finance.receivables")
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
          title={t("openReceivables")}
          value={formatCompactIDR(receivable.openInvoiceTotal)}
          description={t("unpaidInvoices", { count: receivable.openInvoices.length })}
          icon={Scale}
        />
        <StatCard
          title={t("depositsTitle")}
          value={formatCompactIDR(receivable.openDepositTotal)}
          description={t("depositsDescription", { count: receivable.openDeposits.length })}
          icon={Wallet}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>{t("invoices")}</SectionTitle>
        <SimpleTable
          rows={periodInvoices}
          getRowKey={(row) => row.id}
          emptyMessage={t("invoicesEmpty", { date: formatDate(asOf) })}
          columns={[
            { key: "number", header: t("columns.number"), cell: (row) => row.number },
            {
              key: "event",
              header: t("columns.event"),
              cell: (row) => (
                <Link
                  href={`/events/${row.eventId}`}
                  className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {eventCode(row.eventId)}
                </Link>
              ),
            },
            { key: "date", header: t("columns.date"), cell: (row) => formatDate(row.date) },
            {
              key: "due",
              header: t("columns.due"),
              cell: (row) => (
                <span className="inline-flex items-baseline gap-1.5">
                  <span>{formatDate(row.dueDate)}</span>
                  {row.termDueDate && row.termDueDate !== row.dueDate && (
                    <span className="text-xs text-muted-foreground">
                      {t("originalTerm", { date: formatDate(row.termDueDate) })}
                    </span>
                  )}
                </span>
              ),
            },
            {
              key: "amount",
              header: t("columns.amount"),
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            {
              key: "paid",
              header: t("columns.paid"),
              cell: (row) => formatIDR(row.paidAmount),
              className: "text-right tabular-nums",
            },
            {
              key: "outstanding",
              header: t("columns.outstanding"),
              cell: (row) => formatIDR(row.amount - row.paidAmount),
              className: "text-right tabular-nums",
            },
            {
              key: "status",
              header: t("columns.status"),
              cell: (row) => (
                <StatusBadge status={row.status} />
              ),
            },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>{t("deposits")}</SectionTitle>
        <SimpleTable
          rows={periodDeposits}
          getRowKey={(row) => row.id}
          emptyMessage={t("depositsEmpty", { date: formatDate(asOf) })}
          columns={[
            {
              key: "event",
              header: t("columns.event"),
              cell: (row) => (
                <Link
                  href={`/events/${row.eventId}`}
                  className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {eventCode(row.eventId)}
                </Link>
              ),
            },
            { key: "date", header: t("columns.date"), cell: (row) => formatDate(row.date) },
            {
              key: "amount",
              header: t("columns.amount"),
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            {
              key: "applied",
              header: t("columns.applied"),
              cell: (row) => formatIDR(row.appliedAmount),
              className: "text-right tabular-nums",
            },
            {
              key: "account",
              header: t("columns.account"),
              cell: (row) => getCashAccountById(row.accountId)?.name ?? row.accountId,
            },
            {
              key: "status",
              header: t("columns.status"),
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
  const t = useTranslations("finance.payables")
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
          title={t("vendorPayables")}
          value={formatCompactIDR(payable.openBillTotal)}
          description={t("openBills", { count: payable.openBills.length })}
          icon={Receipt}
        />
        <StatCard
          title={t("accruedExpenses")}
          value={formatCompactIDR(payable.accruedTotal)}
          description={t("unbilledReceipts", { count: payable.accrued.length })}
          icon={Receipt}
        />
        <StatCard
          title={t("vendorDeposits")}
          value={formatCompactIDR(payable.openDepositTotal)}
          description={t("heldDeposits", { count: payable.openDeposits.length })}
          icon={Wallet}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>{t("bills")}</SectionTitle>
        <SimpleTable
          rows={periodBills}
          getRowKey={(row) => row.id}
          emptyMessage={t("billsEmpty", { date: formatDate(asOf) })}
          columns={[
            { key: "number", header: t("columns.number"), cell: (row) => row.number },
            {
              key: "vendor",
              header: t("columns.vendor"),
              cell: (row) => {
                const name = row.vendorId ? getVendorById(row.vendorId)?.name : undefined
                return name ? name : <span className="text-muted-foreground">-</span>
              },
            },
            {
              key: "event",
              header: t("columns.event"),
              cell: (row) => (row.eventId ? eventCode(row.eventId) : "-"),
            },
            { key: "date", header: t("columns.date"), cell: (row) => formatDate(row.date) },
            {
              key: "due",
              header: t("columns.due"),
              cell: (row) => formatDate(row.dueDate),
            },
            {
              key: "amount",
              header: t("columns.amount"),
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            {
              key: "paid",
              header: t("columns.paid"),
              cell: (row) => formatIDR(row.paidAmount),
              className: "text-right tabular-nums",
            },
            {
              key: "status",
              header: t("columns.status"),
              cell: (row) => (
                <StatusBadge status={row.status} />
              ),
            },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>{t("unbilled")}</SectionTitle>
        <SimpleTable
          rows={payable.accrued}
          getRowKey={(row) => row.id}
          emptyMessage={t("unbilledEmpty")}
          columns={[
            { key: "number", header: t("columns.receiptNumber"), cell: (row) => row.number },
            {
              key: "vendor",
              header: t("columns.vendor"),
              cell: (row) => getVendorById(row.vendorId)?.name ?? row.vendorId,
            },
            { key: "date", header: t("columns.date"), cell: (row) => formatDate(row.date) },
            {
              key: "total",
              header: t("columns.value"),
              cell: (row) => formatIDR(row.total),
              className: "text-right tabular-nums",
            },
            { key: "status", header: t("columns.status"), cell: (row) => <StatusBadge status={row.status} /> },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>{t("deposits")}</SectionTitle>
        <SimpleTable
          rows={periodDeposits}
          getRowKey={(row) => row.id}
          emptyMessage={t("depositsEmpty", { date: formatDate(asOf) })}
          columns={[
            {
              key: "vendor",
              header: t("columns.vendor"),
              cell: (row) => {
                const name = getVendorById(row.vendorId)?.name
                return name ? name : <span className="text-muted-foreground">-</span>
              },
            },
            { key: "date", header: t("columns.date"), cell: (row) => formatDate(row.date) },
            {
              key: "amount",
              header: t("columns.amount"),
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            { key: "rental", header: t("columns.rental"), cell: (row) => rentalNumber(row.rentalOrderId) },
            {
              key: "status",
              header: t("columns.status"),
              cell: (row) => (
                <StatusBadge status={row.status} />
              ),
            },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>{t("cashOut")}</SectionTitle>
        <SimpleTable
          rows={cashOutTransactions}
          getRowKey={(row) => row.id}
          emptyMessage={t("cashOutEmpty", { date: formatDate(asOf) })}
          columns={[
            { key: "date", header: t("columns.date"), cell: (row) => formatDate(row.date) },
            { key: "desc", header: t("columns.description"), cell: (row) => row.description },
            {
              key: "vendor",
              header: t("columns.vendor"),
              cell: (row) => {
                const name =
                  (row.vendorId ? getVendorById(row.vendorId)?.name : undefined) ??
                  row.counterparty
                return name ? name : <span className="text-muted-foreground">-</span>
              },
            },
            {
              key: "account",
              header: t("columns.account"),
              cell: (row) =>
                getCashAccountById(row.accountId)?.name ?? row.accountId,
            },
            {
              key: "amount",
              header: t("columns.amount"),
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            {
              key: "status",
              header: t("columns.status"),
              cell: (row) => <StatusBadge status={row.status} />,
            },
          ]}
        />
      </div>
    </div>
  )
}

export function ReconciliationSection() {
  const t = useTranslations("finance.reconciliation")
  const { accountingPeriods, bankStatementLines, cashTransactions, customerDeposits, customerInvoices, journalEntries, vendorBills, vendorDeposits, getCashAccountById, getVendorById, eventCode } = useFinanceData()
  const db = useDb()
  const { period } = useReportPeriod()
  const summary = getReconciliationSummary(db)
  const projection = getCashProjection(db, lastDayOfMonth(period))

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title={t("totalBankLines")}
          value={summary.totalLines}
          icon={Receipt}
        />
        <StatCard
          title={t("matched")}
          value={summary.matchedCount}
          description={t("oneToMany", { count: summary.oneToManyCount })}
          icon={CheckCircle2}
        />
        <StatCard
          title={t("unmatched")}
          value={summary.unmatchedCount}
          description={t("unmatchedDescription")}
          icon={Circle}
        />
        <StatCard
          title={t("cashProjection")}
          value={formatCompactIDR(projection.projectedBalance)}
          description={t("projectionDescription", {
            cash: formatCompactIDR(projection.currentCash),
          })}
          icon={Banknote}
        />
      </div>

      <div className="flex justify-end">
        <BankFeeDialog />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>{t("bankLines")}</SectionTitle>
        <SimpleTable
          rows={bankStatementLines}
          getRowKey={(row) => row.id}
          columns={[
            {
              key: "account",
              header: t("columns.account"),
              cell: (row) => getCashAccountById(row.accountId)?.name ?? row.accountId,
            },
            { key: "date", header: t("columns.date"), cell: (row) => formatDate(row.date) },
            { key: "desc", header: t("columns.description"), cell: (row) => row.description },
            { key: "ref", header: t("columns.reference"), cell: (row) => row.reference },
            {
              key: "amount",
              header: t("columns.amount"),
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            {
              key: "matched",
              header: t("columns.matched"),
              cell: (row) =>
                row.matchedTransactionIds.length > 0
                  ? row.matchedTransactionIds.join(", ")
                  : "-",
            },
            {
              key: "status",
              header: t("columns.status"),
              cell: (row) => (
                <StatusBadge status={row.status} />
              ),
            },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>{t("cashFunding")}</SectionTitle>
        <SimpleTable
          rows={projection.items}
          getRowKey={(row, index) => `${row.date}-${index}`}
          emptyMessage={t("cashFundingEmpty")}
          columns={[
            { key: "date", header: t("columns.date"), cell: (row) => formatDate(row.date) },
            { key: "label", header: t("columns.label"), cell: (row) => row.label },
            {
              key: "type",
              header: t("columns.direction"),
              cell: (row) => (
                <Badge variant={row.type === "inflow" ? "secondary-emerald" : "secondary-rose"}>
                  {row.type === "inflow" ? t("inflow") : t("outflow")}
                </Badge>
              ),
            },
            {
              key: "amount",
              header: t("columns.amount"),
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
  const t = useTranslations("finance.periods")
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
        <AlertTitle>{t("closePeriodTitle")}</AlertTitle>
        <AlertDescription>{t("closePeriodDescription")}</AlertDescription>
      </Alert>
      {periods.map(({ period, row }) => {
        const status = row?.status ?? "Open"
        return (
          <div key={period} className="rounded-xl border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-poppins text-lg">{formatPeriod(period)}</p>
                <p className="text-xs text-muted-foreground">
                  {status === "Closed" && row?.closedAt
                    ? t("closedAt", { date: formatDate(row.closedAt) })
                    : row
                      ? t("notClosed")
                      : t("noRow")}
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
                        {t("reopen")}
                      </Button>
                    }
                  />
                ) : null}
              </div>
            </div>
            <div className="mt-3">
              <PeriodChecklistItems period={period} locked={status === "Closed"} />
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function JournalDetail({ journal }: { journal: JournalEntry }) {
  const t = useTranslations("finance.journalDetail")
  const journalSourceLabel = useJournalSourceLabel()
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
                    · {t("periodLabel", { period: journal.period })} · {t("sourceLabel", { source: journalSourceLabel(journal.sourceType) })} · {journal.description}
                  </>
                ),
              },
              {
                key: "labels",
                icon: Tag,
                label: t("status"),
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
            {t("return")}
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title={t("totalDebit")}
          value={formatIDR(totalDebit)}
          icon={Scale}
        />
        <StatCard
          title={t("totalCredit")}
          value={formatIDR(totalCredit)}
          icon={Scale}
        />
        <StatCard
          title={t("balance")}
          value={totalDebit === totalCredit ? t("balanced") : t("unbalanced")}
          description={t("journalLines", { count: journal.lines.length })}
          icon={CheckCircle2}
        />
      </div>

      {journal.eventId && (
        <Alert variant="info">
          <Info />
          <AlertTitle>{t("sourceDocTitle")}</AlertTitle>
          <AlertDescription>
            {t("relatedEvent")}
            <Link
              href={`/events/${journal.eventId}`}
              className="underline underline-offset-4"
            >
              {eventCode(journal.eventId)}
            </Link>
            {journal.sourceId ? t("sourceId", { id: journal.sourceId }) : ""}
          </AlertDescription>
        </Alert>
      )}

      {relatedReversal && (
        <Alert variant="warning">
          <RotateCcw />
          <AlertTitle>{t("reversalTitle")}</AlertTitle>
          <AlertDescription>
            {t("reversedBy")}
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
        <SectionTitle>{t("linesTitle")}</SectionTitle>
        <SimpleTable
          rows={journal.lines}
          getRowKey={(row, index) => `${row.accountId}-${index}`}
          columns={[
            {
              key: "account",
              header: t("columns.account"),
              cell: (row) => (
                <span>
                  <span className="font-medium">{row.accountCode}</span> -{" "}
                  {row.accountName}
                </span>
              ),
            },
            {
              key: "debit",
              header: t("columns.debit"),
              cell: (row) => (row.debit > 0 ? formatIDR(row.debit) : "-"),
              className: "text-right tabular-nums",
            },
            {
              key: "credit",
              header: t("columns.credit"),
              cell: (row) => (row.credit > 0 ? formatIDR(row.credit) : "-"),
              className: "text-right tabular-nums",
            },
            {
              key: "description",
              header: t("columns.description"),
              cell: (row) => row.description ?? "-",
            },
          ]}
        />
        <div className="flex justify-end gap-6 px-3 text-sm">
          <span className="text-muted-foreground">{t("total")}</span>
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

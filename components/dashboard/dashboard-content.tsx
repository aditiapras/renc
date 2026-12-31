"use client"

import { useDb } from "@/lib/convex-data"

import * as React from "react"
import Link from "next/link"
import { useQueryState } from "nuqs"
import {
  ArrowRight,
  Banknote,
  Boxes,
  CalendarCheck,
  CalendarDays,
  CalendarPlus,
  Info,
  Package,
  PiggyBank,
  Plus,
  Receipt,
  Scale,
  TrendingUp,
  TriangleAlert,
  Truck,
  Wallet,
} from "lucide-react"
import { ChevronRight } from "@keyline-icons/react"
import { cn } from "cn"

import { EventList } from "@/components/dashboard/event-list"
import { FinanceList } from "@/components/dashboard/finance-list"
import { EventFormSheet, TransactionFormSheet } from "@/components/forms/forms"
import { SectionAction } from "@/components/common/section-header"
import { PageHeader } from "@/components/common/page-header"
import { PeriodSelect, useReportPeriod } from "@/components/common/period-select"
import { useRole } from "@/components/layout/role-provider"
import { StatCard } from "@/components/common/stat-card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  getAssetSummary,
  getDashboardSummary,
  getEventSummary,
  getPayableSummary,
  getReceivableSummary,
} from "@/lib/dummy-data/reports"
import { formatCompactIDR, formatDate, formatMargin, formatPeriod, formatQty } from "@/lib/format"
import { lastDayOfMonth } from "@/lib/period"

function useDashboardData() {
  const db = useDb()
  const getVendorById = (id: string) => db.vendors.find((vendor) => vendor.id === id)
  return { ...db, getVendorById }
}

function DashboardEventStats({
  summary,
  showFinancials,
}: {
  summary: ReturnType<typeof getDashboardSummary>
  showFinancials: boolean
}) {
  const { assetUsages, events, customerDeposits, rentalOrders, getVendorById } = useDashboardData()
  const { period } = useReportPeriod()
  const activeStatuses = new Set([
    "Confirmed",
    "Preparation",
    "In Progress",
  ])
  const activeContractValue = events
    .filter((event) => event.eventDate.slice(0, 7) === period)
    .filter((event) => activeStatuses.has(event.operationalStatus))
    .reduce((total, event) => total + event.contractValue, 0)
  const activePercent = summary.events.totalEvents
    ? Math.round(
      (summary.events.activeEvents / summary.events.totalEvents) * 100
    )
    : 0
  const activeContractPercent = summary.events.totalContractValue
    ? Math.round(
      (activeContractValue / summary.events.totalContractValue) * 100
    )
    : 0
  const grossProfitValue = summary.events.grossProfit
  // BETA-050: dasar margin = pendapatan diakui (recognized revenue), sama dengan
  // badge `summary.events.margin`, bukan totalContractValue (nilai kontrak bisa
  // berbeda setelah revisi setelah selesai). Pendapatan 0 -> "—", tanpa NaN.
  const recognizedRevenue = summary.events.recognizedRevenue
  const grossMarginPercent = recognizedRevenue > 0
    ? Math.round((grossProfitValue / recognizedRevenue) * 100)
    : 0
  const grossMarginLabel = formatMargin(
    recognizedRevenue,
    summary.events.recognizedHpp
  )

  return (
    <div
      className={cn(
        "grid gap-4 border-b pb-4 sm:grid-cols-2",
        showFinancials ? "lg:grid-cols-4" : "lg:grid-cols-3"
      )}
    >
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">Total Event</p>
          <Badge variant="outline-slate">
            {summary.events.totalEvents} event
          </Badge>
        </div>
        <p className="text-2xl font-semibold tracking-tight tabular-nums">
          {summary.events.totalEvents}{" "}
          <span className="text-sm font-normal text-muted-foreground">
            terdaftar
          </span>
        </p>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">Active events</span>
            <span className="tabular-nums">
              {summary.events.activeEvents}/{summary.events.totalEvents}
            </span>
          </div>
          <Progress
            value={activePercent}
            className="[&_[data-slot=progress-indicator]]:bg-sky-500 [&_[data-slot=progress-track]]:h-1.5"
          />
          <p className="text-xs text-muted-foreground">
            {summary.events.activeEvents} active events out of{" "}
            {summary.events.totalEvents} event.{" "}
            <Link
              href="/events?tabs=events"
              className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              View events
            </Link>
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">Active Events</p>
          <Badge
            variant={
              summary.events.activeEvents > 0
                ? "secondary-emerald"
                : "outline-slate"
            }
          >
            {summary.events.activeEvents} active
          </Badge>
        </div>
        <p className="text-2xl font-semibold tracking-tight tabular-nums">
          {summary.events.activeEvents}{" "}
          <span className="text-sm font-normal text-muted-foreground">
            in progress
          </span>
        </p>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">Active event ratio</span>
            <span className="tabular-nums">{activePercent}%</span>
          </div>
          <Progress
            value={activePercent}
            className="[&_[data-slot=progress-indicator]]:bg-emerald-500 [&_[data-slot=progress-track]]:h-1.5"
          />
          <p className="text-xs text-muted-foreground">
            Events not yet completed or cancelled.{" "}
            <Link
              href="/events?tabs=events"
              className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Manage events
            </Link>
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">Contract Value</p>
          <Badge variant="outline-slate">
            {formatCompactIDR(activeContractValue)} active
          </Badge>
        </div>
        <p className="text-2xl font-semibold tracking-tight tabular-nums">
          {formatCompactIDR(summary.events.totalContractValue)}
        </p>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">Active event contracts</span>
            <span className="tabular-nums">{activeContractPercent}%</span>
          </div>
          <Progress
            value={activeContractPercent}
            className="[&_[data-slot=progress-indicator]]:bg-indigo-500 [&_[data-slot=progress-track]]:h-1.5"
          />
          <p className="text-xs text-muted-foreground">
            {formatCompactIDR(activeContractValue)} of{" "}
            {summary.events.totalEvents} event.{" "}
            <Link
              href="/events?tabs=events"
              className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              View contracts
            </Link>
          </p>
        </div>
      </div>

      {showFinancials && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium">Gross Profit</p>
            <Badge variant="secondary-emerald">
              Margin {summary.events.margin}
            </Badge>
          </div>
          <p className="text-2xl font-semibold tracking-tight tabular-nums">
            {formatCompactIDR(grossProfitValue)}
          </p>
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-muted-foreground">Gross margin</span>
              <span className="tabular-nums">{grossMarginLabel}</span>
            </div>
            <Progress
              value={grossMarginPercent}
              className="[&_[data-slot=progress-indicator]]:bg-emerald-500 [&_[data-slot=progress-track]]:h-1.5"
            />
            <p className="text-xs text-muted-foreground">
              Gross profit from recognized events.{" "}
              <Link
                href="/reports?tabs=profit-loss"
                className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                View reports
              </Link>
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

function DashboardFinanceStats({
  summary,
  receivable,
  payable,
  openBalanceTotal,
}: {
  summary: ReturnType<typeof getDashboardSummary>
  receivable: ReturnType<typeof getReceivableSummary>
  payable: ReturnType<typeof getPayableSummary>
  openBalanceTotal: number
}) {
  const { assetUsages, events, customerDeposits, rentalOrders, getVendorById } = useDashboardData()
  const { period: activePeriod } = useReportPeriod()
  const asOf = lastDayOfMonth(activePeriod)
  const finance = summary.finance
  const revenue = finance.profitLoss.revenue
  const cogs = finance.profitLoss.cogs
  const grossProfit = finance.profitLoss.grossProfit
  const totalContract = summary.events.totalContractValue
  const payableTotal = payable.openBillTotal + payable.accruedTotal
  const cash = finance.cashBalance

  const revenuePercent = totalContract
    ? Math.min(100, Math.round((revenue / totalContract) * 100))
    : 0
  const cogsRatio = revenue ? Math.round((cogs / revenue) * 100) : 0
  // BETA-050: baris Gross margin memakai dasar & format yang sama dengan badge
  // `finance.profitLoss.margin` (satu desimal, "—" bila pendapatan 0).
  const marginPercent = revenue ? Math.round((grossProfit / revenue) * 100) : 0
  const marginLabel = formatMargin(revenue, cogs)
  const cashCoverage =
    cash + payableTotal > 0
      ? Math.min(100, Math.round((cash / (cash + payableTotal)) * 100))
      : 0
  const receivableOpen = receivable.openInvoiceTotal
  const receivableShare = openBalanceTotal
    ? Math.round((receivableOpen / openBalanceTotal) * 100)
    : 0
  const totalDepositValue = customerDeposits.reduce(
    (total, deposit) => total + deposit.amount,
    0
  )
  const openDepositTotal = receivable.openDepositTotal
  const appliedDeposit = Math.max(totalDepositValue - openDepositTotal, 0)
  const depositAppliedPercent = totalDepositValue
    ? Math.round((appliedDeposit / totalDepositValue) * 100)
    : 0

  return (
    <div className="grid gap-4 border-b pb-4 sm:grid-cols-2 lg:grid-cols-3">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">Posisi Cash Total</p>
          <Badge variant="outline-slate">{formatDate(asOf)}</Badge>
        </div>
        <p className="text-2xl font-semibold tracking-tight tabular-nums">
          {formatCompactIDR(cash)}
        </p>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">Cash vs open payables</span>
            <span className="tabular-nums">{cashCoverage}%</span>
          </div>
          <Progress
            value={cashCoverage}
            className="[&_[data-slot=progress-indicator]]:bg-sky-500 [&_[data-slot=progress-track]]:h-1.5"
          />
          <p className="text-xs text-muted-foreground">
            Cash {formatCompactIDR(cash)} · Payables {formatCompactIDR(payableTotal)}.{" "}
            <Link
              href="/finance?tabs=overview"
              className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              View finance
            </Link>
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">Recognized Revenue</p>
          <Badge variant="outline-slate">{formatPeriod(activePeriod)}</Badge>
        </div>
        <p className="text-2xl font-semibold tracking-tight tabular-nums">
          {formatCompactIDR(revenue)}
        </p>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">Recognized from contracts</span>
            <span className="tabular-nums">{revenuePercent}%</span>
          </div>
          <Progress
            value={revenuePercent}
            className="[&_[data-slot=progress-indicator]]:bg-emerald-500 [&_[data-slot=progress-track]]:h-1.5"
          />
          <p className="text-xs text-muted-foreground">
            Recognized for {formatPeriod(activePeriod)}.{" "}
            <Link
              href="/reports?tabs=profit-loss"
              className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              View profit & loss
            </Link>
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">HPP</p>
          <Badge variant="outline-slate">Direct cost</Badge>
        </div>
        <p className="text-2xl font-semibold tracking-tight tabular-nums">
          {formatCompactIDR(cogs)}
        </p>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">Rasio HPP</span>
            <span className="tabular-nums">{cogsRatio}%</span>
          </div>
          <Progress
            value={cogsRatio}
            className="[&_[data-slot=progress-indicator]]:bg-amber-500 [&_[data-slot=progress-track]]:h-1.5"
          />
          <p className="text-xs text-muted-foreground">
            {cogsRatio}% of pendapatan diakui.{" "}
            <Link
              href="/reports?tabs=events"
              className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              View costing
            </Link>
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">Gross Profit</p>
          <Badge variant="secondary-emerald">Margin {finance.profitLoss.margin}</Badge>
        </div>
        <p className="text-2xl font-semibold tracking-tight tabular-nums">
          {formatCompactIDR(grossProfit)}
        </p>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">Gross margin</span>
            <span className="tabular-nums">{marginLabel}</span>
          </div>
          <Progress
            value={marginPercent}
            className="[&_[data-slot=progress-indicator]]:bg-emerald-500 [&_[data-slot=progress-track]]:h-1.5"
          />
          <p className="text-xs text-muted-foreground">
            Gross profit from recognized events.{" "}
            <Link
              href="/reports?tabs=profit-loss"
              className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              View reports
            </Link>
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">Open Receivables & Payables</p>
          <Badge variant="outline-slate">
            {receivable.openInvoices.length} receivables
          </Badge>
        </div>
        <p className="text-2xl font-semibold tracking-tight tabular-nums">
          {formatCompactIDR(openBalanceTotal)}
        </p>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">Receivable share</span>
            <span className="tabular-nums">{receivableShare}%</span>
          </div>
          <Progress
            value={receivableShare}
            className="[&_[data-slot=progress-indicator]]:bg-indigo-500 [&_[data-slot=progress-track]]:h-1.5"
          />
          <p className="text-xs text-muted-foreground">
            Receivables {formatCompactIDR(receivableOpen)} · Payables{" "}
            {formatCompactIDR(payableTotal)}.{" "}
            <Link
              href="/finance?tabs=receivables"
              className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              View balances
            </Link>
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">Customer Deposits</p>
          <Badge variant="outline-slate">
            {receivable.openDeposits.length} DP
          </Badge>
        </div>
        <p className="text-2xl font-semibold tracking-tight tabular-nums">
          {formatCompactIDR(openDepositTotal)}
        </p>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">Deposits applied</span>
            <span className="tabular-nums">{depositAppliedPercent}%</span>
          </div>
          <Progress
            value={depositAppliedPercent}
            className="[&_[data-slot=progress-indicator]]:bg-violet-500 [&_[data-slot=progress-track]]:h-1.5"
          />
          <p className="text-xs text-muted-foreground">
            {receivable.openDeposits.length} DP belum diterapkan.{" "}
            <Link
              href="/finance?tabs=receivables"
              className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              View deposits
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

function DashboardTabs() {
  const { assetUsages, events, customerDeposits, rentalOrders, getVendorById } = useDashboardData()
  const db = useDb()
  const [tab, setTab] = useQueryState("tabs", { defaultValue: "events" })
  const { period, options, setPeriod } = useReportPeriod()
  const asOf = lastDayOfMonth(period)
  const { role } = useRole()
  const summary = {
    ...getDashboardSummary(db, period, asOf),
    events: getEventSummary(db, period),
  }
  const assets = getAssetSummary(db, asOf)
  const receivable = getReceivableSummary(db, asOf)
  const payable = getPayableSummary(db, asOf)

  const canViewFinance = role !== "warehouse"
  const readOnly = role === "auditor"
  const openPayableTotal = payable.openBillTotal + payable.accruedTotal
  const openBalanceTotal =
    receivable.openInvoiceTotal + openPayableTotal
  const conflictReservation = assetUsages.find(
    (usage) => usage.status === "conflict"
  )
  const activeRental = rentalOrders.find((order) => order.status === "active")
  const pageAction =
    tab === "events" ? (
      <EventFormSheet
        trigger={
          <SectionAction icon={CalendarPlus}>Create Event</SectionAction>
        }
      />
    ) : tab === "finance" ? (
      <TransactionFormSheet
        trigger={<SectionAction icon={Plus}>Record Transaction</SectionAction>}
      />
    ) : null

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Dashboard"
        description="Operational summary of events, finance, and assets for the decoration business."
        actions={
          <>
            <PeriodSelect period={period} options={options} onChange={setPeriod} />
            {pageAction}
          </>
        }
      />
      {readOnly && (
        <Alert variant="info">
          <Info />
          <AlertTitle>Mode baca-saja</AlertTitle>
          <AlertDescription>
            The Viewer / Auditor role can only view data without changing
            transactions or running actions.
          </AlertDescription>
        </Alert>
      )}

      <Tabs value={tab} onValueChange={(value) => void setTab(value)}>
        <TabsList variant="muted">
          <TabsTrigger value="events">Events</TabsTrigger>
          <TabsTrigger value="finance">Finance</TabsTrigger>
        </TabsList>

        <TabsContent value="events" className="mt-2">
          <div className="flex flex-col gap-4">
            <DashboardEventStats
              summary={summary}
              showFinancials={canViewFinance}
            />

            <Link
              href="/events?tabs=events"
              className="group flex w-fit items-center"
            >
              <p className="text-base font-medium tracking-tighter">
                Recent Events
              </p>
              <ChevronRight className="size-4 group-hover:ml-1" />
            </Link>
            <EventList
              hideFinancials={!canViewFinance}
              readOnly={readOnly}
              period={period}
            />
          </div>
        </TabsContent>

        <TabsContent value="finance" className="mt-2">
          {!canViewFinance ? (
            <Alert variant="destructive">
              <TriangleAlert />
              <AlertTitle>Akses keuangan dibatasi</AlertTitle>
              <AlertDescription>
                The Warehouse / Field role cannot view cash position,
                revenue, COGS, or account balances.
              </AlertDescription>
            </Alert>
          ) : (
            <div className="flex flex-col gap-4">
              <DashboardFinanceStats
                summary={summary}
                receivable={receivable}
                payable={payable}
                openBalanceTotal={openBalanceTotal}
              />
              <Link
                href="/finance?tabs=transactions"
                className="group flex w-fit items-center"
              >
                <p className="text-base font-medium tracking-tighter">
                  Recent Transactions
                </p>
                <ChevronRight className="size-4 group-hover:ml-1" />
              </Link>
              <FinanceList readOnly={readOnly} period={period} />
            </div>
          )}
        </TabsContent>

      </Tabs>
    </div>
  )
}

export function DashboardContent() {
  const { assetUsages, events, customerDeposits, rentalOrders, getVendorById } = useDashboardData()
  return (
    <div className="flex flex-1 flex-col gap-4 mt-8">
      <React.Suspense fallback={null}>
        <DashboardTabs />
      </React.Suspense>
    </div>
  )
}

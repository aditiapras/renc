"use client"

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
import { useRole } from "@/components/layout/role-provider"
import { StatCard } from "@/components/common/stat-card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { assetReservations } from "@/lib/dummy-data/assets"
import { events } from "@/lib/dummy-data/events"
import { customerDeposits } from "@/lib/dummy-data/finance"
import { getVendorById } from "@/lib/dummy-data/master"
import { rentalOrders } from "@/lib/dummy-data/purchasing"
import {
  getAssetSummary,
  getDashboardSummary,
  getInventorySummary,
  getPayableSummary,
  getReceivableSummary,
} from "@/lib/dummy-data/reports"
import { formatCompactIDR, formatQty } from "@/lib/format"

function DashboardEventStats({
  summary,
  showFinancials,
}: {
  summary: ReturnType<typeof getDashboardSummary>
  showFinancials: boolean
}) {
  const activeStatuses = new Set([
    "Confirmed",
    "Preparation",
    "In Progress",
  ])
  const activeContractValue = events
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
  const grossMarginPercent = summary.events.totalContractValue
    ? Math.round(
      (grossProfitValue / summary.events.totalContractValue) * 100
    )
    : 0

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
              <span className="tabular-nums">{grossMarginPercent}%</span>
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
  const marginPercent = revenue ? Math.round((grossProfit / revenue) * 100) : 0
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
          <Badge variant="outline-slate">31 Jul 2026</Badge>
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
          <Badge variant="outline-slate">Juli 2026</Badge>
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
            Recognized for July 2026.{" "}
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
              href="/events/WD001?tabs=costing"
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
            <span className="tabular-nums">{marginPercent}%</span>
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
            {receivable.openDeposits.length} DP not applied yet.{" "}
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

function DashboardInventoryStats({
  inventory,
  assets,
}: {
  inventory: ReturnType<typeof getInventorySummary>
  assets: ReturnType<typeof getAssetSummary>
}) {
  const healthySku = inventory.totalSku - inventory.lowStockCount
  const healthyPercent = inventory.totalSku
    ? Math.round((healthySku / inventory.totalSku) * 100)
    : 0
  const lowPercent = inventory.totalSku
    ? Math.round((inventory.lowStockCount / inventory.totalSku) * 100)
    : 0
  const assetsOutPercent = assets.totalAssets
    ? Math.round((assets.assetsOut / assets.totalAssets) * 100)
    : 0
  const conflictPercent = assets.activeReservations
    ? Math.min(
      100,
      Math.round(
        (assets.conflictReservations / assets.activeReservations) * 100
      )
    )
    : 0
  const rentalPercent = rentalOrders.length
    ? Math.round((assets.activeRentals / rentalOrders.length) * 100)
    : 0

  return (
    <div className="grid gap-4 border-b pb-4 sm:grid-cols-2 lg:grid-cols-3">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">Inventory Value</p>
          <Badge variant="outline-slate">{inventory.totalSku} SKU</Badge>
        </div>
        <p className="text-2xl font-semibold tracking-tight tabular-nums">
          {formatCompactIDR(inventory.totalValue)}
        </p>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">Healthy stock</span>
            <span className="tabular-nums">
              {healthySku}/{inventory.totalSku} SKU
            </span>
          </div>
          <Progress
            value={healthyPercent}
            className="[&_[data-slot=progress-indicator]]:bg-sky-500 [&_[data-slot=progress-track]]:h-1.5"
          />
          <p className="text-xs text-muted-foreground">
            {healthyPercent}% SKU di atas minimum.{" "}
            <Link
              href="/inventory?tabs=items"
              className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              View SKUs
            </Link>
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">Low Stock</p>
          <Badge
            variant={
              inventory.lowStockCount > 0
                ? "secondary-rose"
                : "secondary-emerald"
            }
          >
            {inventory.lowStockCount} SKU
          </Badge>
        </div>
        <p className="text-2xl font-semibold tracking-tight tabular-nums">
          {inventory.lowStockCount}
        </p>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">Rasio stok menipis</span>
            <span className="tabular-nums">{lowPercent}%</span>
          </div>
          <Progress
            value={lowPercent}
            className="[&_[data-slot=progress-indicator]]:bg-amber-500 [&_[data-slot=progress-track]]:h-1.5"
          />
          <p className="text-xs text-muted-foreground">
            {inventory.lowStockCount} SKUs need restock.{" "}
            <Link
              href="/inventory?tabs=items"
              className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Manage SKUs
            </Link>
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">Assets Out</p>
          <Badge variant="outline-slate">
            {assets.activeReservations} reservasi
          </Badge>
        </div>
        <p className="text-2xl font-semibold tracking-tight tabular-nums">
          {assets.assetsOut}{" "}
          <span className="text-sm font-normal text-muted-foreground">
            assets out
          </span>
        </p>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">Assets out</span>
            <span className="tabular-nums">
              {assets.assetsOut}/{assets.totalAssets}
            </span>
          </div>
          <Progress
            value={assetsOutPercent}
            className="[&_[data-slot=progress-indicator]]:bg-sky-500 [&_[data-slot=progress-track]]:h-1.5"
          />
          <p className="text-xs text-muted-foreground">
            {assets.activeReservations} reservasi active.{" "}
            <Link
              href="/assets?tabs=list"
              className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              View assets
            </Link>
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">Bentrok Reservations</p>
          <Badge
            variant={
              assets.conflictReservations > 0
                ? "secondary-rose"
                : "secondary-emerald"
            }
          >
            {assets.conflictReservations} bentrok
          </Badge>
        </div>
        <p className="text-2xl font-semibold tracking-tight tabular-nums">
          {assets.conflictReservations}{" "}
          <span className="text-sm font-normal text-muted-foreground">
            bentrok
          </span>
        </p>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">Rasio bentrok</span>
            <span className="tabular-nums">{conflictPercent}%</span>
          </div>
          <Progress
            value={conflictPercent}
            className="[&_[data-slot=progress-indicator]]:bg-rose-500 [&_[data-slot=progress-track]]:h-1.5"
          />
          <p className="text-xs text-muted-foreground">
            Asset schedules overlap.{" "}
            <Link
              href="/assets?tabs=reservations"
              className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              View reservations
            </Link>
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">Unreturned Rentals</p>
          <Badge variant="outline-slate">{assets.activeRentals} in progress</Badge>
        </div>
        <p className="text-2xl font-semibold tracking-tight tabular-nums">
          {assets.activeRentals}{" "}
          <span className="text-sm font-normal text-muted-foreground">
            rental
          </span>
        </p>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">Active rentals</span>
            <span className="tabular-nums">
              {assets.activeRentals}/{rentalOrders.length}
            </span>
          </div>
          <Progress
            value={rentalPercent}
            className="[&_[data-slot=progress-indicator]]:bg-violet-500 [&_[data-slot=progress-track]]:h-1.5"
          />
          <p className="text-xs text-muted-foreground">
            Order rental masih in progress.{" "}
            <Link
              href="/purchasing?tabs=rentals"
              className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              View rentals
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

function DashboardTabs() {
  const [tab, setTab] = useQueryState("tabs", { defaultValue: "events" })
  const { role } = useRole()
  const summary = getDashboardSummary()
  const inventory = getInventorySummary()
  const assets = getAssetSummary()
  const receivable = getReceivableSummary("2026-08-31")
  const payable = getPayableSummary("2026-08-31")

  const canViewFinance = role !== "warehouse"
  const readOnly = role === "auditor"
  const openPayableTotal = payable.openBillTotal + payable.accruedTotal
  const openBalanceTotal =
    receivable.openInvoiceTotal + openPayableTotal
  const conflictReservation = assetReservations.find(
    (reservation) => reservation.conflict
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
    ) : (
      <Button
        variant="ghost"
        nativeButton={false}
        render={<Link href="/inventory?tabs=items" />}
        className="text-muted-foreground hover:text-foreground"
      >
        <Package />
        Manage Inventory
      </Button>
    )

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Dashboard"
        description="Operational summary of events, finance, and inventory for the decoration business."
        actions={pageAction}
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
          <TabsTrigger value="inventory">Inventory</TabsTrigger>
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
              <FinanceList readOnly={readOnly} />
            </div>
          )}
        </TabsContent>

        <TabsContent value="inventory" className="mt-2">
          <div className="flex flex-col gap-4">
            <DashboardInventoryStats inventory={inventory} assets={assets} />
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-xl border p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium">Low Stock</p>
                  <Link
                    href="/inventory?tabs=items"
                    className={cn(
                      buttonVariants({ variant: "ghost" })
                    )}
                  >
                    Manage
                    <ArrowRight className="size-3.5" />
                  </Link>
                </div>
                <div className="mt-2 flex flex-col">
                  {inventory.lowStockItems.map(({ item, qtyScaled }) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 border-b py-2.5 last:border-0"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium">
                          {item.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {item.sku} · {item.category}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="text-xs text-muted-foreground">
                          {formatQty(qtyScaled, item.baseUnit)} / min{" "}
                          {formatQty(item.minStockScaled, item.baseUnit)}
                        </span>
                        <Badge variant="secondary-amber">
                          Below minimum
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-3">
                {conflictReservation && (
                  <Alert variant="destructive">
                    <TriangleAlert />
                    <AlertTitle>Asset Reservation Conflict</AlertTitle>
                    <AlertDescription>
                      {conflictReservation.notes}{" "}
                      <Link
                        href="/assets?tabs=reservations"
                        className="underline underline-offset-4"
                      >
                        View reservations
                      </Link>
                    </AlertDescription>
                  </Alert>
                )}

                {activeRental && (
                  <Alert variant="warning">
                    <Truck />
                    <AlertTitle>Unreturned Rental</AlertTitle>
                    <AlertDescription>
                      {activeRental.number} -{" "}
                      {getVendorById(activeRental.vendorId)?.name ?? "Vendor"} ·
                      deposit{" "}
                      {formatCompactIDR(activeRental.deposit)}.{" "}
                      <Link
                        href="/purchasing?tabs=rentals"
                        className="underline underline-offset-4"
                      >
                        View rentals
                      </Link>
                    </AlertDescription>
                  </Alert>
                )}

                <div className="flex flex-wrap gap-2">
                  <Link
                    href="/inventory?tabs=movements"
                    className={buttonVariants({ variant: "outline" })}
                  >
                    Stock Movements
                  </Link>
                  <Link
                    href="/assets?tabs=list"
                    className={buttonVariants({ variant: "outline" })}
                  >
                    Daftar Assets
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}

export function DashboardContent() {
  return (
    <div className="flex flex-1 flex-col gap-4 mt-8">
      <React.Suspense fallback={null}>
        <DashboardTabs />
      </React.Suspense>
    </div>
  )
}

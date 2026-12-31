"use client"

import { useDb, useDbLoading } from "@/lib/convex-data"
import Link from "next/link"
import { useTranslations } from "next-intl"
import {
  Banknote,
  Boxes,
  CalendarCheck,
  Coins,
  Info,
  Package,
  Receipt,
  Scale,
  TrendingUp,
  TriangleAlert,
  Wallet,
} from "lucide-react"

import { SimpleTable } from "@/components/common/simple-table"
import { StatCard } from "@/components/common/stat-card"
import { StatusBadge } from "@/components/common/status-badge"
import { useReportPeriod } from "@/components/common/period-select"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import {
  getAssetSummary,
  getBalanceSheet,
  getCashBalanceByAccount,
  getCashFlow,
  getCashProjection,
  getEventMargin,
  getEventSummary,
  getPayableSummary,
  getProfitLoss,
  getReceivableSummary,
} from "@/lib/dummy-data/reports"
import { formatLabel, formatCompactIDR, formatDate, formatIDR, formatMargin, formatPeriod, formatQty } from "@/lib/format"
import { lastDayOfMonth } from "@/lib/period"
import { liveEventHpp } from "@/lib/event-costing"
import { syncDerived, errorMessage } from "@/lib/convex-client"
import { getBadgeVariant } from "@/components/common/badge-variants"
import { Button } from "@/components/ui/button"
import { useEventTypeLabel } from "@/lib/i18n-labels"

function useReportsData() {
  const db = useDb()
  const loading = useDbLoading()
  const getEventById = (id: string) => db.events.find((event) => event.id === id)
  const getVendorById = (id: string) => db.vendors.find((vendor) => vendor.id === id)
  return { ...db, getEventById, getVendorById, loading }
}

/**
 * BETA-056: jangan tampilkan angka Rp 0 / banner "balanced" sebelum seluruh
 * koleksi Convex selesai dimuat. Semua laporan memakai placeholder yang sama.
 */
type ReportLoadingKey =
  | "events"
  | "aging"
  | "profitLoss"
  | "balanceSheet"
  | "cashFlow"
  | "assets"

function ReportLoading({ label }: { label: ReportLoadingKey }) {
  const t = useTranslations("reports.loading")
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col gap-3 rounded-lg border border-dashed p-4"
    >
      <p className="text-sm font-medium">{t("loading", { label: t(`items.${label}`) })}</p>
      <p className="text-xs text-muted-foreground">{t("subtext")}</p>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="h-20 animate-pulse rounded-lg bg-muted" />
        <div className="h-20 animate-pulse rounded-lg bg-muted" />
        <div className="h-20 animate-pulse rounded-lg bg-muted" />
      </div>
      <div className="h-40 animate-pulse rounded-lg bg-muted" />
    </div>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  const { assets, depreciationEntries, recoveryTargets, events, getEventById, getVendorById } = useReportsData()
  return <p className="text-sm font-medium">{children}</p>
}

export function ReportEventsSection() {
  const t = useTranslations("reports.events")
  const eventTypeLabel = useEventTypeLabel()
  const { assets, depreciationEntries, recoveryTargets, events, getEventById, getVendorById, loading } = useReportsData()
  const db = useDb()
  const { period } = useReportPeriod()
  if (loading) return <ReportLoading label="events" />
  // BETA-027: kartu diringkas dari baris event yang sama dengan tabel (basis event,
  // bukan jurnal) supaya tidak bertentangan satu sama lain.
  const summary = getEventSummary(db, period, { eventBasis: true })
  const periodEvents = db.events.filter((event) => event.eventDate.slice(0, 7) === period)

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        {t("intro", { period: formatPeriod(period) })}
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          title={t("contractValue")}
          value={formatCompactIDR(summary.totalContractValue)}
          description={t("contractDescription", {
            count: summary.totalEvents,
            period: formatPeriod(period),
          })}
          icon={Wallet}
        />
        <StatCard
          title={t("recognizedRevenue")}
          value={formatCompactIDR(summary.recognizedRevenue)}
          description={t("serviceCompleted")}
          icon={Banknote}
        />
        <StatCard
          title={t("recognizedCogs")}
          value={formatCompactIDR(summary.recognizedHpp)}
          description={t("directEventCost")}
          icon={Receipt}
        />
        <StatCard
          title={t("grossProfit")}
          value={formatCompactIDR(summary.grossProfit)}
          description={t("marginLabel", { margin: summary.margin })}
          icon={TrendingUp}
        />
        <StatCard
          title={t("cancellationRevenue")}
          value={formatCompactIDR(summary.cancellationRevenue)}
          description={t("forfeitedDp")}
          icon={TriangleAlert}
        />
      </div>

      <SimpleTable
        rows={periodEvents}
        getRowKey={(row) => row.id}
        emptyMessage={t("empty", { period: formatPeriod(period) })}
        columns={[
          {
            key: "code",
            header: t("columns.code"),
            cell: (row) => (
              <Link
                href={`/events/${row.id}`}
                className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                {row.code}
              </Link>
            ),
          },
          { key: "customer", header: t("columns.customer"), cell: (row) => row.customerName },
          { key: "type", header: t("columns.type"), cell: (row) => eventTypeLabel(row.type) },
          {
            key: "status",
            header: t("columns.status"),
            cell: (row) => (
              <StatusBadge dimension="operational" status={row.operationalStatus} />
            ),
          },
          {
            key: "contract",
            header: t("columns.contract"),
            cell: (row) => {
              // BETA-035: kontrak yang direvisi setelah Completed membuat
              // contractValue != recognizedRevenue — tandai selisihnya.
              const revisionDelta =
                row.operationalStatus === "Completed" && row.recognizedRevenue > 0
                  ? row.contractValue - row.recognizedRevenue
                  : 0
              return (
                <span className="inline-flex items-baseline justify-end gap-1.5">
                  <span>{formatIDR(row.contractValue)}</span>
                  {Math.abs(revisionDelta) > 0.5 && (
                    <span className="text-xs text-amber-600 dark:text-amber-400">
                      {t("revision", { amount: formatIDR(revisionDelta) })}
                    </span>
                  )}
                </span>
              )
            },
            className: "text-right tabular-nums",
          },
          {
            key: "revenue",
            header: t("columns.revenue"),
            cell: (row) => formatIDR(row.recognizedRevenue),
            className: "text-right tabular-nums",
          },
          {
            key: "hpp",
            header: t("columns.hpp"),
            cell: (row) => {
              if (row.operationalStatus === "Cancelled") return "-"
              const liveHpp = liveEventHpp(
                row,
                db.assetUsages,
                db.rentalOrders,
                db.receipts
              )
              const stale = row.recognizedRevenue > 0 && Math.abs(liveHpp - row.actualHpp) > 0.5
              return (
                <span className="inline-flex items-center justify-end gap-1.5">
                  <span>{formatIDR(liveHpp)}</span>
                  {stale && (
                    <>
                      <span className="text-xs text-amber-600 dark:text-amber-400">
                        {t("diff", { amount: formatIDR(liveHpp - row.actualHpp) })}
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-6 px-2 text-xs"
                        onClick={() => void syncDerived().catch((error) => window.alert(errorMessage(error)))}
                      >
                        {t("syncCogs")}
                      </Button>
                    </>
                  )}
                </span>
              )
            },
            className: "text-right tabular-nums",
          },
          {
            key: "margin",
            header: t("columns.margin"),
            cell: (row) =>
              getEventMargin(
                row,
                liveEventHpp(row, db.assetUsages, db.rentalOrders, db.receipts)
              ),
            className: "text-right tabular-nums",
          },
          {
            key: "cancel",
            header: t("columns.cancel"),
            cell: (row) =>
              row.operationalStatus === "Cancelled"
                ? formatIDR(row.cancellationRevenue ?? 0)
                : "-",
            className: "text-right tabular-nums",
          },
        ]}
      />
    </div>
  )
}

export function ReportBalancesSection() {
  const t = useTranslations("reports.aging")
  const { assets, depreciationEntries, recoveryTargets, events, getEventById, getVendorById, loading } = useReportsData()
  const db = useDb()
  const { period } = useReportPeriod()
  if (loading) return <ReportLoading label="aging" />
  const asOf = lastDayOfMonth(period)
  const receivable = getReceivableSummary(db, asOf)
  const payable = getPayableSummary(db, asOf)

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        {t("intro", { date: formatDate(asOf) })}
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title={t("openReceivables")}
          value={formatIDR(receivable.openInvoiceTotal)}
          description={t("invoiceCount", { count: receivable.openInvoices.length })}
          icon={Scale}
        />
        <StatCard
          title={t("openDeposits")}
          value={formatIDR(receivable.openDepositTotal)}
          description={t("dpCount", { count: receivable.openDeposits.length })}
          icon={Wallet}
        />
        <StatCard
          title={t("payablesAccruals")}
          value={formatIDR(payable.openBillTotal + payable.accruedTotal)}
          description={t("billAccrualCount", {
            bills: payable.openBills.length,
            accruals: payable.accrued.length,
          })}
          icon={Receipt}
        />
        <StatCard
          title={t("vendorDeposits")}
          value={formatIDR(payable.openDepositTotal)}
          description={t("heldCount", { count: payable.openDeposits.length })}
          icon={Wallet}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>{t("invoiceDetails")}</SectionTitle>
        <SimpleTable
          rows={receivable.openInvoices}
          getRowKey={(row) => row.id}
          emptyMessage={t("invoiceEmpty")}
          columns={[
            { key: "number", header: t("columns.number"), cell: (row) => row.number },
            {
              key: "event",
              header: t("columns.event"),
              cell: (row) => getEventById(row.eventId)?.code ?? row.eventId,
            },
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
              key: "outstanding",
              header: t("columns.outstanding"),
              cell: (row) => formatIDR(row.amount - row.paidAmount),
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

      <div className="flex flex-col gap-2">
        <SectionTitle>{t("payableDetails")}</SectionTitle>
        <SimpleTable
          rows={payable.openBills}
          getRowKey={(row) => row.id}
          emptyMessage={t("payableEmpty")}
          columns={[
            { key: "number", header: t("columns.billNumber"), cell: (row) => row.number },
            {
              key: "vendor",
              header: t("columns.vendor"),
              cell: (row) => getVendorById(row.vendorId)?.name ?? row.vendorId,
            },
            {
              key: "due",
              header: t("columns.due"),
              cell: (row) => formatDate(row.dueDate),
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
              cell: (row) => <StatusBadge status={row.status} />,
            },
          ]}
        />
      </div>
    </div>
  )
}

export function ReportProfitLossSection() {
  const t = useTranslations("reports.profitLoss")
  const { assets, depreciationEntries, recoveryTargets, events, getEventById, getVendorById, loading } = useReportsData()
  const db = useDb()
  const { period } = useReportPeriod()
  if (loading) return <ReportLoading label="profitLoss" />
  const pl = getProfitLoss(db, period)

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        {t("intro", { period: formatPeriod(period) })}
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title={t("revenue")}
          value={formatIDR(pl.revenue)}
          icon={Wallet}
        />
        <StatCard title={t("hpp")} value={formatIDR(pl.cogs)} icon={Receipt} />
        <StatCard
          title={t("grossProfit")}
          value={formatIDR(pl.grossProfit)}
          description={t("marginLabel", { margin: pl.margin })}
          icon={TrendingUp}
        />
        <StatCard
          title={t("overhead")}
          value={formatIDR(pl.overhead)}
          icon={Receipt}
        />
        <StatCard
          title={t("depreciation")}
          value={formatIDR(pl.depreciation)}
          icon={Coins}
        />
        <StatCard
          title={t("netProfit")}
          value={formatIDR(pl.netProfit)}
          icon={TrendingUp}
        />
      </div>

      <Alert variant="info">
        <Info />
        <AlertTitle>{t("reconTitle")}</AlertTitle>
        <AlertDescription>
          {t("reconDescription", {
            amount: formatIDR(pl.depreciation),
            period: formatPeriod(period),
          })}
        </AlertDescription>
      </Alert>

      <SimpleTable
        rows={[
          { label: t("rows.revenue", { period: formatPeriod(period) }), amount: pl.revenue },
          { label: t("rows.hpp"), amount: -pl.cogs },
          { label: t("rows.grossProfit"), amount: pl.grossProfit, bold: true },
          { label: t("rows.overhead"), amount: -pl.overhead },
          { label: t("rows.depreciation"), amount: -pl.depreciation },
          { label: t("rows.netProfit"), amount: pl.netProfit, bold: true },
        ]}
        getRowKey={(row) => row.label}
        columns={[
          {
            key: "label",
            header: t("component"),
            cell: (row) => (
              <span className={row.bold ? "font-medium" : undefined}>
                {row.label}
              </span>
            ),
          },
          {
            key: "amount",
            header: t("amount"),
            cell: (row) => (
              <span className={row.bold ? "font-medium" : undefined}>
                {formatIDR(row.amount)}
              </span>
            ),
            className: "text-right tabular-nums",
          },
        ]}
      />
    </div>
  )
}

export function ReportBalanceSheetSection() {
  const t = useTranslations("reports.balanceSheet")
  const { assets, depreciationEntries, recoveryTargets, events, getEventById, getVendorById, loading } = useReportsData()
  const db = useDb()
  const { period } = useReportPeriod()
  if (loading) return <ReportLoading label="balanceSheet" />
  const asOf = lastDayOfMonth(period)
  const bs = getBalanceSheet(db, asOf)

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title={t("totalAssets")}
          value={formatIDR(bs.assets.total)}
          description={t("asOf", { date: formatDate(asOf) })}
          icon={Boxes}
        />
        <StatCard
          title={t("totalLiabilities")}
          value={formatIDR(bs.liabilities.total)}
          icon={Scale}
        />
        <StatCard
          title={t("totalEquity")}
          value={formatIDR(bs.equity.total)}
          icon={Wallet}
        />
      </div>

      <Alert variant={bs.isBalanced ? "success" : "destructive"}>
        <AlertTitle>
          {bs.isBalanced ? t("balancedTitle") : t("unbalancedTitle")}
        </AlertTitle>
        <AlertDescription>
          {formatIDR(bs.assets.total)} = {formatIDR(bs.liabilities.total)} +{" "}
          {formatIDR(bs.equity.total)}
          {!bs.isBalanced && (
            <>
              {t("difference", {
                amount: formatIDR(bs.assets.total - (bs.liabilities.total + bs.equity.total)),
              })}
            </>
          )}
        </AlertDescription>
      </Alert>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-2">
          <SectionTitle>{t("assets")}</SectionTitle>
          <SimpleTable
            rows={bs.assets.lines}
            getRowKey={(row) => row.accountId}
            columns={[
              { key: "name", header: t("account"), cell: (row) => `${row.code} - ${row.name}` },
              {
                key: "balance",
                header: t("balance"),
                cell: (row) => formatIDR(row.balance),
                className: "text-right tabular-nums",
              },
            ]}
          />
        </div>
        <div className="flex flex-col gap-2">
          <SectionTitle>{t("liabilities")}</SectionTitle>
          <SimpleTable
            rows={bs.liabilities.lines}
            getRowKey={(row) => row.accountId}
            emptyMessage={t("noLiabilities")}
            columns={[
              { key: "name", header: t("account"), cell: (row) => `${row.code} - ${row.name}` },
              {
                key: "balance",
                header: t("balance"),
                cell: (row) => formatIDR(row.balance),
                className: "text-right tabular-nums",
              },
            ]}
          />
        </div>
        <div className="flex flex-col gap-2">
          <SectionTitle>{t("equity")}</SectionTitle>
          <SimpleTable
            rows={bs.equity.lines}
            getRowKey={(row) => row.accountId}
            columns={[
              { key: "name", header: t("account"), cell: (row) => `${row.code} - ${row.name}` },
              {
                key: "balance",
                header: t("balance"),
                cell: (row) => formatIDR(row.balance),
                className: "text-right tabular-nums",
              },
            ]}
          />
        </div>
      </div>
    </div>
  )
}

export function ReportCashFlowSection() {
  const t = useTranslations("reports.cashFlow")
  const { assets, depreciationEntries, recoveryTargets, events, getEventById, getVendorById, loading } = useReportsData()
  const db = useDb()
  const { period } = useReportPeriod()
  if (loading) return <ReportLoading label="cashFlow" />
  const asOf = lastDayOfMonth(period)
  const cashFlow = getCashFlow(db, period)
  const projection = getCashProjection(db, asOf)

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        {t("intro", { period: formatPeriod(period), date: formatDate(asOf) })}
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title={t("operating")}
          value={formatIDR(cashFlow.operating)}
          icon={Banknote}
        />
        <StatCard
          title={t("investing")}
          value={formatIDR(cashFlow.investing)}
          icon={Boxes}
        />
        <StatCard
          title={t("financing")}
          value={formatIDR(cashFlow.financing)}
          icon={Wallet}
        />
        <StatCard
          title={t("netIncrease")}
          value={formatIDR(cashFlow.netChange)}
          icon={TrendingUp}
        />
        <StatCard
          title={t("opening")}
          value={formatIDR(cashFlow.openingCash)}
          icon={Wallet}
        />
        <StatCard
          title={t("ending")}
          value={formatIDR(cashFlow.closingCash)}
          icon={Banknote}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-2">
          <SectionTitle>{t("balanceByAccount")}</SectionTitle>
          <SimpleTable
            rows={getCashBalanceByAccount(db, asOf)}
            getRowKey={(row) => row.account.id}
            columns={[
              { key: "name", header: t("columns.account"), cell: (row) => row.account.name },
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
          <SectionTitle>{t("projection")}</SectionTitle>
          <SimpleTable
            rows={projection.items.slice(0, 6)}
            getRowKey={(row, index) => `${row.date}-${index}`}
            emptyMessage={t("projectionEmpty")}
            columns={[
              { key: "date", header: t("columns.date"), cell: (row) => formatDate(row.date) },
              { key: "label", header: t("columns.label"), cell: (row) => row.label },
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
    </div>
  )
}

export function ReportAssetsSection() {
  const t = useTranslations("reports.assetsReport")
  const { assets, depreciationEntries, recoveryTargets, events, getEventById, getVendorById, loading } = useReportsData()
  const db = useDb()
  const { period } = useReportPeriod()
  if (loading) return <ReportLoading label="assets" />
  const periodDepreciation = depreciationEntries.filter((entry) => entry.period === period)
  const assetSummary = getAssetSummary(db, lastDayOfMonth(period))

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title={t("acquisitionCost")}
          value={formatIDR(assetSummary.grossValue)}
          description={t("fixedAssetsCount", { count: assetSummary.fixedAssetCount })}
          icon={Boxes}
        />
        <StatCard
          title={t("accumulatedDepreciation")}
          value={formatIDR(assetSummary.accumulatedDepreciation)}
          icon={Coins}
        />
        <StatCard
          title={t("bookValue")}
          value={formatIDR(assetSummary.bookValue)}
          icon={Wallet}
        />
        <StatCard
          title={t("targetAchieved")}
          value={assetSummary.achievedRecoveryTargets}
          description={t("fromRecovery")}
          icon={CalendarCheck}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>{t("schedule")}</SectionTitle>
        <SimpleTable
          rows={periodDepreciation}
          getRowKey={(row) => row.id}
          emptyMessage={t("scheduleEmpty", { period: formatPeriod(period) })}
          columns={[
            {
              key: "asset",
              header: t("columns.asset"),
              cell: (row) =>
                assets.find((asset) => asset.id === row.assetId)?.name ?? row.assetId,
            },
            { key: "period", header: t("columns.period"), cell: (row) => row.period },
            {
              key: "amount",
              header: t("columns.amount"),
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            {
              key: "accumulated",
              header: t("columns.accumulated"),
              cell: (row) => formatIDR(row.accumulatedAfter),
              className: "text-right tabular-nums",
            },
            {
              key: "book",
              header: t("columns.book"),
              cell: (row) => formatIDR(row.bookValueAfter),
              className: "text-right tabular-nums",
            },
            {
              key: "notes",
              header: t("columns.notes"),
              cell: (row) => row.notes || <span className="text-muted-foreground">-</span>,
            },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>{t("costRecovery")}</SectionTitle>
        <div className="grid gap-4 md:grid-cols-2">
          {recoveryTargets.map((target) => (
            <div key={target.assetId} className="rounded-xl border p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium">
                  {assets.find((asset) => asset.id === target.assetId)?.name ??
                    target.assetId}
                </p>
                <Badge variant={target.status === "achieved" ? "primary-emerald" : "outline-amber"}>
                  {target.progressPercent}%
                </Badge>
              </div>
              <Progress value={target.progressPercent} className="mt-3" />
              <p className="mt-2 text-xs text-muted-foreground">
                {t("recoveryFooter", {
                  accumulated: formatIDR(target.accumulatedRecovery),
                  remaining: formatIDR(target.remaining),
                })}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

"use client"

import { useDb, useDbLoading } from "@/lib/convex-data"
import Link from "next/link"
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
function ReportLoading({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col gap-3 rounded-lg border border-dashed p-4"
    >
      <p className="text-sm font-medium">Memuat {label}...</p>
      <p className="text-xs text-muted-foreground">
        Mengambil data terbaru dari server.
      </p>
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
  const { assets, depreciationEntries, recoveryTargets, events, getEventById, getVendorById, loading } = useReportsData()
  const db = useDb()
  const { period } = useReportPeriod()
  if (loading) return <ReportLoading label="laporan event" />
  // BETA-027: kartu diringkas dari baris event yang sama dengan tabel (basis event,
  // bukan jurnal) supaya tidak bertentangan satu sama lain.
  const summary = getEventSummary(db, period, { eventBasis: true })
  const periodEvents = db.events.filter((event) => event.eventDate.slice(0, 7) === period)

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        Event dengan tanggal acara di {formatPeriod(period)}.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          title="Contract Value"
          value={formatCompactIDR(summary.totalContractValue)}
          description={`${summary.totalEvents} event · ${formatPeriod(period)}`}
          icon={Wallet}
        />
        <StatCard
          title="Recognized Revenue"
          value={formatCompactIDR(summary.recognizedRevenue)}
          description="Service completed"
          icon={Banknote}
        />
        <StatCard
          title="Recognized COGS"
          value={formatCompactIDR(summary.recognizedHpp)}
          description="Direct event cost"
          icon={Receipt}
        />
        <StatCard
          title="Gross Profit"
          value={formatCompactIDR(summary.grossProfit)}
          description={`Margin ${summary.margin}`}
          icon={TrendingUp}
        />
        <StatCard
          title="Pendapatan Pembatalan"
          value={formatCompactIDR(summary.cancellationRevenue)}
          description="DP hangus event batal"
          icon={TriangleAlert}
        />
      </div>

      <SimpleTable
        rows={periodEvents}
        getRowKey={(row) => row.id}
        emptyMessage={`Tidak ada event di ${formatPeriod(period)}.`}
        columns={[
          {
            key: "code",
            header: "Code",
            cell: (row) => (
              <Link
                href={`/events/${row.id}`}
                className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                {row.code}
              </Link>
            ),
          },
          { key: "customer", header: "Customer", cell: (row) => row.customerName },
          { key: "type", header: "Type", cell: (row) => row.type },
          {
            key: "status",
            header: "Status",
            cell: (row) => (
              <StatusBadge dimension="operational" status={row.operationalStatus} />
            ),
          },
          {
            key: "contract",
            header: "Contract Value",
            cell: (row) => {
              // BETA-035: kontrak yang direvisi setelah Completed membuat
              // contractValue != recognizedRevenue — tandai selisihnya.
              const revisionDelta =
                row.operationalStatus === "Completed" && row.recognizedRevenue > 0
                  ? row.contractValue - row.recognizedRevenue
                  : 0
              return (
                <span className="inline-flex flex-col items-end gap-0.5">
                  <span>{formatIDR(row.contractValue)}</span>
                  {Math.abs(revisionDelta) > 0.5 && (
                    <span className="text-xs text-amber-600 dark:text-amber-400">
                      Revisi setelah selesai: selisih {formatIDR(revisionDelta)}
                    </span>
                  )}
                </span>
              )
            },
            className: "text-right tabular-nums",
          },
          {
            key: "revenue",
            header: "Recognized Revenue",
            cell: (row) => formatIDR(row.recognizedRevenue),
            className: "text-right tabular-nums",
          },
          {
            key: "hpp",
            header: "HPP",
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
                <span className="inline-flex flex-col items-end gap-0.5">
                  <span>{formatIDR(liveHpp)}</span>
                  {stale && (
                    <>
                      <span className="text-xs text-amber-600 dark:text-amber-400">
                        HPP tersimpan vs aktual: selisih {formatIDR(liveHpp - row.actualHpp)}
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-6 px-2 text-xs"
                        onClick={() => void syncDerived().catch((error) => window.alert(errorMessage(error)))}
                      >
                        Sinkronkan HPP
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
            header: "Margin",
            cell: (row) =>
              getEventMargin(
                row,
                liveEventHpp(row, db.assetUsages, db.rentalOrders, db.receipts)
              ),
            className: "text-right tabular-nums",
          },
          {
            key: "cancel",
            header: "DP Hangus",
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
  const { assets, depreciationEntries, recoveryTargets, events, getEventById, getVendorById, loading } = useReportsData()
  const db = useDb()
  const { period } = useReportPeriod()
  if (loading) return <ReportLoading label="laporan aging" />
  const asOf = lastDayOfMonth(period)
  const receivable = getReceivableSummary(db, asOf)
  const payable = getPayableSummary(db, asOf)

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        Saldo terbuka per {formatDate(asOf)}.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Open Receivables"
          value={formatIDR(receivable.openInvoiceTotal)}
          description={`${receivable.openInvoices.length} tagihan`}
          icon={Scale}
        />
        <StatCard
          title="Open Customer Deposits"
          value={formatIDR(receivable.openDepositTotal)}
          description={`${receivable.openDeposits.length} DP`}
          icon={Wallet}
        />
        <StatCard
          title="Payables & Accruals"
          value={formatIDR(payable.openBillTotal + payable.accruedTotal)}
          description={`${payable.openBills.length} tagihan · ${payable.accrued.length} akrual`}
          icon={Receipt}
        />
        <StatCard
          title="Vendor Deposits"
          value={formatIDR(payable.openDepositTotal)}
          description={`${payable.openDeposits.length} held`}
          icon={Wallet}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Customer Invoice Details</SectionTitle>
        <SimpleTable
          rows={receivable.openInvoices}
          getRowKey={(row) => row.id}
          emptyMessage="No open receivables."
          columns={[
            { key: "number", header: "Invoice No.", cell: (row) => row.number },
            {
              key: "event",
              header: "Event",
              cell: (row) => getEventById(row.eventId)?.code ?? row.eventId,
            },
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
              key: "outstanding",
              header: "Outstanding",
              cell: (row) => formatIDR(row.amount - row.paidAmount),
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

      <div className="flex flex-col gap-2">
        <SectionTitle>Vendor Payables Details</SectionTitle>
        <SimpleTable
          rows={payable.openBills}
          getRowKey={(row) => row.id}
          emptyMessage="No open vendor payables."
          columns={[
            { key: "number", header: "Bill No.", cell: (row) => row.number },
            {
              key: "vendor",
              header: "Vendor",
              cell: (row) => getVendorById(row.vendorId)?.name ?? row.vendorId,
            },
            {
              key: "due",
              header: "Due Date",
              cell: (row) => formatDate(row.dueDate),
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
              cell: (row) => <StatusBadge status={row.status} />,
            },
          ]}
        />
      </div>
    </div>
  )
}

export function ReportProfitLossSection() {
  const { assets, depreciationEntries, recoveryTargets, events, getEventById, getVendorById, loading } = useReportsData()
  const db = useDb()
  const { period } = useReportPeriod()
  if (loading) return <ReportLoading label="laporan laba rugi" />
  const pl = getProfitLoss(db, period)

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        Laba rugi periode {formatPeriod(period)}.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Revenue"
          value={formatIDR(pl.revenue)}
          icon={Wallet}
        />
        <StatCard title="HPP" value={formatIDR(pl.cogs)} icon={Receipt} />
        <StatCard
          title="Gross Profit"
          value={formatIDR(pl.grossProfit)}
          description={`Margin ${pl.margin}`}
          icon={TrendingUp}
        />
        <StatCard
          title="Overhead Operasional"
          value={formatIDR(pl.overhead)}
          icon={Receipt}
        />
        <StatCard
          title="Depreciation Expense"
          value={formatIDR(pl.depreciation)}
          icon={Coins}
        />
        <StatCard
          title="Net Profit for Period"
          value={formatIDR(pl.netProfit)}
          icon={TrendingUp}
        />
      </div>

      <Alert variant="info">
        <Info />
        <AlertTitle>Depreciation Reconciliation</AlertTitle>
        <AlertDescription>
          Depreciation of {formatIDR(pl.depreciation)} in {formatPeriod(period)} is recorded as a business
          period expense and is not allocated to event COGS in the initial release.
        </AlertDescription>
      </Alert>

      <SimpleTable
        rows={[
          { label: `Revenue (${formatPeriod(period)})`, amount: pl.revenue },
          { label: "HPP", amount: -pl.cogs },
          { label: "Gross Profit", amount: pl.grossProfit, bold: true },
          { label: "Overhead Operasional", amount: -pl.overhead },
          { label: "Depreciation Expense", amount: -pl.depreciation },
          { label: "Net Profit for Period", amount: pl.netProfit, bold: true },
        ]}
        getRowKey={(row) => row.label}
        columns={[
          {
            key: "label",
            header: "Komponen",
            cell: (row) => (
              <span className={row.bold ? "font-medium" : undefined}>
                {row.label}
              </span>
            ),
          },
          {
            key: "amount",
            header: "Amount",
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
  const { assets, depreciationEntries, recoveryTargets, events, getEventById, getVendorById, loading } = useReportsData()
  const db = useDb()
  const { period } = useReportPeriod()
  if (loading) return <ReportLoading label="neraca" />
  const asOf = lastDayOfMonth(period)
  const bs = getBalanceSheet(db, asOf)

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Assets"
          value={formatIDR(bs.assets.total)}
          description={`Per ${formatDate(asOf)}`}
          icon={Boxes}
        />
        <StatCard
          title="Total Liabilitas"
          value={formatIDR(bs.liabilities.total)}
          icon={Scale}
        />
        <StatCard
          title="Total Ekuitas"
          value={formatIDR(bs.equity.total)}
          icon={Wallet}
        />
      </div>

      <Alert variant={bs.isBalanced ? "success" : "destructive"}>
        <AlertTitle>
          {bs.isBalanced
            ? "Assets = Liabilities + Equity (balanced)"
            : "Balance sheet is not balanced"}
        </AlertTitle>
        <AlertDescription>
          {formatIDR(bs.assets.total)} = {formatIDR(bs.liabilities.total)} +{" "}
          {formatIDR(bs.equity.total)}
          {!bs.isBalanced && (
            <>
              {" "}· Selisih {formatIDR(bs.assets.total - (bs.liabilities.total + bs.equity.total))}
            </>
          )}
        </AlertDescription>
      </Alert>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-2">
          <SectionTitle>Assets</SectionTitle>
          <SimpleTable
            rows={bs.assets.lines}
            getRowKey={(row) => row.accountId}
            columns={[
              { key: "name", header: "Account", cell: (row) => `${row.code} - ${row.name}` },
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
          <SectionTitle>Liabilitas</SectionTitle>
          <SimpleTable
            rows={bs.liabilities.lines}
            getRowKey={(row) => row.accountId}
            emptyMessage="No liabilities."
            columns={[
              { key: "name", header: "Account", cell: (row) => `${row.code} - ${row.name}` },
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
          <SectionTitle>Ekuitas</SectionTitle>
          <SimpleTable
            rows={bs.equity.lines}
            getRowKey={(row) => row.accountId}
            columns={[
              { key: "name", header: "Account", cell: (row) => `${row.code} - ${row.name}` },
              {
                key: "balance",
                header: "Balance",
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
  const { assets, depreciationEntries, recoveryTargets, events, getEventById, getVendorById, loading } = useReportsData()
  const db = useDb()
  const { period } = useReportPeriod()
  if (loading) return <ReportLoading label="laporan arus kas" />
  const asOf = lastDayOfMonth(period)
  const cashFlow = getCashFlow(db, period)
  const projection = getCashProjection(db, asOf)

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        Arus kas periode {formatPeriod(period)}, saldo per {formatDate(asOf)}.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Operating Cash Flow"
          value={formatIDR(cashFlow.operating)}
          icon={Banknote}
        />
        <StatCard
          title="Investing Cash Flow"
          value={formatIDR(cashFlow.investing)}
          icon={Boxes}
        />
        <StatCard
          title="Financing Cash Flow"
          value={formatIDR(cashFlow.financing)}
          icon={Wallet}
        />
        <StatCard
          title="Net Cash Increase"
          value={formatIDR(cashFlow.netChange)}
          icon={TrendingUp}
        />
        <StatCard
          title="Opening Balance"
          value={formatIDR(cashFlow.openingCash)}
          icon={Wallet}
        />
        <StatCard
          title="Ending Balance"
          value={formatIDR(cashFlow.closingCash)}
          icon={Banknote}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-2">
          <SectionTitle>Balance by Account</SectionTitle>
          <SimpleTable
            rows={getCashBalanceByAccount(db, asOf)}
            getRowKey={(row) => row.account.id}
            columns={[
              { key: "name", header: "Account", cell: (row) => row.account.name },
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
          <SectionTitle>Cash Funding Projection</SectionTitle>
          <SimpleTable
            rows={projection.items.slice(0, 6)}
            getRowKey={(row, index) => `${row.date}-${index}`}
            emptyMessage="No projection."
            columns={[
              { key: "date", header: "Date", cell: (row) => formatDate(row.date) },
              { key: "label", header: "Keterangan", cell: (row) => row.label },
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
    </div>
  )
}

export function ReportAssetsSection() {
  const { assets, depreciationEntries, recoveryTargets, events, getEventById, getVendorById, loading } = useReportsData()
  const db = useDb()
  const { period } = useReportPeriod()
  if (loading) return <ReportLoading label="laporan aset" />
  const periodDepreciation = depreciationEntries.filter((entry) => entry.period === period)
  const assetSummary = getAssetSummary(db, lastDayOfMonth(period))

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Acquisition Cost"
          value={formatIDR(assetSummary.grossValue)}
          description={`${assetSummary.fixedAssetCount} aset tetap`}
          icon={Boxes}
        />
        <StatCard
          title="Accumulated Depreciation"
          value={formatIDR(assetSummary.accumulatedDepreciation)}
          icon={Coins}
        />
        <StatCard
          title="Book Value"
          value={formatIDR(assetSummary.bookValue)}
          icon={Wallet}
        />
        <StatCard
          title="Target Achieved"
          value={assetSummary.achievedRecoveryTargets}
          description="From cost recovery targets"
          icon={CalendarCheck}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Depreciation Schedule</SectionTitle>
        <SimpleTable
          rows={periodDepreciation}
          getRowKey={(row) => row.id}
          emptyMessage={`Belum ada penyusutan untuk ${formatPeriod(period)}.`}
          columns={[
            {
              key: "asset",
              header: "Assets",
              cell: (row) =>
                assets.find((asset) => asset.id === row.assetId)?.name ?? row.assetId,
            },
            { key: "period", header: "Period", cell: (row) => row.period },
            {
              key: "amount",
              header: "Beban",
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            {
              key: "accumulated",
              header: "Accumulated",
              cell: (row) => formatIDR(row.accumulatedAfter),
              className: "text-right tabular-nums",
            },
            {
              key: "book",
              header: "Book Value",
              cell: (row) => formatIDR(row.bookValueAfter),
              className: "text-right tabular-nums",
            },
            {
              key: "notes",
              header: "Catatan",
              cell: (row) => row.notes || <span className="text-muted-foreground">-</span>,
            },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Cost Recovery</SectionTitle>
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
                Akumulasi {formatIDR(target.accumulatedRecovery)} · sisa{" "}
                {formatIDR(target.remaining)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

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
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { assets, depreciationEntries, recoveryTargets } from "@/lib/dummy-data/assets"
import { events } from "@/lib/dummy-data/events"
import { getEventById } from "@/lib/dummy-data/events"
import { getVendorById } from "@/lib/dummy-data/master"
import {
  getAssetSummary,
  getBalanceSheet,
  getCashBalanceByAccount,
  getCashFlow,
  getCashProjection,
  getEventMargin,
  getEventSummary,
  getInventorySummary,
  getPayableSummary,
  getProfitLoss,
  getReceivableSummary,
  getReconciliationSummary,
} from "@/lib/dummy-data/reports"
import { consumableItems } from "@/lib/dummy-data/inventory"
import { formatLabel, formatCompactIDR, formatDate, formatIDR, formatMargin, formatQty } from "@/lib/format"
import { getBadgeVariant } from "@/components/common/badge-variants"

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <p className="text-sm font-medium">{children}</p>
}

export function ReportEventsSection() {
  const summary = getEventSummary()

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Contract Value"
          value={formatCompactIDR(summary.totalContractValue)}
          description={`${summary.totalEvents} event`}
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
      </div>

      <SimpleTable
        rows={events}
        getRowKey={(row) => row.id}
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
            cell: (row) => formatIDR(row.contractValue),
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
            cell: (row) => formatIDR(row.actualHpp),
            className: "text-right tabular-nums",
          },
          {
            key: "margin",
            header: "Margin",
            cell: (row) => getEventMargin(row),
            className: "text-right tabular-nums",
          },
        ]}
      />
    </div>
  )
}

export function ReportInventorySection() {
  const inventory = getInventorySummary()
  const assetSummary = getAssetSummary()

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Inventory Value"
          value={formatIDR(inventory.totalValue)}
          description={`${inventory.totalSku} SKU`}
          icon={Package}
        />
        <StatCard
          title="Low Stock SKUs"
          value={inventory.lowStockCount}
          icon={TriangleAlert}
        />
        <StatCard
          title="Fixed Asset Book Value"
          value={formatIDR(assetSummary.bookValue)}
          description={`Gross ${formatIDR(assetSummary.grossValue)}`}
          icon={Boxes}
        />
        <StatCard
          title="Accumulated Depreciation"
          value={formatIDR(assetSummary.accumulatedDepreciation)}
          icon={Coins}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Inventory Position by SKU</SectionTitle>
        <SimpleTable
          rows={consumableItems}
          getRowKey={(row) => row.id}
          columns={[
            { key: "sku", header: "SKU", cell: (row) => row.sku },
            { key: "name", header: "Name", cell: (row) => row.name },
            {
              key: "qty",
              header: "Stock",
              cell: (row) =>
                formatQty(
                  row.locations.reduce(
                    (total, location) => total + location.qtyScaled,
                    0
                  ),
                  row.baseUnit
                ),
              className: "text-right tabular-nums",
            },
            {
              key: "min",
              header: "Minimum",
              cell: (row) => formatQty(row.minStockScaled, row.baseUnit),
              className: "text-right tabular-nums",
            },
            {
              key: "avg",
              header: "Rata-rata",
              cell: (row) => formatIDR(row.averageCost),
              className: "text-right tabular-nums",
            },
            {
              key: "value",
              header: "Value",
              cell: (row) =>
                formatIDR(
                  (row.locations.reduce(
                    (total, location) => total + location.qtyScaled,
                    0
                  ) /
                    1000) *
                    row.averageCost
                ),
              className: "text-right tabular-nums",
            },
          ]}
        />
      </div>
    </div>
  )
}

export function ReportBalancesSection() {
  const receivable = getReceivableSummary("2026-08-31")
  const payable = getPayableSummary("2026-08-31")
  const reconciliation = getReconciliationSummary()

  return (
    <div className="flex flex-col gap-4">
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
          description={`${reconciliation.unmatchedCount} unmatched bank transactions`}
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
  const pl = getProfitLoss("2026-07")

  return (
    <div className="flex flex-col gap-4">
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
          July depreciation of Rp1,000,000 is recorded as a business period expense and
          is not allocated to event COGS in the initial release.
        </AlertDescription>
      </Alert>

      <SimpleTable
        rows={[
          { label: "Revenue", amount: pl.revenue },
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
  const bs = getBalanceSheet("2026-07-31")

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Assets"
          value={formatIDR(bs.assets.total)}
          description="As of Jul 31, 2026"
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
  const cashFlow = getCashFlow("2026-07")
  const projection = getCashProjection("2026-07-31")

  return (
    <div className="flex flex-col gap-4">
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
            rows={getCashBalanceByAccount("2026-07-31")}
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
  const assetSummary = getAssetSummary()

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
          rows={depreciationEntries}
          getRowKey={(row) => row.id}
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

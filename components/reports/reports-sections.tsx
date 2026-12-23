import Link from "next/link"
import {
  Banknote,
  Boxes,
  CalendarCheck,
  Coins,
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
          title="Nilai Kontrak"
          value={formatCompactIDR(summary.totalContractValue)}
          description={`${summary.totalEvents} event`}
          icon={Wallet}
        />
        <StatCard
          title="Pendapatan Diakui"
          value={formatCompactIDR(summary.recognizedRevenue)}
          description="Jasa selesai"
          icon={Banknote}
        />
        <StatCard
          title="HPP Diakui"
          value={formatCompactIDR(summary.recognizedHpp)}
          description="Biaya langsung event"
          icon={Receipt}
        />
        <StatCard
          title="Laba Kotor"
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
            header: "Kode",
            cell: (row) => (
              <Link
                href={`/events/${row.id}`}
                className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                {row.code}
              </Link>
            ),
          },
          { key: "customer", header: "Pelanggan", cell: (row) => row.customerName },
          { key: "type", header: "Jenis", cell: (row) => row.type },
          {
            key: "status",
            header: "Status",
            cell: (row) => (
              <StatusBadge dimension="operational" status={row.operationalStatus} />
            ),
          },
          {
            key: "contract",
            header: "Nilai Kontrak",
            cell: (row) => formatIDR(row.contractValue),
            className: "text-right tabular-nums",
          },
          {
            key: "revenue",
            header: "Pendapatan Diakui",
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
          title="Nilai Persediaan"
          value={formatIDR(inventory.totalValue)}
          description={`${inventory.totalSku} SKU`}
          icon={Package}
        />
        <StatCard
          title="SKU di Bawah Minimum"
          value={inventory.lowStockCount}
          icon={TriangleAlert}
        />
        <StatCard
          title="Nilai Buku Aset Tetap"
          value={formatIDR(assetSummary.bookValue)}
          description={`Gross ${formatIDR(assetSummary.grossValue)}`}
          icon={Boxes}
        />
        <StatCard
          title="Akumulasi Penyusutan"
          value={formatIDR(assetSummary.accumulatedDepreciation)}
          icon={Coins}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Posisi Persediaan per SKU</SectionTitle>
        <SimpleTable
          rows={consumableItems}
          getRowKey={(row) => row.id}
          columns={[
            { key: "sku", header: "SKU", cell: (row) => row.sku },
            { key: "name", header: "Nama", cell: (row) => row.name },
            {
              key: "qty",
              header: "Stok",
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
              header: "Nilai",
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
          title="Piutang Terbuka"
          value={formatIDR(receivable.openInvoiceTotal)}
          description={`${receivable.openInvoices.length} tagihan`}
          icon={Scale}
        />
        <StatCard
          title="DP Pelanggan Terbuka"
          value={formatIDR(receivable.openDepositTotal)}
          description={`${receivable.openDeposits.length} DP`}
          icon={Wallet}
        />
        <StatCard
          title="Utang & Akrual"
          value={formatIDR(payable.openBillTotal + payable.accruedTotal)}
          description={`${payable.openBills.length} tagihan · ${payable.accrued.length} akrual`}
          icon={Receipt}
        />
        <StatCard
          title="Deposit Vendor"
          value={formatIDR(payable.openDepositTotal)}
          description={`${reconciliation.unmatchedCount} mutasi bank belum cocok`}
          icon={Wallet}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Rincian Tagihan Pelanggan</SectionTitle>
        <SimpleTable
          rows={receivable.openInvoices}
          getRowKey={(row) => row.id}
          emptyMessage="Tidak ada piutang terbuka."
          columns={[
            { key: "number", header: "No. Invoice", cell: (row) => row.number },
            {
              key: "event",
              header: "Event",
              cell: (row) => getEventById(row.eventId)?.code ?? row.eventId,
            },
            {
              key: "due",
              header: "Jatuh Tempo",
              cell: (row) => formatDate(row.dueDate),
            },
            {
              key: "outstanding",
              header: "Sisa",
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
        <SectionTitle>Rincian Utang Vendor</SectionTitle>
        <SimpleTable
          rows={payable.openBills}
          getRowKey={(row) => row.id}
          emptyMessage="Tidak ada utang vendor terbuka."
          columns={[
            { key: "number", header: "No. Tagihan", cell: (row) => row.number },
            {
              key: "vendor",
              header: "Vendor",
              cell: (row) => getVendorById(row.vendorId)?.name ?? row.vendorId,
            },
            {
              key: "due",
              header: "Jatuh Tempo",
              cell: (row) => formatDate(row.dueDate),
            },
            {
              key: "outstanding",
              header: "Sisa",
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
          title="Pendapatan"
          value={formatIDR(pl.revenue)}
          icon={Wallet}
        />
        <StatCard title="HPP" value={formatIDR(pl.cogs)} icon={Receipt} />
        <StatCard
          title="Laba Kotor"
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
          title="Beban Penyusutan"
          value={formatIDR(pl.depreciation)}
          icon={Coins}
        />
        <StatCard
          title="Laba Bersih Periode"
          value={formatIDR(pl.netProfit)}
          icon={TrendingUp}
        />
      </div>

      <Alert>
        <AlertTitle>Rekonsiliasi penyusutan</AlertTitle>
        <AlertDescription>
          Penyusutan Juli Rp1.000.000 dicatat sebagai beban periode bisnis dan
          tidak dialokasikan ke HPP event pada rilis awal.
        </AlertDescription>
      </Alert>

      <SimpleTable
        rows={[
          { label: "Pendapatan", amount: pl.revenue },
          { label: "HPP", amount: -pl.cogs },
          { label: "Laba Kotor", amount: pl.grossProfit, bold: true },
          { label: "Overhead Operasional", amount: -pl.overhead },
          { label: "Beban Penyusutan", amount: -pl.depreciation },
          { label: "Laba Bersih Periode", amount: pl.netProfit, bold: true },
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
            header: "Jumlah",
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
          title="Total Aset"
          value={formatIDR(bs.assets.total)}
          description="Per 31 Jul 2026"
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

      <Alert variant={bs.isBalanced ? "default" : "destructive"}>
        <AlertTitle>
          {bs.isBalanced
            ? "Aset = Liabilitas + Ekuitas (seimbang)"
            : "Neraca tidak seimbang"}
        </AlertTitle>
        <AlertDescription>
          {formatIDR(bs.assets.total)} = {formatIDR(bs.liabilities.total)} +{" "}
          {formatIDR(bs.equity.total)}
        </AlertDescription>
      </Alert>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-2">
          <SectionTitle>Aset</SectionTitle>
          <SimpleTable
            rows={bs.assets.lines}
            getRowKey={(row) => row.accountId}
            columns={[
              { key: "name", header: "Akun", cell: (row) => `${row.code} — ${row.name}` },
              {
                key: "balance",
                header: "Saldo",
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
            emptyMessage="Tidak ada liabilitas."
            columns={[
              { key: "name", header: "Akun", cell: (row) => `${row.code} — ${row.name}` },
              {
                key: "balance",
                header: "Saldo",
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
              { key: "name", header: "Akun", cell: (row) => `${row.code} — ${row.name}` },
              {
                key: "balance",
                header: "Saldo",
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
          title="Arus Kas Operasi"
          value={formatIDR(cashFlow.operating)}
          icon={Banknote}
        />
        <StatCard
          title="Arus Kas Investasi"
          value={formatIDR(cashFlow.investing)}
          icon={Boxes}
        />
        <StatCard
          title="Arus Kas Pendanaan"
          value={formatIDR(cashFlow.financing)}
          icon={Wallet}
        />
        <StatCard
          title="Kenaikan Kas Bersih"
          value={formatIDR(cashFlow.netChange)}
          icon={TrendingUp}
        />
        <StatCard
          title="Saldo Awal"
          value={formatIDR(cashFlow.openingCash)}
          icon={Wallet}
        />
        <StatCard
          title="Saldo Akhir"
          value={formatIDR(cashFlow.closingCash)}
          icon={Banknote}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-2">
          <SectionTitle>Saldo per Rekening</SectionTitle>
          <SimpleTable
            rows={getCashBalanceByAccount("2026-07-31")}
            getRowKey={(row) => row.account.id}
            columns={[
              { key: "name", header: "Rekening", cell: (row) => row.account.name },
              {
                key: "balance",
                header: "Saldo",
                cell: (row) => formatIDR(row.balance),
                className: "text-right tabular-nums",
              },
            ]}
          />
        </div>
        <div className="flex flex-col gap-2">
          <SectionTitle>Proyeksi Kebutuhan Dana</SectionTitle>
          <SimpleTable
            rows={projection.items.slice(0, 6)}
            getRowKey={(row, index) => `${row.date}-${index}`}
            emptyMessage="Tidak ada proyeksi."
            columns={[
              { key: "date", header: "Tanggal", cell: (row) => formatDate(row.date) },
              { key: "label", header: "Keterangan", cell: (row) => row.label },
              {
                key: "amount",
                header: "Nominal",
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
          title="Nilai Perolehan"
          value={formatIDR(assetSummary.grossValue)}
          description={`${assetSummary.fixedAssetCount} aset tetap`}
          icon={Boxes}
        />
        <StatCard
          title="Akumulasi Penyusutan"
          value={formatIDR(assetSummary.accumulatedDepreciation)}
          icon={Coins}
        />
        <StatCard
          title="Nilai Buku"
          value={formatIDR(assetSummary.bookValue)}
          icon={Wallet}
        />
        <StatCard
          title="Target Tercapai"
          value={assetSummary.achievedRecoveryTargets}
          description="Dari target cost recovery"
          icon={CalendarCheck}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Jadwal Penyusutan</SectionTitle>
        <SimpleTable
          rows={depreciationEntries}
          getRowKey={(row) => row.id}
          columns={[
            {
              key: "asset",
              header: "Aset",
              cell: (row) =>
                assets.find((asset) => asset.id === row.assetId)?.name ?? row.assetId,
            },
            { key: "period", header: "Periode", cell: (row) => row.period },
            {
              key: "amount",
              header: "Beban",
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            {
              key: "accumulated",
              header: "Akumulasi",
              cell: (row) => formatIDR(row.accumulatedAfter),
              className: "text-right tabular-nums",
            },
            {
              key: "book",
              header: "Nilai Buku",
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

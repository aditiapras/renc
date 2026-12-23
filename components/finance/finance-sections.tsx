import Link from "next/link"
import { getBadgeVariant } from "@/components/common/badge-variants"
import {
  ArrowLeft,
  Banknote,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  Circle,
  Link2,
  Receipt,
  Scale,
  Tag,
  TrendingUp,
  Wallet,
} from "lucide-react"

import { BankFeeDialog, ReversalDialog } from "@/components/forms/forms"
import { HeaderMeta } from "@/components/common/header-meta"
import { SimpleTable } from "@/components/common/simple-table"
import { StatCard } from "@/components/common/stat-card"
import { StatusBadge } from "@/components/common/status-badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import {
  accountingPeriods,
  bankStatementLines,
  cashTransactions,
  customerDeposits,
  customerInvoices,
  journalEntries,
  vendorBills,
  vendorDeposits,
} from "@/lib/dummy-data/finance"
import { events } from "@/lib/dummy-data/events"
import { getCashAccountById, getVendorById } from "@/lib/dummy-data/master"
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

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <p className="text-sm font-medium">{children}</p>
}

const eventCode = (eventId: string) =>
  events.find((event) => event.id === eventId)?.code ?? eventId

export function FinanceOverviewSection() {
  const summary = getDashboardSummary()
  const receivable = getReceivableSummary("2026-08-31")
  const payable = getPayableSummary("2026-08-31")
  const reconciliation = getReconciliationSummary()
  const period = accountingPeriods.find((item) => item.period === "2026-07")
  const recentTransactions = [...cashTransactions]
    .filter((transaction) => transaction.status === "posted")
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6)

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Posisi Kas Total"
          value={formatCompactIDR(summary.finance.cashBalance)}
          description="Saldo per 31 Jul 2026"
          icon={Banknote}
        />
        <StatCard
          title="Pendapatan Diakui"
          value={formatCompactIDR(summary.finance.profitLoss.revenue)}
          description="Periode Juli 2026"
          icon={Wallet}
        />
        <StatCard
          title="HPP"
          value={formatCompactIDR(summary.finance.profitLoss.cogs)}
          description="Biaya langsung event"
          icon={Receipt}
        />
        <StatCard
          title="Laba Kotor"
          value={formatCompactIDR(summary.finance.profitLoss.grossProfit)}
          description={`Margin ${summary.finance.profitLoss.margin}`}
          icon={TrendingUp}
        />
        <StatCard
          title="Piutang & Utang Terbuka"
          value={formatCompactIDR(
            receivable.openInvoiceTotal +
              payable.openBillTotal +
              payable.accruedTotal
          )}
          description={`Piutang ${formatCompactIDR(receivable.openInvoiceTotal)} · Utang ${formatCompactIDR(payable.openBillTotal + payable.accruedTotal)}`}
          icon={Scale}
        />
        <StatCard
          title="DP Pelanggan Terbuka"
          value={formatCompactIDR(receivable.openDepositTotal)}
          description={`${receivable.openDeposits.length} DP belum diterapkan`}
          icon={Wallet}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Link
          href="/finance?tabs=transactions"
          className={buttonVariants({ variant: "outline" })}
        >
          Transaksi
        </Link>
        <Link
          href="/finance?tabs=receivables"
          className={buttonVariants({ variant: "outline" })}
        >
          Piutang & DP
        </Link>
        <Link
          href="/finance?tabs=payables"
          className={buttonVariants({ variant: "outline" })}
        >
          Utang & Deposit
        </Link>
        <Link
          href="/finance?tabs=reconciliation"
          className={buttonVariants({ variant: "outline" })}
        >
          Rekonsiliasi
        </Link>
      </div>

      {reconciliation.unmatchedLines.length > 0 && (
        <Alert variant="destructive">
          <Receipt />
          <AlertTitle>Mutasi bank belum cocok</AlertTitle>
          <AlertDescription>
            {reconciliation.unmatchedCount} baris mutasi bank belum memiliki
            pasangan transaksi sistem (mis.{" "}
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
          <SectionTitle>Saldo per Rekening</SectionTitle>
          <SimpleTable
            rows={getCashBalanceByAccount("2026-07-31")}
            getRowKey={(row) => row.account.id}
            columns={[
              { key: "name", header: "Rekening", cell: (row) => row.account.name },
              { key: "type", header: "Tipe", cell: (row) => row.account.type },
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
          <SectionTitle>Status Periode Berjalan</SectionTitle>
          <div className="rounded-lg border p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="font-poppins text-lg">
                {period ? formatPeriod(period.period) : "—"}
              </p>
              {period ? <StatusBadge status={period.status} /> : "—"}
            </div>
            <div className="mt-3 flex flex-col gap-2">
              {period?.checklist.map((item) => (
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
              Lihat Periode
            </Link>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Transaksi Terbaru</SectionTitle>
        <SimpleTable
          rows={recentTransactions}
          getRowKey={(row) => row.id}
          columns={[
            { key: "date", header: "Tanggal", cell: (row) => formatDate(row.date) },
            { key: "desc", header: "Deskripsi", cell: (row) => row.description },
            {
              key: "account",
              header: "Rekening",
              cell: (row) => getCashAccountById(row.accountId)?.name ?? row.accountId,
            },
            {
              key: "amount",
              header: "Nominal",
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
  const receivable = getReceivableSummary("2026-08-31")

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard
          title="Piutang Pelanggan Terbuka"
          value={formatCompactIDR(receivable.openInvoiceTotal)}
          description={`${receivable.openInvoices.length} tagihan belum lunas`}
          icon={Scale}
        />
        <StatCard
          title="Uang Muka (DP) Pelanggan"
          value={formatCompactIDR(receivable.openDepositTotal)}
          description={`${receivable.openDeposits.length} DP belum diterapkan`}
          icon={Wallet}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Tagihan Pelanggan</SectionTitle>
        <SimpleTable
          rows={customerInvoices}
          getRowKey={(row) => row.id}
          columns={[
            { key: "number", header: "No. Invoice", cell: (row) => row.number },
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
            { key: "date", header: "Tanggal", cell: (row) => formatDate(row.date) },
            {
              key: "due",
              header: "Jatuh Tempo",
              cell: (row) => formatDate(row.dueDate),
            },
            {
              key: "amount",
              header: "Nominal",
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            {
              key: "paid",
              header: "Dibayar",
              cell: (row) => formatIDR(row.paidAmount),
              className: "text-right tabular-nums",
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
              cell: (row) => (
                <StatusBadge status={row.status} />
              ),
            },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Uang Muka (DP) Pelanggan</SectionTitle>
        <SimpleTable
          rows={customerDeposits}
          getRowKey={(row) => row.id}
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
            { key: "date", header: "Tanggal", cell: (row) => formatDate(row.date) },
            {
              key: "amount",
              header: "Nominal",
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
              header: "Rekening",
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
  const payable = getPayableSummary("2026-08-31")

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Utang Vendor"
          value={formatCompactIDR(payable.openBillTotal)}
          description={`${payable.openBills.length} tagihan terbuka`}
          icon={Receipt}
        />
        <StatCard
          title="Beban Akrual"
          value={formatCompactIDR(payable.accruedTotal)}
          description={`${payable.accrued.length} penerimaan belum ditagih`}
          icon={Receipt}
        />
        <StatCard
          title="Deposit Vendor"
          value={formatCompactIDR(payable.openDepositTotal)}
          description={`${payable.openDeposits.length} deposit ditahan`}
          icon={Wallet}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Tagihan Vendor</SectionTitle>
        <SimpleTable
          rows={vendorBills}
          getRowKey={(row) => row.id}
          columns={[
            { key: "number", header: "No. Tagihan", cell: (row) => row.number },
            {
              key: "vendor",
              header: "Vendor",
              cell: (row) => (
                <Link
                  href={`/purchasing/vendors/${row.vendorId}`}
                  className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {getVendorById(row.vendorId)?.name ?? row.vendorId}
                </Link>
              ),
            },
            {
              key: "event",
              header: "Event",
              cell: (row) => (row.eventId ? eventCode(row.eventId) : "—"),
            },
            { key: "date", header: "Tanggal", cell: (row) => formatDate(row.date) },
            {
              key: "due",
              header: "Jatuh Tempo",
              cell: (row) => formatDate(row.dueDate),
            },
            {
              key: "amount",
              header: "Nominal",
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            {
              key: "paid",
              header: "Dibayar",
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
        <SectionTitle>Penerimaan Belum Ditagih (Akrual)</SectionTitle>
        <SimpleTable
          rows={payable.accrued}
          getRowKey={(row) => row.id}
          emptyMessage="Tidak ada beban akrual."
          columns={[
            { key: "number", header: "No. Penerimaan", cell: (row) => row.number },
            {
              key: "vendor",
              header: "Vendor",
              cell: (row) => getVendorById(row.vendorId)?.name ?? row.vendorId,
            },
            { key: "date", header: "Tanggal", cell: (row) => formatDate(row.date) },
            {
              key: "total",
              header: "Nilai",
              cell: (row) => formatIDR(row.total),
              className: "text-right tabular-nums",
            },
            { key: "status", header: "Status", cell: (row) => <StatusBadge status={row.status} /> },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Deposit Vendor</SectionTitle>
        <SimpleTable
          rows={vendorDeposits}
          getRowKey={(row) => row.id}
          emptyMessage="Tidak ada deposit vendor."
          columns={[
            {
              key: "vendor",
              header: "Vendor",
              cell: (row) => getVendorById(row.vendorId)?.name ?? row.vendorId,
            },
            { key: "date", header: "Tanggal", cell: (row) => formatDate(row.date) },
            {
              key: "amount",
              header: "Nominal",
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            { key: "rental", header: "Order Rental", cell: (row) => row.rentalOrderId ?? "—" },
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

export function ReconciliationSection() {
  const summary = getReconciliationSummary()
  const projection = getCashProjection("2026-07-31")

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Baris Bank"
          value={summary.totalLines}
          icon={Receipt}
        />
        <StatCard
          title="Sudah Cocok"
          value={summary.matchedCount}
          description={`${summary.oneToManyCount} pencocokan 1-ke-banyak`}
          icon={CheckCircle2}
        />
        <StatCard
          title="Belum Cocok"
          value={summary.unmatchedCount}
          description="Perlu ditinjau Finance"
          icon={Circle}
        />
        <StatCard
          title="Proyeksi Kas"
          value={formatCompactIDR(projection.projectedBalance)}
          description={`Dari kas ${formatCompactIDR(projection.currentCash)}`}
          icon={Banknote}
        />
      </div>

      <div className="flex justify-end">
        <BankFeeDialog />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Mutasi Rekening Bank</SectionTitle>
        <SimpleTable
          rows={bankStatementLines}
          getRowKey={(row) => row.id}
          columns={[
            {
              key: "account",
              header: "Rekening",
              cell: (row) => getCashAccountById(row.accountId)?.name ?? row.accountId,
            },
            { key: "date", header: "Tanggal", cell: (row) => formatDate(row.date) },
            { key: "desc", header: "Deskripsi", cell: (row) => row.description },
            { key: "ref", header: "Referensi", cell: (row) => row.reference },
            {
              key: "amount",
              header: "Nominal",
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            {
              key: "matched",
              header: "Transaksi Sistem",
              cell: (row) =>
                row.matchedTransactionIds.length > 0
                  ? row.matchedTransactionIds.join(", ")
                  : "—",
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
        <SectionTitle>Proyeksi Kebutuhan Dana</SectionTitle>
        <SimpleTable
          rows={projection.items}
          getRowKey={(row, index) => `${row.date}-${index}`}
          emptyMessage="Tidak ada proyeksi arus dana."
          columns={[
            { key: "date", header: "Tanggal", cell: (row) => formatDate(row.date) },
            { key: "label", header: "Keterangan", cell: (row) => row.label },
            {
              key: "type",
              header: "Arah",
              cell: (row) => (
                <Badge variant={row.type === "inflow" ? "secondary-emerald" : "secondary-rose"}>
                  {row.type === "inflow" ? "Masuk" : "Keluar"}
                </Badge>
              ),
            },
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
  )
}

export function PeriodsSection() {
  return (
    <div className="flex flex-col gap-4">
      {accountingPeriods.map((period) => (
        <div key={period.period} className="rounded-xl border p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-poppins text-lg">{formatPeriod(period.period)}</p>
              <p className="text-xs text-muted-foreground">
                {period.closedAt
                  ? `Ditutup ${formatDate(period.closedAt)}`
                  : "Belum ditutup"}
              </p>
            </div>
            <StatusBadge status={period.status} />
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {period.checklist.map((item) => (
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
      ))}
      <Alert>
        <CalendarCheck />
        <AlertTitle>Tutup periode</AlertTitle>
        <AlertDescription>
          Periode hanya ditutup setelah checklist kas/bank, piutang/utang, DP &
          deposit, stok & PDP, penyusutan, dan jurnal seimbang selesai.
        </AlertDescription>
      </Alert>
    </div>
  )
}

export function JournalDetail({ journal }: { journal: JournalEntry }) {
  const totalDebit = journal.lines.reduce((total, line) => total + line.debit, 0)
  const totalCredit = journal.lines.reduce(
    (total, line) => total + line.credit,
    0
  )
  const relatedReversal = journal.reversedBy
    ? journalEntries.find((entry) => entry.id === journal.reversedBy)
    : undefined

  return (
    <div className="flex flex-col gap-4 mt-16">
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
                    · Periode {journal.period} · Source {formatLabel(journal.sourceType)} · {journal.description}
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
          <ReversalDialog />
          <Link
            href="/finance?tabs=journals"
            className={buttonVariants({ variant: "outline" })}
          >
            <ArrowLeft />
            Kembali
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
          title="Total Kredit"
          value={formatIDR(totalCredit)}
          icon={Scale}
        />
        <StatCard
          title="Keseimbangan"
          value={totalDebit === totalCredit ? "Seimbang" : "Tidak seimbang"}
          description={`${journal.lines.length} baris jurnal`}
          icon={CheckCircle2}
        />
      </div>

      {journal.eventId && (
        <Alert>
          <AlertTitle>Dokumen sumber</AlertTitle>
          <AlertDescription>
            Event terkait:{" "}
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
        <Alert>
          <AlertTitle>Referensi reversal</AlertTitle>
          <AlertDescription>
            Jurnal ini dibalik oleh{" "}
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
              header: "Akun",
              cell: (row) => (
                <span>
                  <span className="font-medium">{row.accountCode}</span> —{" "}
                  {row.accountName}
                </span>
              ),
            },
            {
              key: "debit",
              header: "Debit",
              cell: (row) => (row.debit > 0 ? formatIDR(row.debit) : "—"),
              className: "text-right tabular-nums",
            },
            {
              key: "credit",
              header: "Kredit",
              cell: (row) => (row.credit > 0 ? formatIDR(row.credit) : "—"),
              className: "text-right tabular-nums",
            },
            {
              key: "description",
              header: "Keterangan",
              cell: (row) => row.description ?? "—",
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

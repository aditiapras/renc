"use client"

import { Download } from "lucide-react"
import { useTranslations } from "next-intl"

import { SectionAction } from "@/components/common/section-header"
import { downloadCsv, type CsvCell } from "@/components/common/export-csv"
import { useReportPeriod } from "@/components/common/period-select"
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
import { liveEventHpp } from "@/lib/event-costing"
import { formatDate, formatIDR, formatPeriod } from "@/lib/format"
import { lastDayOfMonth } from "@/lib/period"
import { useDb, useDbLoading } from "@/lib/convex-data"

export type ReportExportKind =
  | "events"
  | "aging"
  | "profit-loss"
  | "balance-sheet"
  | "cash-flow"
  | "assets"

const exportConfig: Record<ReportExportKind, { labelKey: string; filePrefix: string }> = {
  events: { labelKey: "events", filePrefix: "laporan-event" },
  aging: { labelKey: "aging", filePrefix: "aging" },
  "profit-loss": { labelKey: "profitLoss", filePrefix: "laba-rugi" },
  "balance-sheet": { labelKey: "balanceSheet", filePrefix: "neraca" },
  "cash-flow": { labelKey: "cashFlow", filePrefix: "arus-kas" },
  assets: { labelKey: "assets", filePrefix: "laporan-aset" },
}

export function ReportExportButton({ kind }: { kind: ReportExportKind }) {
  const db = useDb()
  const loading = useDbLoading()
  const { period } = useReportPeriod()
  const t = useTranslations("reports.export")
  const config = exportConfig[kind]

  const buildRows = (): CsvCell[][] => {
    const asOf = lastDayOfMonth(period)
    switch (kind) {
      case "events": {
        const summary = getEventSummary(db, period, { eventBasis: true })
        const events = db.events.filter(
          (event) => event.eventDate.slice(0, 7) === period
        )
        return [
          ["Laporan Event", formatPeriod(period)],
          [],
          [
            "Kode",
            "Customer",
            "Tipe",
            "Status",
            "Contract Value",
            "Recognized Revenue",
            "HPP",
            "Margin",
            "DP Hangus",
          ],
          ...events.map((event) => {
            const cancelled = event.operationalStatus === "Cancelled"
            const hpp = cancelled
              ? "-"
              : formatIDR(
                  liveEventHpp(
                    event,
                    db.assetUsages,
                    db.rentalOrders,
                    db.receipts
                  )
                )
            const margin = getEventMargin(
              event,
              cancelled
                ? undefined
                : liveEventHpp(event, db.assetUsages, db.rentalOrders, db.receipts)
            )
            return [
              event.code,
              event.customerName,
              event.type,
              event.operationalStatus,
              formatIDR(event.contractValue),
              formatIDR(event.recognizedRevenue),
              hpp,
              margin,
              cancelled ? formatIDR(event.cancellationRevenue ?? 0) : "-",
            ]
          }),
          [],
          ["Total Contract Value", formatIDR(summary.totalContractValue)],
          ["Total Recognized Revenue", formatIDR(summary.recognizedRevenue)],
          ["Total Recognized COGS", formatIDR(summary.recognizedHpp)],
          ["Total Gross Profit", formatIDR(summary.grossProfit)],
          ["Margin", summary.margin],
          ["Pendapatan Pembatalan", formatIDR(summary.cancellationRevenue)],
        ]
      }
      case "aging": {
        const receivable = getReceivableSummary(db, asOf)
        const payable = getPayableSummary(db, asOf)
        const eventCode = (id?: string) =>
          id ? db.events.find((event) => event.id === id)?.code ?? id : "-"
        const vendorName = (id?: string) =>
          id ? db.vendors.find((vendor) => vendor.id === id)?.name ?? id : "-"
        return [
          ["Laporan Aging (Saldo Terbuka)", formatPeriod(period)],
          ["Per tanggal", formatDate(asOf)],
          [],
          ["Open Receivables", formatIDR(receivable.openInvoiceTotal)],
          ["Open Customer Deposits", formatIDR(receivable.openDepositTotal)],
          [
            "Payables & Accruals",
            formatIDR(payable.openBillTotal + payable.accruedTotal),
          ],
          ["Vendor Deposits", formatIDR(payable.openDepositTotal)],
          ["Vendor Deposits (held)", payable.openDeposits.length],
          [],
          ["Kategori", "Nomor", "Pihak / Event", "Jatuh Tempo", "Outstanding", "Status"],
          ...receivable.openInvoices.map((invoice) => [
            "Customer Invoice",
            invoice.number,
            eventCode(invoice.eventId),
            formatDate(invoice.dueDate),
            formatIDR(invoice.amount - invoice.paidAmount),
            invoice.status,
          ]),
          ...payable.openBills.map((bill) => [
            "Vendor Bill",
            bill.number,
            vendorName(bill.vendorId),
            formatDate(bill.dueDate),
            formatIDR(bill.amount - bill.paidAmount),
            bill.status,
          ]),
          ...payable.accrued.map((receipt) => [
            "Accrued Receipt",
            receipt.number,
            vendorName(receipt.vendorId),
            formatDate(receipt.date),
            formatIDR(receipt.total),
            receipt.status,
          ]),
        ]
      }
      case "profit-loss": {
        const pl = getProfitLoss(db, period)
        return [
          ["Laporan Laba Rugi", formatPeriod(period)],
          [],
          ["Komponen", "Amount"],
          [`Revenue (${formatPeriod(period)})`, formatIDR(pl.revenue)],
          ["HPP", formatIDR(-pl.cogs)],
          ["Gross Profit", formatIDR(pl.grossProfit)],
          ["Overhead Operasional", formatIDR(-pl.overhead)],
          ["Depreciation Expense", formatIDR(-pl.depreciation)],
          ["Net Profit for Period", formatIDR(pl.netProfit)],
          ["Margin", pl.margin],
        ]
      }
      case "balance-sheet": {
        const bs = getBalanceSheet(db, asOf)
        return [
          ["Neraca", formatDate(asOf)],
          [],
          ["Bagian", "Kode", "Akun", "Saldo"],
          ...bs.assets.lines.map((line) => [
            "Aset",
            line.code,
            line.name,
            formatIDR(line.balance),
          ]),
          ["Aset", "", "Total Aset", formatIDR(bs.assets.total)],
          ...bs.liabilities.lines.map((line) => [
            "Liabilitas",
            line.code,
            line.name,
            formatIDR(line.balance),
          ]),
          ["Liabilitas", "", "Total Liabilitas", formatIDR(bs.liabilities.total)],
          ...bs.equity.lines.map((line) => [
            "Ekuitas",
            line.code,
            line.name,
            formatIDR(line.balance),
          ]),
          ["Ekuitas", "", "Total Ekuitas", formatIDR(bs.equity.total)],
          [],
          [
            "Status",
            bs.isBalanced ? "Seimbang" : `Tidak seimbang (selisih ${formatIDR(bs.difference)})`,
          ],
        ]
      }
      case "cash-flow": {
        const cashFlow = getCashFlow(db, period)
        const projection = getCashProjection(db, asOf)
        return [
          ["Laporan Arus Kas", formatPeriod(period)],
          ["Saldo per", formatDate(asOf)],
          [],
          ["Komponen", "Amount"],
          ["Operating Cash Flow", formatIDR(cashFlow.operating)],
          ["Investing Cash Flow", formatIDR(cashFlow.investing)],
          ["Financing Cash Flow", formatIDR(cashFlow.financing)],
          ["Net Cash Increase", formatIDR(cashFlow.netChange)],
          ["Opening Balance", formatIDR(cashFlow.openingCash)],
          ["Ending Balance", formatIDR(cashFlow.closingCash)],
          [],
          ["Saldo per Akun", "Balance"],
          ...getCashBalanceByAccount(db, asOf).map((row) => [
            row.account.name,
            formatIDR(row.balance),
          ]),
          [],
          ["Proyeksi Kas", "Tanggal", "Amount"],
          ...projection.items.map((item) => [
            item.label,
            formatDate(item.date),
            formatIDR(item.amount),
          ]),
        ]
      }
      case "assets": {
        const summary = getAssetSummary(db, asOf)
        const periodDepreciation = db.depreciationEntries.filter(
          (entry) => entry.period === period
        )
        return [
          ["Laporan Aset & Pemulihan Biaya", formatPeriod(period)],
          [],
          ["Ringkasan", "Nilai"],
          ["Acquisition Cost", formatIDR(summary.grossValue)],
          ["Aset Tetap", summary.fixedAssetCount],
          ["Accumulated Depreciation", formatIDR(summary.accumulatedDepreciation)],
          ["Book Value", formatIDR(summary.bookValue)],
          ["Target Tercapai", summary.achievedRecoveryTargets],
          [],
          [
            "Jadwal Penyusutan",
            "Aset",
            "Periode",
            "Beban",
            "Accumulated",
            "Book Value",
            "Catatan",
          ],
          ...periodDepreciation.map((entry) => [
            "Penyusutan",
            db.assets.find((asset) => asset.id === entry.assetId)?.name ??
              entry.assetId,
            entry.period,
            formatIDR(entry.amount),
            formatIDR(entry.accumulatedAfter),
            formatIDR(entry.bookValueAfter),
            entry.notes ?? "",
          ]),
          [],
          ["Cost Recovery", "Target", "Akumulasi", "Sisa", "Progress", "Status"],
          ...db.recoveryTargets.map((target) => [
            db.assets.find((asset) => asset.id === target.assetId)?.name ??
              target.assetId,
            formatIDR(target.targetAmount),
            formatIDR(target.accumulatedRecovery),
            formatIDR(target.remaining),
            `${target.progressPercent}%`,
            target.status,
          ]),
        ]
      }
    }
  }

  const handleExport = () => {
    downloadCsv(`${config.filePrefix}-${period}.csv`, buildRows())
  }

  return (
    <SectionAction
      icon={Download}
      onClick={handleExport}
      disabled={loading}
      title={loading ? t("loadingTitle") : undefined}
    >
      {loading ? t("loading") : t(config.labelKey)}
    </SectionAction>
  )
}

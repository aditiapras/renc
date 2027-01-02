"use client"

import * as React from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import {
  createColumnHelper,
  type ColumnDef,
} from "@tanstack/react-table"

import {
  DataTable,
  type DataTableFeatures,
  type DataTableFilter,
} from "@/components/common/data-table"
import { StatusBadge } from "@/components/common/status-badge"
import { useReportPeriod } from "@/components/common/period-select"
import { Badge } from "@/components/ui/badge"
import type { CashTransaction, JournalEntry } from "@/lib/dummy-data/types"
import { formatDate, formatIDR } from "@/lib/format"
import {
  useCashAccounts,
  useCashTransactions,
  useEvents,
  useJournalEntries,
} from "@/lib/convex-data"
import { cn } from "cn"
import {
  useJournalSourceLabel,
  useStatusLabel,
  useTxTypeLabel,
} from "@/lib/i18n-labels"

type TransactionRow = CashTransaction & {
  accountName: string
  eventCode: string
  typeLabel: string
  statusLabel: string
}

const txHelper = createColumnHelper<DataTableFeatures, TransactionRow>()

function buildTxColumns(col: (key: string) => string) {
  return txHelper.columns([
    txHelper.accessor("date", {
      header: col("date"),
      cell: (info) => formatDate(info.getValue()),
    }),
    txHelper.accessor("description", { header: col("description") }),
    txHelper.accessor("counterparty", {
      header: col("counterparty"),
      cell: (info) => info.getValue() ?? "-",
    }),
    txHelper.accessor("typeLabel", {
      header: col("type"),
      cell: (info) => <Badge variant="secondary-indigo">{String(info.getValue())}</Badge>,
    }),
    txHelper.accessor("accountName", { header: col("account") }),
    txHelper.accessor("eventCode", { header: col("event") }),
    txHelper.accessor("amount", {
      header: col("amount"),
      cell: (info) => {
        const row = info.row.original
        const isIncome =
          row.type === "receipt" ||
          row.type === "capital" ||
          row.type === "dividend_reversal"
        return (
          <span
            className={cn(
              "tabular-nums",
              isIncome ? "text-emerald-600" : "text-red-600"
            )}
          >
            {isIncome ? "+" : "-"}
            {formatIDR(info.getValue())}
          </span>
        )
      },
      meta: { cellClassName: "text-right" },
    }),
    txHelper.accessor("statusLabel", {
      header: col("status"),
      cell: (info) => <StatusBadge status={String(info.getValue())} />,
    }),
  ])
}

export function FinanceTransactionsTable() {
  const cashTransactions = useCashTransactions()
  const cashAccounts = useCashAccounts()
  // BETA-039: daftar transaksi mengikuti periode aktif di header (?period=).
  const { period } = useReportPeriod()
  const t = useTranslations("finance.list.transactions")
  const tColumns = useTranslations("finance.list.transactions.columns")
  const tFilters = useTranslations("finance.list.transactions.filters")
  const txTypeLabel = useTxTypeLabel()
  const statusLabel = useStatusLabel()
  const txColumns = React.useMemo(
    () => buildTxColumns((key) => tColumns(key)),
    [tColumns]
  )
  const rows = React.useMemo<TransactionRow[]>(
    () =>
      cashTransactions
        .filter((transaction) => transaction.date.slice(0, 7) === period)
        .map((transaction) => ({
        ...transaction,
        accountName: cashAccounts.find((account) => account.id === transaction.accountId)?.name ?? transaction.accountId,
        eventCode: transaction.eventId ?? "-",
        typeLabel: txTypeLabel(transaction.type),
        statusLabel: statusLabel(transaction.status),
      })),
    [cashTransactions, cashAccounts, period, txTypeLabel, statusLabel]
  )
  const filters = React.useMemo<DataTableFilter[]>(
    () => [
      {
        columnId: "typeLabel",
        label: tFilters("type"),
        options: [
          "receipt",
          "payment",
          "transfer",
          "capital",
          "dividend",
          "dividend_reversal",
        ].map(
          (value) => ({ label: txTypeLabel(value), value: txTypeLabel(value) })
        ),
      },
      {
        columnId: "accountName",
        label: tFilters("account"),
        options: Array.from(new Set(rows.map((row) => row.accountName))).map(
          (value) => ({ label: value, value })
        ),
      },
      {
        columnId: "statusLabel",
        label: tFilters("status"),
        options: ["posted", "draft", "needs_review", "reversed"].map((value) => ({
          label: statusLabel(value),
          value: statusLabel(value),
        })),
      },
    ],
    [rows, tFilters, txTypeLabel, statusLabel]
  )

  return (
    <DataTable
      queryKey="finance-transactions"
      data={rows}
      columns={
        txColumns as Array<
          ColumnDef<DataTableFeatures, TransactionRow, unknown>
        >
      }
      getRowId={(row) => row.id}
      enableGlobalSearch
      searchPlaceholder={t("searchPlaceholder")}
      enableFilter
      filters={filters}
      enablePagination
      pageSize={10}
      classNames={{
        table: "rounded-lg border",
        headerRow: "bg-muted/30",
      }}
    />
  )
}

type JournalRow = JournalEntry & {
  totalDebit: number
  totalCredit: number
  eventCode: string
  lineCount: number
}

const journalHelper = createColumnHelper<DataTableFeatures, JournalRow>()

function buildJournalColumns(
  col: (key: string) => string,
  journalSourceLabel: (value: string) => string
) {
  return journalHelper.columns([
    journalHelper.accessor("number", {
      header: col("number"),
      cell: (info) => (
        <Link
          href={`/finance/journals/${info.row.original.id}`}
          className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
        >
          {info.getValue()}
        </Link>
      ),
    }),
    journalHelper.accessor("date", {
      header: col("date"),
      cell: (info) => formatDate(info.getValue()),
    }),
    journalHelper.accessor("period", { header: col("period") }),
    journalHelper.accessor("description", { header: col("description") }),
    journalHelper.accessor("sourceType", {
      header: col("source"),
      cell: (info) => (
        <Badge variant="secondary-indigo">
          {journalSourceLabel(String(info.getValue()))}
        </Badge>
      ),
    }),
    journalHelper.accessor("eventCode", { header: col("event") }),
    journalHelper.accessor("totalDebit", {
      header: col("totalDebit"),
      cell: (info) => formatIDR(info.getValue()),
      meta: { cellClassName: "text-right tabular-nums" },
    }),
    journalHelper.accessor("totalCredit", {
      header: col("totalCredit"),
      cell: (info) => formatIDR(info.getValue()),
      meta: { cellClassName: "text-right tabular-nums" },
    }),
    journalHelper.accessor("lineCount", {
      header: col("lineCount"),
      cell: (info) => info.getValue(),
      meta: { cellClassName: "text-right tabular-nums" },
    }),
    journalHelper.accessor("status", {
      header: col("status"),
      cell: (info) => (
        <StatusBadge dimension="posting" status={info.getValue()} />
      ),
    }),
  ])
}

export function JournalsTable() {
  const journalEntries = useJournalEntries()
  const events = useEvents()
  // BETA-039: daftar jurnal mengikuti periode aktif di header (?period=).
  const { period } = useReportPeriod()
  const t = useTranslations("finance.list.journals")
  const tColumns = useTranslations("finance.list.journals.columns")
  const tFilters = useTranslations("finance.list.journals.filters")
  const statusLabel = useStatusLabel()
  const journalSourceLabel = useJournalSourceLabel()
  const journalColumns = React.useMemo(
    () => buildJournalColumns((key) => tColumns(key), journalSourceLabel),
    [tColumns, journalSourceLabel]
  )
  // Satu sumber: jurnal manual + jurnal otomatis sudah ditulis derive.sync di server.
  const effectiveEntries = journalEntries
  const periodEntries = React.useMemo(
    () => effectiveEntries.filter((journal) => journal.period === period),
    [effectiveEntries, period]
  )
  const rows = React.useMemo<JournalRow[]>(
    () =>
      [...periodEntries]
        .sort((a, b) => b.date.localeCompare(a.date) || b.number.localeCompare(a.number))
        .map((journal) => ({
          ...journal,
          totalDebit: journal.lines.reduce((total, line) => total + line.debit, 0),
          totalCredit: journal.lines.reduce((total, line) => total + line.credit, 0),
          lineCount: journal.lines.length,
          eventCode:
            events.find((event) => event.id === journal.eventId)?.code ??
            journal.eventId ??
            "-",
        })),
    [periodEntries, events]
  )
  const totals = React.useMemo(
    () =>
      rows.reduce(
        (acc, row) => ({
          debit: acc.debit + row.totalDebit,
          credit: acc.credit + row.totalCredit,
        }),
        { debit: 0, credit: 0 }
      ),
    [rows]
  )
  const filters = React.useMemo<DataTableFilter[]>(
    () => [
      {
        columnId: "period",
        label: tFilters("period"),
        // Opsi dibatasi periode header agar dropdown tidak bertentangan dengan daftar.
        options: Array.from(new Set(periodEntries.map((journal) => journal.period))).map(
          (value) => ({ label: value, value })
        ),
      },
      {
        columnId: "status",
        label: tFilters("status"),
        options: ["Draft", "Approved", "Posted", "Reversed"].map((value) => ({
          label: statusLabel(value),
          value,
        })),
      },
    ],
    [periodEntries, tFilters, statusLabel]
  )

  return (
    <div className="flex flex-col gap-2">
      {rows.length > 0 && (
        <p className="text-sm text-muted-foreground">
          {t("summary", {
            count: rows.length,
            debit: formatIDR(totals.debit),
            credit: formatIDR(totals.credit),
            status:
              totals.debit === totals.credit ? t("balanced") : t("unbalanced"),
          })}
        </p>
      )}
      <DataTable
        queryKey="finance-journals"
        data={rows}
        emptyMessage={t("empty")}
        columns={
          journalColumns as Array<
            ColumnDef<DataTableFeatures, JournalRow, unknown>
          >
        }
        getRowId={(row) => row.id}
        enableGlobalSearch
        searchPlaceholder={t("searchPlaceholder")}
        enableFilter
        filters={filters}
        enablePagination
        pageSize={10}
        classNames={{
          table: "rounded-lg border",
          headerRow: "bg-muted/30",
        }}
      />
    </div>
  )
}

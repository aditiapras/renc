"use client"

import * as React from "react"
import Link from "next/link"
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
import { useCollection, useDb } from "@/lib/store"
import { prepareDb } from "@/lib/derive"
import { cn } from "cn"
import { formatLabel } from "@/lib/format"

const typeLabels: Record<CashTransaction["type"], string> = {
  receipt: "Pemasukan",
  payment: "Pengeluaran",
  transfer: "Transfer",
  capital: "Capital Contribution",
  dividend: "Dividend",
}

const statusLabels: Record<CashTransaction["status"], string> = {
  posted: "Posted",
  draft: "Draft",
  needs_review: "Needs Review",
  reversed: "Reversed",
}

type TransactionRow = CashTransaction & {
  accountName: string
  eventCode: string
  typeLabel: string
  statusLabel: string
}

const txHelper = createColumnHelper<DataTableFeatures, TransactionRow>()

const txColumns = txHelper.columns([
  txHelper.accessor("date", {
    header: "Date",
    cell: (info) => formatDate(info.getValue()),
  }),
  txHelper.accessor("description", { header: "Description" }),
  txHelper.accessor("counterparty", {
    header: "Counterparty",
    cell: (info) => info.getValue() ?? "-",
  }),
  txHelper.accessor("typeLabel", {
    header: "Type",
    cell: (info) => <Badge variant="secondary-indigo">{formatLabel(String(info.getValue()))}</Badge>,
  }),
  txHelper.accessor("accountName", { header: "Account" }),
  txHelper.accessor("eventCode", { header: "Event" }),
  txHelper.accessor("amount", {
    header: "Amount",
    cell: (info) => {
      const row = info.row.original
      const isIncome =
        row.type === "receipt" || row.type === "capital"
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
    header: "Status",
    cell: (info) => <StatusBadge status={String(info.getValue())} />,
  }),
])

export function FinanceTransactionsTable() {
  const cashTransactions = useCollection("cashTransactions")
  const cashAccounts = useCollection("cashAccounts")
  // BETA-039: daftar transaksi mengikuti periode aktif di header (?period=).
  const { period } = useReportPeriod()
  const rows = React.useMemo<TransactionRow[]>(
    () =>
      cashTransactions
        .filter((transaction) => transaction.date.slice(0, 7) === period)
        .map((transaction) => ({
        ...transaction,
        accountName: cashAccounts.find((account) => account.id === transaction.accountId)?.name ?? transaction.accountId,
        eventCode: transaction.eventId ?? "-",
        typeLabel: typeLabels[transaction.type],
        statusLabel: statusLabels[transaction.status],
      })),
    [cashTransactions, cashAccounts, period]
  )
  const filters = React.useMemo<DataTableFilter[]>(
    () => [
      {
        columnId: "typeLabel",
        label: "Transaction Type",
        options: Object.values(typeLabels).map((value) => ({ label: value, value })),
      },
      {
        columnId: "accountName",
        label: "Account",
        options: Array.from(new Set(rows.map((row) => row.accountName))).map(
          (value) => ({ label: value, value })
        ),
      },
      {
        columnId: "statusLabel",
        label: "Status",
        options: Object.values(statusLabels).map((value) => ({ label: value, value })),
      },
    ],
    [rows]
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
      searchPlaceholder="Search transactions, counterparties, references..."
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

const journalColumns = journalHelper.columns([
  journalHelper.accessor("number", {
    header: "Journal No.",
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
    header: "Date",
    cell: (info) => formatDate(info.getValue()),
  }),
  journalHelper.accessor("period", { header: "Period" }),
  journalHelper.accessor("description", { header: "Description" }),
  journalHelper.accessor("sourceType", {
    header: "Source",
    cell: (info) => <Badge variant="secondary-indigo">{formatLabel(String(info.getValue()))}</Badge>,
  }),
  journalHelper.accessor("eventCode", { header: "Event" }),
  journalHelper.accessor("totalDebit", {
    header: "Total Debit",
    cell: (info) => formatIDR(info.getValue()),
    meta: { cellClassName: "text-right tabular-nums" },
  }),
  journalHelper.accessor("totalCredit", {
    header: "Total Kredit",
    cell: (info) => formatIDR(info.getValue()),
    meta: { cellClassName: "text-right tabular-nums" },
  }),
  journalHelper.accessor("lineCount", {
    header: "Baris",
    cell: (info) => info.getValue(),
    meta: { cellClassName: "text-right tabular-nums" },
  }),
  journalHelper.accessor("status", {
    header: "Status",
    cell: (info) => (
      <StatusBadge dimension="posting" status={info.getValue()} />
    ),
  }),
])

export function JournalsTable() {
  const journalEntries = useCollection("journalEntries")
  const events = useCollection("events")
  const db = useDb()
  // BETA-039: daftar jurnal mengikuti periode aktif di header (?period=).
  const { period } = useReportPeriod()
  // Satu sumber: prepareDb(db) = jurnal manual + jurnal otomatis turunan transaksi.
  const effectiveEntries = React.useMemo(() => prepareDb(db).journalEntries, [db])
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
        label: "Periods",
        // Opsi dibatasi periode header agar dropdown tidak bertentangan dengan daftar.
        options: Array.from(new Set(periodEntries.map((journal) => journal.period))).map(
          (value) => ({ label: value, value })
        ),
      },
      {
        columnId: "status",
        label: "Posting Status",
        options: ["Draft", "Approved", "Posted", "Reversed"].map((value) => ({
          label: value,
          value,
        })),
      },
    ],
    [periodEntries]
  )

  return (
    <div className="flex flex-col gap-2">
      {rows.length > 0 && (
        <p className="text-sm text-muted-foreground">
          {rows.length} entri jurnal · Total debit {formatIDR(totals.debit)} · Total kredit{" "}
          {formatIDR(totals.credit)}{" "}
          {totals.debit === totals.credit ? "(seimbang)" : "(tidak seimbang)"}
        </p>
      )}
      <DataTable
        queryKey="finance-journals"
        data={rows}
        emptyMessage="Belum ada entri jurnal. Transaksi kas, pembayaran, dan penyelesaian jasa akan membuat jurnal otomatis."
        columns={
          journalColumns as Array<
            ColumnDef<DataTableFeatures, JournalRow, unknown>
          >
        }
        getRowId={(row) => row.id}
        enableGlobalSearch
        searchPlaceholder="Search journals, descriptions, events..."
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

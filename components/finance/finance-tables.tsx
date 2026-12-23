"use client"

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
import { Badge } from "@/components/ui/badge"
import { cashTransactions, journalEntries } from "@/lib/dummy-data/finance"
import { getCashAccountById } from "@/lib/dummy-data/master"
import type { CashTransaction, JournalEntry } from "@/lib/dummy-data/types"
import { formatDate, formatIDR } from "@/lib/format"
import { cn } from "cn"
import { formatLabel } from "@/lib/format"

const typeLabels: Record<CashTransaction["type"], string> = {
  receipt: "Pemasukan",
  payment: "Pengeluaran",
  transfer: "Transfer",
  capital: "Setoran Modal",
  dividend: "Dividen",
}

const statusLabels: Record<CashTransaction["status"], string> = {
  posted: "Posted",
  draft: "Draft",
  needs_review: "Needs Review",
}

type TransactionRow = CashTransaction & {
  accountName: string
  eventCode: string
  typeLabel: string
  statusLabel: string
}

const transactionRows: TransactionRow[] = cashTransactions.map(
  (transaction) => ({
    ...transaction,
    accountName: getCashAccountById(transaction.accountId)?.name ?? transaction.accountId,
    eventCode: transaction.eventId ?? "—",
    typeLabel: typeLabels[transaction.type],
    statusLabel: statusLabels[transaction.status],
  })
)

const txHelper = createColumnHelper<DataTableFeatures, TransactionRow>()

const txColumns = txHelper.columns([
  txHelper.accessor("date", {
    header: "Tanggal",
    cell: (info) => formatDate(info.getValue()),
  }),
  txHelper.accessor("description", { header: "Deskripsi" }),
  txHelper.accessor("counterparty", {
    header: "Pihak",
    cell: (info) => info.getValue() ?? "—",
  }),
  txHelper.accessor("typeLabel", {
    header: "Tipe",
    cell: (info) => <Badge variant="secondary-indigo">{formatLabel(String(info.getValue()))}</Badge>,
  }),
  txHelper.accessor("accountName", { header: "Rekening" }),
  txHelper.accessor("eventCode", { header: "Event" }),
  txHelper.accessor("amount", {
    header: "Nominal",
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

const txFilters: DataTableFilter[] = [
  {
    columnId: "typeLabel",
    label: "Tipe Transaksi",
    options: Object.values(typeLabels).map((value) => ({ label: value, value })),
  },
  {
    columnId: "accountName",
    label: "Rekening",
    options: Array.from(new Set(transactionRows.map((row) => row.accountName))).map(
      (value) => ({ label: value, value })
    ),
  },
  {
    columnId: "statusLabel",
    label: "Status",
    options: Object.values(statusLabels).map((value) => ({ label: value, value })),
  },
]

export function FinanceTransactionsTable() {
  return (
    <DataTable
      data={transactionRows}
      columns={
        txColumns as Array<
          ColumnDef<DataTableFeatures, TransactionRow, unknown>
        >
      }
      getRowId={(row) => row.id}
      enableGlobalSearch
      searchPlaceholder="Cari transaksi, pihak, referensi..."
      enableFilter
      filters={txFilters}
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
}

const journalRows: JournalRow[] = journalEntries.map((journal) => ({
  ...journal,
  totalDebit: journal.lines.reduce((total, line) => total + line.debit, 0),
  totalCredit: journal.lines.reduce((total, line) => total + line.credit, 0),
  eventCode: journal.eventId ?? "—",
}))

const journalHelper = createColumnHelper<DataTableFeatures, JournalRow>()

const journalColumns = journalHelper.columns([
  journalHelper.accessor("number", {
    header: "No. Jurnal",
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
    header: "Tanggal",
    cell: (info) => formatDate(info.getValue()),
  }),
  journalHelper.accessor("period", { header: "Periode" }),
  journalHelper.accessor("description", { header: "Deskripsi" }),
  journalHelper.accessor("sourceType", {
    header: "Sumber",
    cell: (info) => <Badge variant="secondary-indigo">{formatLabel(String(info.getValue()))}</Badge>,
  }),
  journalHelper.accessor("eventCode", { header: "Event" }),
  journalHelper.accessor("totalDebit", {
    header: "Total Debit",
    cell: (info) => formatIDR(info.getValue()),
    meta: { cellClassName: "text-right tabular-nums" },
  }),
  journalHelper.accessor("status", {
    header: "Status",
    cell: (info) => (
      <StatusBadge dimension="posting" status={info.getValue()} />
    ),
  }),
])

const journalFilters: DataTableFilter[] = [
  {
    columnId: "period",
    label: "Periode",
    options: Array.from(new Set(journalEntries.map((journal) => journal.period))).map(
      (value) => ({ label: value, value })
    ),
  },
  {
    columnId: "status",
    label: "Status Posting",
    options: ["Draft", "Approved", "Posted", "Reversed"].map((value) => ({
      label: value,
      value,
    })),
  },
]

export function JournalsTable() {
  return (
    <DataTable
      data={journalRows}
      columns={
        journalColumns as Array<
          ColumnDef<DataTableFeatures, JournalRow, unknown>
        >
      }
      getRowId={(row) => row.id}
      enableGlobalSearch
      searchPlaceholder="Cari jurnal, deskripsi, event..."
      enableFilter
      filters={journalFilters}
      enablePagination
      pageSize={10}
      classNames={{
        table: "rounded-lg border",
        headerRow: "bg-muted/30",
      }}
    />
  )
}

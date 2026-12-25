"use client"

import * as React from "react"
import {
  createColumnHelper,
  type RowSelectionState,
} from "@tanstack/react-table"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DataTable,
  type DataTableFeatures,
  type DataTableFilter,
} from "@/components/common/data-table"
import { Check, Trash2 } from "lucide-react"
import { MoreHorizontal } from "@keyline-icons/react"

type EventRow = {
  id: string
  code: string
  customer: string
  venue: string
  date: string
  status: "Inquiry" | "Confirmed" | "Preparation" | "Completed"
  value: number
}

const events: EventRow[] = [
  { id: "1", code: "WD001", customer: "Andi & Sari", venue: "Gedung Serbaguna Bandung", date: "2026-07-20", status: "Completed", value: 75_000_000 },
  { id: "2", code: "WD002", customer: "Budi & Rina", venue: "Villa Lembang", date: "2026-08-02", status: "Confirmed", value: 120_000_000 },
  { id: "3", code: "WD003", customer: "Dewi & Rizky", venue: "Hotel Grand Preanger", date: "2026-08-15", status: "Preparation", value: 95_000_000 },
  { id: "4", code: "WD004", customer: "Eko & Maya", venue: "Masjid Al-Ikhlas", date: "2026-09-05", status: "Inquiry", value: 40_000_000 },
  { id: "5", code: "WD005", customer: "Fajar & Lina", venue: "Kebun Raya Bogor", date: "2026-09-18", status: "Confirmed", value: 150_000_000 },
  { id: "6", code: "WD006", customer: "Gilang & Putri", venue: "Rumah Keluarga Cimahi", date: "2026-10-10", status: "Preparation", value: 55_000_000 },
]

const filters: DataTableFilter[] = [
  {
    columnId: "status",
    label: "Status",
    options: [
      { label: "Inquiry", value: "Inquiry" },
      { label: "Confirmed", value: "Confirmed" },
      { label: "Preparation", value: "Preparation" },
      { label: "Completed", value: "Completed" },
    ],
  },
  { columnId: "venue", label: "Venue" },
]

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
})

const helper = createColumnHelper<DataTableFeatures, EventRow>()

const columns = helper.columns([
  helper.accessor("code", {
    header: "Code",
    meta: { cellClassName: "font-medium font-poppins" },
  }),
  helper.accessor("customer", { header: "Customer" }),
  helper.accessor("venue", { header: "Venue" }),
  helper.accessor("date", { header: "Date" }),
  helper.accessor("status", { header: "Status" }),
  helper.accessor("value", {
    header: "Contract Value",
    cell: (info) => rupiah.format(info.getValue()),
    meta: { cellClassName: "text-right tabular-nums" },
  }),
  helper.display({
    id: "actions",
    cell: () => (
      <Button variant="ghost" size="icon">
        <MoreHorizontal />
      </Button>
    ),
  }),
])

export function DataTableDemo() {
  const [data, setData] = React.useState<EventRow[]>(events)
  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({})
  const [globalSearch, setGlobalSearch] = React.useState(true)
  const [withCheckbox, setWithCheckbox] = React.useState(true)
  const [withPagination, setWithPagination] = React.useState(true)
  const [withFilter, setWithFilter] = React.useState(true)
  const [withSelectionActions, setWithSelectionActions] =
    React.useState(true)

  const confirmSelected = (rows: EventRow[]) => {
    const ids = new Set(rows.map((row) => row.id))
    setData((prev) =>
      prev.map((row) =>
        ids.has(row.id) ? { ...row, status: "Confirmed" } : row
      )
    )
    setRowSelection({})
  }

  const deleteSelected = (rows: EventRow[]) => {
    const ids = new Set(rows.map((row) => row.id))
    setData((prev) => prev.filter((row) => !ids.has(row.id)))
    setRowSelection({})
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <label className="flex items-center gap-2">
          <Checkbox
            checked={globalSearch}
            onCheckedChange={(checked) => setGlobalSearch(checked)}
          />
          Global search
        </label>
        <label className="flex items-center gap-2">
          <Checkbox
            checked={withCheckbox}
            onCheckedChange={(checked) => setWithCheckbox(checked)}
          />
          Checkbox
        </label>
        <label className="flex items-center gap-2">
          <Checkbox
            checked={withPagination}
            onCheckedChange={(checked) => setWithPagination(checked)}
          />
          Pagination
        </label>
        <label className="flex items-center gap-2">
          <Checkbox
            checked={withFilter}
            onCheckedChange={(checked) => setWithFilter(checked)}
          />
          Filter
        </label>
        <label className="flex items-center gap-2">
          <Checkbox
            checked={withSelectionActions}
            onCheckedChange={(checked) => setWithSelectionActions(checked)}
          />
          Selection actions
        </label>
        <span className="text-muted-foreground">
          Selected: {Object.keys(rowSelection).length}
        </span>
      </div>

      <DataTable
        queryKey="demo"
        data={data}
        columns={columns}
        getRowId={(row) => row.id}
        enableRowSelection={withCheckbox}
        rowSelection={rowSelection}
        onRowSelectionChange={setRowSelection}
        enableGlobalSearch={globalSearch}
        enableFilter={withFilter}
        filters={filters}
        enableSelectionActions={withSelectionActions}
        selectionActions={(selectedRows) => (
          <>
            <span className="text-sm text-muted-foreground">
              {selectedRows.length} selected
            </span>
            <Button
              variant="outline"
              onClick={() => confirmSelected(selectedRows)}
            >
              <Check />
              Mark Confirmed
            </Button>
            <Button
              variant="destructive"
              onClick={() => deleteSelected(selectedRows)}
            >
              <Trash2 />
              <span>
                Delete ({selectedRows.length})
              </span>
            </Button>
          </>
        )}
        enablePagination={withPagination}
        pageSize={5}
        pageSizeOptions={[5, 10, 15]}
        searchPlaceholder="Search events..."
        classNames={{
          table: "rounded-lg border",
          headerRow: "bg-muted/30",
          headerCell: "h-10",
          cell: "h-10",
        }}
      />
    </div>
  )
}

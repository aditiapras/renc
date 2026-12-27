"use client"

import {
  CalendarCheck,
  CalendarDays,
  CircleDot,
  Package,
  Tag,
  Type,
} from "lucide-react"

import {
  EditableDateCell,
  EditableNumberCell,
  EditableSelectCell,
  EditableStatusCell,
  EditableTable,
  type EditableTableColumn,
} from "@/components/common/editable-table"
import type { AssetUsage } from "@/lib/dummy-data/types"
import { useCollection } from "@/lib/store"

type AssetTableProps = {
  rows: AssetUsage[]
  onRowsChange?: (rows: AssetUsage[]) => void
  budgetOptions: { label: string; value: string }[]
}

const conditionOptions = [
  { label: "Good", value: "good" },
  { label: "Damaged", value: "damaged" },
  { label: "Lost", value: "lost" },
]

const statusOptions = [
  { value: "reserved" },
  { value: "out" },
  { value: "returned" },
  { value: "conflict" },
]

function usageColumns(
  assetOptions: { label: string; value: string }[],
  budgetOptions: { label: string; value: string }[]
): EditableTableColumn<AssetUsage>[] {
  return [
    {
      id: "asset",
      header: "Asset",
      icon: Type,
      width: "w-64",
      cell: (row, update) => (
        <EditableSelectCell
          value={row.assetId}
          onValueChange={(value) => update({ assetId: value })}
          options={assetOptions}
          placeholder="Select asset"
        />
      ),
    },
    {
      id: "budgetLine",
      header: "Budget Line",
      icon: Tag,
      width: "w-56",
      cell: (row, update) => (
        <EditableSelectCell
          value={row.budgetLineId ?? ""}
          onValueChange={(value) => update({ budgetLineId: value })}
          options={budgetOptions}
          placeholder="Pilih budget line"
        />
      ),
    },
    {
      id: "qty",
      header: "Qty",
      icon: Package,
      width: "w-20",
      align: "right",
      cell: (row, update) => (
        <EditableNumberCell
          value={row.qty}
          onChange={(value) => update({ qty: value })}
        />
      ),
    },
    {
      id: "status",
      header: "Status",
      icon: CircleDot,
      width: "w-36",
      cellClassName: "px-2",
      cell: (row, update) => (
        <EditableStatusCell
          value={row.status ?? "reserved"}
          onValueChange={(value) =>
            update({ status: value as AssetUsage["status"] })
          }
          options={statusOptions}
        />
      ),
    },
    {
      id: "outDate",
      header: "Keluar (aktual)",
      icon: CalendarDays,
      width: "w-44",
      cell: (row, update) => (
        <EditableDateCell
          value={row.outDate ?? ""}
          onChange={(value) => update({ outDate: value || undefined })}
        />
      ),
    },
    {
      id: "returnDate",
      header: "Kembali (aktual)",
      icon: CalendarCheck,
      width: "w-44",
      cell: (row, update) => (
        <EditableDateCell
          value={row.returnDate ?? ""}
          onChange={(value) => update({ returnDate: value || undefined })}
        />
      ),
    },
    {
      id: "conditionOnReturn",
      header: "Kondisi",
      icon: Tag,
      width: "w-40",
      cell: (row, update) => (
        <EditableStatusCell
          value={row.conditionOnReturn ?? ""}
          onValueChange={(value) =>
            update({
              conditionOnReturn: (value || undefined) as
                | AssetUsage["conditionOnReturn"]
                | undefined,
            })
          }
          options={conditionOptions}
          placeholder="Not inspected"
        />
      ),
    },
  ]
}

export function EventAssetTable({ rows, onRowsChange, budgetOptions }: AssetTableProps) {
  const assets = useCollection("assets")
  const assetOptions = assets.map((asset) => ({
    label: `${asset.code} — ${asset.name}`,
    value: asset.id,
  }))

  return (
    <EditableTable
      rows={rows}
      getRowId={(row) => row.id}
      columns={usageColumns(assetOptions, budgetOptions)}
      onRowsChange={onRowsChange}
      title="Asset Reservation & Usage"
      minWidth="1200px"
      addLabel="Add Asset"
      emptyMessage="No asset reservations or usage for this event yet."
      createRow={() => ({
        id: `use${Date.now()}`,
        assetId: assets[0]?.id ?? "",
        eventId: "",
        startDate: new Date().toISOString().slice(0, 10),
        endDate: new Date().toISOString().slice(0, 10),
        status: "reserved" as const,
        qty: 1,
      })}
    />
  )
}

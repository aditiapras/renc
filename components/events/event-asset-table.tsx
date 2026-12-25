"use client"

import {
  CalendarCheck,
  CalendarDays,
  CircleDot,
  ClipboardCheck,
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
import { assets } from "@/lib/dummy-data/assets"
import type { AssetReservation, AssetUsage } from "@/lib/dummy-data/types"

type AssetTableProps = {
  reservations: AssetReservation[]
  usages: AssetUsage[]
}

const assetOptions = assets.map((asset) => ({
  label: `${asset.code} — ${asset.name}`,
  value: asset.id,
}))

const conditionOptions = [
  { label: "Good", value: "good" },
  { label: "Damaged", value: "damaged" },
  { label: "Lost", value: "lost" },
]

const reservationColumns: EditableTableColumn<AssetReservation>[] = [
  {
    id: "asset",
    header: "Asset",
    icon: Type,
    width: "w-56",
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
    id: "startDate",
    header: "Start",
    icon: CalendarDays,
    width: "w-32",
    cell: (row, update) => (
      <EditableDateCell
        value={row.startDate}
        onChange={(value) => update({ startDate: value })}
      />
    ),
  },
  {
    id: "endDate",
    header: "End",
    icon: CalendarDays,
    width: "w-32",
    cell: (row, update) => (
      <EditableDateCell
        value={row.endDate}
        onChange={(value) => update({ endDate: value })}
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
    width: "w-32",
    cellClassName: "px-2",
    cell: (row, update) => (
      <EditableStatusCell
        value={row.conflict ? "conflict" : row.status}
        onValueChange={(value) =>
          update({
            status: value as AssetReservation["status"],
            conflict: value === "conflict",
          })
        }
        options={[
          { value: "reserved" },
          { value: "out" },
          { value: "returned" },
          { value: "conflict" },
        ]}
      />
    ),
  },
]

const usageColumns: EditableTableColumn<AssetUsage>[] = [
  {
    id: "asset",
    header: "Asset",
    icon: Type,
    width: "w-56",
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
    id: "outDate",
    header: "Out",
    icon: CalendarDays,
    width: "w-32",
    cell: (row, update) => (
      <EditableDateCell
        value={row.outDate}
        onChange={(value) => update({ outDate: value })}
      />
    ),
  },
  {
    id: "returnDate",
    header: "Return",
    icon: CalendarCheck,
    width: "w-32",
    cell: (row, update) => (
      <EditableDateCell
        value={row.returnDate}
        onChange={(value) => update({ returnDate: value || undefined })}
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
    id: "conditionOnReturn",
    header: "Condition",
    icon: Tag,
    width: "w-32",
    cell: (row, update) => (
      <EditableStatusCell
        value={row.conditionOnReturn}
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

export function EventAssetTable({ reservations, usages }: AssetTableProps) {
  return (
    <div className="flex flex-col gap-4">
      <EditableTable
        rows={reservations}
        getRowId={(row) => row.id}
        columns={reservationColumns}
        title="Asset Reservations"
        minWidth="900px"
        addLabel="Add Reservation"
        emptyMessage="No asset reservations for this event yet."
        createRow={() => ({
          id: `res${Date.now()}`,
          assetId: assets[0]?.id ?? "",
          eventId: "",
          startDate: new Date().toISOString().slice(0, 10),
          endDate: new Date().toISOString().slice(0, 10),
          qty: 1,
          status: "reserved" as const,
        })}
      />

      <EditableTable
        rows={usages}
        getRowId={(row) => row.id}
        columns={usageColumns}
        title="Asset Usage"
        minWidth="900px"
        addLabel="Add Usage"
        emptyMessage="No asset usage for this event yet."
        createRow={() => ({
          id: `use${Date.now()}`,
          assetId: assets[0]?.id ?? "",
          eventId: "",
          outDate: new Date().toISOString().slice(0, 10),
          qty: 1,
        })}
      />
    </div>
  )
}

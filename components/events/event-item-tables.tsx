"use client"

import {
  CalendarDays,
  CircleDot,
  Clock,
  Hash,
  Receipt,
  Tag,
  Type,
  Wallet,
} from "lucide-react"

import {
  EditableCurrencyCell,
  EditableDateCell,
  EditableNumberCell,
  EditableSelectCell,
  EditableStatusCell,
  EditableTable,
  EditableTextCell,
  type EditableTableColumn,
} from "@/components/common/editable-table"
import { consumableItems } from "@/lib/dummy-data/inventory"
import { vendors } from "@/lib/dummy-data/master"
import type {
  InventoryMovement,
  RentalOrder,
} from "@/lib/dummy-data/types"
import { formatLabel, QTY_SCALE } from "@/lib/format"

type MovementTableProps = {
  rows: InventoryMovement[]
}

type RentalTableProps = {
  rows: RentalOrder[]
}

const skuOptions = consumableItems.map((item) => ({
  label: `${item.sku} — ${item.name}`,
  value: item.id,
}))

const movementTypeOptions = [
  "opening",
  "purchase_in",
  "issue_event",
  "transfer_out",
  "transfer_in",
  "return_event",
  "damaged",
  "opname_adjust",
].map((value) => ({ label: formatLabel(value), value }))

const vendorOptions = vendors.map((vendor) => ({
  label: vendor.name,
  value: vendor.id,
}))

const rentalStatusOptions = ["reserved", "active", "returned", "completed"].map(
  (value) => ({ label: formatLabel(value), value })
)

const depositStatusOptions = ["held", "returned", "deducted", "applied"].map(
  (value) => ({ label: formatLabel(value), value })
)

const movementColumns: EditableTableColumn<InventoryMovement>[] = [
  {
    id: "date",
    header: "Date",
    icon: CalendarDays,
    width: "w-32",
    cell: (row, update) => (
      <EditableDateCell
        value={row.date}
        onChange={(value) => update({ date: value })}
      />
    ),
  },
  {
    id: "sku",
    header: "SKU",
    icon: Tag,
    width: "w-48",
    cell: (row, update) => (
      <EditableSelectCell
        value={row.skuId}
        onValueChange={(value) => {
          const item = consumableItems.find((entry) => entry.id === value)
          update({ skuId: value, sku: item?.sku ?? row.sku })
        }}
        options={skuOptions}
        placeholder="Select SKU"
      />
    ),
  },
  {
    id: "type",
    header: "Type",
    icon: CircleDot,
    width: "w-36",
    cell: (row, update) => (
      <EditableSelectCell
        value={row.type}
        onValueChange={(value) =>
          update({ type: value as InventoryMovement["type"] })
        }
        options={movementTypeOptions}
        placeholder="Select type"
      />
    ),
  },
  {
    id: "qty",
    header: "Qty",
    icon: Hash,
    width: "w-24",
    align: "right",
    cell: (row, update) => (
      <EditableNumberCell
        value={row.qtyScaled / QTY_SCALE}
        onChange={(value) => update({ qtyScaled: value * QTY_SCALE })}
      />
    ),
  },
  {
    id: "value",
    header: "Value",
    icon: Wallet,
    width: "w-36",
    align: "right",
    cell: (row, update) => (
      <EditableCurrencyCell
        value={row.value}
        onChange={(value) => update({ value })}
      />
    ),
  },
  {
    id: "reference",
    header: "Reference",
    icon: Type,
    width: "w-40",
    cell: (row, update) => (
      <EditableTextCell
        value={row.reference}
        onChange={(value) => update({ reference: value })}
      />
    ),
  },
]

const rentalColumns: EditableTableColumn<RentalOrder>[] = [
  {
    id: "number",
    header: "Rental No.",
    icon: Type,
    width: "w-36",
    cell: (row, update) => (
      <EditableTextCell
        value={row.number}
        onChange={(value) => update({ number: value })}
      />
    ),
  },
  {
    id: "vendor",
    header: "Vendor",
    icon: Tag,
    width: "w-48",
    cell: (row, update) => (
      <EditableSelectCell
        value={row.vendorId}
        onValueChange={(value) => update({ vendorId: value })}
        options={vendorOptions}
        placeholder="Select vendor"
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
    id: "total",
    header: "Total",
    icon: Wallet,
    width: "w-36",
    align: "right",
    cell: (row, update) => (
      <EditableCurrencyCell
        value={row.total}
        onChange={(value) => update({ total: value })}
      />
    ),
  },
  {
    id: "deposit",
    header: "Deposit",
    icon: Wallet,
    width: "w-36",
    align: "right",
    cell: (row, update) => (
      <EditableCurrencyCell
        value={row.deposit}
        onChange={(value) => update({ deposit: value })}
      />
    ),
  },
  {
    id: "status",
    header: "Status",
    icon: CircleDot,
    width: "w-32",
    cell: (row, update) => (
      <EditableStatusCell
        value={row.status}
        onValueChange={(value) =>
          update({ status: value as RentalOrder["status"] })
        }
        options={rentalStatusOptions}
      />
    ),
  },
  {
    id: "depositStatus",
    header: "Deposit Status",
    icon: Clock,
    width: "w-32",
    cell: (row, update) => (
      <EditableStatusCell
        value={row.depositStatus}
        onValueChange={(value) =>
          update({ depositStatus: value as RentalOrder["depositStatus"] })
        }
        options={depositStatusOptions}
      />
    ),
  },
]

export function EventMovementTable({ rows }: MovementTableProps) {
  return (
    <EditableTable
      rows={rows}
      getRowId={(row) => row.id}
      columns={movementColumns}
      title="Consumable Movements"
      minWidth="1060px"
      addLabel="Add Item"
      deleteLabel={(row) => row.reference || row.sku}
      createRow={() => ({
        id: `mv${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        skuId: consumableItems[0]?.id ?? "",
        sku: consumableItems[0]?.sku ?? "",
        locationId: "",
        type: "issue_event" as const,
        qtyScaled: 0,
        unitCost: 0,
        value: 0,
        eventId: "",
        reference: "New movement",
        actor: "",
      })}
    />
  )
}

export function EventRentalTable({ rows }: RentalTableProps) {
  return (
    <EditableTable
      rows={rows}
      getRowId={(row) => row.id}
      columns={rentalColumns}
      title="Vendor Rentals"
      minWidth="1180px"
      addLabel="Add Item"
      deleteLabel={(row) => row.number}
      createRow={() => ({
        id: `rental${Date.now()}`,
        number: `RO${Date.now()}`,
        vendorId: vendors[0]?.id ?? "",
        eventId: "",
        startDate: new Date().toISOString().slice(0, 10),
        endDate: new Date().toISOString().slice(0, 10),
        status: "reserved" as const,
        lines: [],
        total: 0,
        deposit: 0,
        depositStatus: "held" as const,
      })}
    />
  )
}

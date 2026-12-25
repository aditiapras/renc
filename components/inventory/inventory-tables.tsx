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
import { Badge } from "@/components/ui/badge"
import { consumableItems, inventoryMovements } from "@/lib/dummy-data/inventory"
import { getLocationById } from "@/lib/dummy-data/master"
import type {
  ConsumableItem,
  InventoryMovement,
} from "@/lib/dummy-data/types"
import { formatDate, formatIDR, formatQty } from "@/lib/format"
import { formatLabel } from "@/lib/format"
import { StatusBadge } from "@/components/common/status-badge"

type ItemRow = ConsumableItem & {
  totalQtyScaled: number
  totalValue: number
  stockStatus: "Low" | "OK"
}

const itemRows: ItemRow[] = consumableItems.map((item) => {
  const totalQtyScaled = item.locations.reduce(
    (total, location) => total + location.qtyScaled,
    0
  )
  return {
    ...item,
    totalQtyScaled,
    totalValue: (totalQtyScaled / 1000) * item.averageCost,
    stockStatus: totalQtyScaled < item.minStockScaled ? "Low" : "OK",
  }
})

const itemHelper = createColumnHelper<DataTableFeatures, ItemRow>()

const itemColumns = itemHelper.columns([
  itemHelper.accessor("sku", {
    header: "SKU",
    cell: (info) => (
      <Link
        href={`/inventory/items/${info.getValue()}`}
        className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
      >
        {info.getValue()}
      </Link>
    ),
  }),
  itemHelper.accessor("name", { header: "Item Name" }),
  itemHelper.accessor("category", { header: "Category" }),
  itemHelper.accessor("totalQtyScaled", {
    header: "Stock",
    cell: (info) =>
      formatQty(info.getValue(), info.row.original.baseUnit),
    meta: { cellClassName: "text-right tabular-nums" },
  }),
  itemHelper.accessor("minStockScaled", {
    header: "Minimum",
    cell: (info) =>
      formatQty(info.getValue(), info.row.original.baseUnit),
    meta: { cellClassName: "text-right tabular-nums" },
  }),
  itemHelper.accessor("averageCost", {
    header: "Rata-rata",
    cell: (info) => formatIDR(info.getValue()),
    meta: { cellClassName: "text-right tabular-nums" },
  }),
  itemHelper.accessor("totalValue", {
    header: "Total Value",
    cell: (info) => formatIDR(info.getValue()),
    meta: { cellClassName: "text-right tabular-nums" },
  }),
  itemHelper.accessor("stockStatus", {
    header: "Status",
    cell: (info) => (
      <StatusBadge status={String(info.getValue())} />
    ),
  }),
])

const itemFilters: DataTableFilter[] = [
  {
    columnId: "category",
    label: "Category",
    options: Array.from(new Set(consumableItems.map((item) => item.category))).map(
      (value) => ({ label: value, value })
    ),
  },
  {
    columnId: "stockStatus",
    label: "Stock Status",
    options: [
      { label: "Below minimum", value: "Low" },
      { label: "OK", value: "OK" },
    ],
  },
]

export function InventoryItemsTable() {
  return (
    <DataTable
      queryKey="inventory-items"
      data={itemRows}
      columns={
        itemColumns as Array<ColumnDef<DataTableFeatures, ItemRow, unknown>>
      }
      getRowId={(row) => row.id}
      enableGlobalSearch
      searchPlaceholder="Search SKU or item name..."
      enableFilter
      filters={itemFilters}
      enablePagination
      pageSize={10}
      classNames={{
        table: "rounded-lg border",
        headerRow: "bg-muted/30",
      }}
    />
  )
}

type MovementRow = InventoryMovement & {
  itemName: string
  baseUnit: string
  locationName: string
}

const movementRows: MovementRow[] = inventoryMovements.map((movement) => {
  const item = consumableItems.find((entry) => entry.id === movement.skuId)
  return {
    ...movement,
    itemName: item?.name ?? movement.sku,
    baseUnit: item?.baseUnit ?? "unit",
    locationName: getLocationById(movement.locationId)?.name ?? movement.locationId,
  }
})

const movementHelper = createColumnHelper<DataTableFeatures, MovementRow>()

const movementColumns = movementHelper.columns([
  movementHelper.accessor((row) => `${row.date} ${row.reference}`, {
    id: "date",
    header: "Date",
    cell: (info) => {
      const row = info.row.original
      return (
        <div className="flex flex-col gap-0.5">
          <span>{formatDate(row.date)}</span>
          <span className="text-xs text-muted-foreground">
            {row.reference}
          </span>
        </div>
      )
    },
  }),
  movementHelper.accessor((row) => `${row.sku} ${row.itemName}`, {
    id: "item",
    header: "Item",
    cell: (info) => {
      const row = info.row.original
      return (
        <div className="flex flex-col gap-0.5">
          <Link
            href={`/inventory/items/${row.sku}`}
            className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
          >
            {row.sku}
          </Link>
          <span className="text-xs text-muted-foreground">{row.itemName}</span>
        </div>
      )
    },
  }),
  movementHelper.accessor("type", {
    header: "Type",
    cell: (info) => (
      <Badge variant="secondary-indigo">
        {formatLabel(String(info.getValue()))}
      </Badge>
    ),
  }),
  movementHelper.accessor("locationName", { header: "Location" }),
  movementHelper.accessor("qtyScaled", {
    header: "Qty",
    cell: (info) =>
      formatQty(info.getValue(), info.row.original.baseUnit),
    meta: { cellClassName: "text-right tabular-nums" },
  }),
  movementHelper.accessor("value", {
    header: "Value",
    cell: (info) => formatIDR(info.getValue()),
    meta: { cellClassName: "text-right tabular-nums" },
  }),
])

const movementFilters: DataTableFilter[] = [
  {
    columnId: "type",
    label: "Movement Type",
    options: Array.from(new Set(inventoryMovements.map((item) => item.type))).map(
      (value) => ({ label: value, value })
    ),
  },
  {
    columnId: "locationName",
    label: "Location",
    options: Array.from(new Set(movementRows.map((item) => item.locationName))).map(
      (value) => ({ label: value, value })
    ),
  },
]

export function InventoryMovementsTable() {
  return (
    <DataTable
      queryKey="inventory-movements"
      data={movementRows}
      columns={
        movementColumns as Array<
          ColumnDef<DataTableFeatures, MovementRow, unknown>
        >
      }
      getRowId={(row) => row.id}
      enableGlobalSearch
      searchPlaceholder="Search items, types, locations, references..."
      enableFilter
      filters={movementFilters}
      enablePagination
      pageSize={10}
      classNames={{
        table: "rounded-lg border",
        headerRow: "bg-muted/30",
      }}
    />
  )
}

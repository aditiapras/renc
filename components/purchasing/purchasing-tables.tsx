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
import { events } from "@/lib/dummy-data/events"
import { getVendorById, vendors } from "@/lib/dummy-data/master"
import {
  purchaseOrders,
  receipts,
  rentalOrders,
} from "@/lib/dummy-data/purchasing"
import type {
  PurchaseOrder,
  Receipt,
  RentalOrder,
  Vendor,
} from "@/lib/dummy-data/types"
import { formatDate, formatIDR } from "@/lib/format"
import { formatLabel } from "@/lib/format"
import { StatusBadge } from "@/components/common/status-badge"

type PurchaseOrderRow = PurchaseOrder & {
  vendorName: string
  eventCode: string
}

const purchaseOrderRows: PurchaseOrderRow[] = purchaseOrders.map((order) => ({
  ...order,
  vendorName: getVendorById(order.vendorId)?.name ?? order.vendorId,
  eventCode: order.eventId ?? "-",
}))

const poHelper = createColumnHelper<DataTableFeatures, PurchaseOrderRow>()

const poColumns = poHelper.columns([
  poHelper.accessor("number", {
    header: "PO Number",
    cell: (info) => (
      <Link
        href={`/purchasing/orders/${info.row.original.id}`}
        className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
      >
        {info.getValue()}
      </Link>
    ),
  }),
  poHelper.accessor("date", {
    header: "Date",
    cell: (info) => formatDate(info.getValue()),
  }),
  poHelper.accessor("vendorName", { header: "Vendor" }),
  poHelper.accessor("type", {
    header: "Type",
    cell: (info) => <StatusBadge status={String(info.getValue())} />,
  }),
  poHelper.accessor("eventCode", { header: "Event" }),
  poHelper.accessor("status", {
    header: "Status",
    cell: (info) => <StatusBadge status={String(info.getValue())} />,
  }),
  poHelper.accessor("total", {
    header: "Total",
    cell: (info) => formatIDR(info.getValue()),
    meta: { cellClassName: "text-right tabular-nums" },
  }),
])

const poFilters: DataTableFilter[] = [
  {
    columnId: "type",
    label: "Type",
    options: Array.from(new Set(purchaseOrders.map((order) => order.type))).map(
      (value) => ({ label: value, value })
    ),
  },
  {
    columnId: "status",
    label: "Status",
    options: Array.from(
      new Set(purchaseOrders.map((order) => order.status))
    ).map((value) => ({ label: value, value })),
  },
]

export function PurchaseOrdersTable() {
  return (
    <DataTable
      queryKey="purchasing-orders"
      data={purchaseOrderRows}
      columns={
        poColumns as Array<
          ColumnDef<DataTableFeatures, PurchaseOrderRow, unknown>
        >
      }
      getRowId={(row) => row.id}
      enableGlobalSearch
      searchPlaceholder="Search orders or vendors..."
      enableFilter
      filters={poFilters}
      enablePagination
      pageSize={10}
      classNames={{
        table: "rounded-lg border",
        headerRow: "bg-muted/30",
      }}
    />
  )
}

type ReceiptRow = Receipt & {
  vendorName: string
  poNumber: string
}

const receiptRows: ReceiptRow[] = receipts.map((receipt) => ({
  ...receipt,
  vendorName: getVendorById(receipt.vendorId)?.name ?? receipt.vendorId,
  poNumber:
    purchaseOrders.find((order) => order.id === receipt.purchaseOrderId)
      ?.number ?? "-",
}))

const receiptHelper = createColumnHelper<DataTableFeatures, ReceiptRow>()

const receiptColumns = receiptHelper.columns([
  receiptHelper.accessor("number", { header: "Receipt No." }),
  receiptHelper.accessor("date", {
    header: "Date",
    cell: (info) => formatDate(info.getValue()),
  }),
  receiptHelper.accessor("vendorName", { header: "Vendor" }),
  receiptHelper.accessor("poNumber", { header: "Orders" }),
  receiptHelper.accessor("eventId", {
    header: "Event",
    cell: (info) => info.getValue() ?? "-",
  }),
  receiptHelper.accessor("total", {
    header: "Total",
    cell: (info) => formatIDR(info.getValue()),
    meta: { cellClassName: "text-right tabular-nums" },
  }),
  receiptHelper.accessor("status", {
    header: "Status",
    cell: (info) => (
      <Badge
        variant={info.getValue() === "accrued" ? "secondary-amber" : "secondary-emerald"}
      >
        {info.getValue() === "accrued" ? "Not billed yet (akrual)" : info.getValue()}
      </Badge>
    ),
  }),
  receiptHelper.accessor("invoiceNumber", {
    header: "Invoice No.",
    cell: (info) => info.getValue() ?? "-",
  }),
])

const receiptFilters: DataTableFilter[] = [
  {
    columnId: "status",
    label: "Status",
    options: [
      { label: "Billed", value: "billed" },
      { label: "Accrued", value: "accrued" },
      { label: "Received", value: "received" },
    ],
  },
]

export function ReceiptsTable() {
  return (
    <DataTable
      queryKey="purchasing-receipts"
      data={receiptRows}
      columns={
        receiptColumns as Array<
          ColumnDef<DataTableFeatures, ReceiptRow, unknown>
        >
      }
      getRowId={(row) => row.id}
      enableGlobalSearch
      searchPlaceholder="Search receipts or vendors..."
      enableFilter
      filters={receiptFilters}
      enablePagination
      pageSize={10}
      classNames={{
        table: "rounded-lg border",
        headerRow: "bg-muted/30",
      }}
    />
  )
}

type RentalRow = RentalOrder & { vendorName: string }

const rentalRows: RentalRow[] = rentalOrders.map((order) => ({
  ...order,
  vendorName: getVendorById(order.vendorId)?.name ?? order.vendorId,
}))

const rentalHelper = createColumnHelper<DataTableFeatures, RentalRow>()

const rentalColumns = rentalHelper.columns([
  rentalHelper.accessor("number", {
    header: "Rental No.",
    cell: (info) => (
      <Link
        href={`/purchasing/rentals/${info.row.original.id}`}
        className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
      >
        {info.getValue()}
      </Link>
    ),
  }),
  rentalHelper.accessor("vendorName", { header: "Vendor" }),
  rentalHelper.accessor("eventId", { header: "Event" }),
  rentalHelper.accessor("startDate", {
    header: "Period",
    cell: (info) =>
      `${formatDate(info.getValue())} – ${formatDate(info.row.original.endDate)}`,
  }),
  rentalHelper.accessor("total", {
    header: "Total",
    cell: (info) => formatIDR(info.getValue()),
    meta: { cellClassName: "text-right tabular-nums" },
  }),
  rentalHelper.accessor("deposit", {
    header: "Deposit",
    cell: (info) => formatIDR(info.getValue()),
    meta: { cellClassName: "text-right tabular-nums" },
  }),
  rentalHelper.accessor("depositStatus", {
    header: "Deposit Status",
    cell: (info) => <StatusBadge status={String(info.getValue())} />,
  }),
  rentalHelper.accessor("status", {
    header: "Status",
    cell: (info) => <StatusBadge status={String(info.getValue())} />,
  }),
])

const rentalFilters: DataTableFilter[] = [
  {
    columnId: "status",
    label: "Rental Status",
    options: Array.from(new Set(rentalOrders.map((order) => order.status))).map(
      (value) => ({ label: value, value })
    ),
  },
]

export function RentalsTable() {
  return (
    <DataTable
      queryKey="purchasing-rentals"
      data={rentalRows}
      columns={
        rentalColumns as Array<
          ColumnDef<DataTableFeatures, RentalRow, unknown>
        >
      }
      getRowId={(row) => row.id}
      enableGlobalSearch
      searchPlaceholder="Search rentals, vendors, events..."
      enableFilter
      filters={rentalFilters}
      enablePagination
      pageSize={10}
      classNames={{
        table: "rounded-lg border",
        headerRow: "bg-muted/30",
      }}
    />
  )
}

type VendorRow = Vendor & {
  poCount: number
  rentalCount: number
}

const vendorRows: VendorRow[] = vendors.map((vendor) => ({
  ...vendor,
  poCount: purchaseOrders.filter((order) => order.vendorId === vendor.id).length,
  rentalCount: rentalOrders.filter((order) => order.vendorId === vendor.id)
    .length,
}))

const vendorHelper = createColumnHelper<DataTableFeatures, VendorRow>()

const vendorColumns = vendorHelper.columns([
  vendorHelper.accessor("code", {
    header: "Code",
    cell: (info) => (
      <Link
        href={`/purchasing/vendors/${info.row.original.id}`}
        className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
      >
        {info.getValue()}
      </Link>
    ),
  }),
  vendorHelper.accessor("name", { header: "Vendor Name" }),
  vendorHelper.accessor("category", {
    header: "Category",
    cell: (info) => <StatusBadge status={String(info.getValue())} />,
  }),
  vendorHelper.accessor("contactName", { header: "Contact" }),
  vendorHelper.accessor("phone", { header: "Phone" }),
  vendorHelper.accessor("poCount", {
    header: "Orders",
    meta: { cellClassName: "text-right tabular-nums" },
  }),
  vendorHelper.accessor("rentalCount", {
    header: "Rental",
    meta: { cellClassName: "text-right tabular-nums" },
  }),
])

const vendorFilters: DataTableFilter[] = [
  {
    columnId: "category",
    label: "Category",
    options: Array.from(new Set(vendors.map((vendor) => vendor.category))).map(
      (value) => ({ label: value, value })
    ),
  },
]

export function VendorsTable() {
  return (
    <DataTable
      queryKey="purchasing-vendors"
      data={vendorRows}
      columns={
        vendorColumns as Array<
          ColumnDef<DataTableFeatures, VendorRow, unknown>
        >
      }
      getRowId={(row) => row.id}
      enableGlobalSearch
      searchPlaceholder="Search vendors, contacts, phones..."
      enableFilter
      filters={vendorFilters}
      enablePagination
      pageSize={10}
      classNames={{
        table: "rounded-lg border",
        headerRow: "bg-muted/30",
      }}
    />
  )
}

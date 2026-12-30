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
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ReceiptBillDialog } from "@/components/forms/forms"
import type {
  PurchaseOrder,
  Receipt,
  RentalOrder,
  Vendor,
} from "@/lib/dummy-data/types"
import { formatDate, formatIDR } from "@/lib/format"
import { useCollection } from "@/lib/store"
import { StatusBadge } from "@/components/common/status-badge"

type PurchaseOrderRow = PurchaseOrder & {
  vendorName: string
  eventCode: string
}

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

export function PurchaseOrdersTable() {
  const purchaseOrders = useCollection("purchaseOrders")
  const vendors = useCollection("vendors")
  const events = useCollection("events")
  const rows = React.useMemo<PurchaseOrderRow[]>(
    () =>
      purchaseOrders.map((order) => ({
        ...order,
        vendorName: vendors.find((vendor) => vendor.id === order.vendorId)?.name ?? order.vendorId,
        eventCode: events.find((event) => event.id === order.eventId)?.code ?? "-",
      })),
    [purchaseOrders, vendors, events]
  )
  const filters = React.useMemo<DataTableFilter[]>(
    () => [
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
        options: Array.from(new Set(purchaseOrders.map((order) => order.status))).map(
          (value) => ({ label: value, value })
        ),
      },
    ],
    [purchaseOrders]
  )

  return (
    <DataTable
      queryKey="purchasing-orders"
      data={rows}
      columns={
        poColumns as Array<
          ColumnDef<DataTableFeatures, PurchaseOrderRow, unknown>
        >
      }
      getRowId={(row) => row.id}
      enableGlobalSearch
      searchPlaceholder="Search orders or vendors..."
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

type ReceiptRow = Receipt & {
  vendorName: string
  poNumber: string
}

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
  receiptHelper.display({
    id: "actions",
    header: "",
    cell: (info) =>
      info.row.original.status === "accrued" ? (
        <ReceiptBillDialog
          receiptId={info.row.original.id}
          trigger={
            <Button type="button" variant="outline" size="sm">
              Bill
            </Button>
          }
        />
      ) : null,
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
  const receipts = useCollection("receipts")
  const purchaseOrders = useCollection("purchaseOrders")
  const vendors = useCollection("vendors")
  const rows = React.useMemo<ReceiptRow[]>(
    () =>
      receipts.map((receipt) => ({
        ...receipt,
        vendorName: vendors.find((vendor) => vendor.id === receipt.vendorId)?.name ?? receipt.vendorId,
        poNumber: purchaseOrders.find((order) => order.id === receipt.purchaseOrderId)?.number ?? "-",
      })),
    [receipts, purchaseOrders, vendors]
  )

  return (
    <DataTable
      queryKey="purchasing-receipts"
      data={rows}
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

export function RentalsTable() {
  const rentalOrders = useCollection("rentalOrders")
  const vendors = useCollection("vendors")
  const rows = React.useMemo<RentalRow[]>(
    () =>
      rentalOrders.map((order) => ({
        ...order,
        vendorName: vendors.find((vendor) => vendor.id === order.vendorId)?.name ?? order.vendorId,
      })),
    [rentalOrders, vendors]
  )
  const filters = React.useMemo<DataTableFilter[]>(
    () => [
      {
        columnId: "status",
        label: "Rental Status",
        options: Array.from(new Set(rentalOrders.map((order) => order.status))).map(
          (value) => ({ label: value, value })
        ),
      },
    ],
    [rentalOrders]
  )

  return (
    <DataTable
      queryKey="purchasing-rentals"
      data={rows}
      columns={
        rentalColumns as Array<
          ColumnDef<DataTableFeatures, RentalRow, unknown>
        >
      }
      getRowId={(row) => row.id}
      enableGlobalSearch
      searchPlaceholder="Search rentals, vendors, events..."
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

type VendorRow = Vendor & {
  poCount: number
  rentalCount: number
}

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

export function VendorsTable() {
  const vendors = useCollection("vendors")
  const purchaseOrders = useCollection("purchaseOrders")
  const rentalOrders = useCollection("rentalOrders")
  const rows = React.useMemo<VendorRow[]>(
    () =>
      vendors.map((vendor) => ({
        ...vendor,
        poCount: purchaseOrders.filter((order) => order.vendorId === vendor.id).length,
        rentalCount: rentalOrders.filter((order) => order.vendorId === vendor.id).length,
      })),
    [vendors, purchaseOrders, rentalOrders]
  )
  const filters = React.useMemo<DataTableFilter[]>(
    () => [
      {
        columnId: "category",
        label: "Category",
        options: Array.from(new Set(vendors.map((vendor) => vendor.category))).map(
          (value) => ({ label: value, value })
        ),
      },
    ],
    [vendors]
  )

  return (
    <DataTable
      queryKey="purchasing-vendors"
      data={rows}
      columns={
        vendorColumns as Array<
          ColumnDef<DataTableFeatures, VendorRow, unknown>
        >
      }
      getRowId={(row) => row.id}
      enableGlobalSearch
      searchPlaceholder="Search vendors, contacts, phones..."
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

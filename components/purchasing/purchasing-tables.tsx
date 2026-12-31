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
import {
  useEvents,
  usePurchaseOrders,
  useReceipts,
  useRentalOrders,
  useVendors,
} from "@/lib/convex-data"
import { StatusBadge } from "@/components/common/status-badge"
import {
  usePoTypeLabel,
  useStatusLabel,
  useVendorCategoryLabel,
} from "@/lib/i18n-labels"

type PurchaseOrderRow = PurchaseOrder & {
  vendorName: string
  eventCode: string
}

const poHelper = createColumnHelper<DataTableFeatures, PurchaseOrderRow>()

function buildPoColumns(col: (key: string) => string) {
  return poHelper.columns([
    poHelper.accessor("number", {
      header: col("number"),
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
      header: col("date"),
      cell: (info) => formatDate(info.getValue()),
    }),
    poHelper.accessor("vendorName", { header: col("vendor") }),
    poHelper.accessor("type", {
      header: col("type"),
      cell: (info) => <StatusBadge status={String(info.getValue())} />,
    }),
    poHelper.accessor("eventCode", { header: col("event") }),
    poHelper.accessor("status", {
      header: col("status"),
      cell: (info) => <StatusBadge status={String(info.getValue())} />,
    }),
    poHelper.accessor("total", {
      header: col("total"),
      cell: (info) => formatIDR(info.getValue()),
      meta: { cellClassName: "text-right tabular-nums" },
    }),
  ])
}

export function PurchaseOrdersTable() {
  const purchaseOrders = usePurchaseOrders()
  const vendors = useVendors()
  const events = useEvents()
  const t = useTranslations("purchasing.list.orders")
  const tColumns = useTranslations("purchasing.list.orders.columns")
  const tFilters = useTranslations("purchasing.list.orders.filters")
  const statusLabel = useStatusLabel()
  const poTypeLabel = usePoTypeLabel()
  const poColumns = React.useMemo(
    () => buildPoColumns((key) => tColumns(key)),
    [tColumns]
  )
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
        label: tFilters("type"),
        options: Array.from(new Set(purchaseOrders.map((order) => order.type))).map(
          (value) => ({ label: poTypeLabel(value), value })
        ),
      },
      {
        columnId: "status",
        label: tFilters("status"),
        options: Array.from(new Set(purchaseOrders.map((order) => order.status))).map(
          (value) => ({ label: statusLabel(value), value })
        ),
      },
    ],
    [purchaseOrders, tFilters, poTypeLabel, statusLabel]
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

type ReceiptRow = Receipt & {
  vendorName: string
  poNumber: string
}

const receiptHelper = createColumnHelper<DataTableFeatures, ReceiptRow>()

function buildReceiptColumns(
  col: (key: string) => string,
  statusLabel: (value: string) => string,
  notBilledYet: string,
  billAction: string
) {
  return receiptHelper.columns([
    receiptHelper.accessor("number", { header: col("number") }),
    receiptHelper.accessor("date", {
      header: col("date"),
      cell: (info) => formatDate(info.getValue()),
    }),
    receiptHelper.accessor("vendorName", { header: col("vendor") }),
    receiptHelper.accessor("poNumber", { header: col("po") }),
    receiptHelper.accessor("eventId", {
      header: col("event"),
      cell: (info) => info.getValue() ?? "-",
    }),
    receiptHelper.accessor("total", {
      header: col("total"),
      cell: (info) => formatIDR(info.getValue()),
      meta: { cellClassName: "text-right tabular-nums" },
    }),
    receiptHelper.accessor("status", {
      header: col("status"),
      cell: (info) => (
        <Badge
          variant={info.getValue() === "accrued" ? "secondary-amber" : "secondary-emerald"}
        >
          {info.getValue() === "accrued" ? notBilledYet : statusLabel(info.getValue())}
        </Badge>
      ),
    }),
    receiptHelper.accessor("invoiceNumber", {
      header: col("invoiceNumber"),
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
                {billAction}
              </Button>
            }
          />
        ) : null,
    }),
  ])
}

export function ReceiptsTable() {
  const receipts = useReceipts()
  const purchaseOrders = usePurchaseOrders()
  const vendors = useVendors()
  const t = useTranslations("purchasing.list.receipts")
  const tColumns = useTranslations("purchasing.list.receipts.columns")
  const tFilters = useTranslations("purchasing.list.receipts.filters")
  const statusLabel = useStatusLabel()
  const receiptColumns = React.useMemo(
    () =>
      buildReceiptColumns(
        (key) => tColumns(key),
        statusLabel,
        t("notBilledYet"),
        t("billAction")
      ),
    [tColumns, statusLabel, t]
  )
  const receiptFilters: DataTableFilter[] = [
    {
      columnId: "status",
      label: tFilters("status"),
      options: [
        { label: statusLabel("billed"), value: "billed" },
        { label: statusLabel("accrued"), value: "accrued" },
        { label: statusLabel("received"), value: "received" },
      ],
    },
  ]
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
      searchPlaceholder={t("searchPlaceholder")}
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

function buildRentalColumns(col: (key: string) => string) {
  return rentalHelper.columns([
    rentalHelper.accessor("number", {
      header: col("number"),
      cell: (info) => (
        <Link
          href={`/purchasing/rentals/${info.row.original.id}`}
          className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
        >
          {info.getValue()}
        </Link>
      ),
    }),
    rentalHelper.accessor("vendorName", { header: col("vendor") }),
    rentalHelper.accessor("eventId", { header: col("event") }),
    rentalHelper.accessor("startDate", {
      header: col("period"),
      cell: (info) =>
        `${formatDate(info.getValue())} – ${formatDate(info.row.original.endDate)}`,
    }),
    rentalHelper.accessor("total", {
      header: col("total"),
      cell: (info) => formatIDR(info.getValue()),
      meta: { cellClassName: "text-right tabular-nums" },
    }),
    rentalHelper.accessor("deposit", {
      header: col("deposit"),
      cell: (info) => formatIDR(info.getValue()),
      meta: { cellClassName: "text-right tabular-nums" },
    }),
    rentalHelper.accessor("depositStatus", {
      header: col("depositStatus"),
      cell: (info) => <StatusBadge status={String(info.getValue())} />,
    }),
    rentalHelper.accessor("status", {
      header: col("status"),
      cell: (info) => <StatusBadge status={String(info.getValue())} />,
    }),
  ])
}

export function RentalsTable() {
  const rentalOrders = useRentalOrders()
  const vendors = useVendors()
  const t = useTranslations("purchasing.list.rentals")
  const tColumns = useTranslations("purchasing.list.rentals.columns")
  const tFilters = useTranslations("purchasing.list.rentals.filters")
  const statusLabel = useStatusLabel()
  const rentalColumns = React.useMemo(
    () => buildRentalColumns((key) => tColumns(key)),
    [tColumns]
  )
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
        label: tFilters("status"),
        options: Array.from(new Set(rentalOrders.map((order) => order.status))).map(
          (value) => ({ label: statusLabel(value), value })
        ),
      },
    ],
    [rentalOrders, tFilters, statusLabel]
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

type VendorRow = Vendor & {
  poCount: number
  rentalCount: number
}

const vendorHelper = createColumnHelper<DataTableFeatures, VendorRow>()

function buildVendorColumns(col: (key: string) => string) {
  return vendorHelper.columns([
    vendorHelper.accessor("code", {
      header: col("code"),
      cell: (info) => (
        <Link
          href={`/purchasing/vendors/${info.row.original.id}`}
          className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
        >
          {info.getValue()}
        </Link>
      ),
    }),
    vendorHelper.accessor("name", { header: col("name") }),
    vendorHelper.accessor("category", {
      header: col("category"),
      cell: (info) => <StatusBadge status={String(info.getValue())} />,
    }),
    vendorHelper.accessor("contactName", { header: col("contactName") }),
    vendorHelper.accessor("phone", { header: col("phone") }),
    vendorHelper.accessor("poCount", {
      header: col("poCount"),
      meta: { cellClassName: "text-right tabular-nums" },
    }),
    vendorHelper.accessor("rentalCount", {
      header: col("rentalCount"),
      meta: { cellClassName: "text-right tabular-nums" },
    }),
  ])
}

export function VendorsTable() {
  const vendors = useVendors()
  const purchaseOrders = usePurchaseOrders()
  const rentalOrders = useRentalOrders()
  const t = useTranslations("purchasing.list.vendors")
  const tColumns = useTranslations("purchasing.list.vendors.columns")
  const tFilters = useTranslations("purchasing.list.vendors.filters")
  const vendorCategoryLabel = useVendorCategoryLabel()
  const vendorColumns = React.useMemo(
    () => buildVendorColumns((key) => tColumns(key)),
    [tColumns]
  )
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
        label: tFilters("category"),
        options: Array.from(new Set(vendors.map((vendor) => vendor.category))).map(
          (value) => ({ label: vendorCategoryLabel(value), value })
        ),
      },
    ],
    [vendors, tFilters, vendorCategoryLabel]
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

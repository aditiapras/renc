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
import { assets } from "@/lib/dummy-data/assets"
import { getLocationById } from "@/lib/dummy-data/master"
import type { AssetRecord } from "@/lib/dummy-data/types"
import { formatIDR } from "@/lib/format"
import { getBadgeVariant } from "@/components/common/badge-variants"
import { formatLabel } from "@/lib/format"
import { StatusBadge } from "@/components/common/status-badge"

type AssetRow = AssetRecord & { locationName: string }

const assetRows: AssetRow[] = assets.map((asset) => ({
  ...asset,
  locationName: getLocationById(asset.locationId)?.name ?? asset.locationId,
}))

const assetHelper = createColumnHelper<DataTableFeatures, AssetRow>()

const assetColumns = assetHelper.columns([
  assetHelper.accessor("code", {
    header: "Kode",
    cell: (info) => (
      <Link
        href={`/assets/${info.row.original.id}`}
        className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
      >
        {info.getValue()}
      </Link>
    ),
  }),
  assetHelper.accessor("name", { header: "Nama Aset" }),
  assetHelper.accessor("class", {
    header: "Kelas",
    cell: (info) => (
      <Badge variant="secondary-indigo">
        {info.getValue() === "fixed_asset" ? "Aset Tetap" : "Operasional"}
      </Badge>
    ),
  }),
  assetHelper.accessor("tracking", {
    header: "Pelacakan",
    cell: (info) => (
      <Badge variant="secondary-indigo">
        {info.getValue() === "unit" ? "Unit Serial" : "Kelompok/Lot"}
      </Badge>
    ),
  }),
  assetHelper.accessor("category", { header: "Kategori" }),
  assetHelper.accessor("locationName", { header: "Lokasi" }),
  assetHelper.accessor("condition", {
    header: "Kondisi",
    cell: (info) => <StatusBadge status={String(info.getValue())} />,
  }),
  assetHelper.accessor("quantity", {
    header: "Qty",
    cell: (info) => `${info.getValue()} ${info.row.original.unit}`,
    meta: { cellClassName: "text-right tabular-nums" },
  }),
  assetHelper.accessor("acquisitionCost", {
    header: "Perolehan",
    cell: (info) => formatIDR(info.getValue()),
    meta: { cellClassName: "text-right tabular-nums" },
  }),
  assetHelper.accessor("bookValue", {
    header: "Nilai Buku",
    cell: (info) => formatIDR(info.getValue()),
    meta: { cellClassName: "text-right tabular-nums" },
  }),
])

const assetFilters: DataTableFilter[] = [
  {
    columnId: "class",
    label: "Kelas",
    options: [
      { label: "Aset Tetap", value: "fixed_asset" },
      { label: "Operasional", value: "operational" },
    ],
  },
  {
    columnId: "tracking",
    label: "Pelacakan",
    options: [
      { label: "Unit Serial", value: "unit" },
      { label: "Kelompok/Lot", value: "lot" },
    ],
  },
  {
    columnId: "condition",
    label: "Kondisi",
    options: Array.from(new Set(assets.map((asset) => asset.condition))).map(
      (value) => ({ label: value, value })
    ),
  },
]

export function AssetsTable() {
  return (
    <DataTable
      data={assetRows}
      columns={
        assetColumns as Array<ColumnDef<DataTableFeatures, AssetRow, unknown>>
      }
      getRowId={(row) => row.id}
      enableGlobalSearch
      searchPlaceholder="Cari aset, kode, kategori..."
      enableFilter
      filters={assetFilters}
      enablePagination
      pageSize={10}
      classNames={{
        table: "rounded-lg border",
        headerRow: "bg-muted/30",
      }}
    />
  )
}

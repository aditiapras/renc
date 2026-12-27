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
import * as React from "react"
import type { AssetRecord } from "@/lib/dummy-data/types"
import { formatIDR } from "@/lib/format"
import { getBadgeVariant } from "@/components/common/badge-variants"
import { formatLabel } from "@/lib/format"
import { StatusBadge } from "@/components/common/status-badge"
import { useCollection } from "@/lib/store"

type AssetRow = AssetRecord & { locationName: string }

const assetHelper = createColumnHelper<DataTableFeatures, AssetRow>()

const assetColumns = assetHelper.columns([
  assetHelper.accessor("code", {
    header: "Code",
    cell: (info) => (
      <Link
        href={`/assets/${info.row.original.id}`}
        className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
      >
        {info.getValue()}
      </Link>
    ),
  }),
  assetHelper.accessor("name", { header: "Asset Name" }),
  assetHelper.accessor("class", {
    header: "Class",
    cell: (info) => (
      <Badge variant="secondary-indigo">
        {info.getValue() === "fixed_asset" ? "Fixed Asset" : "Operational"}
      </Badge>
    ),
  }),
  assetHelper.accessor("tracking", {
    header: "Tracking",
    cell: (info) => (
      <Badge variant="secondary-indigo">
        {info.getValue() === "unit" ? "Serial Unit" : "Group/Lot"}
      </Badge>
    ),
  }),
  assetHelper.accessor("category", { header: "Category" }),
  assetHelper.accessor("locationName", { header: "Location" }),
  assetHelper.accessor("condition", {
    header: "Condition",
    cell: (info) => <StatusBadge status={String(info.getValue())} />,
  }),
  assetHelper.accessor("quantity", {
    header: "Qty",
    cell: (info) => `${info.getValue()} ${info.row.original.unit}`,
    meta: { cellClassName: "text-right tabular-nums" },
  }),
  assetHelper.accessor("acquisitionCost", {
    header: "Acquisition",
    cell: (info) => formatIDR(info.getValue()),
    meta: { cellClassName: "text-right tabular-nums" },
  }),
  assetHelper.accessor("bookValue", {
    header: "Book Value",
    cell: (info) => formatIDR(info.getValue()),
    meta: { cellClassName: "text-right tabular-nums" },
  }),
])

const staticAssetFilters: DataTableFilter[] = [
  {
    columnId: "class",
    label: "Class",
    options: [
      { label: "Fixed Asset", value: "fixed_asset" },
      { label: "Operational", value: "operational" },
    ],
  },
  {
    columnId: "tracking",
    label: "Tracking",
    options: [
      { label: "Serial Unit", value: "unit" },
      { label: "Group/Lot", value: "lot" },
    ],
  },
]

export function AssetsTable() {
  const assets = useCollection("assets")
  const locations = useCollection("locations")
  const rows = React.useMemo<AssetRow[]>(
    () =>
      assets.map((asset) => ({
        ...asset,
        locationName: locations.find((location) => location.id === asset.locationId)?.name ?? asset.locationId,
      })),
    [assets, locations]
  )
  const filters = React.useMemo<DataTableFilter[]>(
    () => [
      ...staticAssetFilters,
      {
        columnId: "condition",
        label: "Condition",
        options: Array.from(new Set(assets.map((asset) => asset.condition))).map(
          (value) => ({ label: value, value })
        ),
      },
    ],
    [assets]
  )
  return (
    <DataTable
      queryKey="assets"
      data={rows}
      columns={
        assetColumns as Array<ColumnDef<DataTableFeatures, AssetRow, unknown>>
      }
      getRowId={(row) => row.id}
      enableGlobalSearch
      searchPlaceholder="Search assets, codes, categories..."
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

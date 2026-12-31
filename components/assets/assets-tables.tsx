"use client"

import Link from "next/link"
import {
  createColumnHelper,
  type ColumnDef,
} from "@tanstack/react-table"
import { useTranslations } from "next-intl"

import {
  DataTable,
  type DataTableFeatures,
  type DataTableFilter,
} from "@/components/common/data-table"
import { Badge } from "@/components/ui/badge"
import * as React from "react"
import type { AssetRecord } from "@/lib/dummy-data/types"
import { formatIDR } from "@/lib/format"
import { StatusBadge } from "@/components/common/status-badge"
import { useAssets, useLocations } from "@/lib/convex-data"
import {
  useAssetClassLabel,
  useAssetTrackingLabel,
  useStatusLabel,
} from "@/lib/i18n-labels"

type AssetRow = AssetRecord & { locationName: string }

const assetHelper = createColumnHelper<DataTableFeatures, AssetRow>()

function buildAssetColumns(
  col: (key: string) => string,
  assetClassLabel: (value: string) => string,
  assetTrackingLabel: (value: string) => string
) {
  return assetHelper.columns([
    assetHelper.accessor("code", {
      header: col("code"),
      cell: (info) => (
        <Link
          href={`/assets/${info.row.original.id}`}
          className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
        >
          {info.getValue()}
        </Link>
      ),
    }),
    assetHelper.accessor("name", { header: col("name") }),
    assetHelper.accessor("class", {
      header: col("class"),
      cell: (info) => (
        <Badge variant="secondary-indigo">
          {assetClassLabel(String(info.getValue()))}
        </Badge>
      ),
    }),
    assetHelper.accessor("tracking", {
      header: col("tracking"),
      cell: (info) => (
        <Badge variant="secondary-indigo">
          {assetTrackingLabel(String(info.getValue()))}
        </Badge>
      ),
    }),
    assetHelper.accessor("category", { header: col("category") }),
    assetHelper.accessor("locationName", { header: col("location") }),
    assetHelper.accessor("condition", {
      header: col("condition"),
      cell: (info) => <StatusBadge status={String(info.getValue())} />,
    }),
    assetHelper.accessor("quantity", {
      header: col("qty"),
      cell: (info) => `${info.getValue()} ${info.row.original.unit}`,
      meta: { cellClassName: "text-right tabular-nums" },
    }),
    assetHelper.accessor("acquisitionCost", {
      header: col("acquisition"),
      cell: (info) => formatIDR(info.getValue()),
      meta: { cellClassName: "text-right tabular-nums" },
    }),
    assetHelper.accessor("bookValue", {
      header: col("bookValue"),
      cell: (info) => formatIDR(info.getValue()),
      meta: { cellClassName: "text-right tabular-nums" },
    }),
  ])
}

export function AssetsTable() {
  const assets = useAssets()
  const locations = useLocations()
  const t = useTranslations("assets.list")
  const tColumns = useTranslations("assets.list.columns")
  const tFilters = useTranslations("assets.list.filters")
  const assetClassLabel = useAssetClassLabel()
  const assetTrackingLabel = useAssetTrackingLabel()
  const statusLabel = useStatusLabel()
  const assetColumns = React.useMemo(
    () => buildAssetColumns((key) => tColumns(key), assetClassLabel, assetTrackingLabel),
    [tColumns, assetClassLabel, assetTrackingLabel]
  )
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
      {
        columnId: "class",
        label: tFilters("class"),
        options: ["fixed_asset", "operational"].map((value) => ({
          label: assetClassLabel(value),
          value,
        })),
      },
      {
        columnId: "tracking",
        label: tFilters("tracking"),
        options: ["unit", "lot"].map((value) => ({
          label: assetTrackingLabel(value),
          value,
        })),
      },
      {
        columnId: "condition",
        label: tFilters("condition"),
        options: Array.from(new Set(assets.map((asset) => asset.condition))).map(
          (value) => ({ label: statusLabel(value), value })
        ),
      },
    ],
    [assets, tFilters, assetClassLabel, assetTrackingLabel, statusLabel]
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

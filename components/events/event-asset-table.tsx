"use client"

import { useTranslations } from "next-intl"
import {
  CalendarCheck,
  CalendarDays,
  CircleDot,
  Coins,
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
import { Button } from "@/components/ui/button"
import { SchemaFormDialog } from "@/components/forms/schema-form"
import { formatIDR } from "@/lib/format"
import { todayLocal } from "@/lib/period"
import { useAssets } from "@/lib/convex-data"
import { useStatusLabel } from "@/lib/i18n-labels"

type AssetTableProps = {
  rows: AssetUsage[]
  eventDate?: string
  setupDate?: string
  teardownDate?: string
  onRowsChange?: (rows: AssetUsage[]) => void
}

function usageColumns(
  assetOptions: { label: string; value: string }[],
  conditionOptions: { label: string; value: string }[],
  statusOptions: { value: string; label: string; variant?: "secondary-rose" }[],
  t: (key: string) => string
): EditableTableColumn<AssetUsage>[] {
  return [
    {
      id: "asset",
      header: t("asset"),
      icon: Type,
      width: "w-64",
      cell: (row, update) => (
        <EditableSelectCell
          value={row.assetId}
          onValueChange={(value) => update({ assetId: value })}
          options={assetOptions}
          placeholder={t("assetPlaceholder")}
        />
      ),
    },
    {
      id: "qty",
      header: t("qty"),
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
      id: "allocatedCost",
      header: t("cost"),
      icon: Coins,
      width: "w-40",
      align: "right",
      cell: (row) => (
        <div className="flex h-7 items-center justify-end px-2 text-sm tabular-nums">
          {formatIDR(row.allocatedCost ?? 0)}
        </div>
      ),
    },
    {
      id: "status",
      header: t("status"),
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
      id: "startDate",
      header: t("plannedStart"),
      icon: CalendarDays,
      width: "w-40",
      cell: (row, update) => (
        <EditableDateCell
          value={row.startDate ?? ""}
          onChange={(value) => update({ startDate: value || undefined })}
        />
      ),
    },
    {
      id: "endDate",
      header: t("plannedEnd"),
      icon: CalendarDays,
      width: "w-40",
      cell: (row, update) => (
        <EditableDateCell
          value={row.endDate ?? ""}
          onChange={(value) => update({ endDate: value || undefined })}
        />
      ),
    },
    {
      id: "outDate",
      header: t("outActual"),
      icon: CalendarDays,
      width: "w-44",
      cell: (row, update) => (
        <EditableDateCell
          value={row.outDate ?? ""}
          onChange={(value) =>
            update({
              outDate: value || undefined,
              // Tanggal keluar aktual tanpa tanggal kembali: aset sedang keluar.
              status: value
                ? row.status === "returned"
                  ? "returned"
                  : "out"
                : row.status,
            })
          }
        />
      ),
    },
    {
      id: "returnDate",
      header: t("returnActual"),
      icon: CalendarCheck,
      width: "w-44",
      cell: (row, update) => (
        <EditableDateCell
          value={row.returnDate ?? ""}
          onChange={(value) =>
            update({
              returnDate: value || undefined,
              // BETA-013: isi tanggal kembali aktual -> status otomatis returned.
              status: value ? "returned" : row.status === "returned" ? "out" : row.status,
            })
          }
        />
      ),
    },
    {
      id: "conditionOnReturn",
      header: t("condition"),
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
          placeholder={t("conditionPlaceholder")}
        />
      ),
    },
  ]
}

export function EventAssetTable({
  rows,
  eventDate,
  setupDate,
  teardownDate,
  onRowsChange,
}: AssetTableProps) {
  const assets = useAssets()
  const t = useTranslations("events.items.asset")
  const statusLabel = useStatusLabel()
  const conditionOptions = [
    { label: t("conditionGood"), value: "good" },
    { label: t("conditionDamaged"), value: "damaged" },
    { label: t("conditionLost"), value: "lost" },
  ]
  const statusOptions = [
    { value: "reserved", label: statusLabel("reserved") },
    { value: "out", label: statusLabel("out") },
    { value: "returned", label: statusLabel("returned") },
    { value: "conflict", label: statusLabel("conflict"), variant: "secondary-rose" as const },
  ]
  const assetOptions = assets.map((asset) => ({
    label: `${asset.code} — ${asset.name}`,
    value: asset.id,
  }))
  // BETA-004: tanggal rencana default mengikuti tanggal event, bukan hari ini.
  const fallbackStart = eventDate || todayLocal()
  const fallbackEnd = eventDate || todayLocal()
  const planStart = setupDate || fallbackStart
  const planEnd = teardownDate || fallbackEnd

  // BETA-036: tanggal & kondisi diisi lewat dialog, bukan otomatis hari ini.
  const markAllReturned = (returnDate: string, condition?: string) => {
    if (!onRowsChange) return
    onRowsChange(
      rows.map((row) =>
        row.status === "returned"
          ? row
          : {
              ...row,
              returnDate: row.returnDate ?? returnDate,
              status: "returned" as const,
              ...(condition
                ? {
                    conditionOnReturn: condition as AssetUsage["conditionOnReturn"],
                  }
                : {}),
            }
      )
    )
  }

  const totalAllocatedCost = rows.reduce(
    (total, row) => total + (row.allocatedCost ?? 0),
    0
  )

  return (
    <EditableTable
      rows={rows}
      getRowId={(row) => row.id}
      columns={usageColumns(assetOptions, conditionOptions, statusOptions, (key) => t(key))}
      onRowsChange={onRowsChange}
      title={t("title")}
      action={
        <div className="flex flex-wrap items-center gap-3">
          {rows.length > 0 && (
            <span className="text-sm text-muted-foreground">
              {t("totalCost", {
                amount: formatIDR(totalAllocatedCost),
                count: rows.length,
              })}
            </span>
          )}
          <SchemaFormDialog
            trigger={
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={
                  !onRowsChange ||
                  rows.length === 0 ||
                  rows.every((row) => row.status === "returned")
                }
              >
                {t("markAllReturned")}
              </Button>
            }
            title={t("markAllTitle")}
            description={t("markAllDescription")}
            fields={[
              {
                name: "returnDate",
                label: t("returnDate"),
                type: "date",
                required: true,
                defaultValue: teardownDate || eventDate || todayLocal(),
              },
              {
                name: "condition",
                label: t("conditionOptional"),
                type: "select",
                options: conditionOptions,
                placeholder: t("conditionKeepPerRow"),
              },
            ]}
            submitLabel={t("markAllSubmit")}
            onSubmit={(values) =>
              markAllReturned(values.returnDate || todayLocal(), values.condition || undefined)
            }
          />
        </div>
      }
      minWidth="1400px"
      addLabel={t("add")}
      emptyMessage={t("empty")}
      deleteLabel={(row) =>
        assets.find((asset) => asset.id === row.assetId)?.name ?? t("deleteFallback")
      }
      createRow={() => ({
        id: `use${Date.now()}`,
        assetId: assets[0]?.id ?? "",
        eventId: "",
        startDate: planStart,
        endDate: planEnd,
        status: "reserved" as const,
        qty: 1,
      })}
    />
  )
}

"use client"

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
import { useCollection } from "@/lib/store"

type AssetTableProps = {
  rows: AssetUsage[]
  eventDate?: string
  setupDate?: string
  teardownDate?: string
  onRowsChange?: (rows: AssetUsage[]) => void
}

const conditionOptions = [
  { label: "Good", value: "good" },
  { label: "Damaged", value: "damaged" },
  { label: "Lost", value: "lost" },
]

const statusOptions = [
  { value: "reserved", label: "Reserved" },
  { value: "out", label: "Out" },
  { value: "returned", label: "Returned" },
  { value: "conflict", label: "Conflict", variant: "secondary-rose" as const },
]

function usageColumns(
  assetOptions: { label: string; value: string }[]
): EditableTableColumn<AssetUsage>[] {
  return [
    {
      id: "asset",
      header: "Asset",
      icon: Type,
      width: "w-64",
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
      id: "allocatedCost",
      header: "Biaya (HPP)",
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
      header: "Status",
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
      header: "Rencana mulai",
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
      header: "Rencana selesai",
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
      header: "Keluar (aktual)",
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
      header: "Kembali (aktual)",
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
      header: "Kondisi",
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
          placeholder="Not inspected"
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
  const assets = useCollection("assets")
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
      columns={usageColumns(assetOptions)}
      onRowsChange={onRowsChange}
      title="Asset Reservation & Usage"
      action={
        <div className="flex flex-wrap items-center gap-3">
          {rows.length > 0 && (
            <span className="text-sm text-muted-foreground">
              Total HPP aset:{" "}
              <span className="font-medium text-foreground tabular-nums">
                {formatIDR(totalAllocatedCost)}
              </span>{" "}
              ({rows.length} baris)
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
                Tandai semua kembali
              </Button>
            }
            title="Tandai semua aset kembali"
            description="Isi tanggal kembali aktual dan kondisi untuk semua baris yang belum kembali."
            fields={[
              {
                name: "returnDate",
                label: "Tanggal Kembali",
                type: "date",
                required: true,
                defaultValue: teardownDate || eventDate || todayLocal(),
              },
              {
                name: "condition",
                label: "Kondisi (opsional)",
                type: "select",
                options: conditionOptions,
                placeholder: "Biarkan kondisi per baris",
              },
            ]}
            submitLabel="Tandai kembali"
            onSubmit={(values) =>
              markAllReturned(values.returnDate || todayLocal(), values.condition || undefined)
            }
          />
        </div>
      }
      minWidth="1400px"
      addLabel="Add Asset"
      emptyMessage="No asset reservations or usage for this event yet."
      deleteLabel={(row) =>
        assets.find((asset) => asset.id === row.assetId)?.name ?? "aset"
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

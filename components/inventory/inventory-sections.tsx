import Link from "next/link"
import {
  ArrowLeft,
  Boxes,
  CalendarCheck,
  Link2,
  Package,
  Pencil,
  Tag,
  TriangleAlert,
} from "lucide-react"

import { ItemFormSheet, OpnameApprovalDialog } from "@/components/forms/forms"
import { HeaderMeta } from "@/components/common/header-meta"
import { SimpleTable } from "@/components/common/simple-table"
import { StatCard } from "@/components/common/stat-card"
import { StatusBadge } from "@/components/common/status-badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { assetReservations, assetUsages, assets } from "@/lib/dummy-data/assets"
import { events } from "@/lib/dummy-data/events"
import {
  consumableItems,
  inventoryMovements,
  stockOpnames,
} from "@/lib/dummy-data/inventory"
import { getLocationById } from "@/lib/dummy-data/master"
import { getInventorySummary } from "@/lib/dummy-data/reports"
import type { ConsumableItem } from "@/lib/dummy-data/types"
import { formatLabel, formatDate, formatIDR, formatQty } from "@/lib/format"

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <p className="text-sm font-medium">{children}</p>
}

export function InventoryOverviewSection() {
  const summary = getInventorySummary()
  const recentMovements = [...inventoryMovements]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6)

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Nilai Persediaan"
          value={formatIDR(summary.totalValue)}
          description={`${summary.totalSku} SKU terdaftar`}
          icon={Package}
        />
        <StatCard
          title="Stok di Bawah Minimum"
          value={summary.lowStockCount}
          description="SKU perlu restock"
          icon={TriangleAlert}
        />
        <StatCard
          title="Total Mutasi"
          value={summary.movementCount}
          description="Seluruh riwayat mutasi"
          icon={Boxes}
        />
        <StatCard
          title="Stok Opname Terakhir"
          value={summary.latestOpname ? formatDate(summary.latestOpname.date) : "—"}
          description={summary.latestOpname?.status ?? "Belum ada sesi"}
          icon={CalendarCheck}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Link
          href="/inventory?tabs=items"
          className={buttonVariants({ variant: "outline" })}
        >
          Daftar Barang (SKU)
        </Link>
        <Link
          href="/inventory?tabs=movements"
          className={buttonVariants({ variant: "outline" })}
        >
          Mutasi Stok
        </Link>
        <Link
          href="/inventory?tabs=warehouse"
          className={buttonVariants({ variant: "outline" })}
        >
          Gudang / Lapangan
        </Link>
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>SKU di Bawah Minimum</SectionTitle>
        <SimpleTable
          rows={summary.lowStockItems}
          getRowKey={(row) => row.item.id}
          emptyMessage="Semua stok di atas batas minimum."
          columns={[
            {
              key: "sku",
              header: "SKU",
              cell: (row) => row.item.sku,
            },
            { key: "name", header: "Barang", cell: (row) => row.item.name },
            {
              key: "qty",
              header: "Stok",
              cell: (row) => formatQty(row.qtyScaled, row.item.baseUnit),
              className: "text-right tabular-nums",
            },
            {
              key: "min",
              header: "Minimum",
              cell: (row) =>
                formatQty(row.item.minStockScaled, row.item.baseUnit),
              className: "text-right tabular-nums",
            },
            {
              key: "value",
              header: "Nilai",
              cell: (row) => formatIDR(row.value),
              className: "text-right tabular-nums",
            },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Aktivitas Mutasi Terbaru</SectionTitle>
        <SimpleTable
          rows={recentMovements}
          getRowKey={(row) => row.id}
          columns={[
            { key: "date", header: "Tanggal", cell: (row) => formatDate(row.date) },
            { key: "sku", header: "SKU", cell: (row) => row.sku },
            {
              key: "type",
              header: "Tipe",
              cell: (row) => <Badge variant="secondary-indigo">{formatLabel(row.type)}</Badge>,
            },
            {
              key: "location",
              header: "Lokasi",
              cell: (row) => getLocationById(row.locationId)?.name ?? row.locationId,
            },
            {
              key: "qty",
              header: "Qty",
              cell: (row) => formatQty(row.qtyScaled, "unit"),
              className: "text-right tabular-nums",
            },
            {
              key: "value",
              header: "Nilai",
              cell: (row) => formatIDR(row.value),
              className: "text-right tabular-nums",
            },
          ]}
        />
      </div>
    </div>
  )
}

export function InventoryOpnameSection() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <OpnameApprovalDialog />
      </div>
      {stockOpnames.map((opname) => (
        <div key={opname.id} className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <SectionTitle>
              {opname.id.toUpperCase()} ·{" "}
              {getLocationById(opname.locationId)?.name ?? opname.locationId}
            </SectionTitle>
            <span className="text-xs text-muted-foreground">
              {formatDate(opname.date)}
            </span>
            <StatusBadge status={opname.status} />
          </div>
          <SimpleTable
            rows={opname.lines}
            getRowKey={(row) => row.skuId}
            columns={[
              { key: "sku", header: "SKU", cell: (row) => row.sku },
              {
                key: "system",
                header: "Sistem",
                cell: (row) => formatQty(row.systemQtyScaled, "unit"),
                className: "text-right tabular-nums",
              },
              {
                key: "physical",
                header: "Fisik",
                cell: (row) => formatQty(row.physicalQtyScaled, "unit"),
                className: "text-right tabular-nums",
              },
              {
                key: "diff",
                header: "Selisih",
                cell: (row) => formatQty(row.differenceScaled, "unit"),
                className: "text-right tabular-nums",
              },
              { key: "reason", header: "Alasan", cell: (row) => row.reason ?? "—" },
            ]}
          />
        </div>
      ))}
      <Alert>
        <AlertTitle>Koreksi stok opname</AlertTitle>
        <AlertDescription>
          Selisih yang disetujui Pemilik/Finance menghasilkan mutasi koreksi dan
          jejak audit, bukan mengubah saldo langsung.
        </AlertDescription>
      </Alert>
    </div>
  )
}

export function InventoryWarehouseSection() {
  const activeEvents = events.filter((event) =>
    ["Preparation", "In Progress"].includes(event.operationalStatus)
  )
  const assetsOut = assetUsages.filter((usage) => !usage.returnDate)

  return (
    <div className="flex flex-col gap-4">
      <Alert>
        <AlertTitle>Layar Gudang / Lapangan</AlertTitle>
        <AlertDescription>
          Tampilan mobile-first untuk tim gudang: fokus kode/nama barang dan
          jumlah, tanpa angka kas, laba, atau rekening.
        </AlertDescription>
      </Alert>

      <div className="flex flex-col gap-2">
        <SectionTitle>Event Aktif & Persiapan</SectionTitle>
        <div className="flex flex-col gap-3">
          {activeEvents.map((event) => (
            <div key={event.id} className="rounded-xl border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-poppins text-lg font-medium">
                    {event.code} — {event.customerName}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {event.venue} · {formatDate(event.eventDate)}
                  </p>
                </div>
                <StatusBadge
                  dimension="operational"
                  status={event.operationalStatus}
                />
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {event.requirements.map((requirement) => (
                  <div
                    key={requirement.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-muted/50 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium">
                        {requirement.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Rencana {requirement.plannedQty} {requirement.unit}
                      </p>
                    </div>
                    <span className="font-poppins text-lg font-medium tabular-nums">
                      {requirement.actualQty}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Barang Aset Sedang Keluar</SectionTitle>
        <div className="flex flex-col gap-2">
          {assetsOut.map((usage) => {
            const asset = assets.find((item) => item.id === usage.assetId)
            return (
              <div
                key={usage.id}
                className="flex items-center justify-between gap-3 rounded-xl border px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium">
                    {asset?.code ?? usage.assetId} — {asset?.name ?? "Aset"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {usage.eventId} · keluar {formatDate(usage.outDate)}
                  </p>
                </div>
                <span className="font-poppins text-lg font-medium tabular-nums">
                  {usage.qty} {asset?.unit ?? "unit"}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Reservasi Aset Aktif</SectionTitle>
        <SimpleTable
          rows={assetReservations.filter((reservation) =>
            ["reserved", "out", "conflict"].includes(reservation.status)
          )}
          getRowKey={(row) => row.id}
          columns={[
            {
              key: "asset",
              header: "Aset",
              cell: (row) =>
                assets.find((asset) => asset.id === row.assetId)?.name ??
                row.assetId,
            },
            { key: "event", header: "Event", cell: (row) => row.eventId },
            {
              key: "qty",
              header: "Qty",
              cell: (row) => row.qty,
              className: "text-right tabular-nums",
            },
            {
              key: "status",
              header: "Status",
              cell: (row) => (
                <StatusBadge status={row.conflict ? "conflict" : row.status} />
              ),
            },
          ]}
        />
      </div>
    </div>
  )
}

export function InventoryItemDetail({ item }: { item: ConsumableItem }) {
  const movements = inventoryMovements.filter(
    (movement) => movement.skuId === item.id
  )
  const totalQtyScaled = item.locations.reduce(
    (total, location) => total + location.qtyScaled,
    0
  )
  const totalValue = (totalQtyScaled / 1000) * item.averageCost

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-4">
          <h1 className="font-poppins text-2xl">
            {item.sku} — {item.name}
          </h1>
          <HeaderMeta
            rows={[
              {
                key: "info",
                icon: Package,
                children: (
                  <>
                    Minimum stok{" "}
                    <span className="font-medium text-foreground">
                      {formatQty(item.minStockScaled, item.baseUnit)}
                    </span>{" "}
                    · Rata-rata{" "}
                    <span className="font-medium text-foreground">
                      {formatIDR(item.averageCost)}
                    </span>
                  </>
                ),
              },
              {
                key: "labels",
                icon: Tag,
                label: "Stock Status",
                children: (
                  <StatusBadge
                    status={
                      totalQtyScaled < item.minStockScaled ? "low" : "ok"
                    }
                  />
                ),
              },
            ]}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ItemFormSheet
            trigger={
              <Button variant="outline">
                <Pencil />
                Edit SKU
              </Button>
            }
            initialValues={{
              sku: item.sku,
              name: item.name,
              category: item.category,
              baseUnit: item.baseUnit,
              packageConversion: item.packageConversion ?? "",
              minStock: String(item.minStockScaled / 1000),
              averageCost: String(item.averageCost),
            }}
          />
          <Link
            href="/inventory?tabs=items"
            className={buttonVariants({ variant: "outline" })}
          >
            <ArrowLeft />
            Kembali
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Stok Total"
          value={formatQty(totalQtyScaled, item.baseUnit)}
          description={`Minimum ${formatQty(item.minStockScaled, item.baseUnit)}`}
          icon={Package}
        />
        <StatCard
          title="Harga Rata-rata Bergerak"
          value={formatIDR(item.averageCost)}
          description="Per satuan dasar"
          icon={Boxes}
        />
        <StatCard
          title="Nilai Persediaan"
          value={formatIDR(totalValue)}
          description="Stok × rata-rata"
          icon={Package}
        />
        <StatCard
          title="Status Stok"
          value={totalQtyScaled < item.minStockScaled ? "Low" : "OK"}
          description={
            totalQtyScaled < item.minStockScaled
              ? "Di bawah batas minimum"
              : "Di atas batas minimum"
          }
          icon={TriangleAlert}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Saldo per Lokasi</SectionTitle>
        <SimpleTable
          rows={item.locations}
          getRowKey={(row) => row.locationId}
          columns={[
            {
              key: "location",
              header: "Lokasi",
              cell: (row) => getLocationById(row.locationId)?.name ?? row.locationId,
            },
            {
              key: "qty",
              header: "Qty",
              cell: (row) => formatQty(row.qtyScaled, item.baseUnit),
              className: "text-right tabular-nums",
            },
            {
              key: "value",
              header: "Nilai",
              cell: (row) =>
                formatIDR((row.qtyScaled / 1000) * item.averageCost),
              className: "text-right tabular-nums",
            },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Kartu Riwayat Mutasi</SectionTitle>
        <SimpleTable
          rows={movements}
          getRowKey={(row) => row.id}
          emptyMessage="Belum ada mutasi untuk SKU ini."
          columns={[
            { key: "date", header: "Tanggal", cell: (row) => formatDate(row.date) },
            {
              key: "type",
              header: "Tipe",
              cell: (row) => <Badge variant="secondary-indigo">{formatLabel(row.type)}</Badge>,
            },
            {
              key: "location",
              header: "Lokasi",
              cell: (row) => getLocationById(row.locationId)?.name ?? row.locationId,
            },
            {
              key: "qty",
              header: "Qty",
              cell: (row) => formatQty(row.qtyScaled, item.baseUnit),
              className: "text-right tabular-nums",
            },
            {
              key: "unitCost",
              header: "Harga Satuan",
              cell: (row) => formatIDR(row.unitCost),
              className: "text-right tabular-nums",
            },
            {
              key: "value",
              header: "Nilai",
              cell: (row) => formatIDR(row.value),
              className: "text-right tabular-nums",
            },
            { key: "event", header: "Event", cell: (row) => row.eventId ?? "—" },
            { key: "ref", header: "Referensi", cell: (row) => row.reference },
          ]}
        />
      </div>
    </div>
  )
}

import Link from "next/link"
import {
  ArrowLeft,
  Boxes,
  CalendarCheck,
  Info,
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
import { Progress } from "@/components/ui/progress"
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

function InventorySummaryStats({
  summary,
}: {
  summary: ReturnType<typeof getInventorySummary>
}) {
  const healthySku = summary.totalSku - summary.lowStockCount
  const healthyPercent = summary.totalSku
    ? Math.round((healthySku / summary.totalSku) * 100)
    : 0
  const lowPercent = summary.totalSku
    ? Math.round((summary.lowStockCount / summary.totalSku) * 100)
    : 0

  const incomingTypes = new Set([
    "purchase_in",
    "transfer_in",
    "return_event",
    "opening",
  ])
  const incomingCount = inventoryMovements.filter((movement) =>
    incomingTypes.has(movement.type)
  ).length
  const outgoingCount = summary.movementCount - incomingCount
  const incomingPercent = summary.movementCount
    ? Math.round((incomingCount / summary.movementCount) * 100)
    : 0
  const outgoingPercent = 100 - incomingPercent

  const opname = summary.latestOpname
  const opnameLines = opname?.lines ?? []
  const accurateLines = opnameLines.filter(
    (line) => line.differenceScaled === 0
  ).length
  const opnameAccuracy = opnameLines.length
    ? Math.round((accurateLines / opnameLines.length) * 100)
    : 0
  const opnameDiff = opnameLines.length - accurateLines

  return (
    <div className="grid gap-4 border-b pb-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">Inventory Value</p>
          <Badge variant="outline-slate">{summary.totalSku} SKU</Badge>
        </div>
        <p className="text-2xl font-semibold tracking-tight tabular-nums">
          {formatIDR(summary.totalValue)}
        </p>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">Healthy stock</span>
            <span className="tabular-nums">
              {healthySku}/{summary.totalSku} SKU
            </span>
          </div>
          <Progress
            value={healthyPercent}
            className="[&_[data-slot=progress-indicator]]:bg-sky-500 [&_[data-slot=progress-track]]:h-1.5"
          />
          <p className="text-xs text-muted-foreground">
            {healthyPercent}% SKU berada di atas stok minimum.{" "}
            <Link
              href="/inventory?tabs=items"
              className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              View SKUs
            </Link>
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">Low Stock</p>
          <Badge
            variant={
              summary.lowStockCount > 0 ? "secondary-rose" : "secondary-emerald"
            }
          >
            {summary.lowStockCount} SKU
          </Badge>
        </div>
        <p className="text-2xl font-semibold tracking-tight tabular-nums">
          {summary.lowStockCount}
        </p>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">Rasio stok menipis</span>
            <span className="tabular-nums">{lowPercent}%</span>
          </div>
          <Progress
            value={lowPercent}
            className="[&_[data-slot=progress-indicator]]:bg-amber-500 [&_[data-slot=progress-track]]:h-1.5"
          />
          <p className="text-xs text-muted-foreground">
            {summary.lowStockCount} SKUs need restock.{" "}
            <Link
              href="/inventory?tabs=items"
              className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Manage SKUs
            </Link>
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">Total Movements</p>
          <Badge variant="outline-slate">{summary.movementCount} transaksi</Badge>
        </div>
        <p className="text-2xl font-semibold tracking-tight tabular-nums">
          {summary.movementCount}{" "}
          <span className="text-sm font-normal text-muted-foreground">
            recorded movements
          </span>
        </p>
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Inbound Movements</span>
              <span className="tabular-nums">
                {incomingCount} ({incomingPercent}%)
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Outbound Movements</span>
              <span className="tabular-nums">
                {outgoingCount} ({outgoingPercent}%)
              </span>
            </div>
          </div>
          <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full bg-emerald-500"
              style={{ width: `${incomingPercent}%` }}
            />
            <div
              className="h-full bg-rose-400"
              style={{ width: `${outgoingPercent}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-sm bg-emerald-500" />
              Inflow {incomingCount}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-sm bg-rose-400" />
              Sign out {outgoingCount}
            </span>
            <Link
              href="/inventory?tabs=movements"
              className="ml-auto font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              View movements
            </Link>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">Latest Stock Count</p>
          {opname ? (
            <Badge
              variant={
                opname.status === "Approved"
                  ? "secondary-emerald"
                  : "secondary-amber"
              }
            >
              {opname.status}
            </Badge>
          ) : (
            <Badge variant="outline-slate">None yet</Badge>
          )}
        </div>
        <p className="text-2xl font-semibold tracking-tight tabular-nums">
          {opname ? formatDate(opname.date) : "-"}
        </p>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">Stock count accuracy</span>
            <span className="tabular-nums">
              {accurateLines}/{opnameLines.length} baris
            </span>
          </div>
          <Progress
            value={opnameAccuracy}
            className="[&_[data-slot=progress-indicator]]:bg-emerald-500 [&_[data-slot=progress-track]]:h-1.5"
          />
          <p className="text-xs text-muted-foreground">
            {opname
              ? `${opnameDiff} baris selisih · ${opnameAccuracy}% akurat.`
              : "No stock count session yet."}{" "}
            <Link
              href="/inventory?tabs=opname"
              className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Manage stock count
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export function InventoryOverviewSection() {
  const summary = getInventorySummary()
  const recentMovements = [...inventoryMovements]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6)

  return (
    <div className="flex flex-col gap-4">
      <InventorySummaryStats summary={summary} />

      <div className="flex flex-col gap-2">
        <SectionTitle>Low Stock SKUs</SectionTitle>
        <SimpleTable
          rows={summary.lowStockItems}
          getRowKey={(row) => row.item.id}
          emptyMessage="All stock is above the minimum level."
          columns={[
            {
              key: "sku",
              header: "SKU",
              cell: (row) => row.item.sku,
            },
            { key: "name", header: "Item", cell: (row) => row.item.name },
            {
              key: "qty",
              header: "Stock",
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
              header: "Value",
              cell: (row) => formatIDR(row.value),
              className: "text-right tabular-nums",
            },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Recent Movement Activity</SectionTitle>
        <SimpleTable
          rows={recentMovements}
          getRowKey={(row) => row.id}
          columns={[
            { key: "date", header: "Date", cell: (row) => formatDate(row.date) },
            { key: "sku", header: "SKU", cell: (row) => row.sku },
            {
              key: "type",
              header: "Type",
              cell: (row) => <Badge variant="secondary-indigo">{formatLabel(row.type)}</Badge>,
            },
            {
              key: "location",
              header: "Location",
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
              header: "Value",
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
                header: "Physical",
                cell: (row) => formatQty(row.physicalQtyScaled, "unit"),
                className: "text-right tabular-nums",
              },
              {
                key: "diff",
                header: "Selisih",
                cell: (row) => formatQty(row.differenceScaled, "unit"),
                className: "text-right tabular-nums",
              },
              { key: "reason", header: "Reason", cell: (row) => row.reason ?? "-" },
            ]}
          />
        </div>
      ))}
      <Alert variant="info">
        <Info />
        <AlertTitle>Stock Count Adjustment</AlertTitle>
        <AlertDescription>
          Adjustments approved by the Owner/Finance create correction movements and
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
      <Alert variant="info">
        <Info />
        <AlertTitle>Layar Warehouse / Lapangan</AlertTitle>
        <AlertDescription>
          Mobile-first view for warehouse teams: focused on item codes, names, and
          quantities, without cash, profit, or account balances.
        </AlertDescription>
      </Alert>

      <div className="flex flex-col gap-2">
        <SectionTitle>Active Events & Persiapan</SectionTitle>
        <div className="flex flex-col gap-3">
          {activeEvents.map((event) => (
            <div key={event.id} className="rounded-xl border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-poppins text-lg font-medium">
                    {event.code} - {event.customerName}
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
                        Planned {requirement.plannedQty} {requirement.unit}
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
        <SectionTitle>Assets Out</SectionTitle>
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
                    {asset?.code ?? usage.assetId} - {asset?.name ?? "Assets"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {usage.eventId} · out {formatDate(usage.outDate)}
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
        <SectionTitle>Active Asset Reservations</SectionTitle>
        <SimpleTable
          rows={assetReservations.filter((reservation) =>
            ["reserved", "out", "conflict"].includes(reservation.status)
          )}
          getRowKey={(row) => row.id}
          columns={[
            {
              key: "asset",
              header: "Assets",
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
            {item.sku} - {item.name}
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
            Return
          </Link>
        </div>
      </div>

      <div className="grid gap-4 border-b pb-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Stok Total"
          value={formatQty(totalQtyScaled, item.baseUnit)}
          description={`Minimum ${formatQty(item.minStockScaled, item.baseUnit)}`}
          icon={Package}
        />
        <StatCard
          title="Moving Average Cost"
          value={formatIDR(item.averageCost)}
          description="Per base unit"
          icon={Boxes}
        />
        <StatCard
          title="Inventory Value"
          value={formatIDR(totalValue)}
          description="Stok × rata-rata"
          icon={Package}
        />
        <StatCard
          title="Stock Status"
          value={totalQtyScaled < item.minStockScaled ? "Low" : "OK"}
          description={
            totalQtyScaled < item.minStockScaled
              ? "Below minimum level"
              : "Above minimum level"
          }
          icon={TriangleAlert}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Balance by Location</SectionTitle>
        <SimpleTable
          rows={item.locations}
          getRowKey={(row) => row.locationId}
          columns={[
            {
              key: "location",
              header: "Location",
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
              header: "Value",
              cell: (row) =>
                formatIDR((row.qtyScaled / 1000) * item.averageCost),
              className: "text-right tabular-nums",
            },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Movement History Card</SectionTitle>
        <SimpleTable
          rows={movements}
          getRowKey={(row) => row.id}
          emptyMessage="No movements for this SKU yet."
          columns={[
            { key: "date", header: "Date", cell: (row) => formatDate(row.date) },
            {
              key: "type",
              header: "Type",
              cell: (row) => <Badge variant="secondary-indigo">{formatLabel(row.type)}</Badge>,
            },
            {
              key: "location",
              header: "Location",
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
              header: "Unit Price",
              cell: (row) => formatIDR(row.unitCost),
              className: "text-right tabular-nums",
            },
            {
              key: "value",
              header: "Value",
              cell: (row) => formatIDR(row.value),
              className: "text-right tabular-nums",
            },
            { key: "event", header: "Event", cell: (row) => row.eventId ?? "-" },
            { key: "ref", header: "Reference", cell: (row) => row.reference },
          ]}
        />
      </div>
    </div>
  )
}

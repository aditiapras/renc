import Link from "next/link"
import {
  ArrowLeft,
  Boxes,
  CalendarCheck,
  CalendarDays,
  Coins,
  Info,
  Link2,
  MapPin,
  Tag,
  Target,
  Trophy,
  Pencil,
  Plus,
  TriangleAlert,
  Wallet,
  Wrench,
} from "lucide-react"

import {
  AssetFormSheet,
  AssetMovementSheet,
  MaintenanceFormSheet,
} from "@/components/forms/forms"
import { HeaderMeta } from "@/components/common/header-meta"
import { SimpleTable } from "@/components/common/simple-table"
import { StatCard } from "@/components/common/stat-card"
import { TabbedPage } from "@/components/common/tabbed-page"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import {
  assets,
  assetReservations,
  assetUsages,
  depreciationEntries,
  maintenanceJobs,
  recoveryTargets,
} from "@/lib/dummy-data/assets"
import { events } from "@/lib/dummy-data/events"
import { getLocationById } from "@/lib/dummy-data/master"
import { getAssetSummary } from "@/lib/dummy-data/reports"
import type { AssetRecord } from "@/lib/dummy-data/types"
import { formatLabel, formatDate, formatIDR, formatPeriod } from "@/lib/format"
import { getBadgeVariant } from "@/components/common/badge-variants"
import { StatusBadge } from "@/components/common/status-badge"

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <p className="text-sm font-medium">{children}</p>
}

const assetName = (assetId: string) => {
  const asset = assets.find((item) => item.id === assetId)
  return asset ? `${asset.code} - ${asset.name}` : assetId
}

const eventCode = (eventId: string) =>
  events.find((event) => event.id === eventId)?.code ?? eventId

export function AssetReservationsSection() {
  const conflicts = assetReservations.filter((item) => item.conflict)

  return (
    <div className="flex flex-col gap-4">
      {conflicts.length > 0 && (
        <Alert variant="destructive">
          <TriangleAlert />
          <AlertTitle>Reservation Schedule Conflict Warning</AlertTitle>
          <AlertDescription>
            {conflicts.map((item) => item.notes).join(" ")}
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-2">
        <SectionTitle>Reservation List</SectionTitle>
        <SimpleTable
          rows={assetReservations}
          getRowKey={(row) => row.id}
          columns={[
            {
              key: "asset",
              header: "Assets",
              cell: (row) => assetName(row.assetId),
            },
            {
              key: "event",
              header: "Event",
              cell: (row) => (
                <Link
                  href={`/events/${row.eventId}`}
                  className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {eventCode(row.eventId)}
                </Link>
              ),
            },
            {
              key: "period",
              header: "Period",
              cell: (row) =>
                `${formatDate(row.startDate)} – ${formatDate(row.endDate)}`,
            },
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

      <div className="flex flex-col gap-2">
        <SectionTitle>Out / Return History & Inspection</SectionTitle>
        <SimpleTable
          rows={assetUsages}
          getRowKey={(row) => row.id}
          columns={[
            {
              key: "asset",
              header: "Assets",
              cell: (row) => assetName(row.assetId),
            },
            { key: "event", header: "Event", cell: (row) => eventCode(row.eventId) },
            {
              key: "out",
              header: "Sign out",
              cell: (row) => formatDate(row.outDate),
            },
            {
              key: "return",
              header: "Back",
              cell: (row) =>
                row.returnDate ? formatDate(row.returnDate) : "Not returned yet",
            },
            {
              key: "qty",
              header: "Qty",
              cell: (row) => row.qty,
              className: "text-right tabular-nums",
            },
            {
              key: "condition",
              header: "Return Condition",
              cell: (row) =>
                row.conditionOnReturn ? (
                  <StatusBadge status={row.conditionOnReturn} />
                ) : (
                  "-"
                ),
            },
            {
              key: "notes",
              header: "Notes",
              cell: (row) => row.notes ?? "-",
            },
          ]}
        />
      </div>
    </div>
  )
}

export function AssetMaintenanceSection() {
  const totalCost = maintenanceJobs.reduce((total, job) => total + job.cost, 0)

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Jobs"
          value={maintenanceJobs.length}
          description={`${maintenanceJobs.filter((job) => job.status === "planned").length} terjadwal`}
          icon={Wrench}
        />
        <StatCard
          title="Total Maintenance Cost"
          value={formatIDR(totalCost)}
          description="Separate from depreciation and cost recovery"
          icon={Wallet}
        />
        <StatCard
          title="Event-Related Cost"
          value={formatIDR(
            maintenanceJobs
              .filter((job) => job.eventId)
              .reduce((total, job) => total + job.cost, 0)
          )}
          description="Attributable to events"
          icon={CalendarCheck}
        />
      </div>

      <SimpleTable
        rows={maintenanceJobs}
        getRowKey={(row) => row.id}
        columns={[
          { key: "asset", header: "Assets", cell: (row) => assetName(row.assetId) },
          { key: "date", header: "Date", cell: (row) => formatDate(row.date) },
          {
            key: "type",
            header: "Type",
            cell: (row) => <Badge variant="secondary-indigo">{formatLabel(row.type)}</Badge>,
          },
          { key: "description", header: "Description", cell: (row) => row.description },
          {
            key: "event",
            header: "Event",
            cell: (row) => (row.eventId ? eventCode(row.eventId) : "-"),
          },
          {
            key: "cost",
            header: "Cost",
            cell: (row) => formatIDR(row.cost),
            className: "text-right tabular-nums",
          },
          {
            key: "status",
            header: "Status",
            cell: (row) => <StatusBadge status={row.status} />,
          },
        ]}
      />
    </div>
  )
}

export function AssetDepreciationSection() {
  const total = depreciationEntries.reduce((sum, entry) => sum + entry.amount, 0)

  return (
    <div className="flex flex-col gap-4">
      <Alert variant="info">
        <Info />
        <AlertTitle>Depreciation Policy</AlertTitle>
        <AlertDescription>
          Monthly straight-line depreciation is recorded as a business period expense
          and is not allocated to event COGS in the initial release.
        </AlertDescription>
      </Alert>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Period Depreciation"
          value={formatIDR(total)}
          description={formatPeriod("2026-07")}
          icon={Coins}
        />
        <StatCard
          title="Depreciated Assets"
          value={depreciationEntries.length}
          description="Active fixed assets"
          icon={Boxes}
        />
        <StatCard
          title="Ending Book Value"
          value={formatIDR(
            depreciationEntries.reduce(
              (sum, entry) => sum + entry.bookValueAfter,
              0
            )
          )}
          description="After July depreciation"
          icon={Wallet}
        />
      </div>

      <SimpleTable
        rows={depreciationEntries}
        getRowKey={(row) => row.id}
        columns={[
          { key: "asset", header: "Assets", cell: (row) => assetName(row.assetId) },
          { key: "period", header: "Period", cell: (row) => formatPeriod(row.period) },
          {
            key: "amount",
            header: "Period Expense",
            cell: (row) => formatIDR(row.amount),
            className: "text-right tabular-nums",
          },
          {
            key: "accumulated",
            header: "Accumulated",
            cell: (row) => formatIDR(row.accumulatedAfter),
            className: "text-right tabular-nums",
          },
          {
            key: "book",
            header: "Book Value",
            cell: (row) => formatIDR(row.bookValueAfter),
            className: "text-right tabular-nums",
          },
        ]}
      />
    </div>
  )
}

export function AssetCostRecoverySection() {
  return (
    <div className="flex flex-col gap-4">
      <Alert variant="info">
        <Info />
        <AlertTitle>Indikator manajemen</AlertTitle>
        <AlertDescription>
          Cost recovery is an internal payback and pricing indicator only. These numbers
          do not enter COGS, journals, or the income statement. After the target
          reaches 100%, the remaining target becomes Rp0.
        </AlertDescription>
      </Alert>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {recoveryTargets.map((target) => {
          const asset = assets.find((item) => item.id === target.assetId)
          const achieved = target.status === "achieved"
          return (
            <div
              key={target.assetId}
              className="flex flex-col rounded-xl border bg-card p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-poppins text-base font-medium">
                    {asset?.name ?? target.assetId}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {asset?.code ?? target.assetId} · {asset?.category ?? "Assets"}
                  </p>
                </div>
                {achieved ? (
                  <Trophy className="size-5 shrink-0 text-emerald-500" />
                ) : (
                  <Target className="size-5 shrink-0 text-amber-500" />
                )}
              </div>

              <p className="mt-3 text-sm text-muted-foreground">
                Internal payback target from asset usage. Internal rate{" "}
                <span className="font-medium text-foreground">
                  {formatIDR(target.tariffPerUse)}
                </span>{" "}
                per use.
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Badge
                  variant={achieved ? "secondary-emerald" : "secondary-amber"}
                  icon={achieved ? <Trophy /> : <Target />}
                >
                  {achieved ? "Target Achieved" : "In Progress"}
                </Badge>
                <Badge variant="secondary-indigo" icon={<MapPin />}>
                  {getLocationById(asset?.locationId ?? "")?.name ?? "-"}
                </Badge>
                <Badge variant="outline-slate">
                  {target.actualUses} / {target.targetUses} uses
                </Badge>
              </div>

              <div className="mt-4 border-t border-dashed pt-4">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <Target className="size-4" />
                    Progress recovery
                  </span>
                  <span className="font-medium tabular-nums">
                    {target.progressPercent}%
                  </span>
                </div>
                <Progress value={target.progressPercent} className="mt-2" />

                <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                  <div>
                    <p className="text-muted-foreground">Target</p>
                    <p className="mt-0.5 font-medium tabular-nums">
                      {formatIDR(target.targetAmount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Akumulasi</p>
                    <p className="mt-0.5 font-medium tabular-nums">
                      {formatIDR(target.accumulatedRecovery)}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Remaining Target</p>
                    <p className="mt-0.5 font-medium tabular-nums">
                      {formatIDR(target.remaining)}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Usage</p>
                    <p className="mt-0.5 font-medium tabular-nums">
                      {target.actualUses} / {target.targetUses}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function AssetDetailView({ asset }: { asset: AssetRecord }) {
  const usages = assetUsages.filter((usage) => usage.assetId === asset.id)
  const reservations = assetReservations.filter(
    (reservation) => reservation.assetId === asset.id
  )
  const jobs = maintenanceJobs.filter((job) => job.assetId === asset.id)
  const recovery = recoveryTargets.find((target) => target.assetId === asset.id)

  const overviewTab = (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Acquisition Cost"
          value={formatIDR(asset.acquisitionCost)}
          description={formatDate(asset.acquisitionDate)}
          icon={Wallet}
        />
        <StatCard
          title="Accumulated Depreciation"
          value={formatIDR(asset.accumulatedDepreciation)}
          description={
            asset.class === "fixed_asset"
              ? `${formatIDR(asset.monthlyDepreciation)} / month`
              : "Not depreciated"
          }
          icon={Coins}
        />
        <StatCard
          title="Book Value"
          value={formatIDR(asset.bookValue)}
          description={asset.class === "fixed_asset" ? "Fixed asset" : "Operational item"}
          icon={Boxes}
        />
        <StatCard
          title="Kondisi & Lokasi"
          value={<StatusBadge status={asset.condition} />}
          description={getLocationById(asset.locationId)?.name ?? asset.locationId}
          icon={TriangleAlert}
        />
      </div>

      <SimpleTable
        rows={[
          {
            id: asset.id,
            code: asset.code,
            name: asset.name,
            category: asset.category,
            classLabel:
              asset.class === "fixed_asset" ? "Fixed Asset" : "Operational",
            trackingLabel:
              asset.tracking === "unit" ? "Serial Unit" : "Group/Lot",
            lot: asset.lot ?? "-",
            qty: `${asset.quantity} ${asset.unit}`,
            usefulLife:
              asset.usefulLifeMonths > 0
                ? `${asset.usefulLifeMonths} months`
                : "-",
            residual: formatIDR(asset.residualValue),
          },
        ]}
        getRowKey={(row) => row.id}
        columns={[
          { key: "code", header: "Code", cell: (row) => row.code },
          { key: "name", header: "Name", cell: (row) => row.name },
          { key: "category", header: "Category", cell: (row) => row.category },
          { key: "class", header: "Class", cell: (row) => row.classLabel },
          { key: "tracking", header: "Tracking", cell: (row) => row.trackingLabel },
          { key: "lot", header: "Lot", cell: (row) => row.lot },
          {
            key: "qty",
            header: "Qty",
            cell: (row) => row.qty,
            className: "text-right tabular-nums",
          },
          { key: "life", header: "Useful Life", cell: (row) => row.usefulLife },
          {
            key: "residual",
            header: "Residual Value",
            cell: (row) => row.residual,
            className: "text-right tabular-nums",
          },
        ]}
      />

      {asset.serialUnits && asset.serialUnits.length > 0 && (
        <div className="flex flex-col gap-2">
          <SectionTitle>Serial Unit</SectionTitle>
          <SimpleTable
            rows={asset.serialUnits}
            getRowKey={(row) => row.serial}
            columns={[
              { key: "serial", header: "Serial", cell: (row) => row.serial },
              { key: "condition", header: "Condition", cell: (row) => <StatusBadge status={row.condition} /> },
              {
                key: "location",
                header: "Location",
                cell: (row) =>
                  getLocationById(row.locationId)?.name ?? row.locationId,
              },
            ]}
          />
        </div>
      )}

      {recovery && (
        <div className="rounded-xl border p-4">
          <div className="flex items-center justify-between gap-2">
            <SectionTitle>Cost Recovery</SectionTitle>
            <Badge variant={recovery.status === "achieved" ? "secondary-emerald" : "outline-amber"}>
              {recovery.progressPercent}% · remaining {formatIDR(recovery.remaining)}
            </Badge>
          </div>
          <Progress value={recovery.progressPercent} className="mt-3" />
        </div>
      )}
    </div>
  )

  const usageTab = (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <SectionTitle>Usage History</SectionTitle>
        <SimpleTable
          rows={usages}
          getRowKey={(row) => row.id}
          emptyMessage="No usage history yet."
          columns={[
            { key: "event", header: "Event", cell: (row) => eventCode(row.eventId) },
            { key: "out", header: "Sign out", cell: (row) => formatDate(row.outDate) },
            {
              key: "return",
              header: "Back",
              cell: (row) =>
                row.returnDate ? formatDate(row.returnDate) : "Not returned yet",
            },
            {
              key: "qty",
              header: "Qty",
              cell: (row) => row.qty,
              className: "text-right tabular-nums",
            },
            {
              key: "condition",
              header: "Return Condition",
              cell: (row) =>
                row.conditionOnReturn ? (
                  <StatusBadge status={row.conditionOnReturn} />
                ) : (
                  "-"
                ),
            },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Reservations</SectionTitle>
        <SimpleTable
          rows={reservations}
          getRowKey={(row) => row.id}
          emptyMessage="No reservations yet."
          columns={[
            { key: "event", header: "Event", cell: (row) => eventCode(row.eventId) },
            {
              key: "period",
              header: "Period",
              cell: (row) =>
                `${formatDate(row.startDate)} – ${formatDate(row.endDate)}`,
            },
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

  const maintenanceTab = (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <SectionTitle>Maintenance History</SectionTitle>
        <SimpleTable
          rows={jobs}
          getRowKey={(row) => row.id}
          emptyMessage="No maintenance jobs yet."
          columns={[
            { key: "date", header: "Date", cell: (row) => formatDate(row.date) },
            {
              key: "type",
              header: "Type",
              cell: (row) => <Badge variant="secondary-indigo">{formatLabel(row.type)}</Badge>,
            },
            { key: "description", header: "Description", cell: (row) => row.description },
            {
              key: "event",
              header: "Event",
              cell: (row) => (row.eventId ? eventCode(row.eventId) : "-"),
            },
            {
              key: "cost",
              header: "Cost",
              cell: (row) => formatIDR(row.cost),
              className: "text-right tabular-nums",
            },
            {
              key: "status",
              header: "Status",
              cell: (row) => <StatusBadge status={row.status} />,
            },
          ]}
        />
      </div>
    </div>
  )

  return (
    <TabbedPage
      title={`${asset.code} - ${asset.name}`}
      defaultTab="overview"
      action={
        <Link
          href="/assets?tabs=list"
          className={buttonVariants({ variant: "outline" })}
        >
          <ArrowLeft />
          Return
        </Link>
      }
      headerExtra={
        <HeaderMeta
          rows={[
            {
              key: "info",
              icon: CalendarDays,
              children: (
                <>
                  Acquired{" "}
                  <span className="font-medium text-foreground">
                    {formatDate(asset.acquisitionDate)}
                  </span>{" "}
                  · Qty{" "}
                  <span className="font-medium text-foreground">
                    {asset.quantity} {asset.unit}
                  </span>
                </>
              ),
            },
            {
              key: "labels",
              icon: Tag,
              label: "Condition",
              children: <StatusBadge status={asset.condition} />,
            },
          ]}
        />
      }
      tabs={[
        {
          value: "overview",
          label: "Overview",
          content: overviewTab,
          action: (
            <AssetFormSheet
              trigger={
                <Button variant="outline">
                  <Pencil />
                  Edit Assets
                </Button>
              }
              initialValues={{
                code: asset.code,
                name: asset.name,
                class: asset.class,
                tracking: asset.tracking,
                category: asset.category,
                acquisitionDate: asset.acquisitionDate,
                acquisitionCost: String(asset.acquisitionCost),
                residualValue: String(asset.residualValue),
                usefulLifeMonths: String(asset.usefulLifeMonths),
                locationId: asset.locationId,
                condition: asset.condition,
                quantity: String(asset.quantity),
                unit: asset.unit,
                lot: asset.lot ?? "",
              }}
            />
          ),
        },
        {
          value: "usage",
          label: "Usage",
          content: usageTab,
          action: <AssetMovementSheet />,
        },
        {
          value: "maintenance",
          label: "Maintenance",
          content: maintenanceTab,
          action: <MaintenanceFormSheet defaultLabel="Add Maintenance" />,
        },
      ]}
    />
  )
}

"use client"

import Link from "next/link"
import { useTranslations } from "next-intl"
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
  AssetUsageFormSheet,
  MaintenanceFormSheet,
} from "@/components/forms/forms"
import { HeaderMeta } from "@/components/common/header-meta"
import { useReportPeriod } from "@/components/common/period-select"
import { SimpleTable } from "@/components/common/simple-table"
import { StatCard } from "@/components/common/stat-card"
import { TabbedPage } from "@/components/common/tabbed-page"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import {
  useAssets,
  useAssetUsages,
  useDepreciationEntries,
  useEvents,
  useLocations,
  useMaintenanceJobs,
  useRecoveryTargets,
} from "@/lib/convex-data"
import type { AssetRecord } from "@/lib/dummy-data/types"
import { formatDate, formatIDR, formatPeriod } from "@/lib/format"
import {
  useAssetClassLabel,
  useAssetTrackingLabel,
  useStatusLabel,
} from "@/lib/i18n-labels"
import { getBadgeVariant } from "@/components/common/badge-variants"
import { StatusBadge } from "@/components/common/status-badge"

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <p className="text-sm font-medium">{children}</p>
}

function useAssetData() {
  const assets = useAssets()
  const assetUsages = useAssetUsages()
  const maintenanceJobs = useMaintenanceJobs()
  const depreciationEntries = useDepreciationEntries()
  const recoveryTargets = useRecoveryTargets()
  const events = useEvents()
  const locations = useLocations()
  const getLocationById = (id: string) => locations.find((location) => location.id === id)
  const assetName = (assetId: string) => {
    const asset = assets.find((item) => item.id === assetId)
    return asset ? `${asset.code} - ${asset.name}` : assetId
  }
  const eventCode = (eventId: string) =>
    events.find((event) => event.id === eventId)?.code ?? eventId
  return {
    assets,
    assetUsages,
    maintenanceJobs,
    depreciationEntries,
    recoveryTargets,
    getLocationById,
    assetName,
    eventCode,
  }
}

export function AssetReservationsSection() {
  const t = useTranslations("assets.reservations")
  const { assetUsages, assetName, eventCode } = useAssetData()
  const conflicts = assetUsages.filter((item) => item.status === "conflict")

  return (
    <div className="flex flex-col gap-4">
      {conflicts.length > 0 && (
        <Alert variant="destructive">
          <TriangleAlert />
          <AlertTitle>{t("conflictTitle")}</AlertTitle>
          <AlertDescription>
            {conflicts.map((item) => item.notes).join(" ")}
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-2">
        <SectionTitle>{t("tableTitle")}</SectionTitle>
        <SimpleTable
          rows={assetUsages}
          getRowKey={(row) => row.id}
          columns={[
            {
              key: "asset",
              header: t("columns.asset"),
              cell: (row) => assetName(row.assetId),
            },
            {
              key: "event",
              header: t("columns.event"),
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
              key: "plan",
              header: t("columns.plan"),
              cell: (row) =>
                row.startDate && row.endDate
                  ? `${formatDate(row.startDate)} – ${formatDate(row.endDate)}`
                  : "-",
            },
            {
              key: "out",
              header: t("columns.out"),
              cell: (row) => (row.outDate ? formatDate(row.outDate) : "-"),
            },
            {
              key: "return",
              header: t("columns.back"),
              cell: (row) => (row.returnDate ? formatDate(row.returnDate) : t("columns.notReturned")),
            },
            {
              key: "qty",
              header: t("columns.qty"),
              cell: (row) => row.qty,
              className: "text-right tabular-nums",
            },
            {
              key: "status",
              header: t("columns.status"),
              cell: (row) => <StatusBadge status={row.status ?? "reserved"} />,
            },
            {
              key: "condition",
              header: t("columns.condition"),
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
    </div>
  )
}

export function AssetMaintenanceSection() {
  const t = useTranslations("assets.maintenance")
  const statusLabel = useStatusLabel()
  const { maintenanceJobs, assetName, eventCode } = useAssetData()
  const totalCost = maintenanceJobs.reduce((total, job) => total + job.cost, 0)

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title={t("totalJobs")}
          value={maintenanceJobs.length}
          description={t("plannedCount", {
            count: maintenanceJobs.filter((job) => job.status === "planned").length,
          })}
          icon={Wrench}
        />
        <StatCard
          title={t("totalCost")}
          value={formatIDR(totalCost)}
          description={t("costDescription")}
          icon={Wallet}
        />
        <StatCard
          title={t("eventCost")}
          value={formatIDR(
            maintenanceJobs
              .filter((job) => job.eventId)
              .reduce((total, job) => total + job.cost, 0)
          )}
          description={t("eventCostDescription")}
          icon={CalendarCheck}
        />
      </div>

      <SimpleTable
        rows={maintenanceJobs}
        getRowKey={(row) => row.id}
        columns={[
          { key: "asset", header: t("columns.asset"), cell: (row) => assetName(row.assetId) },
          { key: "date", header: t("columns.date"), cell: (row) => formatDate(row.date) },
          {
            key: "type",
            header: t("columns.type"),
            cell: (row) => <Badge variant="secondary-indigo">{statusLabel(row.type)}</Badge>,
          },
          { key: "description", header: t("columns.description"), cell: (row) => row.description },
          {
            key: "event",
            header: t("columns.event"),
            cell: (row) => (row.eventId ? eventCode(row.eventId) : "-"),
          },
          {
            key: "cost",
            header: t("columns.cost"),
            cell: (row) => formatIDR(row.cost),
            className: "text-right tabular-nums",
          },
          {
            key: "status",
            header: t("columns.status"),
            cell: (row) => <StatusBadge status={row.status} />,
          },
        ]}
      />
    </div>
  )
}

export function AssetDepreciationSection() {
  const t = useTranslations("assets.depreciation")
  const { depreciationEntries, assetName } = useAssetData()
  const { period } = useReportPeriod()
  const periodEntries = depreciationEntries.filter((entry) => entry.period === period)
  const total = periodEntries.reduce((sum, entry) => sum + entry.amount, 0)

  return (
    <div className="flex flex-col gap-4">
      <Alert variant="info">
        <Info />
        <AlertTitle>{t("policyTitle")}</AlertTitle>
        <AlertDescription>{t("policyDescription")}</AlertDescription>
      </Alert>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title={t("totalPeriod")}
          value={formatIDR(total)}
          description={formatPeriod(period)}
          icon={Coins}
        />
        <StatCard
          title={t("depreciatedAssets")}
          value={periodEntries.length}
          description={t("depreciatedAssetsDescription", { period: formatPeriod(period) })}
          icon={Boxes}
        />
        <StatCard
          title={t("endingBook")}
          value={formatIDR(
            periodEntries.reduce(
              (sum, entry) => sum + entry.bookValueAfter,
              0
            )
          )}
          description={t("endingBookDescription", { period: formatPeriod(period) })}
          icon={Wallet}
        />
      </div>

      <SimpleTable
        rows={periodEntries}
        getRowKey={(row) => row.id}
        emptyMessage={t("empty", { period: formatPeriod(period) })}
        columns={[
          { key: "asset", header: t("columns.asset"), cell: (row) => assetName(row.assetId) },
          { key: "period", header: t("columns.period"), cell: (row) => formatPeriod(row.period) },
          {
            key: "amount",
            header: t("columns.amount"),
            cell: (row) => formatIDR(row.amount),
            className: "text-right tabular-nums",
          },
          {
            key: "accumulated",
            header: t("columns.accumulated"),
            cell: (row) => formatIDR(row.accumulatedAfter),
            className: "text-right tabular-nums",
          },
          {
            key: "book",
            header: t("columns.book"),
            cell: (row) => formatIDR(row.bookValueAfter),
            className: "text-right tabular-nums",
          },
          {
            key: "notes",
            header: t("columns.notes"),
            cell: (row) => row.notes || <span className="text-muted-foreground">-</span>,
          },
        ]}
      />
    </div>
  )
}

export function AssetCostRecoverySection() {
  const t = useTranslations("assets.recovery")
  const { recoveryTargets, assets, getLocationById } = useAssetData()
  return (
    <div className="flex flex-col gap-4">
      <Alert variant="info">
        <Info />
        <AlertTitle>{t("alertTitle")}</AlertTitle>
        <AlertDescription>{t("alertDescription")}</AlertDescription>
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
                    {asset?.code ?? target.assetId} · {asset?.category ?? t("assetFallback")}
                  </p>
                </div>
                {achieved ? (
                  <Trophy className="size-5 shrink-0 text-emerald-500" />
                ) : (
                  <Target className="size-5 shrink-0 text-amber-500" />
                )}
              </div>

              <p className="mt-3 text-sm text-muted-foreground">
                {t("paybackText", { tariff: formatIDR(target.tariffPerUse) })}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Badge
                  variant={achieved ? "secondary-emerald" : "secondary-amber"}
                  icon={achieved ? <Trophy /> : <Target />}
                >
                  {achieved ? t("targetAchieved") : t("inProgress")}
                </Badge>
                <Badge variant="secondary-indigo" icon={<MapPin />}>
                  {getLocationById(asset?.locationId ?? "")?.name ?? "-"}
                </Badge>
                <Badge variant="outline-slate">
                  {t("uses", { actual: target.actualUses, target: target.targetUses })}
                </Badge>
              </div>

              <div className="mt-4 border-t border-dashed pt-4">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <Target className="size-4" />
                    {t("progressRecovery")}
                  </span>
                  <span className="font-medium tabular-nums">
                    {target.progressPercent}%
                  </span>
                </div>
                <Progress value={target.progressPercent} className="mt-2" />

                <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                  <div>
                    <p className="text-muted-foreground">{t("target")}</p>
                    <p className="mt-0.5 font-medium tabular-nums">
                      {formatIDR(target.targetAmount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">{t("accumulated")}</p>
                    <p className="mt-0.5 font-medium tabular-nums">
                      {formatIDR(target.accumulatedRecovery)}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">{t("remainingTarget")}</p>
                    <p className="mt-0.5 font-medium tabular-nums">
                      {formatIDR(target.remaining)}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">{t("usage")}</p>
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
  const t = useTranslations("assets.detail")
  const statusLabel = useStatusLabel()
  const assetClassLabel = useAssetClassLabel()
  const assetTrackingLabel = useAssetTrackingLabel()
  const { assetUsages, maintenanceJobs, recoveryTargets, getLocationById, assetName, eventCode } = useAssetData()
  const usages = assetUsages.filter((usage) => usage.assetId === asset.id)
  const jobs = maintenanceJobs.filter((job) => job.assetId === asset.id)
  const recovery = recoveryTargets.find((target) => target.assetId === asset.id)

  const overviewTab = (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title={t("acquisitionCost")}
          value={formatIDR(asset.acquisitionCost)}
          description={formatDate(asset.acquisitionDate)}
          icon={Wallet}
        />
        <StatCard
          title={t("accumulatedDepreciation")}
          value={formatIDR(asset.accumulatedDepreciation)}
          description={
            asset.class === "fixed_asset"
              ? `${formatIDR(asset.monthlyDepreciation)} ${t("perMonth")}`
              : t("notDepreciated")
          }
          icon={Coins}
        />
        <StatCard
          title={t("bookValue")}
          value={formatIDR(asset.bookValue)}
          description={asset.class === "fixed_asset" ? t("fixedAsset") : t("operationalItem")}
          icon={Boxes}
        />
        <StatCard
          title={t("conditionAndLocation")}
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
            classLabel: assetClassLabel(asset.class),
            trackingLabel: assetTrackingLabel(asset.tracking),
            lot: asset.lot ?? "-",
            qty: `${asset.quantity} ${asset.unit}`,
            usefulLife:
              asset.usefulLifeMonths > 0
                ? t("months", { count: asset.usefulLifeMonths })
                : "-",
            residual: formatIDR(asset.residualValue),
          },
        ]}
        getRowKey={(row) => row.id}
        columns={[
          { key: "code", header: t("columns.code"), cell: (row) => row.code },
          { key: "name", header: t("columns.name"), cell: (row) => row.name },
          { key: "category", header: t("columns.category"), cell: (row) => row.category },
          { key: "class", header: t("columns.class"), cell: (row) => row.classLabel },
          { key: "tracking", header: t("columns.tracking"), cell: (row) => row.trackingLabel },
          { key: "lot", header: t("columns.lot"), cell: (row) => row.lot },
          {
            key: "qty",
            header: t("columns.qty"),
            cell: (row) => row.qty,
            className: "text-right tabular-nums",
          },
          { key: "life", header: t("columns.usefulLife"), cell: (row) => row.usefulLife },
          {
            key: "residual",
            header: t("columns.residual"),
            cell: (row) => row.residual,
            className: "text-right tabular-nums",
          },
        ]}
      />

      {asset.serialUnits && asset.serialUnits.length > 0 && (
        <div className="flex flex-col gap-2">
          <SectionTitle>{t("serialUnit")}</SectionTitle>
          <SimpleTable
            rows={asset.serialUnits}
            getRowKey={(row) => row.serial}
            columns={[
              { key: "serial", header: t("columns.serial"), cell: (row) => row.serial },
              { key: "condition", header: t("columns.condition"), cell: (row) => <StatusBadge status={row.condition} /> },
              {
                key: "location",
                header: t("columns.location"),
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
            <SectionTitle>{t("costRecovery")}</SectionTitle>
            <Badge variant={recovery.status === "achieved" ? "secondary-emerald" : "outline-amber"}>
              {t("remainingBadge", {
                progress: recovery.progressPercent,
                remaining: formatIDR(recovery.remaining),
              })}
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
        <SectionTitle>{t("usageHistory")}</SectionTitle>
        <SimpleTable
          rows={usages}
          getRowKey={(row) => row.id}
          emptyMessage={t("usageEmpty")}
          columns={[
            { key: "event", header: t("columns.event"), cell: (row) => eventCode(row.eventId) },
            { key: "out", header: t("signOut"), cell: (row) => (row.outDate ? formatDate(row.outDate) : "-") },
            {
              key: "return",
              header: t("back"),
              cell: (row) =>
                row.returnDate ? formatDate(row.returnDate) : t("notReturned"),
            },
            {
              key: "qty",
              header: t("columns.qty"),
              cell: (row) => row.qty,
              className: "text-right tabular-nums",
            },
            {
              key: "condition",
              header: t("returnCondition"),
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

    </div>
  )

  const maintenanceTab = (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <SectionTitle>{t("maintenanceHistory")}</SectionTitle>
        <SimpleTable
          rows={jobs}
          getRowKey={(row) => row.id}
          emptyMessage={t("maintenanceEmpty")}
          columns={[
            { key: "date", header: t("columns.date"), cell: (row) => formatDate(row.date) },
            {
              key: "type",
              header: t("columns.type"),
              cell: (row) => <Badge variant="secondary-indigo">{statusLabel(row.type)}</Badge>,
            },
            { key: "description", header: t("columns.description"), cell: (row) => row.description },
            {
              key: "event",
              header: t("columns.event"),
              cell: (row) => (row.eventId ? eventCode(row.eventId) : "-"),
            },
            {
              key: "cost",
              header: t("columns.cost"),
              cell: (row) => formatIDR(row.cost),
              className: "text-right tabular-nums",
            },
            {
              key: "status",
              header: t("columns.status"),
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
          {t("return")}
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
                  {t("acquired")}{" "}
                  <span className="font-medium text-foreground">
                    {formatDate(asset.acquisitionDate)}
                  </span>{" "}
                  · {t("qty")}{" "}
                  <span className="font-medium text-foreground">
                    {asset.quantity} {asset.unit}
                  </span>
                </>
              ),
            },
            {
              key: "labels",
              icon: Tag,
              label: t("condition"),
              children: <StatusBadge status={asset.condition} />,
            },
          ]}
        />
      }
      tabs={[
        {
          value: "overview",
          label: t("tabs.overview"),
          content: overviewTab,
          action: (
            <AssetFormSheet
              recordId={asset.id}
              trigger={
                <Button variant="outline">
                  <Pencil />
                  {t("editAsset")}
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
                durasiPakai: String(asset.durasiPakai ?? 0),
                unitPrice: String(asset.unitPrice ?? 0),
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
          label: t("tabs.usage"),
          content: usageTab,
          action: <AssetUsageFormSheet />,
        },
        {
          value: "maintenance",
          label: t("tabs.maintenance"),
          content: maintenanceTab,
          action: <MaintenanceFormSheet defaultLabel={t("addMaintenance")} />,
        },
      ]}
    />
  )
}

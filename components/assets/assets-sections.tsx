import Link from "next/link"
import {
  ArrowLeft,
  Boxes,
  CalendarCheck,
  CalendarDays,
  Coins,
  Link2,
  MapPin,
  Tag,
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
  return asset ? `${asset.code} — ${asset.name}` : assetId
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
          <AlertTitle>Peringatan bentrok jadwal reservasi</AlertTitle>
          <AlertDescription>
            {conflicts.map((item) => item.notes).join(" ")}
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-2">
        <SectionTitle>Daftar Reservasi</SectionTitle>
        <SimpleTable
          rows={assetReservations}
          getRowKey={(row) => row.id}
          columns={[
            {
              key: "asset",
              header: "Aset",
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
              header: "Periode",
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
        <SectionTitle>Riwayat Keluar / Kembali & Inspeksi</SectionTitle>
        <SimpleTable
          rows={assetUsages}
          getRowKey={(row) => row.id}
          columns={[
            {
              key: "asset",
              header: "Aset",
              cell: (row) => assetName(row.assetId),
            },
            { key: "event", header: "Event", cell: (row) => eventCode(row.eventId) },
            {
              key: "out",
              header: "Keluar",
              cell: (row) => formatDate(row.outDate),
            },
            {
              key: "return",
              header: "Kembali",
              cell: (row) =>
                row.returnDate ? formatDate(row.returnDate) : "Belum kembali",
            },
            {
              key: "qty",
              header: "Qty",
              cell: (row) => row.qty,
              className: "text-right tabular-nums",
            },
            {
              key: "condition",
              header: "Kondisi Kembali",
              cell: (row) =>
                row.conditionOnReturn ? (
                  <StatusBadge status={row.conditionOnReturn} />
                ) : (
                  "—"
                ),
            },
            {
              key: "notes",
              header: "Catatan",
              cell: (row) => row.notes ?? "—",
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
          title="Total Pekerjaan"
          value={maintenanceJobs.length}
          description={`${maintenanceJobs.filter((job) => job.status === "planned").length} terjadwal`}
          icon={Wrench}
        />
        <StatCard
          title="Total Biaya Perawatan"
          value={formatIDR(totalCost)}
          description="Terpisah dari depresiasi & cost recovery"
          icon={Wallet}
        />
        <StatCard
          title="Biaya Terkait Event"
          value={formatIDR(
            maintenanceJobs
              .filter((job) => job.eventId)
              .reduce((total, job) => total + job.cost, 0)
          )}
          description="Dapat diatribusikan ke event"
          icon={CalendarCheck}
        />
      </div>

      <SimpleTable
        rows={maintenanceJobs}
        getRowKey={(row) => row.id}
        columns={[
          { key: "asset", header: "Aset", cell: (row) => assetName(row.assetId) },
          { key: "date", header: "Tanggal", cell: (row) => formatDate(row.date) },
          {
            key: "type",
            header: "Jenis",
            cell: (row) => <Badge variant="secondary-indigo">{formatLabel(row.type)}</Badge>,
          },
          { key: "description", header: "Deskripsi", cell: (row) => row.description },
          {
            key: "event",
            header: "Event",
            cell: (row) => (row.eventId ? eventCode(row.eventId) : "—"),
          },
          {
            key: "cost",
            header: "Biaya",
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
      <Alert>
        <AlertTitle>Kebijakan penyusutan</AlertTitle>
        <AlertDescription>
          Penyusutan garis lurus bulanan dicatat sebagai beban periode bisnis
          dan tidak dialokasikan ke HPP event pada rilis awal.
        </AlertDescription>
      </Alert>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Penyusutan Periode"
          value={formatIDR(total)}
          description={formatPeriod("2026-07")}
          icon={Coins}
        />
        <StatCard
          title="Aset Disusutkan"
          value={depreciationEntries.length}
          description="Aset tetap aktif"
          icon={Boxes}
        />
        <StatCard
          title="Nilai Buku Akhir"
          value={formatIDR(
            depreciationEntries.reduce(
              (sum, entry) => sum + entry.bookValueAfter,
              0
            )
          )}
          description="Setelah penyusutan Juli"
          icon={Wallet}
        />
      </div>

      <SimpleTable
        rows={depreciationEntries}
        getRowKey={(row) => row.id}
        columns={[
          { key: "asset", header: "Aset", cell: (row) => assetName(row.assetId) },
          { key: "period", header: "Periode", cell: (row) => formatPeriod(row.period) },
          {
            key: "amount",
            header: "Beban Periode",
            cell: (row) => formatIDR(row.amount),
            className: "text-right tabular-nums",
          },
          {
            key: "accumulated",
            header: "Akumulasi",
            cell: (row) => formatIDR(row.accumulatedAfter),
            className: "text-right tabular-nums",
          },
          {
            key: "book",
            header: "Nilai Buku",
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
      <Alert>
        <AlertTitle>Indikator manajemen</AlertTitle>
        <AlertDescription>
          Cost recovery hanya indikator balik modal internal dan pricing. Angka
          ini tidak masuk HPP, jurnal, atau laporan laba rugi. Setelah target
          100%, sisa target menjadi Rp0.
        </AlertDescription>
      </Alert>

      <div className="grid gap-4 md:grid-cols-2">
        {recoveryTargets.map((target) => {
          const asset = assets.find((item) => item.id === target.assetId)
          return (
            <div key={target.assetId} className="rounded-xl border p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-poppins text-base font-medium">
                    {asset?.name ?? target.assetId}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {asset?.code ?? target.assetId} · tarif internal{" "}
                    {formatIDR(target.tariffPerUse)} / pemakaian
                  </p>
                </div>
                <Badge
                  variant={target.status === "achieved" ? "primary-emerald" : "outline-amber"}
                >
                  {target.status === "achieved"
                    ? "Target Tercapai — Rp0 sisa"
                    : `${target.progressPercent}%`}
                </Badge>
              </div>
              <Progress value={target.progressPercent} className="mt-3" />
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <p className="text-muted-foreground">Target</p>
                  <p className="font-medium tabular-nums">
                    {formatIDR(target.targetAmount)}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Pemakaian</p>
                  <p className="font-medium tabular-nums">
                    {target.actualUses} / {target.targetUses}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Akumulasi</p>
                  <p className="font-medium tabular-nums">
                    {formatIDR(target.accumulatedRecovery)}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Sisa Target</p>
                  <p className="font-medium tabular-nums">
                    {formatIDR(target.remaining)}
                  </p>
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
          title="Nilai Perolehan"
          value={formatIDR(asset.acquisitionCost)}
          description={formatDate(asset.acquisitionDate)}
          icon={Wallet}
        />
        <StatCard
          title="Akumulasi Penyusutan"
          value={formatIDR(asset.accumulatedDepreciation)}
          description={
            asset.class === "fixed_asset"
              ? `${formatIDR(asset.monthlyDepreciation)} / bulan`
              : "Tidak disusutkan"
          }
          icon={Coins}
        />
        <StatCard
          title="Nilai Buku"
          value={formatIDR(asset.bookValue)}
          description={asset.class === "fixed_asset" ? "Aset tetap" : "Barang operasional"}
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
              asset.class === "fixed_asset" ? "Aset Tetap" : "Operasional",
            trackingLabel:
              asset.tracking === "unit" ? "Unit Serial" : "Kelompok/Lot",
            lot: asset.lot ?? "—",
            qty: `${asset.quantity} ${asset.unit}`,
            usefulLife:
              asset.usefulLifeMonths > 0
                ? `${asset.usefulLifeMonths} bulan`
                : "—",
            residual: formatIDR(asset.residualValue),
          },
        ]}
        getRowKey={(row) => row.id}
        columns={[
          { key: "code", header: "Kode", cell: (row) => row.code },
          { key: "name", header: "Nama", cell: (row) => row.name },
          { key: "category", header: "Kategori", cell: (row) => row.category },
          { key: "class", header: "Kelas", cell: (row) => row.classLabel },
          { key: "tracking", header: "Pelacakan", cell: (row) => row.trackingLabel },
          { key: "lot", header: "Lot", cell: (row) => row.lot },
          {
            key: "qty",
            header: "Qty",
            cell: (row) => row.qty,
            className: "text-right tabular-nums",
          },
          { key: "life", header: "Masa Manfaat", cell: (row) => row.usefulLife },
          {
            key: "residual",
            header: "Nilai Sisa",
            cell: (row) => row.residual,
            className: "text-right tabular-nums",
          },
        ]}
      />

      {asset.serialUnits && asset.serialUnits.length > 0 && (
        <div className="flex flex-col gap-2">
          <SectionTitle>Unit Serial</SectionTitle>
          <SimpleTable
            rows={asset.serialUnits}
            getRowKey={(row) => row.serial}
            columns={[
              { key: "serial", header: "Serial", cell: (row) => row.serial },
              { key: "condition", header: "Kondisi", cell: (row) => <StatusBadge status={row.condition} /> },
              {
                key: "location",
                header: "Lokasi",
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
              {recovery.progressPercent}% · sisa {formatIDR(recovery.remaining)}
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
        <SectionTitle>Riwayat Pemakaian</SectionTitle>
        <SimpleTable
          rows={usages}
          getRowKey={(row) => row.id}
          emptyMessage="Belum ada riwayat pemakaian."
          columns={[
            { key: "event", header: "Event", cell: (row) => eventCode(row.eventId) },
            { key: "out", header: "Keluar", cell: (row) => formatDate(row.outDate) },
            {
              key: "return",
              header: "Kembali",
              cell: (row) =>
                row.returnDate ? formatDate(row.returnDate) : "Belum kembali",
            },
            {
              key: "qty",
              header: "Qty",
              cell: (row) => row.qty,
              className: "text-right tabular-nums",
            },
            {
              key: "condition",
              header: "Kondisi Kembali",
              cell: (row) =>
                row.conditionOnReturn ? (
                  <StatusBadge status={row.conditionOnReturn} />
                ) : (
                  "—"
                ),
            },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Reservasi</SectionTitle>
        <SimpleTable
          rows={reservations}
          getRowKey={(row) => row.id}
          emptyMessage="Belum ada reservasi."
          columns={[
            { key: "event", header: "Event", cell: (row) => eventCode(row.eventId) },
            {
              key: "period",
              header: "Periode",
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
        <SectionTitle>Riwayat Perawatan</SectionTitle>
        <SimpleTable
          rows={jobs}
          getRowKey={(row) => row.id}
          emptyMessage="Belum ada pekerjaan perawatan."
          columns={[
            { key: "date", header: "Tanggal", cell: (row) => formatDate(row.date) },
            {
              key: "type",
              header: "Jenis",
              cell: (row) => <Badge variant="secondary-indigo">{formatLabel(row.type)}</Badge>,
            },
            { key: "description", header: "Deskripsi", cell: (row) => row.description },
            {
              key: "event",
              header: "Event",
              cell: (row) => (row.eventId ? eventCode(row.eventId) : "—"),
            },
            {
              key: "cost",
              header: "Biaya",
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
      title={`${asset.code} — ${asset.name}`}
      defaultTab="overview"
      action={
        <Link
          href="/assets?tabs=list"
          className={buttonVariants({ variant: "outline" })}
        >
          <ArrowLeft />
          Kembali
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
          label: "Ringkasan",
          content: overviewTab,
          action: (
            <AssetFormSheet
              trigger={
                <Button variant="outline">
                  <Pencil />
                  Edit Aset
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
          label: "Pemakaian",
          content: usageTab,
          action: <AssetMovementSheet />,
        },
        {
          value: "maintenance",
          label: "Perawatan",
          content: maintenanceTab,
          action: <MaintenanceFormSheet defaultLabel="Tambah Perawatan" />,
        },
      ]}
    />
  )
}

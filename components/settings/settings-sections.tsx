import { SimpleTable } from "@/components/common/simple-table"
import { StatusBadge } from "@/components/common/status-badge"
import { Timeline } from "@/components/common/timeline"
import { StatCard } from "@/components/common/stat-card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { events } from "@/lib/dummy-data/events"
import {
  accountingPeriods,
  journalEntries,
} from "@/lib/dummy-data/finance"
import {
  cashAccounts,
  costCategories,
  customers,
  ledgerAccounts,
  locations,
  policy,
  units,
  users,
  vendors,
} from "@/lib/dummy-data/master"
import type { UserRole } from "@/lib/dummy-data/types"
import { formatLabel, formatDate, formatIDR, formatPeriod } from "@/lib/format"
import {
  Building2,
  CalendarDays,
  CircleDot,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react"

const roleLabels: Record<UserRole, string> = {
  owner: "Pemilik",
  event_admin: "Admin Event",
  warehouse: "Gudang / Lapangan",
  finance: "Finance",
  auditor: "Pembaca / Auditor",
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <p className="text-sm font-medium">{children}</p>
}

export function SettingsGeneralSection() {
  const rows = [
    {
      key: "currency",
      label: "Mata uang",
      value: policy.currency,
    },
    {
      key: "timezone",
      label: "Zona waktu bisnis",
      value: policy.timezone,
    },
    {
      key: "capitalization",
      label: "Batas kapitalisasi aset",
      value: formatIDR(policy.capitalizationThreshold),
    },
    {
      key: "dpPolicy",
      label: "Kebijakan pembatalan",
      value: "DP hangus, tanpa refund",
    },
    {
      key: "depreciation",
      label: "Perlakuan penyusutan",
      value: "Beban periode bisnis (tidak dialokasikan ke HPP event)",
    },
    {
      key: "revenue",
      label: "Pengakuan pendapatan",
      value: "Saat jasa selesai dan hak tagihan tidak bersyarat",
    },
    {
      key: "inventory",
      label: "Penilaian persediaan",
      value: "Rata-rata bergerak per SKU",
    },
    {
      key: "audit",
      label: "Otorisasi",
      value: "Pemilik boleh self-approve transaksi sensitif",
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Badan Usaha"
          value="Rencana Dekorasi"
          description="1 badan usaha aktif"
          icon={Building2}
        />
        <StatCard
          title="Zona Waktu"
          value={policy.timezone}
          description="Waktu bisnis & posting"
          icon={ShieldCheck}
        />
        <StatCard
          title="Batas Kapitalisasi"
          value={formatIDR(policy.capitalizationThreshold)}
          description="Di atas ini masuk aset tetap"
          icon={Wallet}
        />
        <StatCard
          title="Pengguna Aktif"
          value={users.filter((user) => user.active).length}
          description={`${customers.length} pelanggan · ${vendors.length} vendor`}
          icon={Users}
        />
      </div>

      <Alert>
        <AlertTitle>Kebijakan aktif (Tahap 0)</AlertTitle>
        <AlertDescription>
          Kebijakan di bawah ini disetujui pemilik dan dipakai sebagai acuan
          perhitungan laporan pada dummy data.
        </AlertDescription>
      </Alert>

      <SimpleTable
        rows={rows}
        getRowKey={(row) => row.key}
        columns={[
          { key: "label", header: "Parameter", cell: (row) => row.label },
          { key: "value", header: "Nilai Aktif", cell: (row) => row.value },
        ]}
      />
    </div>
  )
}

export function SettingsUsersSection() {
  return (
    <div className="flex flex-col gap-4">
      <SimpleTable
        rows={users}
        getRowKey={(row) => row.id}
        columns={[
          { key: "name", header: "Nama", cell: (row) => row.name },
          { key: "email", header: "Email", cell: (row) => row.email },
          {
            key: "role",
            header: "Peran",
            cell: (row) => (
              <Badge variant="secondary-indigo">{roleLabels[row.role]}</Badge>
            ),
          },
          {
            key: "active",
            header: "Status",
            cell: (row) => (
              <StatusBadge status={row.active ? "active" : "inactive"} />
            ),
          },
        ]}
      />
    </div>
  )
}

export function SettingsAccountsSection() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <SectionTitle>Rekening Kas / Bank</SectionTitle>
        <SimpleTable
          rows={cashAccounts}
          getRowKey={(row) => row.id}
          columns={[
            { key: "code", header: "Kode", cell: (row) => row.code },
            { key: "name", header: "Nama", cell: (row) => row.name },
            {
              key: "type",
              header: "Tipe",
              cell: (row) => (
                <StatusBadge status={row.type} />
              ),
            },
            {
              key: "opening",
              header: "Saldo Awal",
              cell: (row) => formatIDR(row.openingBalance),
              className: "text-right tabular-nums",
            },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Bagan Akun Buku Besar (CoA)</SectionTitle>
        <SimpleTable
          rows={ledgerAccounts}
          getRowKey={(row) => row.id}
          columns={[
            { key: "code", header: "Kode", cell: (row) => row.code },
            { key: "name", header: "Nama Akun", cell: (row) => row.name },
            {
              key: "type",
              header: "Tipe",
              cell: (row) => <Badge variant="secondary-indigo">{formatLabel(row.type)}</Badge>,
            },
            {
              key: "normal",
              header: "Saldo Normal",
              cell: (row) => row.normalBalance,
            },
          ]}
        />
      </div>
    </div>
  )
}

export function SettingsMasterSection() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <SectionTitle>Lokasi</SectionTitle>
        <SimpleTable
          rows={locations}
          getRowKey={(row) => row.id}
          columns={[
            { key: "code", header: "Kode", cell: (row) => row.code },
            { key: "name", header: "Nama Lokasi", cell: (row) => row.name },
            {
              key: "type",
              header: "Tipe",
              cell: (row) => (
                <Badge variant="secondary-indigo">
                  {row.type === "warehouse" ? "Gudang" : "Lokasi Event"}
                </Badge>
              ),
            },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Satuan & Konversi</SectionTitle>
        <SimpleTable
          rows={units}
          getRowKey={(row) => row.id}
          columns={[
            { key: "code", header: "Kode", cell: (row) => row.code },
            { key: "name", header: "Nama", cell: (row) => row.name },
            {
              key: "base",
              header: "Satuan Dasar",
              cell: (row) =>
                row.baseUnitId
                  ? units.find((unit) => unit.id === row.baseUnitId)?.name ??
                    row.baseUnitId
                  : "—",
            },
            {
              key: "conversion",
              header: "Konversi",
              cell: (row) =>
                row.conversionFactor ? `× ${row.conversionFactor}` : "—",
            },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Kategori Biaya & Barang</SectionTitle>
        <SimpleTable
          rows={costCategories}
          getRowKey={(row) => row.id}
          columns={[
            { key: "code", header: "Kode", cell: (row) => row.code },
            { key: "name", header: "Nama Kategori", cell: (row) => row.name },
            {
              key: "group",
              header: "Grup",
              cell: (row) => <Badge variant="secondary-indigo">{formatLabel(row.group)}</Badge>,
            },
          ]}
        />
      </div>
    </div>
  )
}

export function SettingsAuditSection() {
  const auditRows = [
    ...events.flatMap((event) =>
      event.activities.map((activity) => ({
        id: `audit-${event.id}-${activity.id}`,
        date: activity.date,
        actor: activity.actor,
        module: "Event",
        action: activity.title,
        description: `${event.code} — ${activity.description}`,
      }))
    ),
    ...journalEntries
      .filter((journal) => journal.status === "Reversed")
      .map((journal) => ({
        id: `audit-${journal.id}`,
        date: journal.date,
        actor: "Sinta Maharani",
        module: "Finance",
        action: "Reversal jurnal",
        description: `${journal.number} — ${journal.description}`,
      })),
    ...accountingPeriods
      .filter((period) => period.status === "Closed")
      .map((period) => ({
        id: `audit-period-${period.period}`,
        date: period.closedAt ?? `${period.period}-01`,
        actor: "Rina Wijaya",
        module: "Finance",
        action: "Tutup periode",
        description: `Periode ${formatPeriod(period.period)} ditutup.`,
      })),
  ].sort((a, b) => b.date.localeCompare(a.date))

  return (
    <div className="flex flex-col gap-4">
      <Timeline
        className="rounded-lg border p-4"
        items={auditRows.map((row, index) => ({
          id: row.id,
          title: `${row.action} · ${row.module}`,
          description: row.description,
          time: `${formatDate(row.date)} · ${row.actor}`,
          icon:
            row.module === "Finance" ? (
              <Wallet />
            ) : row.module === "Event" ? (
              <CalendarDays />
            ) : (
              <CircleDot />
            ),
          tone: index === auditRows.length - 1 ? "outline" : "solid",
        }))}
      />
    </div>
  )
}

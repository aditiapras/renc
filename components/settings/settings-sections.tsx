"use client"

import { useDb } from "@/lib/convex-data"
import { SimpleTable } from "@/components/common/simple-table"
import { StatusBadge } from "@/components/common/status-badge"
import { Timeline } from "@/components/common/timeline"
import { StatCard } from "@/components/common/stat-card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import type { UserRole } from "@/lib/dummy-data/types"
import { formatLabel, formatDate, formatIDR, formatPeriod } from "@/lib/format"
import {
  Building2,
  CalendarDays,
  CircleDot,
  Info,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react"

const roleLabels: Record<UserRole, string> = {
  owner: "Owner",
  event_admin: "Event Admin",
  warehouse: "Warehouse / Field",
  finance: "Finance",
  auditor: "Viewer / Auditor",
}

function useSettingsData() {
  const db = useDb()
  return { ...db }
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  const { events, accountingPeriods, journalEntries, cashAccounts, costCategories, customers, ledgerAccounts, locations, policy, units, users, vendors } = useSettingsData()
  return <p className="text-sm font-medium">{children}</p>
}

export function SettingsGeneralSection() {
  const { events, accountingPeriods, journalEntries, cashAccounts, costCategories, customers, ledgerAccounts, locations, policy, units, users, vendors } = useSettingsData()
  const rows = [
    {
      key: "currency",
      label: "Currency",
      value: policy.currency,
    },
    {
      key: "timezone",
      label: "Business timezone",
      value: policy.timezone,
    },
    {
      key: "capitalization",
      label: "Asset capitalization threshold",
      value: formatIDR(policy.capitalizationThreshold),
    },
    {
      key: "dpPolicy",
      label: "Cancellation Policy",
      value: "DP forfeited, no refund",
    },
    {
      key: "depreciation",
      label: "Depreciation treatment",
      value: "Business period expense (not allocated to event COGS)",
    },
    {
      key: "revenue",
      label: "Revenue recognition",
      value: "When service is complete and the right to invoice is unconditional",
    },
    {
      key: "audit",
      label: "Authorization",
      value: "Owner may self-approve sensitive transactions",
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Business Entity"
          value="Rencana Dekorasi"
          description="1 active business entity"
          icon={Building2}
        />
        <StatCard
          title="Timezone"
          value={policy.timezone}
          description="Business & posting time"
          icon={ShieldCheck}
        />
        <StatCard
          title="Capitalization Threshold"
          value={formatIDR(policy.capitalizationThreshold)}
          description="Above this amount is capitalized as a fixed asset"
          icon={Wallet}
        />
        <StatCard
          title="Active Users"
          value={users.filter((user) => user.active).length}
          description={`${customers.length} customers · ${vendors.length} vendors`}
          icon={Users}
        />
      </div>

      <Alert variant="info">
        <Info />
        <AlertTitle>Active Policies (Stage 0)</AlertTitle>
        <AlertDescription>
          The policies below are approved by the owner and used as the basis for
          report calculations in the dummy data.
        </AlertDescription>
      </Alert>

      <SimpleTable
        rows={rows}
        getRowKey={(row) => row.key}
        columns={[
          { key: "label", header: "Parameter", cell: (row) => row.label },
          { key: "value", header: "Active Value", cell: (row) => row.value },
        ]}
      />
    </div>
  )
}

export function SettingsUsersSection() {
  const { events, accountingPeriods, journalEntries, cashAccounts, costCategories, customers, ledgerAccounts, locations, policy, units, users, vendors } = useSettingsData()
  return (
    <div className="flex flex-col gap-4">
      <SimpleTable
        rows={users}
        getRowKey={(row) => row.id}
        columns={[
          { key: "name", header: "Name", cell: (row) => row.name },
          { key: "email", header: "Email", cell: (row) => row.email },
          {
            key: "role",
            header: "Role",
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
  const { events, accountingPeriods, journalEntries, cashAccounts, costCategories, customers, ledgerAccounts, locations, policy, units, users, vendors } = useSettingsData()
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <SectionTitle>Cash / Bank Accounts</SectionTitle>
        <SimpleTable
          rows={cashAccounts}
          getRowKey={(row) => row.id}
          columns={[
            { key: "code", header: "Code", cell: (row) => row.code },
            { key: "name", header: "Name", cell: (row) => row.name },
            {
              key: "type",
              header: "Type",
              cell: (row) => (
                <StatusBadge status={row.type} />
              ),
            },
            {
              key: "opening",
              header: "Opening Balance",
              cell: (row) => formatIDR(row.openingBalance),
              className: "text-right tabular-nums",
            },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Chart of Accounts (CoA)</SectionTitle>
        <SimpleTable
          rows={ledgerAccounts}
          getRowKey={(row) => row.id}
          columns={[
            { key: "code", header: "Code", cell: (row) => row.code },
            { key: "name", header: "Account Name", cell: (row) => row.name },
            {
              key: "type",
              header: "Type",
              cell: (row) => <Badge variant="secondary-indigo">{formatLabel(row.type)}</Badge>,
            },
            {
              key: "normal",
              header: "Normal Balance",
              cell: (row) => row.normalBalance,
            },
          ]}
        />
      </div>
    </div>
  )
}

export function SettingsMasterSection() {
  const { events, accountingPeriods, journalEntries, cashAccounts, costCategories, customers, ledgerAccounts, locations, policy, units, users, vendors } = useSettingsData()
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <SectionTitle>Locations</SectionTitle>
        <SimpleTable
          rows={locations}
          getRowKey={(row) => row.id}
          columns={[
            { key: "code", header: "Code", cell: (row) => row.code },
            { key: "name", header: "Location Name", cell: (row) => row.name },
            {
              key: "type",
              header: "Type",
              cell: (row) => (
                <Badge variant="secondary-indigo">
                  {row.type === "warehouse" ? "Warehouse" : "Event Location"}
                </Badge>
              ),
            },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Units & Conversion</SectionTitle>
        <SimpleTable
          rows={units}
          getRowKey={(row) => row.id}
          columns={[
            { key: "code", header: "Code", cell: (row) => row.code },
            { key: "name", header: "Name", cell: (row) => row.name },
            {
              key: "base",
              header: "Base Unit",
              cell: (row) =>
                row.baseUnitId
                  ? units.find((unit) => unit.id === row.baseUnitId)?.name ??
                    row.baseUnitId
                  : "-",
            },
            {
              key: "conversion",
              header: "Conversion",
              cell: (row) =>
                row.conversionFactor ? `× ${row.conversionFactor}` : "-",
            },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Cost & Item Categories</SectionTitle>
        <SimpleTable
          rows={costCategories}
          getRowKey={(row) => row.id}
          columns={[
            { key: "code", header: "Code", cell: (row) => row.code },
            { key: "name", header: "Category Name", cell: (row) => row.name },
            {
              key: "group",
              header: "Group",
              cell: (row) => <Badge variant="secondary-indigo">{formatLabel(row.group)}</Badge>,
            },
          ]}
        />
      </div>
    </div>
  )
}

export function buildAuditRows(db: ReturnType<typeof useSettingsData>) {
  const { events, accountingPeriods, journalEntries } = db
  return [
    ...events.flatMap((event) =>
      event.activities.map((activity) => ({
        id: `audit-${event.id}-${activity.id}`,
        date: activity.date,
        actor: activity.actor,
        module: "Event",
        action: activity.title,
        description: `${event.code} - ${activity.description}`,
      }))
    ),
    ...journalEntries
      .filter((journal) => journal.status === "Reversed")
      .map((journal) => ({
        id: `audit-${journal.id}`,
        date: journal.date,
        actor: "Sinta Maharani",
        module: "Finance",
        action: "Journal reversal",
        description: `${journal.number} - ${journal.description}`,
      })),
    ...accountingPeriods
      .filter((period) => period.status === "Closed")
      .map((period) => ({
        id: `audit-period-${period.period}`,
        date: period.closedAt ?? `${period.period}-01`,
        actor: "Rina Wijaya",
        module: "Finance",
        action: "Close Period",
        description: `Period ${formatPeriod(period.period)} closed.`,
      })),
  ].sort((a, b) => b.date.localeCompare(a.date))
}

export function SettingsAuditSection() {
  const data = useSettingsData()
  const auditRows = buildAuditRows(data)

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

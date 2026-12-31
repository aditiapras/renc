"use client"

import { useDb } from "@/lib/convex-data"
import { useTranslations } from "next-intl"
import { SimpleTable } from "@/components/common/simple-table"
import { StatusBadge } from "@/components/common/status-badge"
import { Timeline } from "@/components/common/timeline"
import { StatCard } from "@/components/common/stat-card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { formatDate, formatIDR, formatPeriod } from "@/lib/format"
import {
  Building2,
  CalendarDays,
  CircleDot,
  Info,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react"
import {
  useCostGroupLabel,
  useLedgerAccountTypeLabel,
  useLocationTypeLabel,
  useNormalBalanceLabel,
  useUserRoleLabel,
} from "@/lib/i18n-labels"

function useSettingsData() {
  const db = useDb()
  return { ...db }
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  const { events, accountingPeriods, journalEntries, cashAccounts, costCategories, customers, ledgerAccounts, locations, policy, units, users, vendors } = useSettingsData()
  return <p className="text-sm font-medium">{children}</p>
}

export function SettingsGeneralSection() {
  const t = useTranslations("settings.general")
  const { events, accountingPeriods, journalEntries, cashAccounts, costCategories, customers, ledgerAccounts, locations, policy, units, users, vendors } = useSettingsData()
  const rows = [
    {
      key: "currency",
      label: t("rows.currency"),
      value: policy.currency,
    },
    {
      key: "timezone",
      label: t("rows.timezone"),
      value: policy.timezone,
    },
    {
      key: "capitalization",
      label: t("rows.capitalization"),
      value: formatIDR(policy.capitalizationThreshold),
    },
    {
      key: "dpPolicy",
      label: t("rows.dpPolicy"),
      value: t("rows.dpPolicyValue"),
    },
    {
      key: "depreciation",
      label: t("rows.depreciation"),
      value: t("rows.depreciationValue"),
    },
    {
      key: "revenue",
      label: t("rows.revenue"),
      value: t("rows.revenueValue"),
    },
    {
      key: "audit",
      label: t("rows.authorization"),
      value: t("rows.authorizationValue"),
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title={t("businessEntity")}
          value="Rencana Dekorasi"
          description={t("entityDescription")}
          icon={Building2}
        />
        <StatCard
          title="Timezone"
          value={policy.timezone}
          description={t("timezoneDescription")}
          icon={ShieldCheck}
        />
        <StatCard
          title={t("capitalizationThreshold")}
          value={formatIDR(policy.capitalizationThreshold)}
          description={t("capitalizationDescription")}
          icon={Wallet}
        />
        <StatCard
          title={t("activeUsers")}
          value={users.filter((user) => user.active).length}
          description={t("usersDescription", {
            customers: customers.length,
            vendors: vendors.length,
          })}
          icon={Users}
        />
      </div>

      <Alert variant="info">
        <Info />
        <AlertTitle>{t("alertTitle")}</AlertTitle>
        <AlertDescription>{t("alertDescription")}</AlertDescription>
      </Alert>

      <SimpleTable
        rows={rows}
        getRowKey={(row) => row.key}
        columns={[
          { key: "label", header: t("parameter"), cell: (row) => row.label },
          { key: "value", header: t("activeValue"), cell: (row) => row.value },
        ]}
      />
    </div>
  )
}

export function SettingsUsersSection() {
  const t = useTranslations("settings.users")
  const userRoleLabel = useUserRoleLabel()
  const { events, accountingPeriods, journalEntries, cashAccounts, costCategories, customers, ledgerAccounts, locations, policy, units, users, vendors } = useSettingsData()
  return (
    <div className="flex flex-col gap-4">
      <SimpleTable
        rows={users}
        getRowKey={(row) => row.id}
        columns={[
          { key: "name", header: t("columns.name"), cell: (row) => row.name },
          { key: "email", header: t("columns.email"), cell: (row) => row.email },
          {
            key: "role",
            header: t("columns.role"),
            cell: (row) => (
              <Badge variant="secondary-indigo">{userRoleLabel(row.role)}</Badge>
            ),
          },
          {
            key: "active",
            header: t("columns.status"),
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
  const t = useTranslations("settings.accounts")
  const ledgerAccountTypeLabel = useLedgerAccountTypeLabel()
  const normalBalanceLabel = useNormalBalanceLabel()
  const { events, accountingPeriods, journalEntries, cashAccounts, costCategories, customers, ledgerAccounts, locations, policy, units, users, vendors } = useSettingsData()
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <SectionTitle>{t("cashTitle")}</SectionTitle>
        <SimpleTable
          rows={cashAccounts}
          getRowKey={(row) => row.id}
          columns={[
            { key: "code", header: t("columns.code"), cell: (row) => row.code },
            { key: "name", header: t("columns.name"), cell: (row) => row.name },
            {
              key: "type",
              header: t("columns.type"),
              cell: (row) => (
                <StatusBadge status={row.type} />
              ),
            },
            {
              key: "opening",
              header: t("columns.opening"),
              cell: (row) => formatIDR(row.openingBalance),
              className: "text-right tabular-nums",
            },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>{t("coaTitle")}</SectionTitle>
        <SimpleTable
          rows={ledgerAccounts}
          getRowKey={(row) => row.id}
          columns={[
            { key: "code", header: t("columns.code"), cell: (row) => row.code },
            { key: "name", header: t("accountName"), cell: (row) => row.name },
            {
              key: "type",
              header: t("columns.type"),
              cell: (row) => <Badge variant="secondary-indigo">{ledgerAccountTypeLabel(row.type)}</Badge>,
            },
            {
              key: "normal",
              header: t("normalBalance"),
              cell: (row) => normalBalanceLabel(row.normalBalance),
            },
          ]}
        />
      </div>
    </div>
  )
}

export function SettingsMasterSection() {
  const t = useTranslations("settings.master")
  const locationTypeLabel = useLocationTypeLabel()
  const costGroupLabel = useCostGroupLabel()
  const { events, accountingPeriods, journalEntries, cashAccounts, costCategories, customers, ledgerAccounts, locations, policy, units, users, vendors } = useSettingsData()
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <SectionTitle>{t("locations")}</SectionTitle>
        <SimpleTable
          rows={locations}
          getRowKey={(row) => row.id}
          columns={[
            { key: "code", header: t("columns.code"), cell: (row) => row.code },
            { key: "name", header: t("locationName"), cell: (row) => row.name },
            {
              key: "type",
              header: t("columns.type"),
              cell: (row) => (
                <Badge variant="secondary-indigo">
                  {locationTypeLabel(row.type)}
                </Badge>
              ),
            },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>{t("units")}</SectionTitle>
        <SimpleTable
          rows={units}
          getRowKey={(row) => row.id}
          columns={[
            { key: "code", header: t("columns.code"), cell: (row) => row.code },
            { key: "name", header: t("columns.name"), cell: (row) => row.name },
            {
              key: "base",
              header: t("baseUnit"),
              cell: (row) =>
                row.baseUnitId
                  ? units.find((unit) => unit.id === row.baseUnitId)?.name ??
                    row.baseUnitId
                  : "-",
            },
            {
              key: "conversion",
              header: t("conversion"),
              cell: (row) =>
                row.conversionFactor ? `× ${row.conversionFactor}` : "-",
            },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>{t("categories")}</SectionTitle>
        <SimpleTable
          rows={costCategories}
          getRowKey={(row) => row.id}
          columns={[
            { key: "code", header: t("columns.code"), cell: (row) => row.code },
            { key: "name", header: t("categoryName"), cell: (row) => row.name },
            {
              key: "group",
              header: t("group"),
              cell: (row) => <Badge variant="secondary-indigo">{costGroupLabel(row.group)}</Badge>,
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

"use client"

import * as React from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { Trash2 } from "lucide-react"
import {
  ArrowLeft,
  Banknote,
  Boxes,
  CalendarDays,
  CheckCircle2,
  CircleDot,
  Download,
  Info,
  Link2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  TriangleAlert,
  Users,
  Wallet,
  XCircle,
} from "lucide-react"

import { Tag, Calendar } from "@keyline-icons/react/two-tone"

import {
  ContractFormSheet,
  EventFormSheet,
  EventStageActions,
  ConsumableFormSheet,
  PaymentFormDialog,
  RentalFormSheet,
} from "@/components/forms/forms"
import { ConfirmDeleteDialog } from "@/components/common/confirm-delete-dialog"
import { mutate, errorMessage, syncDerived } from "@/lib/convex-client"
import { api } from "@/convex/_generated/api"
import {
  useAssetUsages,
  useAssets,
  useCashTransactions,
  useCostCategories,
  useCustomerDeposits,
  useCustomerInvoices,
  useCustomers,
  useJournalEntries,
  useRentalOrders,
  useReceipts,
  useVendors,
} from "@/lib/convex-data"
import { SectionAction, SectionHeader } from "@/components/common/section-header"
import { downloadCsv } from "@/components/common/export-csv"
import {
  budgetLineActual,
  eventActual,
  liveEventHpp,
  eventAssetCost,
} from "@/lib/event-costing"
import { EventAssetTable } from "@/components/events/event-asset-table"
import { EventBudgetTable } from "@/components/events/event-budget-table"
import { EventConsumableTable, EventDirectCostTable } from "@/components/events/event-item-tables"
import { EventV2ActionMenu } from "@/components/events/event-v2-action-menu"
import { EventV2Tabs } from "@/components/events/event-v2-tabs"
import { SimpleTable } from "@/components/common/simple-table"
import { Timeline } from "@/components/common/timeline"
import { StatusBadge } from "@/components/common/status-badge"
import { TabbedPage } from "@/components/common/tabbed-page"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import type {
  AssetUsage,
  EventRecord,
  RentalOrder,
} from "@/lib/dummy-data/types"
import {
  formatCompactIDR,
  formatDate,
  formatIDR,
  formatMargin,
  formatQty,
  QTY_SCALE,
} from "@/lib/format"
import { cn } from "cn"
import { getBadgeVariant } from "@/components/common/badge-variants"
import { useEventTypeLabel, useTxTypeLabel } from "@/lib/i18n-labels"

function InfoStat({
  label,
  value,
  description,
  icon: Icon,
}: {
  label: string
  value: React.ReactNode
  description?: string
  icon?: React.ElementType
}) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border p-4">
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <p className="font-poppins text-xl leading-tight">{value}</p>
        {description && (
          <p className="mt-1 text-xs text-muted-foreground">{description}</p>
        )}
      </div>
      {Icon && (
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <Icon className="size-4" />
        </div>
      )}
    </div>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <p className="text-sm font-medium">{children}</p>
}

function V2InfoRow({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-3 text-sm">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="min-w-0 text-right font-medium">{children}</span>
    </div>
  )
}

export function EventDetailView({
  event,
  variant = "default",
}: {
  event: EventRecord
  variant?: "default" | "v2"
}) {
  const assetUsages = useAssetUsages()
  const assets = useAssets()
  const cashTransactions = useCashTransactions()
  const customerDeposits = useCustomerDeposits()
  const customerInvoices = useCustomerInvoices()
  const journalEntries = useJournalEntries()
  const rentalOrders = useRentalOrders()
  const receipts = useReceipts()
  const costCategories = useCostCategories()
  const customers = useCustomers()
  const vendors = useVendors()
  const tDetail = useTranslations("events.detail")
  const tContract = useTranslations("events.contract")
  const tBudget = useTranslations("events.budget")
  const tItems = useTranslations("events.items")
  const tAsset = useTranslations("events.items.asset")
  const tCosting = useTranslations("events.costing")
  const tBilling = useTranslations("events.billing")
  const tHistory = useTranslations("events.history")
  const eventTypeLabel = useEventTypeLabel()
  const txTypeLabel = useTxTypeLabel()
  const customer = customers.find((item) => item.id === event.customerId)
  // BETA-053: error validasi tabel inline ditampilkan sebagai banner di dalam
  // halaman (bukan alert beruntun). Di-refresh hanya saat baris berikutnya valid.
  const [inlineError, setInlineError] = React.useState<string | null>(null)

  const patchEvent = async (patch: Partial<EventRecord>) => {
    const clean = Object.fromEntries(
      Object.entries(patch).filter(([, value]) => value !== undefined)
    )
    try {
      await mutate(api.events.update, { id: event.id, ...clean })
      await syncDerived()
      setInlineError(null)
    } catch (error) {
      const message = errorMessage(error) || tDetail("errors.saveEvent")
      setInlineError(message)
    }
  }
  // Edit baris pemakaian aset lewat CRUD Convex (allocatedCost & conflict dihitung server).
  const saveUsages = async (rows: AssetUsage[]) => {
    try {
      const before = assetUsages.filter((row) => row.eventId === event.id)
      const beforeIds = new Set(before.map((row) => row.id))
      const nextIds = new Set(rows.map((row) => row.id))
      for (const old of before) {
        if (!nextIds.has(old.id)) await mutate(api.assetUsages.remove, { id: old.id })
      }
      for (const row of rows) {
        const payload = {
          assetId: row.assetId,
          eventId: row.eventId || event.id,
          startDate: row.startDate,
          endDate: row.endDate,
          outDate: row.outDate || undefined,
          returnDate: row.returnDate || undefined,
          qty: row.qty,
          conditionOnReturn: row.returnDate ? row.conditionOnReturn : undefined,
          notes: row.notes || undefined,
        }
        if (beforeIds.has(row.id)) {
          await mutate(api.assetUsages.update, { id: row.id, ...payload })
        } else {
          await mutate(api.assetUsages.create, { id: row.id, ...payload })
        }
      }
      await syncDerived()
    } catch (error) {
      window.alert(errorMessage(error) || tDetail("errors.saveUsage"))
    }
  }
  const latestContract =
    event.contractVersions[event.contractVersions.length - 1]
  const totalDiscount = event.contractVersions.reduce(
    (total, version) => total + version.discount,
    0
  )
  const baselineTotal = event.budgetLines.reduce(
    (total, line) => total + line.baselineAmount,
    0
  )
  const revisedTotal = event.budgetLines.reduce(
    (total, line) => total + line.revisedAmount,
    0
  )
  const eventUsages = assetUsages.filter((usage) => usage.eventId === event.id)
  const assetCost = eventAssetCost(event, assetUsages)
  const assetCostLineId = "__asset_usage__"
  const assetCostLine: EventRecord["budgetLines"][number] = {
    id: assetCostLineId,
    categoryId: "",
    description: tBudget("assetUsageLine"),
    baselineAmount: 0,
    revisedAmount: 0,
    actualAmount: 0,
  }
  const budgetRows = eventUsages.length
    ? [...event.budgetLines, assetCostLine]
    : event.budgetLines
  const actualTotal = eventActual(event, assetUsages, rentalOrders, receipts)
  const actualOf = (line: EventRecord["budgetLines"][number]) =>
    line.id === assetCostLineId
      ? assetCost
      : budgetLineActual(line, event, rentalOrders)
  const liveHpp = liveEventHpp(event, assetUsages, rentalOrders, receipts)
  const totalActual = event.recognizedRevenue > 0 ? liveHpp : actualTotal

  const eventRentals = rentalOrders.filter((order) => order.eventId === event.id)
  // BETA-025 / BETA-051: rental yang sudah dibayar tidak boleh dihapus — kas deposit dan
  // pembayaran tagihan akan menjadi yatim. Selesaikan lewat Record Return.
  const rentalHasPayments = (id: string) => {
    const order = rentalOrders.find((row) => row.id === id)
    return cashTransactions.some(
      (tx) =>
        tx.status === "posted" &&
        tx.type === "payment" &&
        (tx.description === `Deposit rental ${order?.number}` ||
          tx.description === `Bayar tagihan VB-${order?.number}` ||
          tx.billId === `auto-vb:rental:${id}`)
    )
  }
  const rentalDeleteBlockedMessage = tDetail("rentalBlocked")
  const deleteRental = async (id: string) => {
    if (rentalHasPayments(id)) {
      window.alert(rentalDeleteBlockedMessage)
      return
    }
    try {
      await mutate(api.rentalOrders.remove, { id })
      await syncDerived()
    } catch (error) {
      window.alert(errorMessage(error) || tDetail("errors.deleteRental"))
    }
  }
  const deleteBlockedBy = (line: EventRecord["budgetLines"][number]) => {
    const consumables = (event.consumables ?? []).filter((item) => item.budgetLineId === line.id).length
    const directCosts = (event.directCosts ?? []).filter((item) => item.budgetLineId === line.id).length
    const rentals = eventRentals.filter((order) => order.budgetLineId === line.id).length
    if (consumables + directCosts + rentals === 0) return undefined
    return tDetail("budgetLineInUse")
  }
  const eventInvoices = customerInvoices.filter(
    (invoice) => invoice.eventId === event.id
  )
  const eventDeposits = customerDeposits.filter(
    (deposit) => deposit.eventId === event.id
  )
  const eventCash = cashTransactions.filter(
    (transaction) => transaction.eventId === event.id
  )
  const eventJournals = journalEntries.filter(
    (journal) => journal.eventId === event.id
  )

  const outstandingInvoice = eventInvoices.reduce(
    (total, invoice) => total + (invoice.amount - invoice.paidAmount),
    0
  )
  const cashIn = eventCash
    .filter((transaction) => transaction.type === "receipt")
    .reduce((total, transaction) => total + transaction.amount, 0)
  const depositReceived =
    eventDeposits.reduce((total, deposit) => total + deposit.amount, 0) ||
    event.dpReceived

  const categoryName = (categoryId: string) =>
    costCategories.find((category) => category.id === categoryId)?.name ??
    categoryId

  const assetName = (assetId: string) =>
    assets.find((asset) => asset.id === assetId)?.name ?? assetId

  const contractTab = (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <InfoStat
          label={tContract("value")}
          value={formatIDR(event.contractValue)}
          icon={Wallet}
        />
        <InfoStat
          label={tContract("totalDiscount")}
          value={formatIDR(totalDiscount)}
          icon={Banknote}
        />
        <InfoStat
          label={tContract("netValue")}
          value={formatIDR(latestContract?.netValue ?? event.contractValue)}
          description={tContract("latestVersion", { version: latestContract?.version ?? 1 })}
          icon={Banknote}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionHeader
          title={tContract("versionHistory")}
          action={
            <ContractFormSheet eventId={event.id}
              trigger={
                <SectionAction icon={Pencil}>{tContract("revise")}</SectionAction>
              }
            />
          }
        />
        <SimpleTable
          rows={event.contractVersions}
          getRowKey={(row) => row.id}
          columns={[
            { key: "version", header: tContract("columns.version"), cell: (row) => `v${row.version}` },
            {
              key: "number",
              header: tContract("columns.number"),
              cell: (row) => row.number || <span className="text-muted-foreground">-</span>,
            },
            {
              key: "date",
              header: tContract("columns.date"),
              cell: (row) => formatDate(row.date),
            },
            {
              key: "original",
              header: tContract("columns.original"),
              cell: (row) => formatIDR(row.originalValue),
              className: "text-right tabular-nums",
            },
            {
              key: "discount",
              header: tContract("columns.discount"),
              cell: (row) => formatIDR(row.discount),
              className: "text-right tabular-nums",
            },
            {
              key: "net",
              header: tContract("columns.net"),
              cell: (row) => formatIDR(row.netValue),
              className: "text-right tabular-nums",
            },
            { key: "notes", header: tContract("columns.notes"), cell: (row) => row.notes },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionHeader
          title={tContract("paymentSchedule")}
          action={
            <ContractFormSheet eventId={event.id}
              trigger={<SectionAction>{tContract("setTerms")}</SectionAction>}
            />
          }
        />
        <SimpleTable
          rows={event.paymentTerms}
          getRowKey={(row) => row.id}
          columns={[
            { key: "label", header: tContract("termLabel"), cell: (row) => row.label },
            {
              key: "amount",
              header: tContract("termAmount"),
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            {
              key: "due",
              header: tContract("termDue"),
              cell: (row) => formatDate(row.dueDate),
            },
            {
              key: "status",
              header: tContract("termStatus"),
              cell: (row) => (
                <StatusBadge dimension="payment" status={row.status} />
              ),
            },
          ]}
        />
      </div>

      <Alert variant="warning">
        <TriangleAlert />
        <AlertTitle>{tContract("cancellationPolicyTitle")}</AlertTitle>
        <AlertDescription>{tContract("cancellationPolicy")}</AlertDescription>
      </Alert>
    </div>
  )

  const budgetTab = (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-4">
        <InfoStat label={tBudget("baseline")} value={formatCompactIDR(baselineTotal)} />
        <InfoStat label={tBudget("revised")} value={formatCompactIDR(revisedTotal)} />
        <InfoStat label={tBudget("actual")} value={formatCompactIDR(actualTotal)} />
        <InfoStat
          label={tBudget("variance")}
          value={formatCompactIDR(actualTotal - baselineTotal)}
          description={
            actualTotal > baselineTotal ? tBudget("overBudget") : tBudget("withinBudget")
          }
        />
      </div>
      <EventBudgetTable
        rows={event.budgetLines}
        onRowsChange={(budgetLines) => patchEvent({ budgetLines })}
        actualOf={(line) => budgetLineActual(line, event, rentalOrders)}
        deleteBlockedBy={deleteBlockedBy}
      />
      {event.budgetTarget != null && baselineTotal > event.budgetTarget && (
        <Alert variant="warning">
          <TriangleAlert />
          <AlertTitle>{tBudget("targetExceededTitle")}</AlertTitle>
          <AlertDescription>
            {tBudget("targetExceeded", {
              total: formatIDR(baselineTotal),
              target: formatIDR(event.budgetTarget),
            })}
          </AlertDescription>
        </Alert>
      )}
      {assetCost > 0 && (
        <p className="text-sm text-muted-foreground">
          {tBudget("assetUsageNote", { amount: formatIDR(assetCost) })}
        </p>
      )}
    </div>
  )

  const itemsTab = (
    <div className="flex flex-col gap-4">

      <EventAssetTable
        rows={eventUsages}
        eventDate={event.eventDate}
        setupDate={event.setupDate}
        teardownDate={event.teardownDate}
        onRowsChange={saveUsages}
      />

      <EventConsumableTable
        rows={event.consumables ?? []}
        budgetLines={event.budgetLines}
        defaultDate={event.eventDate}
        onRowsChange={(consumables) => patchEvent({ consumables })}
      />

      <div className="flex flex-col gap-2">
        <SectionHeader
          title={tItems("vendorRentals")}
          action={
            <RentalFormSheet eventId={event.id}
              trigger={<SectionAction icon={Plus}>{tItems("createRental")}</SectionAction>}
            />
          }
        />
        <SimpleTable
          rows={eventRentals}
          getRowKey={(row) => row.id}
          emptyMessage={tItems("rentalsEmpty")}
          columns={[
            { key: "number", header: tItems("rentalNumber"), cell: (row) => row.number },
            {
              key: "budget",
              header: tItems("budgetLine"),
              cell: (row) => {
                const line = event.budgetLines.find((item) => item.id === row.budgetLineId)
                return line ? categoryName(line.categoryId) : "-"
              },
            },
            {
              key: "vendor",
              header: tItems("vendor"),
              cell: (row) => vendors.find((vendor) => vendor.id === row.vendorId)?.name ?? row.vendorId,
            },
            {
              key: "period",
              header: tItems("period"),
              cell: (row) => `${formatDate(row.startDate)} – ${formatDate(row.endDate)}`,
            },
            {
              key: "total",
              header: tItems("total"),
              cell: (row) => formatIDR(row.total),
              className: "text-right tabular-nums",
            },
            { key: "status", header: tItems("status"), cell: (row) => <StatusBadge status={row.status} /> },
            {
              key: "actions",
              header: tItems("actions"),
              cell: (row) => (
                <ConfirmDeleteDialog
                  title={tItems("deleteRentalTitle")}
                  description={tItems("deleteRentalDescription")}
                  onBeforeOpen={() => {
                    if (rentalHasPayments(row.id)) {
                      window.alert(rentalDeleteBlockedMessage)
                      return false
                    }
                    return true
                  }}
                  onConfirm={() => deleteRental(row.id)}
                  trigger={
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={tItems("deleteRentalAria")}
                    >
                      <Trash2 />
                    </Button>
                  }
                />
              ),
            },
          ]}
        />
      </div>
    </div>
  )

  const costingTab = (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-4">
        <InfoStat
          label={tCosting("baselineBudget")}
          value={formatCompactIDR(event.budgetBaseline)}
          description={
            event.budgetTarget != null
              ? tCosting("target", { amount: formatCompactIDR(event.budgetTarget) })
              : undefined
          }
        />
        <InfoStat
          label={tCosting("actualCogs")}
          value={formatCompactIDR(totalActual)}
          description={
            event.recognizedRevenue > 0 ? tCosting("recognized") : tCosting("stillDraft")
          }
        />
        <InfoStat
          label={tCosting("recognizedRevenue")}
          value={formatCompactIDR(event.recognizedRevenue)}
        />
        <InfoStat
          label={tCosting("margin")}
          value={
            event.recognizedRevenue > 0
              ? formatMargin(event.recognizedRevenue, totalActual)
              : "-"
          }
          description={
            event.recognizedRevenue > 0
              ? formatCompactIDR(event.recognizedRevenue - totalActual)
              : tCosting("noRevenue")
          }
        />
      </div>
      {event.budgetTarget != null && baselineTotal > event.budgetTarget && (
        <Alert variant="warning">
          <TriangleAlert />
          <AlertTitle>{tBudget("targetExceededTitle")}</AlertTitle>
          <AlertDescription>
            {tBudget("targetExceeded", {
              total: formatIDR(baselineTotal),
              target: formatIDR(event.budgetTarget),
            })}
          </AlertDescription>
        </Alert>
      )}
      <Alert variant="info">
        <Info />
        <AlertTitle>{tCosting("costSeparationTitle")}</AlertTitle>
        <AlertDescription>{tCosting("costSeparation")}</AlertDescription>
      </Alert>
      <div className="flex flex-col gap-2">
        <SectionHeader title={tCosting("cogsPerLine")} />
        {event.recognizedRevenue > 0 && (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm dark:border-emerald-900 dark:bg-emerald-950/40">
            <span className="text-muted-foreground">
              {tCosting("liveCogs")}
            </span>
            <span className="font-medium tabular-nums">{formatIDR(totalActual)}</span>
          </div>
        )}
        {event.recognizedRevenue > 0 &&
          Math.abs(totalActual - event.actualHpp) > 0.5 && (
            <Alert variant="warning">
              <Info />
              <AlertTitle>
                {tCosting("storedVsActualTitle", {
                  diff: formatIDR(totalActual - event.actualHpp),
                })}
              </AlertTitle>
              <AlertDescription className="flex flex-col gap-2">
                <span>
                  {tCosting("storedVsActual", {
                    stored: formatIDR(event.actualHpp),
                    actual: formatIDR(totalActual),
                    diff: formatIDR(totalActual - event.actualHpp),
                  })}
                </span>
                <span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void syncDerived().catch((error) => window.alert(errorMessage(error)))}
                  >
                    {tCosting("syncCogs")}
                  </Button>
                </span>
              </AlertDescription>
            </Alert>
          )}
        <SimpleTable
          rows={budgetRows}
          getRowKey={(row) => row.id}
          columns={[
            {
              key: "category",
              header: tCosting("category"),
              cell: (row) =>
                row.id === assetCostLineId
                  ? tCosting("assetUsageCategory")
                  : categoryName(row.categoryId),
            },
            {
              key: "description",
              header: tCosting("description"),
              cell: (row) => row.description,
            },
            {
              key: "baseline",
              header: tCosting("budget"),
              cell: (row) =>
                row.id === assetCostLineId ? "-" : formatIDR(row.baselineAmount),
              className: "text-right tabular-nums",
            },
            {
              key: "actual",
              header: tCosting("actual"),
              cell: (row) => formatIDR(actualOf(row)),
              className: "text-right tabular-nums",
            },
            {
              key: "status",
              header: tCosting("costStatus"),
              cell: (row) =>
                event.recognizedRevenue > 0 ? tCosting("statusCogs") : tCosting("statusDraft"),
            },
          ]}
        />
      </div>
      <EventDirectCostTable
        rows={event.directCosts ?? []}
        budgetLines={event.budgetLines}
        defaultDate={event.eventDate}
        onRowsChange={(directCosts) => patchEvent({ directCosts })}
      />
    </div>
  )

  const billingTab = (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-5">
        <InfoStat label={tContract("value")} value={formatCompactIDR(event.contractValue)} />
        <InfoStat
          label={
            event.operationalStatus === "Cancelled"
              ? tBilling("forfeitedDp")
              : tBilling("dpReceivedLiability")
          }
          value={formatCompactIDR(
            event.operationalStatus === "Cancelled"
              ? event.cancellationRevenue ?? 0
              : depositReceived
          )}
        />
        <InfoStat
          label={tBilling("recognizedRevenue")}
          value={formatCompactIDR(event.recognizedRevenue)}
        />
        <InfoStat label={tBilling("receivables")} value={formatCompactIDR(outstandingInvoice)} />
        <InfoStat label={tBilling("cashIn")} value={formatCompactIDR(cashIn)} />
      </div>

      {event.operationalStatus === "Cancelled" && (
        <Alert variant="warning">
          <TriangleAlert />
          <AlertTitle>{tBilling("cancelledTitle")}</AlertTitle>
          <AlertDescription>
            {tBilling("cancelledDescription", {
              amount: formatIDR(event.cancellationRevenue ?? 0),
            })}
          </AlertDescription>
        </Alert>
      )}

      {eventInvoices.length > 0 && (
        <div className="flex flex-col gap-2">
          <SectionHeader title={tBilling("invoices")} />
          <SimpleTable
            rows={eventInvoices}
            getRowKey={(row) => row.id}
            columns={[
              { key: "number", header: tBilling("invoiceNumber"), cell: (row) => row.number },
              { key: "date", header: tBilling("date"), cell: (row) => formatDate(row.date) },
              {
                key: "due",
                header: tBilling("dueDate"),
                cell: (row) => (
                  <span className="inline-flex items-baseline gap-1.5">
                    <span>{formatDate(row.dueDate)}</span>
                    {row.termDueDate && row.termDueDate !== row.dueDate && (
                      <span className="text-xs text-muted-foreground">
                        {tBilling("originalTerm", { date: formatDate(row.termDueDate) })}
                      </span>
                    )}
                  </span>
                ),
              },
              {
                key: "amount",
                header: tBilling("amount"),
                cell: (row) => formatIDR(row.amount),
                className: "text-right tabular-nums",
              },
              {
                key: "paid",
                header: tBilling("paid"),
                cell: (row) => formatIDR(row.paidAmount),
                className: "text-right tabular-nums",
              },
              {
                key: "status",
                header: tBilling("status"),
                cell: (row) => <StatusBadge status={row.status} />,
              },
            ]}
          />
        </div>
      )}

      {eventDeposits.length > 0 && (
        <div className="flex flex-col gap-2">
          <SectionHeader title={tBilling("deposits")} />
          <SimpleTable
            rows={eventDeposits}
            getRowKey={(row) => row.id}
            columns={[
              { key: "date", header: tBilling("date"), cell: (row) => formatDate(row.date) },
              {
                key: "amount",
                header: tBilling("amount"),
                cell: (row) => formatIDR(row.amount),
                className: "text-right tabular-nums",
              },
              {
                key: "applied",
                header: tBilling("applied"),
                cell: (row) => formatIDR(row.appliedAmount),
                className: "text-right tabular-nums",
              },
              {
                key: "status",
                header: tBilling("status"),
                cell: (row) => <StatusBadge status={row.status} />,
              },
            ]}
          />
        </div>
      )}

      <div className="flex flex-col gap-2">
        <SectionHeader
          title={tBilling("payments")}
          action={
            <PaymentFormDialog eventId={event.id}
              trigger={
                <SectionAction icon={Wallet}>{tBilling("recordPayment")}</SectionAction>
              }
            />
          }
        />
        <SimpleTable
          rows={eventCash}
          getRowKey={(row) => row.id}
          emptyMessage={tBilling("paymentsEmpty")}
          columns={[
            { key: "date", header: tBilling("date"), cell: (row) => formatDate(row.date) },
            { key: "desc", header: tBilling("description"), cell: (row) => row.description },
            { key: "type", header: tBilling("type"), cell: (row) => txTypeLabel(row.type) },
            {
              key: "amount",
              header: tBilling("amount"),
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            { key: "ref", header: tBilling("reference"), cell: (row) => row.reference ?? "-" },
          ]}
        />
      </div>
    </div>
  )

  const historyTab = (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <SectionHeader
          title={tHistory("timeline")}
          action={
            <SectionAction
              icon={Download}
              onClick={() =>
                downloadCsv(`riwayat-${event.code}.csv`, [
                  [tHistory("csvDate"), tHistory("csvActor"), tHistory("csvActivity"), tHistory("csvDescription")],
                  ...event.activities.map((activity) => [
                    activity.date,
                    activity.actor,
                    activity.title,
                    activity.description,
                  ]),
                ])
              }
            >
              {tHistory("export")}
            </SectionAction>
          }
        />
        <Timeline
          className="rounded-lg border p-4"
          items={event.activities.map((activity, index) => {
            const title = activity.title.toLowerCase()
            const icon = title.includes("batal") ? (
              <XCircle />
            ) : title.includes("selesai") ? (
              <CheckCircle2 />
            ) : title.includes("dp") || title.includes("pelunasan") ? (
              <Banknote />
            ) : title.includes("pembelian") ? (
              <Boxes />
            ) : (
              <CircleDot />
            )
            return {
              id: activity.id,
              title: activity.title,
              description: activity.description,
              time: `${formatDate(activity.date)} · ${activity.actor}`,
              icon,
              tone:
                index === event.activities.length - 1 ? "outline" : "solid",
            }
          })}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionHeader title={tHistory("relatedJournals")} />
        <SimpleTable
          rows={eventJournals}
          getRowKey={(row) => row.id}
          emptyMessage={tHistory("journalsEmpty")}
          columns={[
            {
              key: "number",
              header: tHistory("journalNumber"),
              cell: (row) => (
                <Link
                  href={`/finance/journals/${row.id}`}
                  className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {row.number}
                </Link>
              ),
            },
            { key: "date", header: tHistory("date"), cell: (row) => formatDate(row.date) },
            { key: "desc", header: tHistory("description"), cell: (row) => row.description },
            {
              key: "status",
              header: tHistory("status"),
              cell: (row) => (
                <StatusBadge dimension="posting" status={row.status} />
              ),
            },
          ]}
        />
      </div>
    </div>
  )

  const withErrorBanner = (body: React.ReactNode) => (
    <>
      {inlineError && (
        <Alert variant="destructive" className="mb-3">
          <TriangleAlert />
          <AlertTitle>{tDetail("errors.unsavedTitle")}</AlertTitle>
          <AlertDescription>{inlineError}</AlertDescription>
        </Alert>
      )}
      {body}
    </>
  )

  if (variant === "v2") {
    return withErrorBanner(
      <div className="flex min-w-0 flex-1 flex-col lg:flex-row lg:items-start">
        <aside className="flex min-w-0 flex-col gap-4 p-0 lg:sticky lg:top-12 lg:w-1/4 lg:shrink-0 lg:border-r lg:group-has-data-[collapsible=icon]/sidebar-wrapper:w-1/5">
          <div className="flex flex-col gap-4 pb-2">
            <div className="flex items-center justify-between gap-2 border-b p-2">
              <Link
                href="/events?tabs=events"
                className={buttonVariants({ variant: "outline" })}
              >
                <ArrowLeft />
                {tDetail("return")}
              </Link>
              <EventV2ActionMenu
                eventId={event.id}
                initialValues={{
                  customerId: event.customerId,
                  type: event.type,
                  eventDate: event.eventDate,
                  setupDate: event.setupDate,
                  teardownDate: event.teardownDate,
                  venue: event.venue,
                  contractValue: String(event.contractValue),
                  budgetBaseline: String(event.budgetTarget ?? event.budgetBaseline),
                  notes: event.notes ?? "",
                }}
              />
            </div>
            <div className="flex flex-col gap-2 px-4 border-b pb-4">
              <h1 className="font-poppins text-2xl">
                {event.code} - {event.customerName}
              </h1>
              <div className="flex items-center gap-2 text-sm">
                <Badge variant="secondary-pink" className="rounded-sm">
                  {eventTypeLabel(event.type)}
                </Badge>
                <span className="text-muted-foreground">·</span>
                <span className="text-muted-foreground">{formatDate(event.eventDate)}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 pb-2 px-4">
            <div className="flex items-center gap-2 text-sm font-medium">
              {tDetail("v2.customer")}
            </div>
            {customer ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <Avatar className="size-9 shrink-0">
                    {customer.avatarUrl && (
                      <AvatarImage
                        src={customer.avatarUrl}
                        alt={customer.name}
                      />
                    )}
                    <AvatarFallback className="text-xs font-medium">
                      {customer.name.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{customer.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {customer.email}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col gap-1.5 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-2">
                    <Phone className="size-3.5 shrink-0" />
                    {customer.phone}
                  </span>
                  <span className="inline-flex items-start gap-2">
                    <Mail className="size-3.5 shrink-0 translate-y-0.5" />
                    {customer.email}
                  </span>
                  <span className="inline-flex items-start gap-2">
                    <MapPin className="size-3.5 shrink-0 translate-y-0.5" />
                    {customer.address}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">-</p>
            )}
          </div>

          <div className="flex flex-col gap-3 pb-2 px-4">
            <p className="text-sm font-medium">{tDetail("status")}</p>
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="text-muted-foreground">{tDetail("statusOperational")}</span>
                <StatusBadge
                  className="rounded-sm"
                  dimension="operational"
                  status={event.operationalStatus}
                />
              </div>
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="text-muted-foreground">{tDetail("statusCostReview")}</span>
                <StatusBadge
                  className="rounded-sm"
                  dimension="costReview"
                  status={event.costReviewStatus}
                />
              </div>
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="text-muted-foreground">{tDetail("statusPayment")}</span>
                <StatusBadge
                  className="rounded-sm"
                  dimension="payment"
                  status={event.paymentStatus}
                />
              </div>
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="text-muted-foreground">{tDetail("statusPosting")}</span>
                <StatusBadge
                  className="rounded-sm"
                  dimension="posting"
                  status={event.postingStatus}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 pb-2 px-4">
            <p className="text-sm font-medium">{tDetail("v2.eventDetails")}</p>
            <div className="flex flex-col gap-2">
              <V2InfoRow label={tDetail("v2.eventCode")}>{event.code}</V2InfoRow>
              <V2InfoRow label={tDetail("v2.eventType")}>
                {eventTypeLabel(event.type)}
              </V2InfoRow>
              <V2InfoRow label={tDetail("v2.eventDate")}>
                {formatDate(event.eventDate)}
              </V2InfoRow>
              <V2InfoRow label={tDetail("v2.setupDate")}>
                {formatDate(event.setupDate)}
              </V2InfoRow>
              <V2InfoRow label={tDetail("v2.teardownDate")}>
                {formatDate(event.teardownDate)}
              </V2InfoRow>
              <V2InfoRow label={tDetail("v2.venue")}>{event.venue}</V2InfoRow>
              <V2InfoRow label={tDetail("v2.notes")}>{event.notes || "-"}</V2InfoRow>
            </div>
          </div>

          <div className="flex flex-col gap-3 pb-4 px-4">
            <p className="text-sm font-medium">{tDetail("v2.financialSummary")}</p>
            <div className="flex flex-col gap-2">
              <V2InfoRow label={tDetail("v2.contractValue")}>
                {formatIDR(event.contractValue)}
              </V2InfoRow>
              <V2InfoRow label={tDetail("v2.dpReceived")}>
                {formatIDR(depositReceived)}
              </V2InfoRow>
              <V2InfoRow label={tDetail("v2.recognizedRevenue")}>
                {formatIDR(event.recognizedRevenue)}
              </V2InfoRow>
              <V2InfoRow label={tDetail("v2.actualCogs")}>
                {formatIDR(totalActual)}
              </V2InfoRow>
              <V2InfoRow label={tDetail("v2.grossProfit")}>
                {event.recognizedRevenue > 0
                  ? formatIDR(event.recognizedRevenue - totalActual)
                  : "-"}
              </V2InfoRow>
              <V2InfoRow label={tDetail("v2.margin")}>
                {event.recognizedRevenue > 0
                  ? formatMargin(event.recognizedRevenue, totalActual)
                  : "-"}
              </V2InfoRow>
              <V2InfoRow label={tDetail("v2.receivables")}>
                {formatIDR(outstandingInvoice)}
              </V2InfoRow>
              <V2InfoRow label={tDetail("v2.cashIn")}>
                {formatIDR(cashIn)}
              </V2InfoRow>
            </div>
          </div>

        </aside>

        <section className="min-w-0 flex-1 p-4">
          <EventV2Tabs
            defaultTab="contract"
            tabs={[
              {
                value: "contract",
                label: tDetail("tabs.contract"),
                content: contractTab,
              },
              { value: "budget", label: tDetail("tabs.budget"), content: budgetTab },
              {
                value: "items",
                label: tDetail("tabs.items"),
                content: itemsTab,
              },
              {
                value: "costing",
                label: tDetail("tabs.costing"),
                content: costingTab,
              },
              {
                value: "billing",
                label: tDetail("tabs.billing"),
                content: billingTab,
              },
              { value: "history", label: tDetail("tabs.history"), content: historyTab },
            ]}
          />
        </section>
      </div>
    )
  }

  return withErrorBanner(
    <TabbedPage
      title={`${event.code} - ${event.customerName}`}
      headerClassName="border-b pb-4"
      defaultTab="contract"
      action={
        <Link
          href="/events?tabs=events"
          className={buttonVariants({ variant: "outline" })}
        >
          <ArrowLeft />
          {tDetail("return")}
        </Link>
      }
      headerExtra={
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
            <Calendar className="size-4 shrink-0" />
            <span>
              {tDetail("eventDate")}{" "}
              <span className="font-medium text-foreground">
                {formatDate(event.eventDate)}
              </span>
            </span>
            <span>·</span>
            <span>
              {tDetail("createdBy", {
                actor: event.activities[0]?.actor ?? "Event Admin",
                date: formatDate(event.activities[0]?.date ?? event.setupDate),
              })}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
            <Tag className="size-4 shrink-0 text-muted-foreground" />
            <span className="text-muted-foreground">{tDetail("status")}</span>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <div className="flex items-center gap-1.5">
                <span className="text-muted-foreground">{tDetail("statusOperational")}:</span>
                <StatusBadge
                  dimension="operational"
                  status={event.operationalStatus}
                />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-muted-foreground">{tDetail("statusCostReview")}:</span>
                <StatusBadge
                  dimension="costReview"
                  status={event.costReviewStatus}
                />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-muted-foreground">{tDetail("statusPayment")}:</span>
                <StatusBadge dimension="payment" status={event.paymentStatus} />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-muted-foreground">{tDetail("statusPosting")}:</span>
                <StatusBadge dimension="posting" status={event.postingStatus} />
              </div>
            </div>
          </div>
        </div>
      }
      topContent={
        <div className="flex flex-wrap items-center gap-2 border-b pb-4">
          <EventFormSheet
            recordId={event.id}
            trigger={
              <Button variant="secondary">
                <Pencil />
                {tDetail("editEvent")}
              </Button>
            }
            initialValues={{
              customerId: event.customerId,
              type: event.type,
              eventDate: event.eventDate,
              setupDate: event.setupDate,
              teardownDate: event.teardownDate,
              venue: event.venue,
              contractValue: String(event.contractValue),
              budgetBaseline: String(event.budgetTarget ?? event.budgetBaseline),
              notes: event.notes ?? "",
            }}
          />
          <EventStageActions eventId={event.id} />
        </div>
      }
      tabs={[
        {
          value: "contract",
          label: tDetail("tabs.contract"),
          content: contractTab,
          hideTabHeader: true,
        },
        {
          value: "budget",
          label: tDetail("tabs.budget"),
          content: budgetTab,
          hideTabHeader: true,
        },
        {
          value: "items",
          label: tDetail("tabs.items"),
          content: itemsTab,
          hideTabHeader: true,
        },
        {
          value: "costing",
          label: tDetail("tabs.costing"),
          content: costingTab,
          hideTabHeader: true,
        },
        {
          value: "billing",
          label: tDetail("tabs.billing"),
          content: billingTab,
          hideTabHeader: true,
        },
        {
          value: "history",
          label: tDetail("tabs.history"),
          content: historyTab,
          hideTabHeader: true,
        },
      ]}
    />
  )
}

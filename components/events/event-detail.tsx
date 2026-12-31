"use client"

import * as React from "react"
import Link from "next/link"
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
import { formatLabel } from "@/lib/format"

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
      const message = errorMessage(error) || "Gagal menyimpan perubahan event."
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
      window.alert(errorMessage(error) || "Gagal menyimpan pemakaian aset.")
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
    description: "Biaya pemakaian aset sendiri",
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
  const rentalDeleteBlockedMessage =
    "Rental sudah memiliki pembayaran (deposit/tagihan). Gunakan Record Return untuk penyelesaian, bukan hapus."
  const deleteRental = async (id: string) => {
    if (rentalHasPayments(id)) {
      window.alert(rentalDeleteBlockedMessage)
      return
    }
    try {
      await mutate(api.rentalOrders.remove, { id })
      await syncDerived()
    } catch (error) {
      window.alert(errorMessage(error) || "Gagal menghapus rental.")
    }
  }
  const deleteBlockedBy = (line: EventRecord["budgetLines"][number]) => {
    const consumables = (event.consumables ?? []).filter((item) => item.budgetLineId === line.id).length
    const directCosts = (event.directCosts ?? []).filter((item) => item.budgetLineId === line.id).length
    const rentals = eventRentals.filter((order) => order.budgetLineId === line.id).length
    if (consumables + directCosts + rentals === 0) return undefined
    return "Tidak bisa dihapus karena budget ini sudah dipakai. Hapus dulu pengeluaran yang berkaitan dengan budget ini."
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
          label="Contract Value"
          value={formatIDR(event.contractValue)}
          icon={Wallet}
        />
        <InfoStat
          label="Total Discount"
          value={formatIDR(totalDiscount)}
          icon={Banknote}
        />
        <InfoStat
          label="Net Value"
          value={formatIDR(latestContract?.netValue ?? event.contractValue)}
          description={`Versi kontrak terakhir: ${latestContract?.version ?? 1}`}
          icon={Banknote}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionHeader
          title="Contract Version History"
          action={
            <ContractFormSheet eventId={event.id}
              trigger={
                <SectionAction icon={Pencil}>Revise Contract</SectionAction>
              }
            />
          }
        />
        <SimpleTable
          rows={event.contractVersions}
          getRowKey={(row) => row.id}
          columns={[
            { key: "version", header: "Version", cell: (row) => `v${row.version}` },
            {
              key: "number",
              header: "No. Kontrak",
              cell: (row) => row.number || <span className="text-muted-foreground">-</span>,
            },
            {
              key: "date",
              header: "Date",
              cell: (row) => formatDate(row.date),
            },
            {
              key: "original",
              header: "Original Value",
              cell: (row) => formatIDR(row.originalValue),
              className: "text-right tabular-nums",
            },
            {
              key: "discount",
              header: "Discount",
              cell: (row) => formatIDR(row.discount),
              className: "text-right tabular-nums",
            },
            {
              key: "net",
              header: "Neto",
              cell: (row) => formatIDR(row.netValue),
              className: "text-right tabular-nums",
            },
            { key: "notes", header: "Notes", cell: (row) => row.notes },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionHeader
          title="Payment Schedule"
          action={
            <ContractFormSheet eventId={event.id}
              trigger={<SectionAction>Set Terms</SectionAction>}
            />
          }
        />
        <SimpleTable
          rows={event.paymentTerms}
          getRowKey={(row) => row.id}
          columns={[
            { key: "label", header: "Term", cell: (row) => row.label },
            {
              key: "amount",
              header: "Amount",
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            {
              key: "due",
              header: "Due Date",
              cell: (row) => formatDate(row.dueDate),
            },
            {
              key: "status",
              header: "Status",
              cell: (row) => (
                <StatusBadge dimension="payment" status={row.status} />
              ),
            },
          ]}
        />
      </div>

      <Alert variant="warning">
        <TriangleAlert />
        <AlertTitle>Cancellation Policy</AlertTitle>
        <AlertDescription>
          DP is forfeited and non-refundable. If the event is cancelled, the DP already
          received is recognized as cancellation revenue, while WIP costs
          already incurred are expensed separately.
        </AlertDescription>
      </Alert>
    </div>
  )

  const budgetTab = (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-4">
        <InfoStat label="Baseline" value={formatCompactIDR(baselineTotal)} />
        <InfoStat label="Revised" value={formatCompactIDR(revisedTotal)} />
        <InfoStat label="Actual" value={formatCompactIDR(actualTotal)} />
        <InfoStat
          label="Variance (Actual - Baseline)"
          value={formatCompactIDR(actualTotal - baselineTotal)}
          description={
            actualTotal > baselineTotal ? "Over budget" : "Within budget"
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
          <AlertTitle>Baseline Budget terlampaui</AlertTitle>
          <AlertDescription>
            Total baseline budget lines {formatIDR(baselineTotal)} melebihi target
            budget {formatIDR(event.budgetTarget)}.
          </AlertDescription>
        </Alert>
      )}
      {assetCost > 0 && (
        <p className="text-sm text-muted-foreground">
          Biaya pemakaian aset sendiri sebesar {formatIDR(assetCost)} langsung masuk HPP dan tidak ada di tabel ini.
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
          title="Vendor Rentals"
          action={
            <RentalFormSheet eventId={event.id}
              trigger={<SectionAction icon={Plus}>Create Rental</SectionAction>}
            />
          }
        />
        <SimpleTable
          rows={eventRentals}
          getRowKey={(row) => row.id}
          emptyMessage="No vendor rentals for this event yet."
          columns={[
            { key: "number", header: "Rental No.", cell: (row) => row.number },
            {
              key: "budget",
              header: "Budget Line",
              cell: (row) => {
                const line = event.budgetLines.find((item) => item.id === row.budgetLineId)
                return line ? categoryName(line.categoryId) : "-"
              },
            },
            {
              key: "vendor",
              header: "Vendor",
              cell: (row) => vendors.find((vendor) => vendor.id === row.vendorId)?.name ?? row.vendorId,
            },
            {
              key: "period",
              header: "Period",
              cell: (row) => `${formatDate(row.startDate)} – ${formatDate(row.endDate)}`,
            },
            {
              key: "total",
              header: "Total",
              cell: (row) => formatIDR(row.total),
              className: "text-right tabular-nums",
            },
            { key: "status", header: "Status", cell: (row) => <StatusBadge status={row.status} /> },
            {
              key: "actions",
              header: "Aksi",
              cell: (row) => (
                <ConfirmDeleteDialog
                  title="Hapus rental ini?"
                  description="Rental tanpa pembayaran akan dihapus beserta tagihan & deposit turunannya. Rental yang sudah dibayar tidak bisa dihapus — gunakan Record Return."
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
                      aria-label="Hapus rental"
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
          label="Baseline Budget"
          value={formatCompactIDR(event.budgetBaseline)}
          description={
            event.budgetTarget != null
              ? `Target ${formatCompactIDR(event.budgetTarget)}`
              : undefined
          }
        />
        <InfoStat
          label="Actual COGS"
          value={formatCompactIDR(totalActual)}
          description={
            event.recognizedRevenue > 0 ? "Recognized" : "Still PDP/Draft"
          }
        />
        <InfoStat
          label="Recognized Revenue"
          value={formatCompactIDR(event.recognizedRevenue)}
        />
        <InfoStat
          label="Margin"
          value={
            event.recognizedRevenue > 0
              ? formatMargin(event.recognizedRevenue, totalActual)
              : "-"
          }
          description={
            event.recognizedRevenue > 0
              ? formatCompactIDR(event.recognizedRevenue - totalActual)
              : "No revenue recognized yet"
          }
        />
      </div>
      {event.budgetTarget != null && baselineTotal > event.budgetTarget && (
        <Alert variant="warning">
          <TriangleAlert />
          <AlertTitle>Baseline Budget terlampaui</AlertTitle>
          <AlertDescription>
            Total baseline budget lines {formatIDR(baselineTotal)} melebihi target
            budget {formatIDR(event.budgetTarget)}.
          </AlertDescription>
        </Alert>
      )}
      <Alert variant="info">
        <Info />
        <AlertTitle>Cost Separation</AlertTitle>
        <AlertDescription>
          Eligible direct costs sit in WIP before the service is complete,
          then move to COGS when the service is complete. Costs that are still
          budget or commitments are not actual COGS yet.
        </AlertDescription>
      </Alert>
      <div className="flex flex-col gap-2">
        <SectionHeader title="COGS per Budget Line" />
        {event.recognizedRevenue > 0 && (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm dark:border-emerald-900 dark:bg-emerald-950/40">
            <span className="text-muted-foreground">
              HPP live (dari biaya aktual) — dipakai laporan & margin
            </span>
            <span className="font-medium tabular-nums">{formatIDR(totalActual)}</span>
          </div>
        )}
        {event.recognizedRevenue > 0 &&
          Math.abs(totalActual - event.actualHpp) > 0.5 && (
            <Alert variant="warning">
              <Info />
              <AlertTitle>HPP tersimpan vs aktual: selisih {formatIDR(totalActual - event.actualHpp)}</AlertTitle>
              <AlertDescription className="flex flex-col gap-2">
                <span>
                  HPP tersimpan {formatIDR(event.actualHpp)}, HPP aktual sekarang{" "}
                  {formatIDR(totalActual)} (selisih {formatIDR(totalActual - event.actualHpp)}).
                  Laporan memakai HPP aktual. Klik Sinkronkan HPP untuk memperbarui snapshot tersimpan.
                </span>
                <span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void syncDerived().catch((error) => window.alert(errorMessage(error)))}
                  >
                    Sinkronkan HPP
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
              header: "Category",
              cell: (row) =>
                row.id === assetCostLineId
                  ? "Pemakaian Aset"
                  : categoryName(row.categoryId),
            },
            {
              key: "description",
              header: "Description",
              cell: (row) => row.description,
            },
            {
              key: "baseline",
              header: "Budget",
              cell: (row) =>
                row.id === assetCostLineId ? "-" : formatIDR(row.baselineAmount),
              className: "text-right tabular-nums",
            },
            {
              key: "actual",
              header: "Actual",
              cell: (row) => formatIDR(actualOf(row)),
              className: "text-right tabular-nums",
            },
            {
              key: "status",
              header: "Cost Status",
              cell: (row) =>
                event.recognizedRevenue > 0 ? "HPP" : "PDP / Draft",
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
        <InfoStat label="Contract Value" value={formatCompactIDR(event.contractValue)} />
        <InfoStat
          label={
            event.operationalStatus === "Cancelled"
              ? "DP Hangus (Pendapatan Pembatalan)"
              : "DP Received (Liability)"
          }
          value={formatCompactIDR(
            event.operationalStatus === "Cancelled"
              ? event.cancellationRevenue ?? 0
              : depositReceived
          )}
        />
        <InfoStat
          label="Recognized Revenue"
          value={formatCompactIDR(event.recognizedRevenue)}
        />
        <InfoStat label="Accounts Receivable" value={formatCompactIDR(outstandingInvoice)} />
        <InfoStat label="Cash In" value={formatCompactIDR(cashIn)} />
      </div>

      {event.operationalStatus === "Cancelled" && (
        <Alert variant="warning">
          <TriangleAlert />
          <AlertTitle>Event dibatalkan — DP hangus</AlertTitle>
          <AlertDescription>
            DP yang sudah diterima sebesar {formatIDR(event.cancellationRevenue ?? 0)}{" "}
            diakui sebagai pendapatan pembatalan (bukan pendapatan event dan bukan HPP).
            Piutang dan liabilitas DP untuk event ini ditutup; biaya WIP yang terlanjur keluar
            dibebankan terpisah.
          </AlertDescription>
        </Alert>
      )}

      {eventInvoices.length > 0 && (
        <div className="flex flex-col gap-2">
          <SectionHeader title="Customer Invoices" />
          <SimpleTable
            rows={eventInvoices}
            getRowKey={(row) => row.id}
            columns={[
              { key: "number", header: "Invoice No.", cell: (row) => row.number },
              { key: "date", header: "Date", cell: (row) => formatDate(row.date) },
              {
                key: "due",
                header: "Due Date",
                cell: (row) => (
                  <span className="inline-flex flex-col">
                    <span>{formatDate(row.dueDate)}</span>
                    {row.termDueDate && row.termDueDate !== row.dueDate && (
                      <span className="text-xs text-muted-foreground">
                        Termin asli {formatDate(row.termDueDate)}
                      </span>
                    )}
                  </span>
                ),
              },
              {
                key: "amount",
                header: "Amount",
                cell: (row) => formatIDR(row.amount),
                className: "text-right tabular-nums",
              },
              {
                key: "paid",
                header: "Paid",
                cell: (row) => formatIDR(row.paidAmount),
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
      )}

      {eventDeposits.length > 0 && (
        <div className="flex flex-col gap-2">
          <SectionHeader title="Customer Deposits (DP)" />
          <SimpleTable
            rows={eventDeposits}
            getRowKey={(row) => row.id}
            columns={[
              { key: "date", header: "Date", cell: (row) => formatDate(row.date) },
              {
                key: "amount",
                header: "Amount",
                cell: (row) => formatIDR(row.amount),
                className: "text-right tabular-nums",
              },
              {
                key: "applied",
                header: "Diterapkan",
                cell: (row) => formatIDR(row.appliedAmount),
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
      )}

      <div className="flex flex-col gap-2">
        <SectionHeader
          title="Event Payments"
          action={
            <PaymentFormDialog eventId={event.id}
              trigger={
                <SectionAction icon={Wallet}>Record Payment</SectionAction>
              }
            />
          }
        />
        <SimpleTable
          rows={eventCash}
          getRowKey={(row) => row.id}
          emptyMessage="No payments recorded yet."
          columns={[
            { key: "date", header: "Date", cell: (row) => formatDate(row.date) },
            { key: "desc", header: "Description", cell: (row) => row.description },
            { key: "type", header: "Type", cell: (row) => row.type },
            {
              key: "amount",
              header: "Amount",
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            { key: "ref", header: "Reference", cell: (row) => row.reference ?? "-" },
          ]}
        />
      </div>
    </div>
  )

  const historyTab = (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <SectionHeader
          title="Timeline Aktivitas"
          action={
            <SectionAction
              icon={Download}
              onClick={() =>
                downloadCsv(`riwayat-${event.code}.csv`, [
                  ["Tanggal", "Aktor", "Aktivitas", "Deskripsi"],
                  ...event.activities.map((activity) => [
                    activity.date,
                    activity.actor,
                    activity.title,
                    activity.description,
                  ]),
                ])
              }
            >
              Export History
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
        <SectionHeader title="Related Journals" />
        <SimpleTable
          rows={eventJournals}
          getRowKey={(row) => row.id}
          emptyMessage="No journals linked to this event yet."
          columns={[
            {
              key: "number",
              header: "Journal No.",
              cell: (row) => (
                <Link
                  href={`/finance/journals/${row.id}`}
                  className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {row.number}
                </Link>
              ),
            },
            { key: "date", header: "Date", cell: (row) => formatDate(row.date) },
            { key: "desc", header: "Description", cell: (row) => row.description },
            {
              key: "status",
              header: "Status",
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
          <AlertTitle>Perubahan belum tersimpan</AlertTitle>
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
                Return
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
                  {formatLabel(event.type)}
                </Badge>
                <span className="text-muted-foreground">·</span>
                <span className="text-muted-foreground">{formatDate(event.eventDate)}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 pb-2 px-4">
            <div className="flex items-center gap-2 text-sm font-medium">
              Customer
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
            <p className="text-sm font-medium">Status</p>
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="text-muted-foreground">Operational</span>
                <StatusBadge
                  className="rounded-sm"
                  dimension="operational"
                  status={event.operationalStatus}
                />
              </div>
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="text-muted-foreground">Cost Review</span>
                <StatusBadge
                  className="rounded-sm"
                  dimension="costReview"
                  status={event.costReviewStatus}
                />
              </div>
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="text-muted-foreground">Payment</span>
                <StatusBadge
                  className="rounded-sm"
                  dimension="payment"
                  status={event.paymentStatus}
                />
              </div>
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="text-muted-foreground">Posting</span>
                <StatusBadge
                  className="rounded-sm"
                  dimension="posting"
                  status={event.postingStatus}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 pb-2 px-4">
            <p className="text-sm font-medium">Event Details</p>
            <div className="flex flex-col gap-2">
              <V2InfoRow label="Event Code">{event.code}</V2InfoRow>
              <V2InfoRow label="Event Type">
                {formatLabel(event.type)}
              </V2InfoRow>
              <V2InfoRow label="Event Date">
                {formatDate(event.eventDate)}
              </V2InfoRow>
              <V2InfoRow label="Setup Date">
                {formatDate(event.setupDate)}
              </V2InfoRow>
              <V2InfoRow label="Teardown Date">
                {formatDate(event.teardownDate)}
              </V2InfoRow>
              <V2InfoRow label="Venue">{event.venue}</V2InfoRow>
              <V2InfoRow label="Notes">{event.notes || "-"}</V2InfoRow>
            </div>
          </div>

          <div className="flex flex-col gap-3 pb-4 px-4">
            <p className="text-sm font-medium">Financial Summary</p>
            <div className="flex flex-col gap-2">
              <V2InfoRow label="Contract Value">
                {formatIDR(event.contractValue)}
              </V2InfoRow>
              <V2InfoRow label="DP Received">
                {formatIDR(depositReceived)}
              </V2InfoRow>
              <V2InfoRow label="Recognized Revenue">
                {formatIDR(event.recognizedRevenue)}
              </V2InfoRow>
              <V2InfoRow label="Actual COGS">
                {formatIDR(totalActual)}
              </V2InfoRow>
              <V2InfoRow label="Gross Profit">
                {event.recognizedRevenue > 0
                  ? formatIDR(event.recognizedRevenue - totalActual)
                  : "-"}
              </V2InfoRow>
              <V2InfoRow label="Margin">
                {event.recognizedRevenue > 0
                  ? formatMargin(event.recognizedRevenue, totalActual)
                  : "-"}
              </V2InfoRow>
              <V2InfoRow label="Receivables">
                {formatIDR(outstandingInvoice)}
              </V2InfoRow>
              <V2InfoRow label="Cash In">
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
                label: "Contract & Terms",
                content: contractTab,
              },
              { value: "budget", label: "Budget", content: budgetTab },
              {
                value: "items",
                label: "Items & Rentals",
                content: itemsTab,
              },
              {
                value: "costing",
                label: "Actuals & COGS",
                content: costingTab,
              },
              {
                value: "billing",
                label: "Invoices & Payments",
                content: billingTab,
              },
              { value: "history", label: "History", content: historyTab },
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
          Return
        </Link>
      }
      headerExtra={
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
            <Calendar className="size-4 shrink-0" />
            <span>
              Event date{" "}
              <span className="font-medium text-foreground">
                {formatDate(event.eventDate)}
              </span>
            </span>
            <span>·</span>
            <span>
              Created by{" "}
              <span className="font-medium text-foreground">
                {event.activities[0]?.actor ?? "Event Admin"}
              </span>{" "}
              on{" "}
              <span className="font-medium text-foreground">
                {formatDate(event.activities[0]?.date ?? event.setupDate)}
              </span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
            <Tag className="size-4 shrink-0 text-muted-foreground" />
            <span className="text-muted-foreground">Status</span>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <div className="flex items-center gap-1.5">
                <span className="text-muted-foreground">Operational:</span>
                <StatusBadge
                  dimension="operational"
                  status={event.operationalStatus}
                />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-muted-foreground">Cost Review:</span>
                <StatusBadge
                  dimension="costReview"
                  status={event.costReviewStatus}
                />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-muted-foreground">Payment:</span>
                <StatusBadge dimension="payment" status={event.paymentStatus} />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-muted-foreground">Posting:</span>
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
                Edit Event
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
          label: "Contract & Terms",
          content: contractTab,
          hideTabHeader: true,
        },
        {
          value: "budget",
          label: "Budget",
          content: budgetTab,
          hideTabHeader: true,
        },
        {
          value: "items",
          label: "Items & Rentals",
          content: itemsTab,
          hideTabHeader: true,
        },
        {
          value: "costing",
          label: "Actuals & COGS",
          content: costingTab,
          hideTabHeader: true,
        },
        {
          value: "billing",
          label: "Invoices & Payments",
          content: billingTab,
          hideTabHeader: true,
        },
        {
          value: "history",
          label: "History",
          content: historyTab,
          hideTabHeader: true,
        },
      ]}
    />
  )
}

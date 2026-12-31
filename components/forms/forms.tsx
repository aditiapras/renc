"use client"

import * as React from "react"
import {
  ArrowLeftRight,
  CalendarPlus,
  CheckCircle2,
  ClipboardCheck,
  Coins,
  Lock,
  Package,
  Pencil,
  Plus,
  Receipt,
  RotateCcw,
  Save,
  Target,
  Truck,
  Upload,
  UserPlus,
  Wallet,
  Wrench,
  XCircle,
  Undo2,
} from "lucide-react"

import {
  SchemaFormDialog,
  SchemaFormSheet,
  type FormFieldDef,
} from "@/components/forms/schema-form"
import { Button } from "@/components/ui/button"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import type {
  AssetRecord,
  CashTransaction,
  CostCategoryGroup,
  DepreciationEntry,
  EventRecord,
  EventRequirement,
  JournalEntry,
  JournalLine,
  LedgerAccount,
  PurchaseLine,
  ReceiptLine,
  RentalItemLine,
  RentalOrder,
  VendorCategory,
} from "@/lib/dummy-data/types"
import { getCashBalanceByAccount } from "@/lib/dummy-data/reports"
import { formatIDR, formatLabel, formatPeriod, QTY_SCALE } from "@/lib/format"
import { parseCsv } from "@/lib/csv"
import { isPeriod, periodOptions, todayLocal } from "@/lib/period"
import { createId } from "@/lib/ids"
import { mutate, getConvexClient, syncDerived } from "@/lib/convex-client"
import {
  useAccountingPeriods,
  useAssetUsages,
  useAssets,
  useCashAccounts,
  useCashTransactions,
  useCostCategories,
  useCustomerDeposits,
  useCustomerInvoices,
  useCustomers,
  useEvents,
  useItemCategories,
  useLedgerAccounts,
  useLocations,
  usePurchaseOrders,
  useRentalOrders,
  useUnits,
  useVendors,
  useVendorBills,
  useVendorDeposits,
  useDb,
} from "@/lib/convex-data"
import { api } from "@/convex/_generated/api"
import { syncEventHpp } from "@/lib/event-hpp"

const today = () => todayLocal()
const num = (value?: string) => Number(value) || 0
const text = (value?: string) => (value ?? "").trim()
const yyyymm = () => today().slice(0, 7).replace("-", "")

const nextNumber = (prefix: string, existing: string[]) => {
  let n = existing.length + 1
  while (existing.includes(`${prefix}${String(n).padStart(3, "0")}`)) n++
  return `${prefix}${String(n).padStart(3, "0")}`
}

function budgetLineOptions(
  options: ReturnType<typeof useFormOptions>,
  eventId?: string
) {
  return options.events
    .filter((event) => !eventId || event.id === eventId)
    .flatMap((event) =>
      event.budgetLines.map((line) => ({
        label: `${event.code} · ${options.costCategories.find((category) => category.id === line.categoryId)?.name ?? line.description}`,
        value: line.id,
      }))
    )
}

function useFormOptions() {
  const events = useEvents()
  const customers = useCustomers()
  const vendors = useVendors()
  const locations = useLocations()
  const cashAccounts = useCashAccounts()
  const costCategories = useCostCategories()
  const itemCategories = useItemCategories()
  const units = useUnits()
  const ledgerAccounts = useLedgerAccounts()
  const assets = useAssets()
  const accountingPeriods = useAccountingPeriods()
  const customerInvoices = useCustomerInvoices()
  const customerDeposits = useCustomerDeposits()
  const purchaseOrders = usePurchaseOrders()
  const assetUsages = useAssetUsages()
  return {
    purchaseOrders,
    assetUsages,
    events,
    customers,
    vendors,
    locations,
    cashAccounts,
    costCategories,
    itemCategories,
    units,
    itemCategoryOptions: itemCategories.map((category) => ({ label: category.name, value: category.name })),
    unitOptions: units.map((unit) => ({ label: unit.name, value: unit.name })),
    ledgerAccounts,
    assets,
    accountingPeriods,
    customerInvoices,
    customerDeposits,
    eventOptions: events.map((event) => ({
      label: `${event.code} - ${event.customerName}`,
      value: event.id,
    })),
    customerOptions: customers.map((customer) => ({
      label: customer.name,
      value: customer.id,
    })),
    vendorOptions: vendors.map((vendor) => ({ label: vendor.name, value: vendor.id })),
    locationOptions: locations.map((location) => ({
      label: location.name,
      value: location.id,
    })),
    cashAccountOptions: cashAccounts.map((account) => ({
      label: account.name,
      value: account.id,
    })),
    categoryOptions: costCategories.map((category) => ({
      label: category.name,
      value: category.id,
    })),
    ledgerAccountOptions: ledgerAccounts.map((account) => ({
      label: `${account.code} - ${account.name}`,
      value: account.id,
    })),
    assetOptions: assets.map((asset) => ({
      label: `${asset.code} - ${asset.name}`,
      value: asset.id,
    })),
  }
}

const labelOptions = (values: string[]) =>
  values.map((value) => ({ label: formatLabel(value), value }))

function FormTrigger({
  icon: Icon,
  children,
  variant = "default",
  className,
}: {
  icon?: React.ElementType
  children: React.ReactNode
  variant?: React.ComponentProps<typeof Button>["variant"]
  className?: string
}) {
  return (
    <Button type="button" variant={variant} className={className}>
      {Icon && <Icon />}
      {children}
    </Button>
  )
}

type TriggerProps = { trigger?: React.ReactNode }

/** Patch event lewat Convex lalu sinkronkan field turunan (parity updateCollection lama). */
async function updateEvent(eventId: string, patch: Record<string, unknown>) {
  const clean = Object.fromEntries(
    Object.entries(patch).filter(([, value]) => value !== undefined)
  )
  await mutate(api.events.update, { id: eventId, ...clean })
  await syncEventHpp(eventId)
}

// ---------- Event ----------

function EventFormFields(options: ReturnType<typeof useFormOptions>): FormFieldDef[] {
  return [
    {
      name: "customerId",
      label: "Customers",
      type: "select",
      options: options.customerOptions,
    },
    {
      name: "type",
      label: "Event Type",
      type: "select",
      options: labelOptions(["Wedding", "Engagement"]),
      defaultValue: "Wedding",
    },
    { name: "eventDate", label: "Event Date", type: "date", required: true },
    { name: "setupDate", label: "Setup Date", type: "date" },
    { name: "teardownDate", label: "Teardown Date", type: "date" },
    { name: "venue", label: "Venue", type: "textarea", placeholder: "Venue name", required: true, span: 2 },
    { name: "contractValue", label: "Contract Value (Rp)", type: "number" },
    { name: "budgetBaseline", label: "Baseline Budget (Rp)", type: "number" },
    {
      name: "notes",
      label: "Notes",
      type: "textarea",
      placeholder: "Package, special requirements, etc.",
      span: 2,
    },
  ]
}

export function EventFormSheet({
  trigger,
  initialValues,
  recordId,
  open,
  onOpenChange,
}: TriggerProps & {
  initialValues?: Record<string, string>
  recordId?: string
  open?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  const options = useFormOptions()
  const editing = recordId ? options.events.find((item) => item.id === recordId) : undefined
  // BETA-007: nilai kontrak yang sudah diakui tidak boleh diubah langsung lewat edit event;
  // revisi setelah Completed wajib lewat "Revise Contract" (ContractFormSheet).
  const contractLocked = editing?.operationalStatus === "Completed"
  return (
    <SchemaFormSheet
      trigger={
        trigger ??
        (open === undefined ? (
          <FormTrigger icon={CalendarPlus}>Create Event</FormTrigger>
        ) : undefined)
      }
      title={initialValues ? "Edit Event" : "Create Event"}
      description={
        contractLocked
          ? "Event Completed: Contract Value terkunci. Gunakan Revise Contract untuk perubahan kontrak."
          : "Fill in event details, setup and teardown schedule, venue, and estimated contract value."
      }
      fields={EventFormFields(options)}
      initialValues={initialValues}
      columns={2}
      submitLabel="Save Event"
      open={open}
      onOpenChange={onOpenChange}
      onSubmit={async (values) => {
        const customer = options.customers.find((item) => item.id === values.customerId)
        const fields = {
          customerId: values.customerId,
          type: values.type as EventRecord["type"],
          eventDate: values.eventDate,
          setupDate: values.setupDate ?? "",
          teardownDate: values.teardownDate ?? "",
          venue: text(values.venue),
          contractValue: contractLocked
            ? (editing?.contractValue ?? num(values.contractValue))
            : num(values.contractValue),
          // BETA-037: target budget disimpan terpisah agar tidak tertimpa total baris.
          budgetTarget: num(values.budgetBaseline) || undefined,
          notes: text(values.notes),
        }
          if (recordId) {
            await updateEvent(recordId, fields)
            return
          }
          const prefix = values.type === "Engagement" ? "EN" : "WD"
          const code = nextNumber(
            prefix,
            options.events.map((event) => event.code)
          )
          await mutate(api.events.create, {
            id: code,
            code,
            ...fields,
            operationalStatus: "Inquiry",
            contractVersions: [],
            paymentTerms: [],
            budgetLines: [],
            activities: [
              {
                id: createId("act"),
                date: today(),
                title: "Event dibuat",
                description: "Event dibuat dari form.",
                actor: "Event Admin",
              },
            ],
          })
          await syncEventHpp(code)
      }}
    />
  )
}

// QA-072: prefill kontrak dari versi & termin yang ada, hitung sisa pelunasan
// otomatis, dan cek total termin di klien sebelum submit.
const CONTRACT_DP_LABEL = /\bdp\b|down payment|uang muka/i
const CONTRACT_FINAL_LABEL = /pelunasan|final/i

function contractInitialValues(event: EventRecord | undefined): Record<string, string> {
  if (!event) return {}
  const version = event.contractVersions[event.contractVersions.length - 1]
  const dp = event.paymentTerms.find((term) => CONTRACT_DP_LABEL.test(term.label))
  const final = event.paymentTerms.find((term) => CONTRACT_FINAL_LABEL.test(term.label))
  const originalValue = version?.originalValue ?? event.contractValue
  const discount = version?.discount ?? 0
  const netValue = version?.netValue ?? event.contractValue
  return {
    number: version?.number ?? "",
    date: version?.date ?? event.eventDate ?? today(),
    originalValue: String(originalValue),
    discount: String(discount),
    netValue: String(netValue),
    notes: version?.notes ?? "",
    dpAmount: String(dp?.amount ?? 0),
    dpDueDate: dp?.dueDate ?? "",
    finalAmount: String(final?.amount ?? Math.max(netValue - (dp?.amount ?? 0), 0)),
    finalDueDate: final?.dueDate ?? "",
  }
}

function contractDerive(
  values: Record<string, string>,
  previous?: Record<string, string>
): Record<string, string> {
  const originalValue = num(values.originalValue)
  const discount = num(values.discount)
  const netValue = num(values.netValue)
  const dpAmount = num(values.dpAmount)
  const next: Record<string, string> = {}
  const touched = (name: string) => !previous || previous[name] !== values[name]
  // Net Value otomatis mengikuti Original - Diskon bila keduanya diubah dan Net Value belum disentuh.
  if (previous && (touched("originalValue") || touched("discount")) && !touched("netValue")) {
    next.netValue = String(Math.max(originalValue - discount, 0))
  }
  const effectiveNet = num(next.netValue ?? values.netValue)
  // Final Payment = Net Value - DP (selalu dihitung ulang saat Net Value/DP berubah).
  if (previous && (touched("netValue") || touched("dpAmount") || next.netValue !== undefined)) {
    next.finalAmount = String(Math.max(effectiveNet - dpAmount, 0))
  }
  return next
}

export function ContractFormSheet({ trigger, eventId }: TriggerProps & { eventId: string }) {
  const options = useFormOptions()
  const event = options.events.find((item) => item.id === eventId)
  const completed = event?.operationalStatus === "Completed"
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Pencil}>Revise Contract</FormTrigger>}
      title="Revise Contract & Terms"
      description={
        completed
          ? "PERINGATAN: event sudah Completed dan revenue sudah diakui. Revisi ini mengubah Contract Value; selisih terhadap recognized revenue dicatat di aktivitas event."
          : "Save a new contract version with the payment schedule."
      }
      fields={[
        { name: "number", label: "No. Kontrak / Penawaran", placeholder: "mis. CTR-WD004-01" },
        { name: "date", label: "Contract Date", type: "date", required: true },
        { name: "originalValue", label: "Original Value (Rp)", type: "number" },
        { name: "discount", label: "Diskon (Rp)", type: "number" },
        { name: "netValue", label: "Net Value (Rp)", type: "number" },
        { name: "notes", label: "Revision Notes", type: "textarea", span: 2 },
        { name: "dpAmount", label: "Nominal DP (Rp)", type: "number" },
        { name: "dpDueDate", label: "Jatuh Tempo DP", type: "date" },
        {
          name: "finalAmount",
          label: "Nominal Final Payment (Rp)",
          type: "number",
          hint: (values) =>
            `Otomatis: Net Value ${formatIDR(num(values.netValue))} - DP ${formatIDR(num(values.dpAmount))} = ${formatIDR(Math.max(num(values.netValue) - num(values.dpAmount), 0))}. Total termin harus sama dengan Net Value.`,
        },
        { name: "finalDueDate", label: "Jatuh Tempo Final Payment", type: "date" },
      ]}
      columns={2}
      initialValues={contractInitialValues(event)}
      derive={contractDerive}
      validate={(values) => {
        const originalValue = num(values.originalValue)
        const discount = num(values.discount)
        const netValue = num(values.netValue)
        const dpAmount = num(values.dpAmount)
        const finalAmount = num(values.finalAmount)
        if (!values.date) return "Tanggal kontrak wajib diisi."
        if (originalValue < 0 || discount < 0 || netValue < 0) {
          return "Nilai kontrak, diskon, dan net value tidak boleh negatif."
        }
        if (dpAmount < 0 || finalAmount < 0) {
          return "Nominal DP dan Final Payment tidak boleh negatif."
        }
        if (dpAmount + finalAmount !== netValue) {
          const diff = netValue - dpAmount - finalAmount
          return `Total termin (DP ${formatIDR(dpAmount)} + Final Payment ${formatIDR(finalAmount)} = ${formatIDR(dpAmount + finalAmount)}) harus sama dengan Net Value ${formatIDR(netValue)}. Sisa yang harus diisi: ${formatIDR(Math.abs(diff))}.`
        }
        return undefined
      }}
      submitLabel="Save Contract"
      onSubmit={async (values) => {
        const originalValue = num(values.originalValue)
        const discount = num(values.discount)
        const netValue = num(values.netValue) || originalValue - discount
        // Error server dibiarkan melempar agar SchemaForm menampilkannya inline.
        await mutate(api.eventActions.reviseContract, {
          eventId,
          number: text(values.number) || undefined,
          date: values.date,
          originalValue,
          discount,
          netValue,
          notes: text(values.notes),
          dpAmount: num(values.dpAmount),
          dpDueDate: values.dpDueDate ?? "",
          finalAmount: num(values.finalAmount),
          finalDueDate: values.finalDueDate ?? "",
        })
      }}
    />
  )
}

export function PaymentFormDialog({ trigger, eventId }: TriggerProps & { eventId: string }) {
  const options = useFormOptions()
  return (
    <SchemaFormDialog
      trigger={trigger ?? <FormTrigger icon={Wallet}>Record Payment</FormTrigger>}
      title="Record Customer Payment"
      description="Record a deposit or final payment received into a cash or bank account."
      fields={[
        {
          name: "type",
          label: "Payment Type",
          type: "select",
          options: [
            { label: "Down Payment (DP)", value: "dp" },
            { label: "Final Payment", value: "pelunasan" },
          ],
          defaultValue: "dp",
        },
        { name: "date", label: "Date", type: "date", required: true },
        { name: "amount", label: "Amount (Rp)", type: "number", required: true },
        {
          name: "accountId",
          label: "Destination Account",
          type: "select",
          options: options.cashAccountOptions,
        },
        { name: "reference", label: "Reference", placeholder: "Transfer reference no." },
      ]}
      submitLabel="Save Payment"
      onSubmit={async (values) => {
        const event = options.events.find((item) => item.id === eventId)
        const amount = num(values.amount)
          await mutate(api.financeOps.recordCustomerPayment, {
            eventId,
            kind: values.type === "dp" ? "dp" : "pelunasan",
            date: values.date,
            amount,
            accountId: values.accountId || options.cashAccounts[0]?.id || "cashbca",
            reference: text(values.reference) || undefined,
          })
          await syncEventHpp(eventId)
          void event
      }}
    />
  )
}

function StageConfirm({
  label,
  title,
  description,
  icon,
  variant = "default",
  className,
  asMenuItem = false,
  showDate = false,
  defaultDate,
  onConfirm,
}: {
  label: string
  title: string
  description: string
  icon?: React.ElementType
  variant?: React.ComponentProps<typeof Button>["variant"]
  className?: string
  asMenuItem?: boolean
  showDate?: boolean
  defaultDate?: string
  onConfirm: (note: string, actionDate?: string) => void | Promise<unknown>
}) {
  const Icon = icon
  return (
    <SchemaFormDialog
      trigger={
        asMenuItem ? (
          <DropdownMenuItem>
            {Icon && <Icon />}
            {label}
          </DropdownMenuItem>
        ) : (
          <FormTrigger icon={icon} variant={variant} className={className}>
            {label}
          </FormTrigger>
        )
      }
      title={title}
      description={description}
      fields={[
        {
          name: "note",
          label: "Notes",
          type: "textarea",
          placeholder: "Action note (optional)",
        },
        ...(showDate
          ? [
              {
                name: "actionDate",
                label: "Tanggal Pengakuan / Pembatalan",
                type: "date" as const,
                required: true,
                defaultValue: defaultDate,
              },
            ]
          : []),
      ]}
      submitLabel="Confirm"
      onSubmit={async (values) => {
        await onConfirm(text(values.note), values.actionDate || undefined)
      }}
    />
  )
}

export type StageKey =
  | "confirm"
  | "undoConfirm"
  | "complete"
  | "undoComplete"
  | "closeReview"
  | "reopenReview"
  | "cancel"
  | "undoCancel"

/**
 * Transisi stage event kini atomik di server lewat eventActions.stage
 * (parity runStageAction lama: confirm/complete/cancel/undoCancel, settle
 * deposit rental, reversal jurnal, plus syncDerived internal).
 */
export function runStageAction(
  key: StageKey,
  eventId: string,
  note: string,
  actionDate?: string
): Promise<void> {
  // Error dibiarkan melempar supaya SchemaForm menampilkannya inline (bukan alert).
  return mutate(api.eventActions.stage, {
    eventId,
    action: key,
    note: note || undefined,
    actionDate: actionDate || undefined,
  }).then(() => undefined)
}

export type StageAction = {
  key: StageKey
  label: string
  title: string
  description: string
  icon: React.ElementType
}

export function stageActionsFor(event: EventRecord | undefined): StageAction[] {
  if (!event) return []
  const actions: StageAction[] = []
  if (event.operationalStatus === "Inquiry") {
    actions.push({
      key: "confirm",
      label: "Confirm Contract",
      title: "Confirm Contract",
      description: "Selling price and cost target will be locked as the contract version.",
      icon: CheckCircle2,
    })
  }
  if (event.operationalStatus === "Confirmed") {
    actions.push({
      key: "undoConfirm",
      label: "Undo Confirm Contract",
      title: "Undo Confirm Contract",
      description: "Event kembali ke status Inquiry. Riwayat tetap tercatat.",
      icon: Undo2,
    })
  }
  if (event.operationalStatus === "Completed") {
    actions.push({
      key: "undoComplete",
      label: "Undo Complete Service",
      title: "Undo Complete Service",
      description: "Pendapatan dan HPP yang diakui dikosongkan, dan event kembali ke status sebelum jasa selesai.",
      icon: Undo2,
    })
  } else if (event.operationalStatus !== "Cancelled") {
    actions.push({
      key: "complete",
      label: "Complete Service",
      title: "Complete Service",
      description: "Revenue is recognized and WIP moves to COGS under policy.",
      icon: CheckCircle2,
    })
  }
  if (event.costReviewStatus === "Closed") {
    actions.push({
      key: "reopenReview",
      label: "Reopen Cost Review",
      title: "Reopen Cost Review",
      description: "Review biaya dibuka kembali dan status kembali menjadi Needs Review.",
      icon: Undo2,
    })
  } else {
    actions.push({
      key: "closeReview",
      label: "Close Cost Review",
      title: "Close Cost Review",
      description: "Event costing is locked once cost review is complete.",
      icon: Lock,
    })
  }
  if (event.operationalStatus === "Cancelled") {
    actions.push({
      key: "undoCancel",
      label: "Undo Cancel Event",
      title: "Undo Cancel Event",
      description: "Event kembali ke status sebelum dibatalkan, dan pendapatan pembatalan dihapus.",
      icon: Undo2,
    })
  } else {
    actions.push({
      key: "cancel",
      label: "Cancel Event (DP Forfeited)",
      title: "Cancel Event (DP Forfeited)",
      description: "Reservations are released, the deposit is recognized as cancellation revenue, and forfeited WIP costs are expensed separately.",
      icon: XCircle,
    })
  }
  return actions
}

export function EventStageActions({
  asMenuItems = false,
  eventId,
}: {
  asMenuItems?: boolean
  eventId: string
}) {
  const events = useEvents()
  const event = events.find((item) => item.id === eventId)
  return (
    <>
      {stageActionsFor(event).map((action) => (
        <StageConfirm
          key={action.key}
          asMenuItem={asMenuItems}
          icon={action.icon}
          label={action.label}
          title={action.title}
          description={action.description}
          variant="secondary"
          showDate={action.key === "complete" || action.key === "cancel"}
          defaultDate={event?.eventDate}
          onConfirm={(note, actionDate) => runStageAction(action.key, eventId, note, actionDate)}
        />
      ))}
    </>
  )
}

export function BudgetLineFormSheet({ trigger, eventId }: TriggerProps & { eventId: string }) {
  const options = useFormOptions()
  return (
    <SchemaFormSheet
      trigger={
        trigger ?? (
          <FormTrigger icon={Plus}>Add Budget Line</FormTrigger>
        )
      }
      title="Add Budget Line"
      description="Fill in the category, description, and budget amount for each cost category."
      columns={2}
      fields={[
        {
          name: "categoryId",
          label: "Cost Category",
          type: "select",
          options: options.categoryOptions,
          required: true,
        },
        { name: "description", label: "Description", type: "textarea", required: true, span: 2 },
        { name: "baselineAmount", label: "Baseline (Rp)", type: "number" },
        { name: "revisedAmount", label: "Revisi (Rp)", type: "number" },
        { name: "actualAmount", label: "Actual (Rp)", type: "number" },
      ]}
      submitLabel="Save Budget"
      onSubmit={async (values) => {
        const event = options.events.find((item) => item.id === eventId)
        if (!event) {
          throw new Error("Event tidak ditemukan.")
        }
          await updateEvent(eventId, {
            budgetLines: [
              ...event.budgetLines,
              {
                id: createId("bl"),
                categoryId: values.categoryId,
                description: text(values.description),
                baselineAmount: num(values.baselineAmount),
                revisedAmount: num(values.revisedAmount),
                actualAmount: num(values.actualAmount),
              },
            ],
          })
      }}
    />
  )
}

export function ConsumableFormSheet({ trigger, eventId }: TriggerProps & { eventId: string }) {
  const options = useFormOptions()
  const event = options.events.find((item) => item.id === eventId)
  const budgetOptions = (event?.budgetLines ?? []).map((line) => ({
    label: options.costCategories.find((category) => category.id === line.categoryId)?.name ?? line.description,
    value: line.id,
  }))
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Plus}>Add Consumable</FormTrigger>}
      title="Add Consumable"
      description="Catat barang consumable yang dibeli untuk event ini. Biayanya masuk ke budget line yang dipilih."
      columns={2}
      fields={[
        { name: "date", label: "Date", type: "date", required: true },
        { name: "category", label: "Kategori barang", type: "select", options: options.itemCategoryOptions, required: true },
        { name: "name", label: "Nama barang", required: true, span: 2 },
        { name: "qty", label: "Qty", type: "number" },
        { name: "unit", label: "Satuan", type: "select", options: options.unitOptions },
        { name: "amount", label: "Nominal (Rp)", type: "number", required: true },
        {
          name: "vendorId",
          label: "Vendor (opsional)",
          type: "select",
          options: options.vendorOptions,
        },
        { name: "budgetLineId", label: "Budget line", type: "select", options: budgetOptions, required: true },
        { name: "notes", label: "Notes", type: "textarea", span: 2 },
      ]}
      validate={(values) => {
        // BETA-029/BETA-053: validasi ramah di dalam form, bukan alert.
        if (num(values.amount) <= 0) return "Nominal consumable harus lebih dari 0."
        if (!text(values.name).trim()) return "Nama barang wajib diisi."
        if (!text(values.date)) return "Tanggal consumable wajib diisi."
        return undefined
      }}
      submitLabel="Save Consumable"
      onSubmit={async (values) => {
        const amount = num(values.amount)
        const id = createId("cons")
        // BETA-031: peringatkan bila consumable identik (nama+tanggal+nominal) sudah ada.
        const name = text(values.name)
        const duplicate = (event?.consumables ?? []).some(
          (item) =>
            item.name.trim().toLowerCase() === name.toLowerCase() &&
            item.date === values.date &&
            Math.abs(item.amount - amount) < 0.005
        )
        if (
          duplicate &&
          !window.confirm(
            `Consumable "${name}" dengan tanggal dan nominal yang sama sudah ada. Tetap simpan?`
          )
        ) {
          return false
        }
        if (!event) {
          throw new Error("Event tidak ditemukan.")
        }
          await updateEvent(eventId, {
            consumables: [
              ...(event.consumables ?? []),
              {
                id,
                date: values.date,
                budgetLineId: values.budgetLineId,
                category: text(values.category),
                name,
                qty: num(values.qty),
                unit: text(values.unit),
                amount,
                vendorId: text(values.vendorId) || undefined,
                notes: text(values.notes) || undefined,
              },
            ],
          })
      }}
    />
  )
}

export function DirectCostFormSheet({ trigger, eventId }: TriggerProps & { eventId: string }) {
  const options = useFormOptions()
  const event = options.events.find((item) => item.id === eventId)
  const budgetOptions = (event?.budgetLines ?? []).map((line) => {
    const category = options.costCategories.find((item) => item.id === line.categoryId)?.name
    return {
      label: [category, line.description].filter(Boolean).join(" — ") || line.id,
      value: line.id,
    }
  })
  return (
    <SchemaFormSheet
      trigger={
        trigger ?? (
          <FormTrigger icon={Plus}>Record Direct Cost</FormTrigger>
        )
      }
      title="Record Direct Cost"
      description="Catat biaya langsung ke budget line yang sudah ada di tab Budget."
      columns={2}
      fields={[
        { name: "budgetLineId", label: "Budget line", type: "select", options: budgetOptions, required: true },
        { name: "description", label: "Description", type: "textarea", required: true, span: 2 },
        { name: "date", label: "Date", type: "date", required: true },
        { name: "amount", label: "Amount (Rp)", type: "number", required: true },
        {
          name: "vendorId",
          label: "Vendor (opsional)",
          type: "select",
          options: options.vendorOptions,
        },
        { name: "notes", label: "Notes", type: "textarea", span: 2 },
      ]}
      validate={(values) => {
        // BETA-029/BETA-053: validasi ramah di dalam form, bukan alert.
        if (num(values.amount) <= 0) return "Nominal direct cost harus lebih dari 0."
        if (!text(values.description).trim()) return "Deskripsi direct cost wajib diisi."
        if (!text(values.date)) return "Tanggal direct cost wajib diisi."
        return undefined
      }}
      submitLabel="Save Cost"
      onSubmit={async (values) => {
        const amount = num(values.amount)
        const id = createId("dc")
        if (!event) {
          throw new Error("Event tidak ditemukan.")
        }
          await updateEvent(eventId, {
            directCosts: [
              ...(event.directCosts ?? []),
              {
                id,
                date: values.date,
                budgetLineId: values.budgetLineId,
                description: text(values.description),
                amount,
                vendorId: text(values.vendorId) || undefined,
                notes: text(values.notes) || undefined,
              },
            ],
          })
      }}
    />
  )
}

// ---------- Inventory ----------

// ---------- Purchasing ----------

export function PurchaseOrderFormSheet({ trigger }: TriggerProps) {
  const options = useFormOptions()
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Plus}>Create Order</FormTrigger>}
      title="Create Purchase Order"
      description="Create an order for consumable stock, assets, services, or direct event purchases."
      columns={2}
      fields={[
        {
          name: "vendorId",
          label: "Vendors",
          type: "select",
          options: options.vendorOptions,
        },
        {
          name: "type",
          label: "Type",
          type: "select",
          options: labelOptions(["consumable", "asset", "service", "direct_event"]),
          defaultValue: "consumable",
        },
        { name: "eventCode", label: "Related Event", type: "select", options: options.eventOptions },
        { name: "date", label: "Date", type: "date", required: true },
        { name: "description", label: "Goods / Service Description", type: "textarea", required: true, span: 2 },
        { name: "qty", label: "Qty", type: "number", required: true },
        { name: "unit", label: "Unit", placeholder: "unit / bundle" },
        { name: "unitPrice", label: "Unit Price (Rp)", type: "number" },
        { name: "notes", label: "Notes", type: "textarea", span: 2 },
      ]}
      submitLabel="Save Order"
      onSubmit={async (values) => {
        const qty = num(values.qty)
        const unitPrice = num(values.unitPrice)
        const line: PurchaseLine = {
          id: createId("pol"),
          description: text(values.description),
          qty,
          unit: text(values.unit),
          unitPrice,
          total: qty * unitPrice,
        }
          await mutate(api.purchaseOrders.create, {
            id: createId("po"),
            date: values.date,
            vendorId: values.vendorId,
            type: values.type as "consumable" | "asset" | "service" | "direct_event",
            eventId: values.eventCode || undefined,
            lines: [
              {
                id: line.id,
                description: line.description,
                qty: line.qty,
                unit: line.unit,
                unitPrice: line.unitPrice,
              },
            ],
          })
      }}
    />
  )
}

export function ReceiptFormSheet({ trigger }: TriggerProps) {
  const options = useFormOptions()
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Receipt}>Record Receipt</FormTrigger>}
      title="Record Goods / Service Receipt"
      description="Receipts received before the invoice arrive are recorded as accrued expense."
      columns={2}
      fields={[
        {
          name: "vendorId",
          label: "Vendors",
          type: "select",
          options: options.vendorOptions,
        },
        { name: "purchaseOrder", label: "PO Number", placeholder: "PO202607001" },
        { name: "date", label: "Receipt Date", type: "date", required: true },
        { name: "description", label: "Description", type: "textarea", required: true, span: 2 },
        { name: "qty", label: "Qty Received", type: "number", required: true },
        { name: "unit", label: "Unit" },
        { name: "unitPrice", label: "Unit Price (Rp)", type: "number" },
        { name: "invoiceNumber", label: "Invoice No.", placeholder: "Leave blank if accrued" },
        {
          name: "status",
          label: "Status",
          type: "select",
          options: labelOptions(["received", "accrued", "billed"]),
          defaultValue: "accrued",
        },
      ]}
      submitLabel="Save Receipt"
      onSubmit={async (values) => {
        const qty = num(values.qty)
        const unitPrice = num(values.unitPrice)
        const line: ReceiptLine = {
          id: createId("rcl"),
          description: text(values.description),
          qty,
          unit: text(values.unit),
          unitPrice,
          total: qty * unitPrice,
        }
        const po = options.purchaseOrders.find((row) => row.number === text(values.purchaseOrder))
          await mutate(api.receipts.create, {
            id: createId("rc"),
            date: values.date,
            vendorId: values.vendorId,
            purchaseOrderId: po?.id,
            eventId: po?.eventId,
            lines: [
              {
                id: line.id,
                description: line.description,
                qty: line.qty,
                unit: line.unit,
                unitPrice: line.unitPrice,
              },
            ],
            status: values.status as "received" | "accrued" | "billed",
            invoiceNumber: text(values.invoiceNumber) || undefined,
          })
          await syncDerived()
      }}
    />
  )
}

// BETA-046: invoice vendor datang untuk receipt accrued — status menjadi billed,
// jurnal otomatis mereklasifikasi akrual 2300 -> utang 2200 dan tagihan muncul
// di Payables & Deposits untuk dibayar seperti bill biasa.
export function ReceiptBillDialog({
  receiptId,
  trigger,
}: TriggerProps & { receiptId: string }) {
  return (
    <SchemaFormDialog
      trigger={trigger}
      title="Tandai Receipt Ditagih"
      description="Catat nomor & tanggal invoice vendor. Akun biaya akrual dialihkan ke utang vendor dan tagihan muncul di Payables."
      columns={2}
      fields={[
        {
          name: "invoiceNumber",
          label: "No. Invoice Vendor",
          placeholder: "mis. INV/2026/001",
          required: true,
        },
        {
          name: "billedDate",
          label: "Tanggal Invoice",
          type: "date",
          required: true,
          defaultValue: today(),
        },
      ]}
      submitLabel="Save"
      onSubmit={async (values) => {
        const invoiceNumber = text(values.invoiceNumber)
        if (!invoiceNumber) {
          throw new Error("Isi nomor invoice vendor.")
        }
          await mutate(api.receipts.markBilled, {
            id: receiptId,
            invoiceNumber,
            billedDate: values.billedDate || undefined,
          })
          await syncDerived()
      }}
    />
  )
}

export function RentalFormSheet({ trigger, eventId }: TriggerProps & { eventId?: string }) {
  const options = useFormOptions()
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Truck}>Create Rental</FormTrigger>}
      title="Create Rental Order"
      description="Record a vendor equipment rental with its period and deposit."
      columns={2}
      fields={[
        {
          name: "vendorId",
          label: "Vendor Rentals",
          type: "select",
          options: options.vendorOptions,
        },
        {
          name: "eventCode",
          label: "Event",
          type: "select",
          options: options.eventOptions,
          defaultValue: eventId,
        },
        { name: "budgetLineId", label: "Budget line", type: "select", options: budgetLineOptions(options, eventId), required: true },
        { name: "startDate", label: "Pickup Date", type: "date", required: true },
        { name: "endDate", label: "Return Date", type: "date", required: true },
        { name: "item", label: "Item Rental", type: "textarea", required: true, span: 2 },
        { name: "qty", label: "Qty", type: "number", required: true },
        { name: "unitPrice", label: "Unit Price (Rp)", type: "number" },
        { name: "deposit", label: "Deposit (Rp)", type: "number" },
      ]}
      submitLabel="Save Rental"
      onSubmit={async (values) => {
        const qty = num(values.qty)
        const unitPrice = num(values.unitPrice)
        const line: RentalItemLine = {
          id: createId("rl"),
          description: text(values.item),
          qty,
          unit: "unit",
          unitPrice,
          total: qty * unitPrice,
        }
        const deposit = num(values.deposit)
          // Server otomatis membuat nomor RO + transaksi kas deposit rental.
          await mutate(api.rentalOrders.create, {
            id: createId("ro"),
            vendorId: values.vendorId,
            eventId: values.eventCode,
            startDate: values.startDate,
            endDate: values.endDate,
            budgetLineId: values.budgetLineId,
            lines: [
              {
                id: line.id,
                description: line.description,
                qty: line.qty,
                unit: line.unit,
                unitPrice: line.unitPrice,
              },
            ],
            deposit,
            depositAccountId: options.cashAccounts[0]?.id,
          })
          await syncDerived()
      }}
    />
  )
}

export function RentalReturnSheet({ trigger, rentalId }: TriggerProps & { rentalId: string }) {
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Truck}>Record Return</FormTrigger>}
      title="Record Return & Deposit Settlement"
      description="Record returned item condition and vendor deposit settlement."
      columns={2}
      fields={[
        { name: "returnDate", label: "Return Date", type: "date", required: true },
        {
          name: "condition",
          label: "Item Condition",
          type: "select",
          options: labelOptions(["good", "damaged"]),
          defaultValue: "good",
        },
        {
          name: "depositStatus",
          label: "Deposit Status",
          type: "select",
          options: labelOptions(["returned", "deducted", "applied"]),
          defaultValue: "returned",
        },
        { name: "deduction", label: "Deposit Deduction (Rp)", type: "number" },
        { name: "notes", label: "Notes", type: "textarea", span: 2 },
      ]}
      submitLabel="Save Return"
      onSubmit={async (values) => {
          // Server menolak retur kedua + menghitung refund deposit otomatis.
          await mutate(api.rentalOrders.returnRentalOrder, {
            id: rentalId,
            returnDate: values.returnDate,
            condition: values.condition as "good" | "damaged",
            depositStatus: values.depositStatus as "returned" | "deducted" | "applied",
            deduction: num(values.deduction),
            notes: text(values.notes) || undefined,
          })
          await syncDerived()
      }}
    />
  )
}

export function VendorFormDialog({ trigger }: TriggerProps) {
  return (
    <SchemaFormDialog
      trigger={trigger ?? <FormTrigger icon={UserPlus}>Add Vendor</FormTrigger>}
      title="Add Vendor"
      description="Lengkapi master vendor (florist, tenda, stage, lighting, karpet, kain, catering, dekorasi/props, transport, crew, supplier)."
      fields={[
        { name: "name", label: "Vendor Name", required: true },
        {
          name: "category",
          label: "Category",
          type: "select",
          options: [
            { label: "Florist", value: "florist" },
            { label: "Tenda", value: "tenda" },
            { label: "Stage / Panggung", value: "stage" },
            { label: "Lighting", value: "lighting" },
            { label: "Karpet", value: "karpet" },
            { label: "Kain", value: "kain" },
            { label: "Catering", value: "catering" },
            { label: "Dekorasi / Props", value: "dekorasi" },
            { label: "Transport", value: "transport" },
            { label: "Crew", value: "crew" },
            { label: "Supplier", value: "supplier" },
            { label: "Rental", value: "rental" },
          ],
          defaultValue: "supplier",
        },
        { name: "contactName", label: "Contact Name" },
        { name: "phone", label: "Phone" },
        { name: "address", label: "Address", type: "textarea" },
      ]}
      submitLabel="Save Vendor"
      onSubmit={async (values) => {
        // Kode vendor VND-xxx dihitung dari daftar vendor saat ini.
        const vendors = await getConvexClient().query(api.vendors.list, {})
        const rows = (vendors ?? []) as Array<{ code: string }>
          await mutate(api.vendors.create, {
            id: createId("vend"),
            code: nextNumber("VND", rows.map((row) => row.code)),
            name: text(values.name),
            category: values.category as VendorCategory,
            contactName: text(values.contactName),
            phone: text(values.phone),
            address: text(values.address),
            openingPayable: 0,
          })
      }}
    />
  )
}

// ---------- Finance ----------

export function TransactionFormSheet({ trigger }: TriggerProps) {
  const options = useFormOptions()
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Plus}>Record Transaction</FormTrigger>}
      title="Record Cash / Bank Transaction"
      description="Record income, expense, transfer, capital contribution, or dividend without debit/credit entry."
      columns={2}
      fields={[
        {
          name: "type",
          label: "Transaction Type",
          type: "select",
          options: [
            { label: "Receipts", value: "receipt" },
            { label: "Pengeluaran", value: "payment" },
            { label: "Inter-account Transfer", value: "transfer" },
            { label: "Capital Contribution", value: "capital" },
            { label: "Annual Dividend", value: "dividend" },
          ],
          defaultValue: "receipt",
        },
        { name: "date", label: "Date", type: "date", required: true },
        {
          name: "accountId",
          label: "Source / Destination Account",
          type: "select",
          options: options.cashAccountOptions,
        },
        {
          name: "toAccountId",
          label: "Destination Account (transfer)",
          type: "select",
          options: options.cashAccountOptions,
        },
        { name: "amount", label: "Amount (Rp)", type: "number", required: true },
        { name: "transferFee", label: "Transfer Fee (Rp)", type: "number" },
        { name: "counterparty", label: "Counterparty", placeholder: "Customer / vendor name" },
        { name: "eventCode", label: "Related Event", type: "select", options: options.eventOptions },
        { name: "reference", label: "Reference", placeholder: "Receipt / transfer no." },
        { name: "description", label: "Description", type: "textarea", required: true, span: 2 },
      ]}
      submitLabel="Save Transaction"
      onSubmit={async (values) => {
        const type = values.type as CashTransaction["type"]
          // Server memecah transfer fee menjadi baris payment terpisah (parity form lama).
          await mutate(api.cashTransactions.create, {
            id: createId("cash"),
            date: values.date,
            type,
            accountId: values.accountId || options.cashAccounts[0]?.id || "cashbca",
            toAccountId: type === "transfer" ? values.toAccountId : undefined,
            amount: num(values.amount),
            transferFee: num(values.transferFee) || undefined,
            description: text(values.description),
            counterparty: text(values.counterparty) || undefined,
            eventId: values.eventCode || undefined,
            reference: text(values.reference) || undefined,
            status: "posted",
          })
          await syncDerived()
      }}
    />
  )
}

export function PaymentAllocationSheet({ trigger }: TriggerProps) {
  const options = useFormOptions()
  const targetOptions = [
    ...options.customerInvoices.map((invoice) => ({
      label: `${invoice.number} - ${invoice.eventId}`,
      value: `invoice:${invoice.id}`,
    })),
    ...options.customerDeposits.map((deposit) => ({
      label: `DP ${deposit.id} - ${deposit.eventId}`,
      value: `deposit:${deposit.id}`,
    })),
  ]
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Wallet}>Allocate Payment</FormTrigger>}
      title="Allocate Customer Payment"
      description="Apply the payment to an invoice or customer deposit."
      columns={2}
      fields={[
        {
          name: "target",
          label: "Tagihan / DP",
          type: "select",
          options: targetOptions,
        },
        { name: "date", label: "Date", type: "date", required: true },
        { name: "amount", label: "Amount (Rp)", type: "number", required: true },
        {
          name: "accountId",
          label: "Account",
          type: "select",
          options: options.cashAccountOptions,
        },
        { name: "reference", label: "Reference" },
        { name: "notes", label: "Notes", type: "textarea", span: 2 },
      ]}
      submitLabel="Save Allocation"
      onSubmit={async (values) => {
        const [kind, targetId] = values.target.split(":")
          await mutate(api.financeOps.allocateCustomerPayment, {
            targetKind: kind === "deposit" ? "deposit" : "invoice",
            targetId,
            date: values.date,
            amount: num(values.amount),
            accountId: values.accountId || options.cashAccounts[0]?.id || "cashbca",
            reference: text(values.reference) || undefined,
            notes: text(values.notes) || undefined,
          })
          await syncDerived()
      }}
    />
  )
}

export function VendorBillFormSheet({ trigger }: TriggerProps) {
  const options = useFormOptions()
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Plus}>Record Vendor Bill</FormTrigger>}
      title="Record Vendor Bill"
      description="Record a vendor invoice with its due date and related event."
      columns={2}
      fields={[
        {
          name: "vendorId",
          label: "Vendors",
          type: "select",
          options: options.vendorOptions,
        },
        { name: "eventCode", label: "Related Event", type: "select", options: options.eventOptions },
        { name: "date", label: "Invoice Date", type: "date", required: true },
        { name: "dueDate", label: "Due Date", type: "date", required: true },
        { name: "invoiceNumber", label: "Invoice No.", required: true },
        { name: "amount", label: "Nominal (Rp)", type: "number", required: true },
        { name: "notes", label: "Notes", type: "textarea", span: 2 },
      ]}
      submitLabel="Save Bill"
      onSubmit={async (values) => {
        const eventId = values.eventCode || undefined
          await mutate(api.vendorBills.create, {
            id: createId("vb"),
            number: text(values.invoiceNumber),
            vendorId: values.vendorId,
            eventId,
            date: values.date,
            dueDate: values.dueDate,
            amount: num(values.amount),
          })
          await syncDerived()
      }}
    />
  )
}

export function VendorPaymentDialog({
  trigger,
  defaultVendorId,
  defaultEventId,
}: TriggerProps & { defaultVendorId?: string; defaultEventId?: string }) {
  const options = useFormOptions()
  const db = useDb()
  const vendorBills = useVendorBills()
  const openBills = vendorBills.filter((bill) => bill.status !== "paid")
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Wallet}>Record Vendor Payment</FormTrigger>}
      title="Record Vendor Payment"
      description="Catat pembayaran kas/bank ke vendor. Pilih tagihan atau isi nominal manual."
      columns={2}
      fields={[
        {
          name: "billId",
          label: "Tagihan Vendor",
          type: "select",
          options: openBills.map((bill) => ({
            label: `${bill.number} — ${options.vendors.find((vendor) => vendor.id === bill.vendorId)?.name ?? bill.vendorId} (sisa ${formatIDR(bill.amount - bill.paidAmount)})`,
            value: bill.id,
          })),
          defaultValue: openBills[0]?.id,
        },
        { name: "date", label: "Tanggal Bayar", type: "date", required: true },
        { name: "amount", label: "Nominal (Rp)", type: "number", required: true },
        {
          name: "accountId",
          label: "Rekening Sumber",
          type: "select",
          options: options.cashAccountOptions,
          required: true,
        },
        { name: "reference", label: "Referensi", placeholder: "No. transfer / bukti bayar" },
        { name: "notes", label: "Catatan", type: "textarea", span: 2 },
      ]}
      submitLabel="Save Payment"
      onSubmit={async (values) => {
        const bill = openBills.find((row) => row.id === values.billId)
        const amount = num(values.amount) || (bill ? bill.amount - bill.paidAmount : 0)
        if (!bill || amount <= 0) {
          throw new Error("Pilih tagihan vendor dan nominal pembayaran yang valid.")
        }
        const accountId = values.accountId
        if (!accountId) {
          throw new Error("Pilih rekening sumber pembayaran.")
        }
          // BETA-038: cek saldo dengan data Convex yang sudah dilanggan halaman.
          const balance =
            getCashBalanceByAccount(
              {
                ...db,
                cashTransactions: db.cashTransactions.filter(
                  (tx) => tx.accountId === accountId || tx.toAccountId === accountId
                ),
              } as never,
              values.date
            ).find((row) => row.account.id === accountId)?.balance ?? 0
          if (amount > balance) {
            const proceed = window.confirm(
              `Saldo ${options.cashAccounts.find((row) => row.id === accountId)?.name ?? "rekening"} per ${values.date} hanya ${formatIDR(balance)}. Tetap simpan pembayaran ${formatIDR(amount)}?`
            )
            if (!proceed) return false
          }
          await mutate(api.financeOps.payVendorBill, {
            id: createId("cash"),
            billId: bill.id,
            date: values.date,
            amount,
            accountId,
            reference: text(values.reference) || undefined,
            notes: text(values.notes) || undefined,
            eventId: defaultEventId ?? bill.eventId,
            vendorId: defaultVendorId ?? bill.vendorId,
          })
          await syncDerived()
      }}
    />
  )
}

export function VendorDepositDialog({
  trigger,
  defaultVendorId,
}: TriggerProps & { defaultVendorId?: string }) {
  const options = useFormOptions()
  const rentalOrders = useRentalOrders()
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Wallet}>Catat Deposit Vendor</FormTrigger>}
      title="Catat Deposit Vendor"
      description="Catat uang jaminan/deposit yang dibayarkan ke vendor. Kas keluar dan jurnal jaminan dibuat otomatis."
      columns={2}
      fields={[
        {
          name: "vendorId",
          label: "Vendor",
          type: "select",
          options: options.vendorOptions,
          defaultValue: defaultVendorId,
          required: true,
        },
        {
          name: "rentalOrderId",
          label: "Rental Order (opsional)",
          type: "select",
          options: rentalOrders
            .filter((order) => !defaultVendorId || order.vendorId === defaultVendorId)
            .map((order) => ({ label: `${order.number} — deposit ${formatIDR(order.deposit)}`, value: order.id })),
        },
        { name: "date", label: "Tanggal Bayar", type: "date", required: true },
        { name: "amount", label: "Nominal (Rp)", type: "number", required: true },
        {
          name: "accountId",
          label: "Rekening Sumber",
          type: "select",
          options: options.cashAccountOptions,
        },
        { name: "reference", label: "Referensi", placeholder: "No. transfer / bukti bayar" },
        { name: "notes", label: "Catatan", type: "textarea", span: 2 },
      ]}
      submitLabel="Save Deposit"
      onSubmit={async (values) => {
        const amount = num(values.amount)
        if (!values.vendorId || amount <= 0) return false
          await mutate(api.financeOps.recordVendorDeposit, {
            id: createId("cash"),
            vendorId: values.vendorId,
            rentalOrderId: values.rentalOrderId || undefined,
            date: values.date,
            amount,
            accountId: values.accountId || options.cashAccounts[0]?.id || undefined,
            reference: text(values.reference) || undefined,
            notes: text(values.notes) || undefined,
          })
          await syncDerived()
      }}
    />
  )
}

export function BankImportDialog({ trigger }: TriggerProps) {
  const options = useFormOptions()
  return (
    <SchemaFormDialog
      trigger={trigger ?? <FormTrigger icon={Upload}>Import Bank Statement (CSV)</FormTrigger>}
      title="Import Bank Statement (CSV)"
      description="Upload a bank statement file to match system transactions. Format per baris: tanggal (YYYY-MM-DD), keterangan, nominal (negatif untuk keluar). Baris pertama dianggap header."
      fields={[
        {
          name: "accountId",
          label: "Bank Account",
          type: "select",
          options: options.cashAccountOptions,
        },
        { name: "period", label: "Periods", placeholder: "YYYY-MM" },
        { name: "file", label: "File CSV", type: "file", required: true },
        { name: "notes", label: "Notes", type: "textarea" },
      ]}
      submitLabel="Import"
      onSubmit={async (values) => {
        const lines = (values["file__text"] ?? "")
          .split(/\r?\n/)
          .slice(1)
          .filter((line) => line.trim())
          .map((line) => {
            const [date, ...rest] = line.split(",")
            const amount = Number(rest.pop()) || 0
            return {
              accountId: values.accountId,
              date: date.trim(),
              description: rest.join(",").trim(),
              reference: "",
              amount: Math.abs(amount),
              type: amount >= 0 ? ("credit" as const) : ("debit" as const),
            }
          })
          await mutate(api.bankStatementLines.importLines, { lines })
      }}
    />
  )
}

export function BankFeeDialog({ trigger }: TriggerProps) {
  const options = useFormOptions()
  return (
    <SchemaFormDialog
      trigger={trigger ?? <FormTrigger variant="outline" icon={Receipt}>Record Bank Fee</FormTrigger>}
      title="Record Bank Fee / Difference"
      description="Record bank administration fees or reconciliation differences."
      fields={[
        { name: "date", label: "Date", type: "date", required: true },
        {
          name: "accountId",
          label: "Account",
          type: "select",
          options: options.cashAccountOptions,
        },
        { name: "description", label: "Description", type: "textarea", required: true, span: 2 },
        { name: "amount", label: "Amount (Rp)", type: "number", required: true },
      ]}
      submitLabel="Save"
      onSubmit={async (values) => {
          await mutate(api.cashTransactions.create, {
            id: createId("cash"),
            date: values.date,
            type: "payment",
            accountId: values.accountId || options.cashAccounts[0]?.id || "cashbca",
            amount: num(values.amount),
            description: `Biaya bank: ${text(values.description)}`,
            status: "posted",
          })
          await syncDerived()
      }}
    />
  )
}

export function ManualJournalSheet({ trigger }: TriggerProps) {
  const options = useFormOptions()
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Plus}>Create Manual Journal</FormTrigger>}
      title="Create Manual Journal"
      description="Manual double-entry journal for authorized Finance/Owner users with evidence and review."
      columns={2}
      fields={[
        { name: "date", label: "Date", type: "date", required: true },
        { name: "period", label: "Periods", placeholder: "YYYY-MM", required: true },
        { name: "description", label: "Description", type: "textarea", required: true, span: 2 },
        {
          name: "debitAccountId",
          label: "Debit Account",
          type: "select",
          options: options.ledgerAccountOptions,
        },
        {
          name: "creditAccountId",
          label: "Credit Account",
          type: "select",
          options: options.ledgerAccountOptions,
        },
        { name: "amount", label: "Amount (Rp)", type: "number", required: true },
        { name: "eventCode", label: "Related Event", type: "select", options: options.eventOptions },
      ]}
      submitLabel="Post Journal"
      onSubmit={async (values) => {
        const amount = num(values.amount)
          await mutate(api.journalEntries.create, {
            id: createId("je"),
            date: values.date,
            period: values.period,
            description: text(values.description),
            sourceType: "manual",
            eventId: values.eventCode || undefined,
            lines: [
              { accountId: values.debitAccountId, debit: amount, credit: 0 },
              { accountId: values.creditAccountId, debit: 0, credit: amount },
            ],
          })
      }}
    />
  )
}

export function ReversalDialog({ trigger, journalId }: TriggerProps & { journalId: string }) {
  return (
    <SchemaFormDialog
      trigger={trigger ?? <FormTrigger variant="outline" icon={RotateCcw}>Reverse Journal</FormTrigger>}
      title="Reverse Journal"
      description="A reversal creates an offsetting entry; the original entry remains visible in the audit trail."
      fields={[
        { name: "date", label: "Reversal Date", type: "date", required: true },
        { name: "reason", label: "Reversal Reason", type: "textarea", required: true },
      ]}
      submitLabel="Confirm Reversal"
      onSubmit={async (values) => {
          await mutate(api.journalEntries.reverse, {
            journalId,
            date: values.date,
            reason: text(values.reason),
          })
      }}
    />
  )
}

// QA-073: opsi periode tutup buku tidak bergantung pada baris accountingPeriods.
// Fresh deployment tetap punya pilihan (bulan berjalan + 12 bulan ke belakang +
// periode yang punya aktivitas data); periode yang sudah Closed ditandai.
function closePeriodOptions(db: ReturnType<typeof useDb>) {
  const closed = new Set(
    db.accountingPeriods.filter((item) => item.status === "Closed").map((item) => item.period)
  )
  return periodOptions(db).map((period) => ({
    label: closed.has(period) ? `${formatPeriod(period)} (sudah ditutup)` : formatPeriod(period),
    value: period,
    disabled: closed.has(period),
  }))
}

export function ClosePeriodDialog({ trigger }: TriggerProps) {
  const db = useDb()
  const options = useFormOptions()
  const periodChoices = closePeriodOptions(db)
  const openPeriods = periodChoices.filter((choice) => !choice.disabled)
  return (
    <SchemaFormDialog
      trigger={trigger ?? <FormTrigger icon={Lock}>Close Period</FormTrigger>}
      title="Close Accounting Period"
      description="Make sure every pre-close checklist item is done. A locked period rejects backdated postings."
      fields={[
        {
          name: "period",
          label: "Periods",
          type: "select",
          options: periodChoices,
          defaultValue: openPeriods[0]?.value,
          required: true,
        },
        { name: "reason", label: "Notes / Reason", type: "textarea" },
      ]}
      submitLabel="Lock Period"
      validate={(values) => {
        if (!isPeriod(values.period)) return "Pilih periode yang akan ditutup."
        if (db.accountingPeriods.some((item) => item.period === values.period && item.status === "Closed")) {
          return `Periode ${formatPeriod(values.period)} sudah ditutup.`
        }
        return undefined
      }}
      onSubmit={async (values) => {
        const period = values.period
        // Periode bisa belum punya baris di Convex (fresh deployment): upsert dulu
        // sebagai Open, baru close lewat mutation resmi (status Closed + closedAt).
        if (!options.accountingPeriods.some((item) => item.period === period)) {
          await mutate(api.accountingPeriods.upsert, { period, status: "Open" })
        }
        await mutate(api.accountingPeriods.close, {
          period,
          date: today(),
        })
        // QA-070: laporan membaca jurnal beku; sync memastikan turunan konsisten.
        await syncDerived()
      }}
    />
  )
}

/**
 * QA-073: buka kembali periode Closed dari UI. Konfirmasi dulu (koreksi bisa
 * mengubah jurnal turunan), lalu reopen + sync agar laporan langsung benar.
 */
export function ReopenPeriodDialog({
  period,
  trigger,
}: TriggerProps & { period: string }) {
  return (
    <SchemaFormDialog
      trigger={trigger ?? <FormTrigger icon={RotateCcw}>Reopen Period</FormTrigger>}
      title={`Reopen Periode ${formatPeriod(period)}?`}
      description="Periode akan kembali Open sehingga koreksi dan jurnal baru bisa diposting. Jurnal yang sudah ada tetap dipertahankan; setelah reopen laporan dihitung ulang."
      fields={[
        {
          name: "reason",
          label: "Alasan Reopen",
          type: "textarea",
          placeholder: "mis. koreksi jurnal Desember",
        },
      ]}
      submitLabel="Reopen Period"
      onSubmit={async () => {
        await mutate(api.accountingPeriods.reopen, { period })
        await syncDerived()
      }}
    />
  )
}

// ---------- Assets ----------

function assetFields(locationOptions: { label: string; value: string }[]): FormFieldDef[] {
  return [
    { name: "code", label: "Asset Code", required: true },
    { name: "name", label: "Asset Name", required: true },
    {
      name: "class",
      label: "Class",
      type: "select",
      options: labelOptions(["fixed_asset", "operational"]),
      defaultValue: "fixed_asset",
    },
    {
      name: "tracking",
      label: "Tracking",
      type: "select",
      options: labelOptions(["unit", "lot"]),
      defaultValue: "unit",
    },
    { name: "category", label: "Category" },
    { name: "acquisitionDate", label: "Purchase Date", type: "date" },
    { name: "acquisitionCost", label: "Acquisition Cost (Rp)", type: "number" },
    {
      name: "durasiPakai",
      label: "Durasi Pakai (jumlah pemakaian)",
      type: "number",
      placeholder: "0",
    },
    {
      name: "unitPrice",
      label: "Harga per Unit Pakai (Rp)",
      type: "number",
      placeholder: "kosong = harga beli / qty",
    },
    { name: "residualValue", label: "Residual Value (Rp)", type: "number" },
    { name: "usefulLifeMonths", label: "Useful Life (months)", type: "number" },
    {
      name: "locationId",
      label: "Location",
      type: "select",
      options: locationOptions,
    },
    {
      name: "condition",
      label: "Condition",
      type: "select",
      options: labelOptions(["available", "in_use", "maintenance", "damaged", "lost"]),
      defaultValue: "available",
    },
    { name: "quantity", label: "Qty", type: "number" },
    { name: "unit", label: "Unit", placeholder: "unit" },
    { name: "lot", label: "Lot / Serial", span: 2 },
  ]
}

function assetRecordFrom(values: Record<string, string>, base?: AssetRecord): AssetRecord {
  const acquisitionCost = num(values.acquisitionCost)
  const residualValue = num(values.residualValue)
  const usefulLifeMonths = num(values.usefulLifeMonths)
  const monthlyDepreciation =
    usefulLifeMonths > 0 ? (acquisitionCost - residualValue) / usefulLifeMonths : 0
  const accumulatedDepreciation = base?.accumulatedDepreciation ?? 0
  return {
    id: base?.id ?? createId("ast"),
    code: text(values.code),
    name: text(values.name),
    class: values.class as AssetRecord["class"],
    tracking: values.tracking as AssetRecord["tracking"],
    category: text(values.category),
    acquisitionDate: values.acquisitionDate,
    acquisitionCost,
    residualValue,
    usefulLifeMonths,
    accumulatedDepreciation,
    bookValue: acquisitionCost - accumulatedDepreciation,
    locationId: values.locationId,
    condition: values.condition as AssetRecord["condition"],
    quantity: num(values.quantity),
    unit: text(values.unit),
    monthlyDepreciation,
    lot: text(values.lot) || undefined,
    serialUnits: base?.serialUnits,
    durasiPakai: num(values.durasiPakai),
    unitPrice: num(values.unitPrice) || base?.unitPrice || 0,
  }
}

export function AssetFormSheet({
  trigger,
  initialValues,
  recordId,
}: TriggerProps & { initialValues?: Record<string, string>; recordId?: string }) {
  const options = useFormOptions()
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Plus}>Add Asset</FormTrigger>}
      title={initialValues ? "Edit Asset" : "Add Asset"}
      description="Complete hybrid asset master data (serial unit or group/lot)."
      fields={assetFields(options.locationOptions)}
      initialValues={initialValues}
      columns={2}
      submitLabel="Save Asset"
      onSubmit={async (values) => {
        // BETA-030: kode aset harus unik (case-insensitive), kecuali record sendiri saat edit.
        const code = text(values.code)
        const duplicate = options.assets.some(
          (asset) =>
            asset.id !== recordId &&
            asset.code.trim().toLowerCase() === code.toLowerCase()
        )
        if (duplicate) {
          throw new Error(`Kode aset "${code}" sudah dipakai.`)
        }
        // Field turunan (bookValue, monthlyDepreciation) dihitung server.
        const payload = {
          code,
          name: text(values.name),
          class: (values.class || "fixed_asset") as AssetRecord["class"],
          tracking: (values.tracking || "unit") as AssetRecord["tracking"],
          category: text(values.category),
          acquisitionDate: values.acquisitionDate ?? "",
          acquisitionCost: num(values.acquisitionCost),
          residualValue: num(values.residualValue),
          usefulLifeMonths: num(values.usefulLifeMonths),
          locationId: values.locationId || "",
          condition: (values.condition || "available") as AssetRecord["condition"],
          quantity: num(values.quantity),
          unit: text(values.unit),
          lot: text(values.lot) || undefined,
          durasiPakai: num(values.durasiPakai),
          unitPrice: num(values.unitPrice) || undefined,
        }
          if (recordId) {
            await mutate(api.assets.update, { id: recordId, ...payload })
            await syncDerived()
            return
          }
          await mutate(api.assets.create, { id: createId("ast"), ...payload })
          await syncDerived()
      }}
    />
  )
}

export function AssetImportDialog({ trigger }: TriggerProps) {
  return (
    <SchemaFormDialog
      trigger={trigger ?? <FormTrigger icon={Upload}>Import Assets (CSV)</FormTrigger>}
      title="Import Assets (CSV)"
      description="Kolom per baris: nama aset, kategori, Qty, Unit Price, Durasi Pakai, Nilai Beli. Baris pertama dianggap header."
      fields={[{ name: "file", label: "File CSV", type: "file", required: true }]}
      submitLabel="Import"
      onSubmit={async (values) => {
        const rows = parseCsv(values["file__text"] ?? "").slice(1)
          const current = (await getConvexClient().query(api.assets.list, {})) as AssetRecord[]
          const codes = current.map((asset) => asset.code)
          const rowKey = (name: string, category: string, qty: string, unitPrice: string, durasi: string, nilai: string) =>
            [text(name), text(category), num(qty), num(unitPrice), num(durasi), num(nilai)].join("|")
          const seen = new Set(
            current.map((asset) =>
              [asset.name, asset.category, asset.quantity, asset.unitPrice ?? 0, asset.durasiPakai ?? 0, asset.acquisitionCost].join("|")
            )
          )
          const unique = rows.filter((row) => {
            const [name, category, qty, unitPrice, durasi, nilai] = row
            const key = rowKey(name, category, qty, unitPrice, durasi, nilai)
            if (seen.has(key)) return false
            seen.add(key)
            return true
          })
          for (const row of unique) {
            const [name, category, qty, unitPrice, durasi, nilai] = row
            const code = nextNumber("AST", codes)
            codes.push(code)
            const acquisitionCost = num(nilai)
            const quantity = num(qty)
            await mutate(api.assets.create, {
              id: createId("ast"),
              code,
              name: text(name),
              class: "fixed_asset",
              tracking: quantity > 1 ? "lot" : "unit",
              category: text(category),
              acquisitionDate: "",
              acquisitionCost,
              residualValue: 0,
              usefulLifeMonths: 0,
              locationId: "",
              condition: "available",
              quantity,
              unit: "unit",
              durasiPakai: num(durasi),
              unitPrice: num(unitPrice),
            })
          }
          await syncDerived()
      }}
    />
  )
}

export function AssetUsageFormSheet({ trigger, eventId }: TriggerProps & { eventId?: string }) {
  const options = useFormOptions()
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Plus}>Add Asset Usage</FormTrigger>}
      title="Asset Reservation & Usage"
      description="Rencana pemakaian aset untuk event. Isi tanggal keluar dan kembali saat aset benar-benar digunakan."
      columns={2}
      fields={[
        { name: "assetId", label: "Asset", type: "select", options: options.assetOptions },
        { name: "eventCode", label: "Event", type: "select", options: options.eventOptions, defaultValue: eventId },
        { name: "qty", label: "Qty", type: "number", required: true },
        { name: "startDate", label: "Rencana mulai", type: "date", required: true },
        { name: "endDate", label: "Rencana selesai", type: "date", required: true },
        { name: "outDate", label: "Tanggal keluar (aktual)", type: "date" },
        { name: "returnDate", label: "Tanggal kembali (aktual)", type: "date" },
        {
          name: "conditionOnReturn",
          label: "Kondisi saat kembali",
          type: "select",
          options: labelOptions(["good", "damaged", "lost"]),
          defaultValue: "good",
        },
        { name: "notes", label: "Notes", type: "textarea", span: 2 },
      ]}
      submitLabel="Save"
      onSubmit={async (values) => {
        const outDate = values.outDate || undefined
        const returnDate = values.returnDate || undefined
          // allocatedCost + conflict dihitung server per aset.
          await mutate(api.assetUsages.create, {
            id: createId("use"),
            assetId: values.assetId,
            eventId: values.eventCode,
            startDate: values.startDate,
            endDate: values.endDate,
            outDate,
            returnDate,
            qty: num(values.qty),
            conditionOnReturn: returnDate
              ? (values.conditionOnReturn as "good" | "damaged" | "lost")
              : undefined,
            notes: text(values.notes) || undefined,
          })
          await syncDerived()
      }}
    />
  )
}

export function MaintenanceFormSheet({
  trigger,
  defaultLabel = "Schedule Maintenance",
}: TriggerProps & { defaultLabel?: string }) {
  const options = useFormOptions()
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Wrench}>{defaultLabel}</FormTrigger>}
      title="Schedule Asset Maintenance"
      description="Record routine maintenance or repair work and its cost."
      columns={2}
      fields={[
        {
          name: "assetId",
          label: "Assets",
          type: "select",
          options: options.assetOptions,
        },
        { name: "date", label: "Date", type: "date", required: true },
        {
          name: "type",
          label: "Type",
          type: "select",
          options: labelOptions(["routine", "repair"]),
          defaultValue: "routine",
        },
        { name: "description", label: "Description", type: "textarea", required: true, span: 2 },
        { name: "cost", label: "Cost (Rp)", type: "number" },
        { name: "eventCode", label: "Related Event", type: "select", options: options.eventOptions },
        {
          name: "status",
          label: "Status",
          type: "select",
          options: labelOptions(["planned", "done"]),
          defaultValue: "planned",
        },
      ]}
      submitLabel="Save Maintenance"
      onSubmit={async (values) => {
          await mutate(api.maintenanceJobs.create, {
            id: createId("mnt"),
            assetId: values.assetId,
            date: values.date,
            type: values.type as "routine" | "repair",
            description: text(values.description),
            cost: num(values.cost),
            eventId: values.eventCode || undefined,
            status: values.status as "planned" | "done",
          })
      }}
    />
  )
}

export function DepreciationDialog({ trigger }: TriggerProps) {
  return (
    <SchemaFormDialog
      trigger={trigger ?? <FormTrigger icon={Coins}>Run Depreciation</FormTrigger>}
      title="Run Depreciation Posting"
      description="Monthly straight-line depreciation is recorded as a business period expense."
      fields={[
        { name: "period", label: "Periods", defaultValue: today().slice(0, 7), required: true },
        { name: "notes", label: "Notes", type: "textarea" },
      ]}
      submitLabel="Run"
      validate={(values) =>
        isPeriod(values.period) ? undefined : "Format periode tidak valid (YYYY-MM)."
      }
      onSubmit={async (values) => {
        // BETA-026: idempoten per aset/periode; periode Closed ditolak server.
        await mutate(api.depreciation.runDepreciation, {
          period: values.period,
          notes: text(values.notes) || undefined,
        })
        await syncDerived()
      }}
    />
  )
}

export function RecoveryTargetSheet({ trigger }: TriggerProps) {
  const options = useFormOptions()
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Target}>Set Recovery Target</FormTrigger>}
      title="Set Cost Recovery Target"
      description="Cost recovery is a management and pricing indicator only. It does not enter COGS or journals."
      columns={2}
      fields={[
        {
          name: "assetId",
          label: "Assets",
          type: "select",
          options: options.assetOptions,
        },
        { name: "targetAmount", label: "Target Amount (Rp)", type: "number", required: true },
        { name: "targetUses", label: "Target Usage Count", type: "number", required: true },
        { name: "tariffPerUse", label: "Tarif Internal / Pakai (Rp)", type: "number" },
        { name: "notes", label: "Notes", type: "textarea", span: 2 },
      ]}
      submitLabel="Save Target"
      onSubmit={async (values) => {
          // Field kemajuan (actualUses/accumulatedRecovery/...) diturunkan server.
          await mutate(api.recoveryTargets.upsert, {
            assetId: values.assetId,
            targetAmount: num(values.targetAmount),
            targetUses: num(values.targetUses),
            tariffPerUse: num(values.tariffPerUse),
          })
          await syncDerived()
      }}
    />
  )
}

// ---------- Settings ----------// ---------- Settings ----------

export function BusinessSettingsSheet({ trigger }: TriggerProps) {
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Save}>Save Policies</FormTrigger>}
      title="Business Profile & Active Policies"
      description="Operational parameters that affect report calculations."
      columns={2}
      fields={[
        { name: "timezone", label: "Zona Waktu", defaultValue: "Asia/Jakarta" },
        {
          name: "capitalizationThreshold",
          label: "Capitalization Threshold (Rp)",
          type: "number",
          defaultValue: "1000000",
        },
        {
          name: "dpPolicy",
          label: "Cancellation Policy",
          type: "select",
          options: [{ label: "DP Forfeited, No Refund", value: "forfeited" }],
          defaultValue: "forfeited",
        },
        {
          name: "depreciationTreatment",
          label: "Depreciation Treatment",
          type: "select",
          options: [{ label: "Business Period Expense", value: "period_expense" }],
          defaultValue: "period_expense",
        },
        {
          name: "revenueRecognition",
          label: "Revenue Recognition",
          type: "select",
          options: [{ label: "On Service Completion", value: "on_service_completion" }],
          defaultValue: "on_service_completion",
        },
        {
          name: "inventoryValuation",
          label: "Inventory Valuation",
          type: "select",
          options: [{ label: "Moving Average", value: "moving_average" }],
          defaultValue: "moving_average",
        },
      ]}
      submitLabel="Save Policies"
      onSubmit={async (values) => {
          await mutate(api.settings.update, {
            timezone: values.timezone,
            capitalizationThreshold: num(values.capitalizationThreshold),
          })
      }}
    />
  )
}

export function UserFormDialog({ trigger }: TriggerProps) {
  return (
    <SchemaFormDialog
      trigger={trigger ?? <FormTrigger icon={UserPlus}>Add User</FormTrigger>}
      title="Add User"
      description="Create a user account and assign its access role."
      fields={[
        { name: "name", label: "Name", required: true },
        { name: "email", label: "Email", type: "email", required: true },
        {
          name: "role",
          label: "Role",
          type: "select",
          options: [
            { label: "Owner", value: "owner" },
            { label: "Event Admin", value: "event_admin" },
            { label: "Warehouse / Field", value: "warehouse" },
            { label: "Finance", value: "finance" },
            { label: "Viewer / Auditor", value: "auditor" },
          ],
          defaultValue: "event_admin",
        },
        {
          name: "active",
          label: "Status",
          type: "select",
          options: [
            { label: "Active", value: "true" },
            { label: "Inactive", value: "false" },
          ],
          defaultValue: "true",
        },
      ]}
      submitLabel="Save User"
      onSubmit={() => {
        // Tabel users ditunda sampai integrasi auth (keputusan Bos).
        window.alert("Kelola pengguna akan tersedia setelah integrasi autentikasi.")
        return false
      }}
    />
  )
}

export function AccountFormDialog({ trigger }: TriggerProps) {
  return (
    <SchemaFormDialog
      trigger={trigger ?? <FormTrigger icon={Plus}>Add Account</FormTrigger>}
      title="Add Account"
      description="Add a cash/bank account or ledger account."
      fields={[
        { name: "code", label: "Account Code", required: true },
        { name: "name", label: "Account Name", required: true },
        {
          name: "type",
          label: "Type",
          type: "select",
          options: labelOptions(["bank", "cash"]),
          defaultValue: "bank",
        },
        { name: "openingBalance", label: "Opening Balance (Rp)", type: "number" },
      ]}
      submitLabel="Save Account"
      onSubmit={async (values) => {
          await mutate(api.cashAccounts.create, {
            id: createId("acc"),
            code: text(values.code),
            name: text(values.name),
            type: values.type as "bank" | "cash",
            openingBalance: num(values.openingBalance),
          })
          await syncDerived()
      }}
    />
  )
}

// BETA-055: nilai enum `costCategoryGroup` di convex/schema.ts, ditampilkan sebagai pilihan.
const COST_CATEGORY_GROUP_OPTIONS: Array<{ label: string; value: CostCategoryGroup }> = [
  { label: "Consumable", value: "consumable" },
  { label: "Labor", value: "labor" },
  { label: "Service", value: "service" },
  { label: "Rental", value: "rental" },
  { label: "Transport", value: "transport" },
  { label: "Overhead", value: "overhead" },
  { label: "Asset", value: "asset" },
]

export function MasterDataSheet({ trigger }: TriggerProps) {
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Plus}>Add Master Data</FormTrigger>}
      title="Add Master Data"
      description="Add a warehouse location, unit and conversion, or cost/item category."
      columns={2}
      fields={[
        {
          name: "jenis",
          label: "Master Type",
          type: "select",
          options: [
            { label: "Location", value: "location" },
            { label: "Units & Conversion", value: "unit" },
            { label: "Cost / Item Category", value: "category" },
            { label: "Item Category (kategori barang)", value: "item-category" },
          ],
          defaultValue: "location",
        },
        { name: "code", label: "Code", required: true },
        { name: "name", label: "Name", required: true },
        {
          name: "locationType",
          label: "Location Type",
          type: "select",
          options: [
            { label: "Warehouse", value: "warehouse" },
            { label: "Event Location", value: "event" },
          ],
          defaultValue: "warehouse",
          when: (values) => values.jenis === "location",
        },
        {
          // BETA-055: grup kategori biaya wajib pilih dari enum schema, bukan teks bebas.
          name: "group",
          label: "Type / Group",
          type: "select",
          options: COST_CATEGORY_GROUP_OPTIONS,
          defaultValue: "consumable",
          placeholder: "Pilih grup",
          when: (values) => values.jenis === "category",
        },
        {
          name: "conversion",
          label: "Conversion Factor",
          type: "number",
          when: (values) => values.jenis === "unit",
        },
        { name: "notes", label: "Notes", type: "textarea", span: 2 },
      ]}
      validate={(values) => {
        if (!text(values.code).trim()) return "Code wajib diisi."
        if (!text(values.name).trim()) return "Name wajib diisi."
        if (values.jenis === "category") {
          const allowed = COST_CATEGORY_GROUP_OPTIONS.map((option) => option.value as string)
          if (!allowed.includes(text(values.group))) {
            return "Grup kategori tidak dikenal. Pilih salah satu dari daftar yang tersedia."
          }
        }
        return undefined
      }}
      submitLabel="Save Master"
      onSubmit={async (values) => {
        const code = text(values.code)
        const name = text(values.name)
        // Error server dibiarkan naik ke SchemaFormSheet supaya tampil sebagai
        // pesan ramah di dalam form (errorMessage), bukan alert beruntun.
        if (values.jenis === "location") {
          await mutate(api.locations.create, {
            id: createId("loc"),
            code,
            name,
            type: values.locationType === "event" ? "event" : "warehouse",
          })
        } else if (values.jenis === "unit") {
          await mutate(api.units.create, {
            id: createId("unit"),
            code,
            name,
            conversionFactor: num(values.conversion) || undefined,
          })
        } else if (values.jenis === "item-category") {
          await mutate(api.itemCategories.create, { id: createId("icat"), code, name })
        } else {
          await mutate(api.costCategories.create, {
            id: createId("cc"),
            code,
            name,
            group: text(values.group) as CostCategoryGroup,
          })
        }
      }}
    />
  )
}

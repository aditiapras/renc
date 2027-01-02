"use client"

import * as React from "react"
import { useTranslations } from "next-intl"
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
import { useAssetClassLabel, useAssetTrackingLabel, useConditionLabel, useCostGroupLabel, useEventTypeLabel, useLocationTypeLabel, usePoTypeLabel, useStatusLabel, useTxTypeLabel, useUserRoleLabel, useVendorCategoryLabel } from "@/lib/i18n-labels"

const today = () => todayLocal()
const num = (value?: string) => Number(value) || 0
const text = (value?: string) => (value ?? "").trim()
const yyyymm = () => today().slice(0, 7).replace("-", "")

const nextNumber = (prefix: string, existing: string[], pad = 3) => {
  const used = new Set(existing)
  let n = existing.filter((code) => code.startsWith(prefix)).length + 1
  while (used.has(`${prefix}${String(n).padStart(pad, "0")}`)) n++
  return `${prefix}${String(n).padStart(pad, "0")}`
}

const EVENT_CODE_PREFIX: Record<string, string> = {
  Wedding: "WD",
  Engagement: "EN",
  Pengajian: "PN",
}
const eventCodePrefix = (type: string) => EVENT_CODE_PREFIX[type] ?? "OT"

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

function EventFormFields(
  options: ReturnType<typeof useFormOptions>,
  t: (key: string) => string,
  eventTypeLabel: (value: string) => string
): FormFieldDef[] {
  return [
    {
      name: "customerId",
      label: t("customer"),
      type: "select",
      options: options.customerOptions,
    },
    {
      name: "type",
      label: t("type"),
      type: "select",
      options: ["Wedding", "Engagement", "Pengajian", "Lainnya"].map((value) => ({
        label: eventTypeLabel(value),
        value,
      })),
      defaultValue: "Wedding",
    },
    { name: "eventDate", label: t("eventDate"), type: "date", required: true },
    { name: "setupDate", label: t("setupDate"), type: "date" },
    { name: "teardownDate", label: t("teardownDate"), type: "date" },
    { name: "venue", label: t("venue"), type: "textarea", placeholder: t("venuePlaceholder"), required: true, span: 2 },
    { name: "contractValue", label: t("contractValue"), type: "number" },
    { name: "budgetBaseline", label: t("budgetBaseline"), type: "number" },
    {
      name: "notes",
      label: t("notes"),
      type: "textarea",
      placeholder: t("notesPlaceholder"),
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
  const t = useTranslations("events.forms.event")
  const eventTypeLabel = useEventTypeLabel()
  const editing = recordId ? options.events.find((item) => item.id === recordId) : undefined
  // BETA-007: nilai kontrak yang sudah diakui tidak boleh diubah langsung lewat edit event;
  // revisi setelah Completed wajib lewat "Revise Contract" (ContractFormSheet).
  const contractLocked = editing?.operationalStatus === "Completed"
  return (
    <SchemaFormSheet
      trigger={
        trigger ??
        (open === undefined ? (
          <FormTrigger icon={CalendarPlus}>{t("createTrigger")}</FormTrigger>
        ) : undefined)
      }
      title={initialValues ? t("editTitle") : t("createTitle")}
      description={
        contractLocked ? t("lockedDescription") : t("description")
      }
      fields={EventFormFields(options, (key) => t(key), eventTypeLabel)}
      initialValues={initialValues}
      columns={2}
      submitLabel={t("submit")}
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
          const code = nextNumber(
            eventCodePrefix(values.type),
            options.events.map((event) => event.code),
            4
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
  const t = useTranslations("events.contract.form")
  const event = options.events.find((item) => item.id === eventId)
  const completed = event?.operationalStatus === "Completed"
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Pencil}>{t("trigger")}</FormTrigger>}
      title={t("title")}
      description={
        completed ? t("descriptionCompleted") : t("description")
      }
      fields={[
        { name: "number", label: t("number"), placeholder: t("numberPlaceholder") },
        { name: "date", label: t("date"), type: "date", required: true },
        { name: "originalValue", label: t("originalValue"), type: "number" },
        { name: "discount", label: t("discount"), type: "number" },
        { name: "netValue", label: t("netValue"), type: "number" },
        { name: "notes", label: t("notes"), type: "textarea", span: 2 },
        { name: "dpAmount", label: t("dpAmount"), type: "number" },
        { name: "dpDueDate", label: t("dpDueDate"), type: "date" },
        {
          name: "finalAmount",
          label: t("finalAmount"),
          type: "number",
          hint: (values) =>
            t("finalAmountHint", {
              net: formatIDR(num(values.netValue)),
              dp: formatIDR(num(values.dpAmount)),
              final: formatIDR(Math.max(num(values.netValue) - num(values.dpAmount), 0)),
            }),
        },
        { name: "finalDueDate", label: t("finalDueDate"), type: "date" },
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
        if (!values.date) return t("errors.dateRequired")
        if (originalValue < 0 || discount < 0 || netValue < 0) {
          return t("errors.negative")
        }
        if (dpAmount < 0 || finalAmount < 0) {
          return t("errors.negativePayments")
        }
        if (dpAmount + finalAmount !== netValue) {
          const diff = netValue - dpAmount - finalAmount
          return t("errors.sumMismatch", {
            dp: formatIDR(dpAmount),
            final: formatIDR(finalAmount),
            sum: formatIDR(dpAmount + finalAmount),
            net: formatIDR(netValue),
            diff: formatIDR(Math.abs(diff)),
          })
        }
        return undefined
      }}
      submitLabel={t("submit")}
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
  const t = useTranslations("events.billing.paymentForm")
  return (
    <SchemaFormDialog
      trigger={trigger ?? <FormTrigger icon={Wallet}>{t("trigger")}</FormTrigger>}
      title={t("title")}
      description={t("description")}
      fields={[
        {
          name: "type",
          label: t("type"),
          type: "select",
          options: [
            { label: t("typeDp"), value: "dp" },
            { label: t("typeFinal"), value: "pelunasan" },
          ],
          defaultValue: "dp",
        },
        { name: "date", label: t("date"), type: "date", required: true },
        { name: "amount", label: t("amount"), type: "number", required: true },
        {
          name: "accountId",
          label: t("account"),
          type: "select",
          options: options.cashAccountOptions,
        },
        { name: "reference", label: t("reference"), placeholder: t("referencePlaceholder") },
      ]}
      submitLabel={t("submit")}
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
  const t = useTranslations("events.forms.stageDialog")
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
          label: t("note"),
          type: "textarea",
          placeholder: t("notePlaceholder"),
        },
        ...(showDate
          ? [
              {
                name: "actionDate",
                label: t("actionDate"),
                type: "date" as const,
                required: true,
                defaultValue: defaultDate,
              },
            ]
          : []),
      ]}
      submitLabel={t("confirm")}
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
  icon: React.ElementType
}

export function stageActionsFor(event: EventRecord | undefined): StageAction[] {
  if (!event) return []
  const actions: StageAction[] = []
  if (event.operationalStatus === "Inquiry") {
    actions.push({ key: "confirm", icon: CheckCircle2 })
  }
  if (event.operationalStatus === "Confirmed") {
    actions.push({ key: "undoConfirm", icon: Undo2 })
  }
  if (event.operationalStatus === "Completed") {
    actions.push({ key: "undoComplete", icon: Undo2 })
  } else if (event.operationalStatus !== "Cancelled") {
    actions.push({ key: "complete", icon: CheckCircle2 })
  }
  if (event.costReviewStatus === "Closed") {
    actions.push({ key: "reopenReview", icon: Undo2 })
  } else {
    actions.push({ key: "closeReview", icon: Lock })
  }
  if (event.operationalStatus === "Cancelled") {
    actions.push({ key: "undoCancel", icon: Undo2 })
  } else {
    actions.push({ key: "cancel", icon: XCircle })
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
  const tStage = useTranslations("events.stage")
  const event = events.find((item) => item.id === eventId)
  return (
    <>
      {stageActionsFor(event).map((action) => (
        <StageConfirm
          key={action.key}
          asMenuItem={asMenuItems}
          icon={action.icon}
          label={tStage(`${action.key}.label`)}
          title={tStage(`${action.key}.title`)}
          description={tStage(`${action.key}.description`)}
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
  const t = useTranslations("events.forms.budgetLine")
  return (
    <SchemaFormSheet
      trigger={
        trigger ?? (
          <FormTrigger icon={Plus}>{t("trigger")}</FormTrigger>
        )
      }
      title={t("title")}
      description={t("description")}
      columns={2}
      fields={[
        {
          name: "categoryId",
          label: t("category"),
          type: "select",
          options: options.categoryOptions,
          required: true,
        },
        { name: "description", label: t("descriptionField"), type: "textarea", required: true, span: 2 },
        { name: "baselineAmount", label: t("baseline"), type: "number" },
        { name: "revisedAmount", label: t("revised"), type: "number" },
        { name: "actualAmount", label: t("actual"), type: "number" },
      ]}
      submitLabel={t("submit")}
      onSubmit={async (values) => {
        const event = options.events.find((item) => item.id === eventId)
        if (!event) {
          throw new Error(t("notFound"))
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
  const t = useTranslations("events.forms.consumable")
  const event = options.events.find((item) => item.id === eventId)
  const budgetOptions = (event?.budgetLines ?? []).map((line) => ({
    label: options.costCategories.find((category) => category.id === line.categoryId)?.name ?? line.description,
    value: line.id,
  }))
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Plus}>{t("trigger")}</FormTrigger>}
      title={t("title")}
      description={t("description")}
      columns={2}
      fields={[
        { name: "date", label: t("date"), type: "date", required: true },
        { name: "category", label: t("category"), type: "select", options: options.itemCategoryOptions, required: true },
        { name: "name", label: t("name"), required: true, span: 2 },
        { name: "qty", label: t("qty"), type: "number" },
        { name: "unit", label: t("unit"), type: "select", options: options.unitOptions },
        { name: "amount", label: t("amount"), type: "number", required: true },
        {
          name: "vendorId",
          label: t("vendor"),
          type: "select",
          options: options.vendorOptions,
        },
        { name: "budgetLineId", label: t("budgetLine"), type: "select", options: budgetOptions, required: true },
        { name: "notes", label: t("notes"), type: "textarea", span: 2 },
      ]}
      validate={(values) => {
        // BETA-029/BETA-053: validasi ramah di dalam form, bukan alert.
        if (num(values.amount) <= 0) return t("errors.amountPositive")
        if (!text(values.name).trim()) return t("errors.nameRequired")
        if (!text(values.date)) return t("errors.dateRequired")
        return undefined
      }}
      submitLabel={t("submit")}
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
          !window.confirm(t("duplicateConfirm", { name }))
        ) {
          return false
        }
        if (!event) {
          throw new Error(t("notFound"))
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
  const t = useTranslations("events.forms.directCost")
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
          <FormTrigger icon={Plus}>{t("trigger")}</FormTrigger>
        )
      }
      title={t("title")}
      description={t("description")}
      columns={2}
      fields={[
        { name: "budgetLineId", label: t("budgetLine"), type: "select", options: budgetOptions, required: true },
        { name: "description", label: t("descriptionField"), type: "textarea", required: true, span: 2 },
        { name: "date", label: t("date"), type: "date", required: true },
        { name: "amount", label: t("amount"), type: "number", required: true },
        {
          name: "vendorId",
          label: t("vendor"),
          type: "select",
          options: options.vendorOptions,
        },
        { name: "notes", label: t("notes"), type: "textarea", span: 2 },
      ]}
      validate={(values) => {
        // BETA-029/BETA-053: validasi ramah di dalam form, bukan alert.
        if (num(values.amount) <= 0) return t("errors.amountPositive")
        if (!text(values.description).trim()) return t("errors.descriptionRequired")
        if (!text(values.date)) return t("errors.dateRequired")
        return undefined
      }}
      submitLabel={t("submit")}
      onSubmit={async (values) => {
        const amount = num(values.amount)
        const id = createId("dc")
        if (!event) {
          throw new Error(t("notFound"))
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
  const t = useTranslations("purchasing.forms.po")
  const poTypeLabel = usePoTypeLabel()
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Plus}>{t("trigger")}</FormTrigger>}
      title={t("title")}
      description={t("description")}
      columns={2}
      fields={[
        {
          name: "vendorId",
          label: t("vendor"),
          type: "select",
          options: options.vendorOptions,
        },
        {
          name: "type",
          label: t("type"),
          type: "select",
          options: ["consumable", "asset", "service", "direct_event"].map((value) => ({
            label: poTypeLabel(value),
            value,
          })),
          defaultValue: "consumable",
        },
        { name: "eventCode", label: t("eventCode"), type: "select", options: options.eventOptions },
        { name: "date", label: t("date"), type: "date", required: true },
        { name: "description", label: t("descriptionField"), type: "textarea", required: true, span: 2 },
        { name: "qty", label: t("qty"), type: "number", required: true },
        { name: "unit", label: t("unit"), placeholder: t("unitPlaceholder") },
        { name: "unitPrice", label: t("unitPrice"), type: "number" },
        { name: "notes", label: t("notes"), type: "textarea", span: 2 },
      ]}
      submitLabel={t("submit")}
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
  const t = useTranslations("purchasing.forms.receipt")
  const statusLabel = useStatusLabel()
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Receipt}>{t("trigger")}</FormTrigger>}
      title={t("title")}
      description={t("description")}
      columns={2}
      fields={[
        {
          name: "vendorId",
          label: t("vendor"),
          type: "select",
          options: options.vendorOptions,
        },
        { name: "purchaseOrder", label: t("purchaseOrder"), placeholder: "PO202607001" },
        { name: "date", label: t("date"), type: "date", required: true },
        { name: "description", label: t("descriptionField"), type: "textarea", required: true, span: 2 },
        { name: "qty", label: t("qty"), type: "number", required: true },
        { name: "unit", label: t("unit") },
        { name: "unitPrice", label: t("unitPrice"), type: "number" },
        { name: "invoiceNumber", label: t("invoiceNumber"), placeholder: t("invoicePlaceholder") },
        {
          name: "status",
          label: t("status"),
          type: "select",
          options: ["received", "accrued", "billed"].map((value) => ({
            label: statusLabel(value),
            value,
          })),
          defaultValue: "accrued",
        },
      ]}
      submitLabel={t("submit")}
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
  const t = useTranslations("purchasing.forms.receiptBill")
  return (
    <SchemaFormDialog
      trigger={trigger}
      title={t("title")}
      description={t("description")}
      columns={2}
      fields={[
        {
          name: "invoiceNumber",
          label: t("invoiceNumber"),
          placeholder: t("invoicePlaceholder"),
          required: true,
        },
        {
          name: "billedDate",
          label: t("billedDate"),
          type: "date",
          required: true,
          defaultValue: today(),
        },
      ]}
      submitLabel={t("submit")}
      onSubmit={async (values) => {
        const invoiceNumber = text(values.invoiceNumber)
        if (!invoiceNumber) {
          throw new Error(t("invoiceRequired"))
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
  const t = useTranslations("events.forms.rental")
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Truck}>{t("trigger")}</FormTrigger>}
      title={t("title")}
      description={t("description")}
      columns={2}
      fields={[
        {
          name: "vendorId",
          label: t("vendor"),
          type: "select",
          options: options.vendorOptions,
        },
        {
          name: "eventCode",
          label: t("event"),
          type: "select",
          options: options.eventOptions,
          defaultValue: eventId,
        },
        { name: "budgetLineId", label: t("budgetLine"), type: "select", options: budgetLineOptions(options, eventId), required: true },
        { name: "startDate", label: t("startDate"), type: "date", required: true },
        { name: "endDate", label: t("endDate"), type: "date", required: true },
        { name: "item", label: t("item"), type: "textarea", required: true, span: 2 },
        { name: "qty", label: t("qty"), type: "number", required: true },
        { name: "unitPrice", label: t("unitPrice"), type: "number" },
        { name: "deposit", label: t("deposit"), type: "number" },
      ]}
      submitLabel={t("submit")}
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
  const t = useTranslations("purchasing.forms.rentalReturn")
  const conditionLabel = useConditionLabel()
  const statusLabel = useStatusLabel()
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Truck}>{t("trigger")}</FormTrigger>}
      title={t("title")}
      description={t("description")}
      columns={2}
      fields={[
        { name: "returnDate", label: t("returnDate"), type: "date", required: true },
        {
          name: "condition",
          label: t("condition"),
          type: "select",
          options: ["good", "damaged"].map((value) => ({
            label: conditionLabel(value),
            value,
          })),
          defaultValue: "good",
        },
        {
          name: "depositStatus",
          label: t("depositStatus"),
          type: "select",
          options: ["returned", "deducted", "applied"].map((value) => ({
            label: statusLabel(value),
            value,
          })),
          defaultValue: "returned",
        },
        { name: "deduction", label: t("deduction"), type: "number" },
        { name: "notes", label: t("notes"), type: "textarea", span: 2 },
      ]}
      submitLabel={t("submit")}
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
  const t = useTranslations("purchasing.forms.vendor")
  const vendorCategoryLabel = useVendorCategoryLabel()
  return (
    <SchemaFormDialog
      trigger={trigger ?? <FormTrigger icon={UserPlus}>{t("trigger")}</FormTrigger>}
      title={t("title")}
      description={t("description")}
      fields={[
        { name: "name", label: t("name"), required: true },
        {
          name: "category",
          label: t("category"),
          type: "select",
          options: [
            "florist",
            "tenda",
            "stage",
            "lighting",
            "karpet",
            "kain",
            "catering",
            "dekorasi",
            "transport",
            "crew",
            "supplier",
            "rental",
          ].map((value) => ({ label: vendorCategoryLabel(value), value })),
          defaultValue: "supplier",
        },
        { name: "contactName", label: t("contactName") },
        { name: "phone", label: t("phone") },
        { name: "address", label: t("address"), type: "textarea" },
      ]}
      submitLabel={t("submit")}
      onSubmit={async (values) => {
        // Kode vendor 1050xxx dihitung dari daftar vendor saat ini.
        const vendors = await getConvexClient().query(api.vendors.list, {})
        const rows = (vendors ?? []) as Array<{ code: string }>
          await mutate(api.vendors.create, {
            id: createId("vend"),
            code: nextNumber("1050", rows.map((row) => row.code)),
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
  const t = useTranslations("finance.forms.transaction")
  const txTypeLabel = useTxTypeLabel()
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Plus}>{t("trigger")}</FormTrigger>}
      title={t("title")}
      description={t("description")}
      columns={2}
      fields={[
        {
          name: "type",
          label: t("type"),
          type: "select",
          // Tipe dividen/dividend_reversal hanya lewat fitur Dividen (server juga menolak).
          options: ["receipt", "payment", "transfer", "capital"].map((value) => ({
            label: txTypeLabel(value),
            value,
          })),
          defaultValue: "receipt",
        },
        { name: "date", label: t("date"), type: "date", required: true },
        {
          name: "accountId",
          label: t("account"),
          type: "select",
          options: options.cashAccountOptions,
        },
        {
          name: "toAccountId",
          label: t("toAccount"),
          type: "select",
          options: options.cashAccountOptions,
        },
        { name: "amount", label: t("amount"), type: "number", required: true },
        { name: "transferFee", label: t("transferFee"), type: "number" },
        { name: "counterparty", label: t("counterparty"), placeholder: t("counterpartyPlaceholder") },
        { name: "eventCode", label: t("eventCode"), type: "select", options: options.eventOptions },
        { name: "reference", label: t("reference"), placeholder: t("referencePlaceholder") },
        { name: "description", label: t("descriptionField"), type: "textarea", required: true, span: 2 },
      ]}
      submitLabel={t("submit")}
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
  const t = useTranslations("finance.forms.allocation")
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
      trigger={trigger ?? <FormTrigger icon={Wallet}>{t("trigger")}</FormTrigger>}
      title={t("title")}
      description={t("description")}
      columns={2}
      fields={[
        {
          name: "target",
          label: t("target"),
          type: "select",
          options: targetOptions,
        },
        { name: "date", label: t("date"), type: "date", required: true },
        { name: "amount", label: t("amount"), type: "number", required: true },
        {
          name: "accountId",
          label: t("account"),
          type: "select",
          options: options.cashAccountOptions,
        },
        { name: "reference", label: t("reference") },
        { name: "notes", label: t("notes"), type: "textarea", span: 2 },
      ]}
      submitLabel={t("submit")}
      onSubmit={async (values) => {
        const sep = values.target.indexOf(":")
        const kind = values.target.slice(0, sep)
        const targetId = values.target.slice(sep + 1)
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
  const t = useTranslations("purchasing.forms.vendorBill")
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Plus}>{t("trigger")}</FormTrigger>}
      title={t("title")}
      description={t("description")}
      columns={2}
      fields={[
        {
          name: "vendorId",
          label: t("vendor"),
          type: "select",
          options: options.vendorOptions,
        },
        { name: "eventCode", label: t("eventCode"), type: "select", options: options.eventOptions },
        { name: "date", label: t("date"), type: "date", required: true },
        { name: "dueDate", label: t("dueDate"), type: "date", required: true },
        { name: "invoiceNumber", label: t("invoiceNumber"), required: true },
        { name: "amount", label: t("amount"), type: "number", required: true },
        { name: "notes", label: t("notes"), type: "textarea", span: 2 },
      ]}
      submitLabel={t("submit")}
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
  const t = useTranslations("purchasing.forms.vendorPayment")
  const db = useDb()
  const vendorBills = useVendorBills()
  const openBills = vendorBills.filter((bill) => bill.status !== "paid")
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Wallet}>{t("trigger")}</FormTrigger>}
      title={t("title")}
      description={t("description")}
      columns={2}
      fields={[
        {
          name: "billId",
          label: t("bill"),
          type: "select",
          options: openBills.map((bill) => ({
            label: t("billOption", {
              number: bill.number,
              vendor: options.vendors.find((vendor) => vendor.id === bill.vendorId)?.name ?? bill.vendorId,
              amount: formatIDR(bill.amount - bill.paidAmount),
            }),
            value: bill.id,
          })),
          defaultValue: openBills[0]?.id,
        },
        { name: "date", label: t("date"), type: "date", required: true },
        { name: "amount", label: t("amount"), type: "number", required: true },
        {
          name: "accountId",
          label: t("account"),
          type: "select",
          options: options.cashAccountOptions,
          required: true,
        },
        { name: "reference", label: t("reference"), placeholder: t("referencePlaceholder") },
        { name: "notes", label: t("notes"), type: "textarea", span: 2 },
      ]}
      submitLabel={t("submit")}
      onSubmit={async (values) => {
        const bill = openBills.find((row) => row.id === values.billId)
        const amount = num(values.amount) || (bill ? bill.amount - bill.paidAmount : 0)
        if (!bill || amount <= 0) {
          throw new Error(t("errorSelectBill"))
        }
        const accountId = values.accountId
        if (!accountId) {
          throw new Error(t("errorSelectAccount"))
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
              t("balanceConfirm", {
                account: options.cashAccounts.find((row) => row.id === accountId)?.name ?? "rekening",
                date: values.date,
                balance: formatIDR(balance),
                amount: formatIDR(amount),
              })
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
  const t = useTranslations("purchasing.forms.vendorDeposit")
  const rentalOrders = useRentalOrders()
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Wallet}>{t("trigger")}</FormTrigger>}
      title={t("title")}
      description={t("description")}
      columns={2}
      fields={[
        {
          name: "vendorId",
          label: t("vendor"),
          type: "select",
          options: options.vendorOptions,
          defaultValue: defaultVendorId,
          required: true,
        },
        {
          name: "rentalOrderId",
          label: t("rentalOrder"),
          type: "select",
          options: rentalOrders
            .filter((order) => !defaultVendorId || order.vendorId === defaultVendorId)
            .map((order) => ({
              label: t("rentalOption", { number: order.number, amount: formatIDR(order.deposit) }),
              value: order.id,
            })),
        },
        { name: "date", label: t("date"), type: "date", required: true },
        { name: "amount", label: t("amount"), type: "number", required: true },
        {
          name: "accountId",
          label: t("account"),
          type: "select",
          options: options.cashAccountOptions,
        },
        { name: "reference", label: t("reference"), placeholder: t("referencePlaceholder") },
        { name: "notes", label: t("notes"), type: "textarea", span: 2 },
      ]}
      submitLabel={t("submit")}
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
  const t = useTranslations("finance.forms.bankImport")
  return (
    <SchemaFormDialog
      trigger={trigger ?? <FormTrigger icon={Upload}>{t("trigger")}</FormTrigger>}
      title={t("title")}
      description={t("description")}
      fields={[
        {
          name: "accountId",
          label: t("account"),
          type: "select",
          options: options.cashAccountOptions,
        },
        { name: "period", label: t("period"), placeholder: "YYYY-MM" },
        { name: "file", label: t("file"), type: "file", required: true },
        { name: "notes", label: t("notes"), type: "textarea" },
      ]}
      submitLabel={t("submit")}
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
  const t = useTranslations("finance.forms.bankFee")
  return (
    <SchemaFormDialog
      trigger={trigger ?? <FormTrigger variant="outline" icon={Receipt}>{t("trigger")}</FormTrigger>}
      title={t("title")}
      description={t("description")}
      fields={[
        { name: "date", label: t("date"), type: "date", required: true },
        {
          name: "accountId",
          label: t("account"),
          type: "select",
          options: options.cashAccountOptions,
        },
        { name: "description", label: t("descriptionField"), type: "textarea", required: true, span: 2 },
        { name: "amount", label: t("amount"), type: "number", required: true },
      ]}
      submitLabel={t("submit")}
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
  const t = useTranslations("finance.forms.manualJournal")
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Plus}>{t("trigger")}</FormTrigger>}
      title={t("title")}
      description={t("description")}
      columns={2}
      fields={[
        { name: "date", label: t("date"), type: "date", required: true },
        { name: "period", label: t("period"), placeholder: "YYYY-MM", required: true },
        { name: "description", label: t("descriptionField"), type: "textarea", required: true, span: 2 },
        {
          name: "debitAccountId",
          label: t("debitAccount"),
          type: "select",
          options: options.ledgerAccountOptions,
        },
        {
          name: "creditAccountId",
          label: t("creditAccount"),
          type: "select",
          options: options.ledgerAccountOptions,
        },
        { name: "amount", label: t("amount"), type: "number", required: true },
        { name: "eventCode", label: t("eventCode"), type: "select", options: options.eventOptions },
      ]}
      submitLabel={t("submit")}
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
  const t = useTranslations("finance.forms.reversal")
  return (
    <SchemaFormDialog
      trigger={trigger ?? <FormTrigger variant="outline" icon={RotateCcw}>{t("trigger")}</FormTrigger>}
      title={t("title")}
      description={t("description")}
      fields={[
        { name: "date", label: t("date"), type: "date", required: true },
        { name: "reason", label: t("reason"), type: "textarea", required: true },
      ]}
      submitLabel={t("submit")}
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
function closePeriodOptions(
  db: ReturnType<typeof useDb>,
  closedLabel: (values: { period: string }) => string
) {
  const closed = new Set(
    db.accountingPeriods.filter((item) => item.status === "Closed").map((item) => item.period)
  )
  return periodOptions(db).map((period) => ({
    label: closed.has(period)
      ? closedLabel({ period: formatPeriod(period) })
      : formatPeriod(period),
    value: period,
    disabled: closed.has(period),
  }))
}

export function ClosePeriodDialog({ trigger }: TriggerProps) {
  const db = useDb()
  const options = useFormOptions()
  const t = useTranslations("finance.forms.closePeriod")
  const periodChoices = closePeriodOptions(db, (values) => t("closedOption", values))
  const openPeriods = periodChoices.filter((choice) => !choice.disabled)
  return (
    <SchemaFormDialog
      trigger={trigger ?? <FormTrigger icon={Lock}>{t("trigger")}</FormTrigger>}
      title={t("title")}
      description={t("description")}
      fields={[
        {
          name: "period",
          label: t("period"),
          type: "select",
          options: periodChoices,
          defaultValue: openPeriods[0]?.value,
          required: true,
        },
        { name: "reason", label: t("reason"), type: "textarea" },
      ]}
      submitLabel={t("submit")}
      validate={(values) => {
        if (!isPeriod(values.period)) return t("periodRequired")
        if (db.accountingPeriods.some((item) => item.period === values.period && item.status === "Closed")) {
          return t("alreadyClosed", { period: formatPeriod(values.period) })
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
  const t = useTranslations("finance.forms.reopenPeriod")
  return (
    <SchemaFormDialog
      trigger={trigger ?? <FormTrigger icon={RotateCcw}>{t("trigger")}</FormTrigger>}
      title={t("title", { period: formatPeriod(period) })}
      description={t("description")}
      fields={[
        {
          name: "reason",
          label: t("reason"),
          type: "textarea",
          placeholder: t("reasonPlaceholder"),
        },
      ]}
      submitLabel={t("submit")}
      onSubmit={async () => {
        await mutate(api.accountingPeriods.reopen, { period })
        await syncDerived()
      }}
    />
  )
}

// ---------- Assets ----------

function assetFields(
  locationOptions: { label: string; value: string }[],
  t: (key: string) => string,
  assetClassLabel: (value: string) => string,
  assetTrackingLabel: (value: string) => string,
  statusLabel: (value: string) => string,
  suggestedCode?: string,
  fundingOptions?: { label: string; value: string }[]
): FormFieldDef[] {
  return [
    { name: "code", label: t("code"), required: true, defaultValue: suggestedCode },
    { name: "name", label: t("name"), required: true },
    {
      name: "class",
      label: t("class"),
      type: "select",
      options: ["fixed_asset", "operational"].map((value) => ({
        label: assetClassLabel(value),
        value,
      })),
      defaultValue: "fixed_asset",
    },
    {
      name: "tracking",
      label: t("tracking"),
      type: "select",
      options: ["unit", "lot"].map((value) => ({
        label: assetTrackingLabel(value),
        value,
      })),
      defaultValue: "unit",
    },
    { name: "category", label: t("category") },
    { name: "acquisitionDate", label: t("acquisitionDate"), type: "date" },
    { name: "acquisitionCost", label: t("acquisitionCost"), type: "number" },
    ...(fundingOptions
      ? [
          {
            name: "paidFromAccountId",
            label: t("paidFromAccount"),
            type: "select" as const,
            options: fundingOptions,
            hint: t("paidFromAccountHint"),
          },
        ]
      : []),
    {
      name: "durasiPakai",
      label: t("usageCount"),
      type: "number",
      placeholder: "0",
    },
    {
      name: "unitPrice",
      label: t("unitPrice"),
      type: "number",
      placeholder: t("unitPricePlaceholder"),
    },
    { name: "residualValue", label: t("residualValue"), type: "number" },
    { name: "usefulLifeMonths", label: t("usefulLife"), type: "number" },
    {
      name: "locationId",
      label: t("location"),
      type: "select",
      options: locationOptions,
    },
    {
      name: "condition",
      label: t("condition"),
      type: "select",
      options: ["available", "in_use", "maintenance", "damaged", "lost"].map((value) => ({
        label: statusLabel(value),
        value,
      })),
      defaultValue: "available",
    },
    { name: "quantity", label: t("quantity"), type: "number" },
    { name: "unit", label: t("unit"), placeholder: "unit" },
    { name: "lot", label: t("lot"), span: 2 },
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
  const t = useTranslations("assets.forms.asset")
  const assetClassLabel = useAssetClassLabel()
  const assetTrackingLabel = useAssetTrackingLabel()
  const statusLabel = useStatusLabel()
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Plus}>{t("addTitle")}</FormTrigger>}
      title={initialValues ? t("editTitle") : t("addTitle")}
      description={t("description")}
      fields={assetFields(
        options.locationOptions,
        t,
        assetClassLabel,
        assetTrackingLabel,
        statusLabel,
        recordId
          ? undefined
          : nextNumber("AST", options.assets.map((asset) => asset.code), 4),
        options.cashAccountOptions
      )}
      initialValues={initialValues}
      columns={2}
      submitLabel={t("submit")}
      onSubmit={async (values) => {
        // BETA-030: kode aset harus unik (case-insensitive), kecuali record sendiri saat edit.
        const code = text(values.code)
        const duplicate = options.assets.some(
          (asset) =>
            asset.id !== recordId &&
            asset.code.trim().toLowerCase() === code.toLowerCase()
        )
        if (duplicate) {
          throw new Error(t("duplicateCode", { code }))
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
          paidFromAccountId: values.paidFromAccountId || undefined,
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
  const t = useTranslations("assets.forms.import")
  return (
    <SchemaFormDialog
      trigger={trigger ?? <FormTrigger icon={Upload}>{t("title")}</FormTrigger>}
      title={t("title")}
      description={t("description")}
      fields={[{ name: "file", label: t("file"), type: "file", required: true }]}
      submitLabel={t("submit")}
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
            const [name, category, qty, unitPrice, durasi, nilai, assetClass] = row
            const code = nextNumber("AST", codes, 4)
            codes.push(code)
            const acquisitionCost = num(nilai)
            const quantity = num(qty)
            await mutate(api.assets.create, {
              id: createId("ast"),
              code,
              name: text(name),
              class: text(assetClass) === "operational" ? "operational" : "fixed_asset",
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
  const t = useTranslations("assets.forms.usage")
  const conditionLabel = useConditionLabel()
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Plus}>{t("trigger")}</FormTrigger>}
      title={t("title")}
      description={t("description")}
      columns={2}
      fields={[
        { name: "assetId", label: t("asset"), type: "select", options: options.assetOptions },
        { name: "eventCode", label: t("event"), type: "select", options: options.eventOptions, defaultValue: eventId },
        { name: "qty", label: t("qty"), type: "number", required: true },
        { name: "startDate", label: t("startDate"), type: "date", required: true },
        { name: "endDate", label: t("endDate"), type: "date", required: true },
        { name: "outDate", label: t("outDate"), type: "date" },
        { name: "returnDate", label: t("returnDate"), type: "date" },
        {
          name: "conditionOnReturn",
          label: t("conditionOnReturn"),
          type: "select",
          options: ["good", "damaged", "lost"].map((value) => ({
            label: conditionLabel(value),
            value,
          })),
          defaultValue: "good",
        },
        { name: "notes", label: t("notes"), type: "textarea", span: 2 },
      ]}
      submitLabel={t("submit")}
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
  defaultLabel,
}: TriggerProps & { defaultLabel?: string }) {
  const options = useFormOptions()
  const t = useTranslations("assets.forms.maintenance")
  const statusLabel = useStatusLabel()
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Wrench}>{defaultLabel ?? t("trigger")}</FormTrigger>}
      title={t("title")}
      description={t("description")}
      columns={2}
      fields={[
        {
          name: "assetId",
          label: t("asset"),
          type: "select",
          options: options.assetOptions,
        },
        { name: "date", label: t("date"), type: "date", required: true },
        {
          name: "type",
          label: t("type"),
          type: "select",
          options: ["routine", "repair"].map((value) => ({
            label: statusLabel(value),
            value,
          })),
          defaultValue: "routine",
        },
        { name: "description", label: t("descriptionField"), type: "textarea", required: true, span: 2 },
        { name: "cost", label: t("cost"), type: "number" },
        { name: "eventCode", label: t("eventCode"), type: "select", options: options.eventOptions },
        {
          name: "status",
          label: t("status"),
          type: "select",
          options: ["planned", "done"].map((value) => ({
            label: statusLabel(value),
            value,
          })),
          defaultValue: "planned",
        },
      ]}
      submitLabel={t("submit")}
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
  const t = useTranslations("assets.forms.depreciation")
  return (
    <SchemaFormDialog
      trigger={trigger ?? <FormTrigger icon={Coins}>{t("trigger")}</FormTrigger>}
      title={t("title")}
      description={t("description")}
      fields={[
        { name: "period", label: t("period"), defaultValue: today().slice(0, 7), required: true },
        { name: "notes", label: t("notes"), type: "textarea" },
      ]}
      submitLabel={t("submit")}
      validate={(values) =>
        isPeriod(values.period) ? undefined : t("invalidPeriod")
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
  const t = useTranslations("assets.forms.recovery")
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Target}>{t("trigger")}</FormTrigger>}
      title={t("title")}
      description={t("description")}
      columns={2}
      fields={[
        {
          name: "assetId",
          label: t("asset"),
          type: "select",
          options: options.assetOptions,
        },
        { name: "targetAmount", label: t("targetAmount"), type: "number", required: true },
        { name: "targetUses", label: t("targetUses"), type: "number", required: true },
        { name: "tariffPerUse", label: t("tariffPerUse"), type: "number" },
        { name: "notes", label: t("notes"), type: "textarea", span: 2 },
      ]}
      submitLabel={t("submit")}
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
  const t = useTranslations("settings.forms.policies")
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Save}>{t("trigger")}</FormTrigger>}
      title={t("title")}
      description={t("description")}
      columns={2}
      fields={[
        { name: "timezone", label: t("timezone"), defaultValue: "Asia/Jakarta" },
        {
          name: "capitalizationThreshold",
          label: t("capitalizationThreshold"),
          type: "number",
          defaultValue: "1000000",
        },
        {
          name: "dpPolicy",
          label: t("dpPolicy"),
          type: "select",
          options: [{ label: t("dpPolicyOption"), value: "forfeited" }],
          defaultValue: "forfeited",
        },
        {
          name: "depreciationTreatment",
          label: t("depreciationTreatment"),
          type: "select",
          options: [{ label: t("depreciationOption"), value: "period_expense" }],
          defaultValue: "period_expense",
        },
        {
          name: "revenueRecognition",
          label: t("revenueRecognition"),
          type: "select",
          options: [{ label: t("revenueOption"), value: "on_service_completion" }],
          defaultValue: "on_service_completion",
        },
        {
          name: "inventoryValuation",
          label: t("inventoryValuation"),
          type: "select",
          options: [{ label: t("inventoryOption"), value: "moving_average" }],
          defaultValue: "moving_average",
        },
      ]}
      submitLabel={t("submit")}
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
  const t = useTranslations("settings.forms.user")
  const roleLabel = useUserRoleLabel()
  return (
    <SchemaFormDialog
      trigger={trigger ?? <FormTrigger icon={UserPlus}>{t("trigger")}</FormTrigger>}
      title={t("title")}
      description={t("description")}
      fields={[
        { name: "name", label: t("name"), required: true },
        { name: "email", label: t("email"), type: "email", required: true },
        {
          name: "role",
          label: t("role"),
          type: "select",
          options: ["owner", "event_admin", "warehouse", "finance", "auditor"].map(
            (role) => ({ label: roleLabel(role), value: role })
          ),
          defaultValue: "event_admin",
        },
        {
          name: "active",
          label: t("status"),
          type: "select",
          options: [
            { label: t("active"), value: "true" },
            { label: t("inactive"), value: "false" },
          ],
          defaultValue: "true",
        },
      ]}
      submitLabel={t("submit")}
      onSubmit={() => {
        // Tabel users ditunda sampai integrasi auth (keputusan Bos).
        window.alert(t("authPending"))
        return false
      }}
    />
  )
}

export function AccountFormDialog({ trigger }: TriggerProps) {
  const t = useTranslations("settings.forms.account")
  const statusLabel = useStatusLabel()
  return (
    <SchemaFormDialog
      trigger={trigger ?? <FormTrigger icon={Plus}>{t("trigger")}</FormTrigger>}
      title={t("title")}
      description={t("description")}
      fields={[
        { name: "code", label: t("code"), required: true },
        { name: "name", label: t("name"), required: true },
        {
          name: "type",
          label: t("type"),
          type: "select",
          options: ["bank", "cash"].map((value) => ({ label: statusLabel(value), value })),
          defaultValue: "bank",
        },
        { name: "openingBalance", label: t("openingBalance"), type: "number" },
      ]}
      submitLabel={t("submit")}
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
  const t = useTranslations("settings.forms.master")
  const locationTypeLabel = useLocationTypeLabel()
  const costGroupLabel = useCostGroupLabel()
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Plus}>{t("trigger")}</FormTrigger>}
      title={t("title")}
      description={t("description")}
      columns={2}
      fields={[
        {
          name: "jenis",
          label: t("masterType"),
          type: "select",
          options: [
            { label: t("masterOptions.location"), value: "location" },
            { label: t("masterOptions.unit"), value: "unit" },
            { label: t("masterOptions.category"), value: "category" },
            { label: t("masterOptions.itemCategory"), value: "item-category" },
          ],
          defaultValue: "location",
        },
        { name: "code", label: t("code"), required: true },
        { name: "name", label: t("name"), required: true },
        {
          name: "locationType",
          label: t("locationType"),
          type: "select",
          options: ["warehouse", "event"].map((value) => ({
            label: locationTypeLabel(value),
            value,
          })),
          defaultValue: "warehouse",
          when: (values) => values.jenis === "location",
        },
        {
          // BETA-055: grup kategori biaya wajib pilih dari enum schema, bukan teks bebas.
          name: "group",
          label: t("typeGroup"),
          type: "select",
          options: COST_CATEGORY_GROUP_OPTIONS.map((option) => ({
            ...option,
            label: costGroupLabel(option.value),
          })),
          defaultValue: "consumable",
          placeholder: t("groupPlaceholder"),
          when: (values) => values.jenis === "category",
        },
        {
          name: "conversion",
          label: t("conversionFactor"),
          type: "number",
          when: (values) => values.jenis === "unit",
        },
        { name: "notes", label: t("notes"), type: "textarea", span: 2 },
      ]}
      validate={(values) => {
        if (!text(values.code).trim()) return t("codeRequired")
        if (!text(values.name).trim()) return t("nameRequired")
        if (values.jenis === "category") {
          const allowed = COST_CATEGORY_GROUP_OPTIONS.map((option) => option.value as string)
          if (!allowed.includes(text(values.group))) {
            return t("groupInvalid")
          }
        }
        return undefined
      }}
      submitLabel={t("submit")}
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

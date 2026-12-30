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
import { formatIDR, formatLabel, QTY_SCALE } from "@/lib/format"
import { getCashBalanceByAccount } from "@/lib/dummy-data/reports"
import { parseCsv } from "@/lib/csv"
import { applyAssetUsageCosts, eventActual, markConflicts, roundMoney } from "@/lib/event-costing"
import { ACC, reverseJournalsFor } from "@/lib/journal"
import { isPeriod, todayLocal } from "@/lib/period"
import { createId, getDbSnapshot, updateCollection, useCollection } from "@/lib/store"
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
  const events = useCollection("events")
  const customers = useCollection("customers")
  const vendors = useCollection("vendors")
  const locations = useCollection("locations")
  const cashAccounts = useCollection("cashAccounts")
  const costCategories = useCollection("costCategories")
  const itemCategories = useCollection("itemCategories")
  const units = useCollection("units")
  const ledgerAccounts = useCollection("ledgerAccounts")
  const assets = useCollection("assets")
  const accountingPeriods = useCollection("accountingPeriods")
  const customerInvoices = useCollection("customerInvoices")
  const customerDeposits = useCollection("customerDeposits")
  const purchaseOrders = useCollection("purchaseOrders")
  const assetUsages = useCollection("assetUsages")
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

function eventIsRecognized(eventId: string) {
  return (getDbSnapshot().events.find((row) => row.id === eventId)?.recognizedRevenue ?? 0) > 0
}

function patchEvent(eventId: string, patch: (event: EventRecord) => EventRecord) {
  updateCollection("events", (rows) =>
    rows.map((row) => (row.id === eventId ? patch(row) : row))
  )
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
      onSubmit={(values) => {
        const customer = options.customers.find((item) => item.id === values.customerId)
        const fields = {
          customerId: values.customerId,
          customerName: customer?.name ?? "",
          type: values.type as EventRecord["type"],
          eventDate: values.eventDate,
          setupDate: values.setupDate,
          teardownDate: values.teardownDate,
          venue: text(values.venue),
          contractValue: contractLocked
            ? (editing?.contractValue ?? num(values.contractValue))
            : num(values.contractValue),
          budgetBaseline: num(values.budgetBaseline),
          // BETA-037: target budget disimpan terpisah agar tidak tertimpa total baris.
          budgetTarget: num(values.budgetBaseline) || undefined,
          notes: text(values.notes),
        }
        if (recordId) {
          patchEvent(recordId, (row) => ({ ...row, ...fields }))
          return
        }
        const prefix = values.type === "Engagement" ? "EN" : "WD"
        const code = nextNumber(
          prefix,
          options.events.map((event) => event.code)
        )
        const record: EventRecord = {
          id: code,
          code,
          ...fields,
          operationalStatus: "Inquiry",
          costReviewStatus: "Draft",
          paymentStatus: "Unpaid",
          postingStatus: "Draft",
          actualHpp: 0,
          recognizedRevenue: 0,
          dpReceived: 0,
          totalPaid: 0,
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
        }
        updateCollection("events", (rows) => [...rows, record])
      }}
    />
  )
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
        { name: "finalAmount", label: "Nominal Final Payment (Rp)", type: "number" },
        { name: "finalDueDate", label: "Jatuh Tempo Final Payment", type: "date" },
      ]}
      columns={2}
      submitLabel="Save Contract"
      onSubmit={(values) =>
        patchEvent(eventId, (event) => {
          const originalValue = num(values.originalValue)
          const discount = num(values.discount)
          const netValue = num(values.netValue) || originalValue - discount
          const wasCompleted = event.operationalStatus === "Completed"
          const delta = roundMoney(netValue - event.recognizedRevenue)
          return {
            ...event,
            contractValue: netValue,
            contractVersions: [
              ...event.contractVersions,
              {
                id: createId("cv"),
                version: event.contractVersions.length + 1,
                number: text(values.number) || undefined,
                date: values.date,
                originalValue,
                discount,
                netValue,
                notes: text(values.notes),
              },
            ],
            paymentTerms: [
              { id: createId("pt"), label: "DP", amount: num(values.dpAmount), dueDate: values.dpDueDate, status: "Unpaid" },
              { id: createId("pt"), label: "Pelunasan", amount: num(values.finalAmount), dueDate: values.finalDueDate, status: "Unpaid" },
            ],
            // BETA-007: revisi setelah Completed tidak mengubah recognizedRevenue;
            // selisih contractValue vs recognizedRevenue dicatat sebagai aktivitas.
            activities: wasCompleted
              ? [
                  ...event.activities,
                  {
                    id: createId("act"),
                    date: today(),
                    title: "Kontrak direvisi setelah Completed",
                    description: `Contract Value baru Rp ${netValue.toLocaleString("id-ID")}; recognized revenue tetap Rp ${event.recognizedRevenue.toLocaleString("id-ID")}; selisih Rp ${delta.toLocaleString("id-ID")}.`,
                    actor: "Event Admin",
                  },
                ]
              : event.activities,
          }
        })
      }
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
      onSubmit={(values) => {
        const event = options.events.find((item) => item.id === eventId)
        const amount = num(values.amount)
        const isDp = values.type === "dp"
        const transaction: CashTransaction = {
          id: createId("cash"),
          date: values.date,
          type: "receipt",
          accountId: values.accountId,
          amount,
          description: `${isDp ? "DP" : "Pelunasan"} ${event?.code ?? ""}`.trim(),
          reference: text(values.reference),
          eventId,
          customerId: event?.customerId,
          status: "posted",
          cashFlowCategory: "operating",
        }
        updateCollection("cashTransactions", (rows) => [...rows, transaction])
        // BETA-023: totalPaid/paymentStatus/paymentTerms dihitung ulang dari kas
        // oleh prepareDb; di sini hanya dpReceived yang ditulis manual.
        if (isDp) {
          patchEvent(eventId, (row) => ({
            ...row,
            dpReceived: row.dpReceived + amount,
          }))
        }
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
  onConfirm: (note: string, actionDate?: string) => void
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
      onSubmit={(values) => onConfirm(text(values.note), values.actionDate || undefined)}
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

// BETA-034: event batal melepas rental (prepareDb menormalkan status), tetapi deposit
// vendor yang masih "held" harus diselesaikan — refund penuh ke kas, idempoten.
// Snapshot beforeCancel + referensi refund dipakai Undo Cancel untuk membalik
// semuanya secara auditable (transaksi ditandai reversed, bukan dihapus).
const CANCEL_REFUND_REFERENCE = "event-cancel-refund"
const CANCEL_RETURN_NOTE = "Deposit dikembalikan otomatis karena event dibatalkan"

function settleCancelledEventRentalDeposits(
  eventId: string,
  actionDate?: string,
  preCancelOrders?: RentalOrder[]
) {
  const snapshot = getDbSnapshot()
  const event = snapshot.events.find((row) => row.id === eventId)
  const refundDate = actionDate || event?.eventDate || todayLocal()
  // Snapshot status SEMUA rental event sebelum cancel: prepareDb menormalkan
  // reserved/active -> returned untuk event Cancelled, jadi status asli hanya
  // tersedia sebelum event ditandai batal (ditangkap di runStageAction).
  if (preCancelOrders) {
    const priorById = new Map(preCancelOrders.map((order) => [order.id, order]))
    updateCollection("rentalOrders", (rows) =>
      rows.map((row) => {
        if (row.eventId !== eventId || row.beforeCancel) return row
        const prior = priorById.get(row.id)
        if (!prior) return row
        return {
          ...row,
          beforeCancel: {
            status: prior.status,
            depositStatus: prior.depositStatus,
            returnDate: prior.returnDate,
            returnNotes: prior.returnNotes,
            depositDeduction: prior.depositDeduction,
            returnCondition: prior.returnCondition,
          },
        }
      })
    )
  }
  const held = snapshot.rentalOrders.filter(
    (order) => order.eventId === eventId && order.deposit > 0 && order.depositStatus === "held"
  )
  if (held.length === 0) return
  const accountId = snapshot.cashAccounts[0]?.id ?? "cashbca"
  const refunds: CashTransaction[] = []
  for (const order of held) {
    const paid = snapshot.cashTransactions
      .filter(
        (tx) =>
          tx.status === "posted" &&
          tx.type === "payment" &&
          tx.description === `Deposit rental ${order.number}`
      )
      .reduce((total, tx) => total + tx.amount, 0)
    const alreadyRefunded = snapshot.cashTransactions
      .filter(
        (tx) =>
          tx.status === "posted" &&
          tx.type === "receipt" &&
          tx.description === `Pengembalian deposit rental ${order.number}`
      )
      .reduce((total, tx) => total + tx.amount, 0)
    const refund = Math.max(0, Math.min(order.deposit, paid) - alreadyRefunded)
    updateCollection("rentalOrders", (rows) =>
      rows.map((row) =>
        row.id === order.id
          ? {
              ...row,
              beforeCancel: row.beforeCancel ?? {
                status: row.status,
                depositStatus: row.depositStatus,
                returnDate: row.returnDate,
                returnNotes: row.returnNotes,
                depositDeduction: row.depositDeduction,
                returnCondition: row.returnCondition,
              },
              status: "returned" as const,
              returnDate: refundDate,
              depositStatus: "returned" as const,
              returnNotes: CANCEL_RETURN_NOTE,
            }
          : row
      )
    )
    if (refund > 0) {
      refunds.push({
        id: createId("cash"),
        date: refundDate,
        type: "receipt",
        accountId,
        amount: refund,
        description: `Pengembalian deposit rental ${order.number}`,
        vendorId: order.vendorId,
        eventId: order.eventId,
        reference: CANCEL_REFUND_REFERENCE,
        status: "posted",
        cashFlowCategory: "operating",
      })
    }
  }
  if (refunds.length > 0) {
    updateCollection("cashTransactions", (rows) => [...rows, ...refunds])
  }
  syncEventHpp(eventId)
}

/**
 * BETA-034: Undo Cancel mengembalikan rental/deposit ke keadaan sebelum batal dan
 * membalik refund kas — transaksi ditandai "reversed" (jejak audit, bukan dihapus)
 * dan jurnal turunannya dibekukan sebagai Reversed + entri reversal Posted.
 */
function restoreCancelledEventRentals(eventId: string) {
  const snapshot = getDbSnapshot()
  const todayDate = todayLocal()
  const statusByWindow = (row: RentalOrder): RentalOrder["status"] =>
    row.startDate <= todayDate && todayDate <= row.endDate ? "active" : "reserved"
  const restored = snapshot.rentalOrders.filter(
    (order) =>
      order.eventId === eventId &&
      (order.beforeCancel ||
        // Data lama yang diselesaikan cancel (tanpa snapshot): ditandai returnNotes otomatis.
        (order.depositStatus === "returned" && order.returnNotes === CANCEL_RETURN_NOTE) ||
        // Data lama yang hanya dinormalkan cancel (reserved/active -> returned
        // tanpa jejak return): tidak ada returnDate/kondisi/denda.
        (order.status === "returned" &&
          !order.returnDate &&
          !order.returnCondition &&
          (order.depositDeduction ?? 0) === 0))
  )
  if (restored.length === 0) return
  const restoredIds = new Set(restored.map((order) => order.id))

  updateCollection("rentalOrders", (rows) =>
    rows.map((row) => {
      if (!restoredIds.has(row.id)) return row
      const { beforeCancel, ...rest } = row
      if (beforeCancel) {
        return {
          ...rest,
          status: beforeCancel.status,
          depositStatus: beforeCancel.depositStatus,
          returnDate: beforeCancel.returnDate,
          returnNotes: beforeCancel.returnNotes,
          depositDeduction: beforeCancel.depositDeduction,
          returnCondition: beforeCancel.returnCondition,
        }
      }
      if (row.returnNotes === CANCEL_RETURN_NOTE) {
        // Data lama tanpa snapshot: kembalikan ke status wajar berdasarkan tanggal.
        return {
          ...rest,
          status: statusByWindow(row),
          depositStatus: "held" as const,
          returnDate: undefined,
          returnNotes: undefined,
          depositDeduction: 0,
          returnCondition: undefined,
        }
      }
      // Hanya status yang dipaksa normalisasi cancel; deposit & catatan return
      // asli (bila ada) tidak disentuh.
      return { ...rest, status: statusByWindow(row) }
    })
  )

  const refundTxIds = new Set<string>()
  for (const order of restored) {
    // Hanya order yang benar-benar diselesaikan cancel (deposit returned +
    // catatan otomatis) yang punya refund kas untuk dibalik.
    const settledByCancel =
      !!order.beforeCancel || order.returnNotes === CANCEL_RETURN_NOTE
    if (!settledByCancel) continue
    const legacy = !order.beforeCancel
    for (const tx of snapshot.cashTransactions) {
      if (
        tx.status === "posted" &&
        tx.type === "receipt" &&
        tx.eventId === eventId &&
        tx.description === `Pengembalian deposit rental ${order.number}` &&
        (tx.reference === CANCEL_REFUND_REFERENCE || (legacy && !tx.reference))
      ) {
        refundTxIds.add(tx.id)
      }
    }
  }
  if (refundTxIds.size === 0) return

  updateCollection("cashTransactions", (rows) =>
    rows.map((row) =>
      refundTxIds.has(row.id) ? { ...row, status: "reversed" as const } : row
    )
  )

  const reason = "Undo cancel event — refund deposit rental dibalik"
  const reversalDate = todayDate
  updateCollection("journalEntries", (rows) => {
    const additions: JournalEntry[] = []
    const reversedMap = new Map<string, string>()
    const usedNumbers = new Set(rows.map((row) => row.number))
    for (const txId of refundTxIds) {
      const autoId = `auto:receipt:${txId}`
      const original = rows.find((row) => row.id === autoId && row.status === "Posted")
      if (!original) continue
      const reversalId = createId("je")
      reversedMap.set(original.id, reversalId)
      let number = ""
      let sequence = 0
      const prefix = `REV${original.period.replace("-", "")}`
      do {
        sequence++
        number = `${prefix}${String(sequence).padStart(3, "0")}`
      } while (usedNumbers.has(number))
      usedNumbers.add(number)
      additions.push({
        ...original,
        id: reversalId,
        number,
        date: reversalDate,
        period: reversalDate.slice(0, 7),
        description: `Reversal: ${reason}`,
        sourceType: "reversal",
        sourceId: autoId,
        status: "Posted",
        reversedBy: undefined,
        lines: original.lines.map((line) => ({
          ...line,
          debit: line.credit,
          credit: line.debit,
        })),
      })
    }
    if (additions.length === 0) return rows
    return rows
      .map((row) => {
        const reversalId = reversedMap.get(row.id)
        return reversalId
          ? { ...row, status: "Reversed" as const, reversedBy: reversalId }
          : row
      })
      .concat(additions)
  })
}

export function runStageAction(key: StageKey, eventId: string, note: string, actionDate?: string) {
  // Status rental harus dicatat SEBELUM event ditandai Cancelled: begitu cancelled,
  // prepareDb menormalkan reserved/active -> returned dan status asli hilang.
  const preCancelOrders =
    key === "cancel"
      ? getDbSnapshot().rentalOrders.filter((order) => order.eventId === eventId)
      : undefined
  const logActivity = (title: string) => ({
    id: createId("act"),
    date: today(),
    title,
    description: note || title,
    actor: "Event Admin",
  })
  patchEvent(eventId, (event) => {
    const before = event.operationalStatus
    if (key === "confirm") {
      return {
        ...event,
        operationalStatus: "Confirmed",
        statusBeforeStage: before,
        activities: [...event.activities, logActivity("Kontrak dikonfirmasi")],
      }
    }
    if (key === "undoConfirm") {
      return {
        ...event,
        operationalStatus: event.statusBeforeStage ?? "Inquiry",
        statusBeforeStage: undefined,
        activities: [...event.activities, logActivity("Konfirmasi kontrak dibatalkan")],
      }
    }
    if (key === "complete") {
      const snapshot = getDbSnapshot()
      const hpp = eventActual(
        event,
        snapshot.assetUsages,
        snapshot.rentalOrders,
        snapshot.receipts
      )
      const contractValue = event.contractVersions.at(-1)?.netValue ?? event.contractValue
      return {
        ...event,
        operationalStatus: "Completed",
        statusBeforeStage: before,
        recognizedRevenue: contractValue,
        recognizedDate: actionDate || event.eventDate || today(),
        actualHpp: hpp,
        // BETA-044: bekukan termin kontrak saat pengakuan; revisi setelah selesai
        // tidak boleh mengubah status termin yang sudah disepakati.
        recognizedTerms: event.paymentTerms,
        recognitionBeforeCancel: undefined,
        activities: [...event.activities, logActivity("Jasa selesai")],
      }
    }
    if (key === "undoComplete") {
      return {
        ...event,
        operationalStatus: event.statusBeforeStage ?? "Confirmed",
        statusBeforeStage: undefined,
        recognizedRevenue: 0,
        recognizedDate: undefined,
        actualHpp: 0,
        recognizedTerms: undefined,
        recognitionBeforeCancel: undefined,
        activities: [...event.activities, logActivity("Jasa selesai dibatalkan")],
      }
    }
    if (key === "closeReview") {
      return {
        ...event,
        costReviewStatus: "Closed",
        activities: [...event.activities, logActivity("Review biaya ditutup")],
      }
    }
    if (key === "reopenReview") {
      return {
        ...event,
        costReviewStatus: "Needs Review",
        activities: [...event.activities, logActivity("Review biaya dibuka kembali")],
      }
    }
    if (key === "cancel") {
      return {
        ...event,
        operationalStatus: "Cancelled",
        statusBeforeStage: before,
        cancelledDate: actionDate || event.eventDate || today(),
        cancellationRevenue: event.dpReceived,
        // BETA-049: bekukan seluruh status pengakuan sebelum dinolkan; Undo Cancel
        // memulihkannya persis (invoice, DP applied, dan jurnal turunan ikut kembali).
        recognitionBeforeCancel:
          event.recognizedRevenue > 0
            ? {
                recognizedRevenue: event.recognizedRevenue,
                recognizedDate: event.recognizedDate,
                actualHpp: event.actualHpp,
                dpReceived: event.dpReceived,
                recognizedTerms: event.recognizedTerms,
              }
            : undefined,
        recognizedRevenue: 0,
        recognizedDate: undefined,
        activities: [...event.activities, logActivity("Event dibatalkan (DP hangus)")],
      }
    }
    const restored = event.recognitionBeforeCancel
    return {
      ...event,
      operationalStatus: event.statusBeforeStage ?? "Inquiry",
      statusBeforeStage: undefined,
      cancelledDate: undefined,
      cancellationRevenue: undefined,
      recognizedRevenue: restored?.recognizedRevenue ?? event.recognizedRevenue,
      recognizedDate: restored ? restored.recognizedDate : event.recognizedDate,
      actualHpp: restored?.actualHpp ?? event.actualHpp,
      dpReceived: restored?.dpReceived ?? event.dpReceived,
      recognizedTerms: restored ? restored.recognizedTerms : event.recognizedTerms,
      recognitionBeforeCancel: undefined,
      activities: [...event.activities, logActivity("Pembatalan event dibatalkan")],
    }
  })
  if (key === "cancel") {
    settleCancelledEventRentalDeposits(eventId, actionDate, preCancelOrders)
  }
  if (key === "undoCancel") {
    restoreCancelledEventRentals(eventId)
    syncEventHpp(eventId)
  }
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
  const events = useCollection("events")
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
      onSubmit={(values) =>
        patchEvent(eventId, (event) => ({
          ...event,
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
        }))
      }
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
      submitLabel="Save Consumable"
      onSubmit={(values) => {
        const amount = num(values.amount)
        // BETA-029: nominal harus > 0; negatif/nol tidak disimpan.
        if (amount <= 0) {
          window.alert("Nominal consumable harus lebih dari 0.")
          return false
        }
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
        patchEvent(eventId, (row) => ({
          ...row,
          consumables: [
            ...(row.consumables ?? []),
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
        }))
        syncEventHpp(eventId)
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
      submitLabel="Save Cost"
      onSubmit={(values) => {
        const amount = num(values.amount)
        // BETA-029: nominal harus > 0; negatif/nol tidak disimpan.
        if (amount <= 0) {
          window.alert("Nominal direct cost harus lebih dari 0.")
          return false
        }
        const id = createId("dc")
        patchEvent(eventId, (event) => ({
          ...event,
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
        }))
        syncEventHpp(eventId)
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
      onSubmit={(values) => {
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
        const prefix = `PO${(values.date || today()).slice(0, 7).replace("-", "")}`
        updateCollection("purchaseOrders", (rows) => [
          ...rows,
          {
            id: createId("po"),
            number: nextNumber(prefix, rows.map((row) => row.number)),
            date: values.date,
            vendorId: values.vendorId,
            type: values.type as "consumable" | "asset" | "service" | "direct_event",
            eventId: values.eventCode || undefined,
            status: "ordered",
            lines: [line],
            total: line.total,
          },
        ])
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
      onSubmit={(values) => {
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
        const prefix = `RC${(values.date || today()).slice(0, 7).replace("-", "")}`
        const po = options.purchaseOrders.find((row) => row.number === text(values.purchaseOrder))
        updateCollection("receipts", (rows) => [
          ...rows,
          {
            id: createId("rc"),
            number: nextNumber(prefix, rows.map((row) => row.number)),
            date: values.date,
            vendorId: values.vendorId,
            purchaseOrderId: po?.id,
            eventId: po?.eventId,
            lines: [line],
            total: line.total,
            status: values.status as "received" | "accrued" | "billed",
            invoiceNumber: text(values.invoiceNumber) || undefined,
          },
        ])
        if (po) {
          updateCollection("purchaseOrders", (rows) =>
            rows.map((row) => (row.id === po.id ? { ...row, status: "received" as const } : row))
          )
        }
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
      onSubmit={(values) => {
        const invoiceNumber = text(values.invoiceNumber)
        if (!invoiceNumber) {
          window.alert("Isi nomor invoice vendor.")
          return false
        }
        const snapshot = getDbSnapshot()
        const receipt = snapshot.receipts.find((row) => row.id === receiptId)
        if (!receipt || receipt.status !== "accrued") {
          window.alert("Receipt tidak ditemukan atau sudah ditagih.")
          return false
        }
        updateCollection("receipts", (rows) =>
          rows.map((row) =>
            row.id === receiptId
              ? {
                  ...row,
                  status: "billed" as const,
                  invoiceNumber,
                  billedDate: values.billedDate || undefined,
                }
              : row
          )
        )
        if (receipt.purchaseOrderId) {
          updateCollection("purchaseOrders", (rows) =>
            rows.map((row) =>
              row.id === receipt.purchaseOrderId && row.status !== "paid"
                ? { ...row, status: "billed" as const }
                : row
            )
          )
        }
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
      onSubmit={(values) => {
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
        const total = line.total
        const deposit = num(values.deposit)
        const snapshot = getDbSnapshot()
        const rentalNumber = nextNumber(
          `RO${yyyymm()}`,
          snapshot.rentalOrders.map((row) => row.number)
        )
        const rentalId = createId("ro")
        updateCollection("rentalOrders", (rows) => [
          ...rows,
          {
            id: rentalId,
            number: rentalNumber,
            vendorId: values.vendorId,
            eventId: values.eventCode,
            startDate: values.startDate,
            endDate: values.endDate,
            budgetLineId: values.budgetLineId,
            status: "reserved",
            lines: [line],
            total,
            deposit,
            depositStatus: deposit > 0 ? "held" : "returned",
          },
        ])
        if (deposit > 0) {
          // Deposit adalah uang jaminan (bukan beban): kas keluar + vendorDeposit & jurnal turunan otomatis.
          updateCollection("cashTransactions", (rows) => [
            ...rows,
            {
              id: createId("cash"),
              date: values.startDate,
              type: "payment",
              accountId: snapshot.cashAccounts[0]?.id ?? "cashbca",
              amount: deposit,
              description: `Deposit rental ${rentalNumber}`,
              vendorId: values.vendorId,
              eventId: values.eventCode,
              status: "posted",
              cashFlowCategory: "operating",
            },
          ])
        }
        syncEventHpp(values.eventCode)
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
      onSubmit={(values) => {
        const snapshot = getDbSnapshot()
        const rental = snapshot.rentalOrders.find((row) => row.id === rentalId)
        // BETA-024: retur hanya boleh sekali; mencegah refund deposit dobel.
        if (!rental || rental.status === "returned" || rental.returnDate) return
        const deduction = num(values.deduction)
        const depositStatus = deduction > 0
          ? ("deducted" as const)
          : (values.depositStatus as "returned" | "deducted" | "applied")
        updateCollection("rentalOrders", (rows) =>
          rows.map((row) =>
            row.id === rentalId
              ? {
                  ...row,
                  status: "returned",
                  returnCondition: values.condition as "good" | "damaged",
                  returnDate: values.returnDate || undefined,
                  depositDeduction: deduction,
                  depositStatus,
                  returnNotes: text(values.notes) || undefined,
                }
              : row
          )
        )
        if (rental && values.returnDate) {
          // Refund deposit hanya untuk deposit yang benar-benar sudah dibayar via kas.
          const depositPaid = snapshot.cashTransactions
            .filter(
              (tx) =>
                tx.status === "posted" &&
                tx.type === "payment" &&
                tx.description === `Deposit rental ${rental.number}`
            )
            .reduce((total, tx) => total + tx.amount, 0)
          const alreadyRefunded = snapshot.cashTransactions
            .filter(
              (tx) =>
                tx.status === "posted" &&
                tx.type === "receipt" &&
                tx.description === `Pengembalian deposit rental ${rental.number}`
            )
            .reduce((total, tx) => total + tx.amount, 0)
          const refund = Math.max(0, Math.min(rental.deposit, depositPaid) - deduction - alreadyRefunded)
          if (refund > 0) {
            updateCollection("cashTransactions", (rows) => [
              ...rows,
              {
                id: createId("cash"),
                date: values.returnDate,
                type: "receipt",
                accountId: snapshot.cashAccounts[0]?.id ?? "cashbca",
                amount: refund,
                description: `Pengembalian deposit rental ${rental.number}`,
                vendorId: rental.vendorId,
                eventId: rental.eventId,
                status: "posted",
                cashFlowCategory: "operating",
              },
            ])
          }
          syncEventHpp(rental.eventId)
        }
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
      onSubmit={(values) =>
        updateCollection("vendors", (rows) => [
          ...rows,
          {
            id: createId("vend"),
            code: nextNumber("VND", rows.map((row) => row.code)),
            name: text(values.name),
            category: values.category as VendorCategory,
            contactName: text(values.contactName),
            phone: text(values.phone),
            address: text(values.address),
            openingPayable: 0,
          },
        ])
      }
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
      onSubmit={(values) => {
        const type = values.type as CashTransaction["type"]
        const base = {
          date: values.date,
          accountId: values.accountId,
          description: text(values.description),
          counterparty: text(values.counterparty) || undefined,
          eventId: values.eventCode || undefined,
          reference: text(values.reference) || undefined,
          status: "posted" as const,
        }
        const transaction: CashTransaction = {
          ...base,
          id: createId("cash"),
          type,
          toAccountId: type === "transfer" ? values.toAccountId : undefined,
          amount: num(values.amount),
          cashFlowCategory:
            type === "transfer"
              ? "transfer"
              : type === "capital" || type === "dividend"
                ? "financing"
                : "operating",
        }
        const fee = num(values.transferFee)
        const transactions: CashTransaction[] = [transaction]
        if (type === "transfer" && fee > 0) {
          transactions.push({
            ...base,
            id: createId("cash"),
            type: "payment",
            amount: fee,
            description: `Biaya transfer: ${base.description}`,
            cashFlowCategory: "operating",
          })
        }
        updateCollection("cashTransactions", (rows) => [...rows, ...transactions])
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
      onSubmit={(values) => {
        const [kind, id] = values.target.split(":")
        const amount = num(values.amount)
        const invoice = kind === "invoice" ? options.customerInvoices.find((row) => row.id === id) : undefined
        const deposit = kind === "deposit" ? options.customerDeposits.find((row) => row.id === id) : undefined
        const allocationCashId = createId("cash")
        updateCollection("cashTransactions", (rows) => [
          ...rows,
          {
            id: allocationCashId,
            date: values.date,
            type: "receipt",
            accountId: values.accountId,
            amount,
            description: `Alokasi pembayaran ${invoice?.number ?? deposit?.id ?? ""}`.trim(),
            reference: text(values.reference) || undefined,
            eventId: invoice?.eventId ?? deposit?.eventId,
            customerId: invoice?.customerId ?? deposit?.customerId,
            status: "posted",
            cashFlowCategory: "operating",
          },
        ])
        if (invoice) {
          updateCollection("customerInvoices", (rows) =>
            rows.map((row) => {
              if (row.id !== invoice.id) return row
              const paidAmount = row.paidAmount + amount
              return { ...row, paidAmount, status: paidAmount >= row.amount ? "paid" : "partial" }
            })
          )
        }
        if (deposit) {
          updateCollection("customerDeposits", (rows) =>
            rows.map((row) =>
              row.id === deposit.id ? { ...row, appliedAmount: row.appliedAmount + amount, status: "applied" } : row
            )
          )
        }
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
      onSubmit={(values) => {
        const id = createId("vb")
        const amount = num(values.amount)
        const eventId = values.eventCode || undefined
        updateCollection("vendorBills", (rows) => [
          ...rows,
          {
            id,
            number: text(values.invoiceNumber),
            vendorId: values.vendorId,
            eventId,
            date: values.date,
            dueDate: values.dueDate,
            amount,
            paidAmount: 0,
            status: "unpaid",
          },
        ])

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
  const vendorBills = useCollection("vendorBills")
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
      onSubmit={(values) => {
        const snapshot = getDbSnapshot()
        const bill = snapshot.vendorBills.find((row) => row.id === values.billId)
        const amount = num(values.amount) || (bill ? bill.amount - bill.paidAmount : 0)
        if (!bill || amount <= 0) {
          window.alert("Pilih tagihan vendor dan nominal pembayaran yang valid.")
          return false
        }
        // BETA-038: rekening wajib dipilih; saldo tidak boleh minus tanpa konfirmasi.
        const accountId = values.accountId
        if (!accountId) {
          window.alert("Pilih rekening sumber pembayaran.")
          return false
        }
        const balance =
          getCashBalanceByAccount(snapshot, values.date).find(
            (row) => row.account.id === accountId
          )?.balance ?? 0
        if (amount > balance) {
          const account = snapshot.cashAccounts.find((row) => row.id === accountId)
          const proceed = window.confirm(
            `Saldo ${account?.name ?? "rekening"} per ${values.date} hanya ${formatIDR(balance)}. Tetap simpan pembayaran ${formatIDR(amount)}?`
          )
          if (!proceed) return false
        }
        const vendorId = defaultVendorId ?? bill.vendorId
        const eventId = defaultEventId ?? bill.eventId
        const cashId = createId("cash")
        const vendor = snapshot.vendors.find((row) => row.id === vendorId)
        updateCollection("cashTransactions", (rows) => [
          ...rows,
          {
            id: cashId,
            date: values.date,
            type: "payment",
            accountId,
            amount,
            description: `Bayar tagihan ${bill.number}`.trim(),
            counterparty: vendor?.name,
            eventId,
            vendorId,
            reference: text(values.reference) || undefined,
            billId: bill.id,
            status: "posted",
            cashFlowCategory: "operating",
          },
        ])
        // paidAmount/status vendorBills dihitung ulang otomatis dari transaksi kas keluar (lib/derive.ts).
      }}
    />
  )
}

export function VendorDepositDialog({
  trigger,
  defaultVendorId,
}: TriggerProps & { defaultVendorId?: string }) {
  const options = useFormOptions()
  const rentalOrders = useCollection("rentalOrders")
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
      onSubmit={(values) => {
        const amount = num(values.amount)
        if (!values.vendorId || amount <= 0) return
        const snapshot = getDbSnapshot()
        const rental = snapshot.rentalOrders.find((row) => row.id === values.rentalOrderId)
        const vendor = snapshot.vendors.find((row) => row.id === values.vendorId)
        updateCollection("cashTransactions", (rows) => [
          ...rows,
          {
            id: createId("cash"),
            date: values.date,
            type: "payment",
            accountId: values.accountId || snapshot.cashAccounts[0]?.id || "cashbca",
            amount,
            // Prefix "Deposit rental {nomor}" dipakai deriveVendorDeposits untuk menautkan
            // transaksi kas ke rental order (lib/derive.ts).
            description: rental
              ? `Deposit rental ${rental.number}`
              : `Deposit vendor ${vendor?.name ?? values.vendorId}`.trim(),
            counterparty: vendor?.name,
            eventId: rental?.eventId,
            vendorId: values.vendorId,
            reference: text(values.reference) || undefined,
            status: "posted",
            cashFlowCategory: "operating",
          },
        ])
        // deposit/depositStatus rental tidak diubah: itu nilai kontraktual yang sudah
        // tercatat; pembayaran deposit hanya menambah baris deposit di Finance.
        if (rental?.eventId) syncEventHpp(rental.eventId)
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
      onSubmit={(values) => {
        const lines = (values["file__text"] ?? "")
          .split(/\r?\n/)
          .slice(1)
          .filter((line) => line.trim())
          .map((line) => {
            const [date, ...rest] = line.split(",")
            const amount = Number(rest.pop()) || 0
            return {
              id: createId("bsl"),
              accountId: values.accountId,
              date: date.trim(),
              description: rest.join(",").trim(),
              reference: "",
              amount: Math.abs(amount),
              type: amount >= 0 ? ("credit" as const) : ("debit" as const),
              matchedTransactionIds: [],
              status: "unmatched" as const,
            }
          })
        updateCollection("bankStatementLines", (rows) => [...rows, ...lines])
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
      onSubmit={(values) => {
        const id = createId("cash")
        const amount = num(values.amount)
        updateCollection("cashTransactions", (rows) => [
          ...rows,
          {
            id,
            date: values.date,
            type: "payment",
            accountId: values.accountId,
            amount,
            description: `Biaya bank: ${text(values.description)}`,
            status: "posted",
            cashFlowCategory: "operating",
          },
        ])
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
      onSubmit={(values) => {
        const amount = num(values.amount)
        const line = (accountId: string, debit: number, credit: number): JournalLine => {
          const account = options.ledgerAccounts.find((item) => item.id === accountId) as LedgerAccount | undefined
          return {
            accountId,
            accountCode: account?.code ?? "",
            accountName: account?.name ?? "",
            debit,
            credit,
          }
        }
        updateCollection("journalEntries", (rows) => {
          const entry: JournalEntry = {
            id: createId("je"),
            number: nextNumber(`J${values.period.replace("-", "")}`, rows.map((row) => row.number)),
            date: values.date,
            period: values.period,
            description: text(values.description),
            sourceType: "manual",
            eventId: values.eventCode || undefined,
            status: "Posted",
            lines: [line(values.debitAccountId, amount, 0), line(values.creditAccountId, 0, amount)],
          }
          return [...rows, entry]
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
      onSubmit={(values) =>
        updateCollection("journalEntries", (rows) => {
          const original = rows.find((row) => row.id === journalId)
          if (!original || original.status === "Reversed") return rows
          const reversalId = createId("je")
          const reversal: JournalEntry = {
            ...original,
            id: reversalId,
            number: nextNumber(`REV${original.period.replace("-", "")}`, rows.map((row) => row.number)),
            date: values.date,
            description: `Reversal: ${text(values.reason)}`,
            sourceType: "reversal",
            sourceId: original.id,
            status: "Posted",
            reversedBy: undefined,
            lines: original.lines.map((line) => ({ ...line, debit: line.credit, credit: line.debit })),
          }
          return rows.map((row) =>
            row.id === journalId ? { ...row, status: "Reversed" as const, reversedBy: reversalId } : row
          ).concat(reversal)
        })
      }
    />
  )
}

export function ClosePeriodDialog({ trigger }: TriggerProps) {
  const options = useFormOptions()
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
          options: options.accountingPeriods.map((period) => ({
            label: period.period,
            value: period.period,
          })),
        },
        { name: "reason", label: "Notes / Reason", type: "textarea" },
      ]}
      submitLabel="Lock Period"
      onSubmit={(values) =>
        updateCollection("accountingPeriods", (rows) =>
          rows.map((row) =>
            row.period === values.period ? { ...row, status: "Closed", closedAt: today() } : row
          )
        )
      }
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
      onSubmit={(values) => {
        // BETA-030: kode aset harus unik (case-insensitive), kecuali record sendiri saat edit.
        const code = text(values.code)
        const duplicate = options.assets.some(
          (asset) =>
            asset.id !== recordId &&
            asset.code.trim().toLowerCase() === code.toLowerCase()
        )
        if (duplicate) {
          window.alert(`Kode aset "${code}" sudah dipakai.`)
          return false
        }
        if (recordId) {
          updateCollection("assets", (rows) =>
            rows.map((row) => (row.id === recordId ? assetRecordFrom(values, row) : row))
          )
          return
        }
        updateCollection("assets", (rows) => [...rows, assetRecordFrom(values)])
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
      onSubmit={(values) => {
        const rows = parseCsv(values["file__text"] ?? "").slice(1)
        updateCollection("assets", (current) => {
          const codes = current.map((asset) => asset.code)
          const rowKey = (name: string, category: string, qty: string, unitPrice: string, durasi: string, nilai: string) =>
            [text(name), text(category), num(qty), num(unitPrice), num(durasi), num(nilai)].join("|")
          const seen = new Set(
            current.map((asset) =>
              [asset.name, asset.category, asset.quantity, asset.unitPrice ?? 0, asset.durasiPakai ?? 0, asset.acquisitionCost].join("|")
            )
          )
          const unique = rows.filter(([name, category, qty, unitPrice, durasi, nilai]) => {
            const key = rowKey(name, category, qty, unitPrice, durasi, nilai)
            if (seen.has(key)) return false
            seen.add(key)
            return true
          })
          const imported = unique.map((row): AssetRecord => {
            const [name, category, qty, unitPrice, durasi, nilai] = row
            const code = nextNumber("AST", codes)
            codes.push(code)
            const acquisitionCost = num(nilai)
            const quantity = num(qty)
            return {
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
              accumulatedDepreciation: 0,
              bookValue: acquisitionCost,
              locationId: "",
              condition: "available",
              quantity,
              unit: "unit",
              monthlyDepreciation: 0,
              durasiPakai: num(durasi),
              unitPrice: num(unitPrice),
            }
          })
          return [...current, ...imported]
        })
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
      onSubmit={(values) => {
        const outDate = values.outDate || undefined
        const returnDate = values.returnDate || undefined
        updateCollection("assetUsages", (rows) => markConflicts(
          applyAssetUsageCosts(
            [
              ...rows,
              {
                id: createId("use"),
                assetId: values.assetId,
                eventId: values.eventCode,
                startDate: values.startDate,
                endDate: values.endDate,
                status: returnDate ? "returned" : outDate ? "out" : "reserved",
                outDate,
                returnDate,
                qty: num(values.qty),
                conditionOnReturn: returnDate
                  ? (values.conditionOnReturn as "good" | "damaged" | "lost")
                  : undefined,
                notes: text(values.notes) || undefined,
              },
            ],
            options.assets
          ),
          options.assets
        ))
        syncEventHpp(values.eventCode)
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
      onSubmit={(values) =>
        updateCollection("maintenanceJobs", (rows) => [
          ...rows,
          {
            id: createId("mnt"),
            assetId: values.assetId,
            date: values.date,
            type: values.type as "routine" | "repair",
            description: text(values.description),
            cost: num(values.cost),
            eventId: values.eventCode || undefined,
            status: values.status as "planned" | "done",
          },
        ])
      }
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
      onSubmit={(values) => {
        if (!isPeriod(values.period)) {
          window.alert("Format periode tidak valid (YYYY-MM).")
          return false
        }
        const snapshot = getDbSnapshot()
        // BETA-026: satu aset hanya boleh diposting sekali per periode (idempoten).
        const postedAssetIds = new Set(
          snapshot.depreciationEntries
            .filter((entry) => entry.period === values.period)
            .map((entry) => entry.assetId)
        )
        const entries: DepreciationEntry[] = []
        updateCollection("assets", (rows) =>
          rows.map((asset) => {
            if (asset.monthlyDepreciation <= 0 || postedAssetIds.has(asset.id)) return asset
            const accumulatedDepreciation = Math.min(
              asset.accumulatedDepreciation + asset.monthlyDepreciation,
              asset.acquisitionCost - asset.residualValue
            )
            entries.push({
              id: createId("dep"),
              assetId: asset.id,
              period: values.period,
              amount: accumulatedDepreciation - asset.accumulatedDepreciation,
              accumulatedAfter: accumulatedDepreciation,
              bookValueAfter: asset.acquisitionCost - accumulatedDepreciation,
              notes: text(values.notes) || undefined,
            })
            return {
              ...asset,
              accumulatedDepreciation,
              bookValue: asset.acquisitionCost - accumulatedDepreciation,
            }
          })
        )
        if (entries.length === 0) {
          window.alert("Semua aset sudah diposting untuk periode ini.")
          return false
        }
        updateCollection("depreciationEntries", (rows) => [...rows, ...entries])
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
      onSubmit={(values) => {
        const targetAmount = num(values.targetAmount)
        const tariffPerUse = num(values.tariffPerUse)
        const actualUses = options.assetUsages.filter((usage) => usage.assetId === values.assetId).length
        const accumulatedRecovery = actualUses * tariffPerUse
        updateCollection("recoveryTargets", (rows) => [
          ...rows.filter((row) => row.assetId !== values.assetId),
          {
            assetId: values.assetId,
            targetAmount,
            targetUses: num(values.targetUses),
            tariffPerUse,
            actualUses,
            accumulatedRecovery,
            remaining: Math.max(0, targetAmount - accumulatedRecovery),
            progressPercent:
              targetAmount > 0 ? Math.min(100, Math.round((accumulatedRecovery / targetAmount) * 100)) : 0,
            status: accumulatedRecovery >= targetAmount ? "achieved" : "in_progress",
          },
        ])
      }}
    />
  )
}

// ---------- Settings ----------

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
      onSubmit={(values) =>
        updateCollection("policy", (policy) => ({
          ...policy,
          timezone: values.timezone,
          capitalizationThreshold: num(values.capitalizationThreshold),
        }))
      }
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
      onSubmit={(values) =>
        updateCollection("users", (rows) => [
          ...rows,
          {
            id: createId("usr"),
            name: text(values.name),
            email: text(values.email),
            role: values.role as "owner" | "event_admin" | "warehouse" | "finance" | "auditor",
            active: values.active === "true",
          },
        ])
      }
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
      onSubmit={(values) =>
        updateCollection("cashAccounts", (rows) => [
          ...rows,
          {
            id: createId("acc"),
            code: text(values.code),
            name: text(values.name),
            type: values.type as "bank" | "cash",
            openingBalance: num(values.openingBalance),
          },
        ])
      }
    />
  )
}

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
        { name: "group", label: "Type / Group", placeholder: "warehouse / event / consumable" },
        { name: "conversion", label: "Conversion Factor", type: "number" },
        { name: "notes", label: "Notes", type: "textarea", span: 2 },
      ]}
      submitLabel="Save Master"
      onSubmit={(values) => {
        const code = text(values.code)
        const name = text(values.name)
        if (values.jenis === "location") {
          updateCollection("locations", (rows) => [
            ...rows,
            { id: createId("loc"), code, name, type: values.group === "event" ? "event" : "warehouse" },
          ])
        } else if (values.jenis === "unit") {
          updateCollection("units", (rows) => [
            ...rows,
            { id: createId("unit"), code, name, conversionFactor: num(values.conversion) || undefined },
          ])
        } else if (values.jenis === "item-category") {
          updateCollection("itemCategories", (rows) => [
            ...rows,
            { id: createId("icat"), code, name },
          ])
        } else {
          updateCollection("costCategories", (rows) => [
            ...rows,
            {
              id: createId("cc"),
              code,
              name,
              group: (text(values.group) || "consumable") as CostCategoryGroup,
            },
          ])
        }
      }}
    />
  )
}

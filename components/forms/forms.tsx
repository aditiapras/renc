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
} from "lucide-react"

import {
  SchemaFormDialog,
  SchemaFormSheet,
  type FormFieldDef,
} from "@/components/forms/schema-form"
import { Button } from "@/components/ui/button"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { assets } from "@/lib/dummy-data/assets"
import { events } from "@/lib/dummy-data/events"
import { accountingPeriods } from "@/lib/dummy-data/finance"
import { consumableItems } from "@/lib/dummy-data/inventory"
import {
  cashAccounts,
  costCategories,
  customers,
  ledgerAccounts,
  locations,
  vendors,
} from "@/lib/dummy-data/master"
import { formatLabel } from "@/lib/format"

const eventOptions = events.map((event) => ({
  label: `${event.code} - ${event.customerName}`,
  value: event.code,
}))

const customerOptions = customers.map((customer) => ({
  label: customer.name,
  value: customer.id,
}))

const vendorOptions = vendors.map((vendor) => ({
  label: vendor.name,
  value: vendor.id,
}))

const locationOptions = locations.map((location) => ({
  label: location.name,
  value: location.id,
}))

const cashAccountOptions = cashAccounts.map((account) => ({
  label: account.name,
  value: account.id,
}))

const categoryOptions = costCategories.map((category) => ({
  label: category.name,
  value: category.id,
}))

const ledgerAccountOptions = ledgerAccounts.map((account) => ({
  label: `${account.code} - ${account.name}`,
  value: account.id,
}))

const assetOptions = assets.map((asset) => ({
  label: `${asset.code} - ${asset.name}`,
  value: asset.id,
}))

const skuOptions = consumableItems.map((item) => ({
  label: `${item.sku} - ${item.name}`,
  value: item.id,
}))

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

// ---------- Event ----------

const eventFields: FormFieldDef[] = [
  {
    name: "customerId",
    label: "Customers",
    type: "select",
    options: customerOptions,
    defaultValue: customerOptions[0]?.value,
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

export function EventFormSheet({
  trigger,
  initialValues,
  open,
  onOpenChange,
}: TriggerProps & {
  initialValues?: Record<string, string>
  open?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  return (
    <SchemaFormSheet
      trigger={
        trigger ??
        (open === undefined ? (
          <FormTrigger icon={CalendarPlus}>Create Event</FormTrigger>
        ) : undefined)
      }
      title={initialValues ? "Edit Event" : "Create Event"}
      description="Fill in event details, setup and teardown schedule, venue, and estimated contract value."
      fields={eventFields}
      initialValues={initialValues}
      columns={2}
      submitLabel="Save Event"
      open={open}
      onOpenChange={onOpenChange}
    />
  )
}

const contractFields: FormFieldDef[] = [
  { name: "version", label: "Contract Version", type: "number", defaultValue: "2" },
  { name: "date", label: "Contract Date", type: "date", required: true },
  { name: "originalValue", label: "Original Value (Rp)", type: "number" },
  { name: "discount", label: "Diskon (Rp)", type: "number" },
  { name: "netValue", label: "Net Value (Rp)", type: "number" },
  { name: "notes", label: "Revision Notes", type: "textarea", span: 2 },
  { name: "dpAmount", label: "Nominal DP (Rp)", type: "number" },
  { name: "dpDueDate", label: "Jatuh Tempo DP", type: "date" },
  { name: "finalAmount", label: "Nominal Final Payment (Rp)", type: "number" },
  { name: "finalDueDate", label: "Jatuh Tempo Final Payment", type: "date" },
]

export function ContractFormSheet({ trigger }: TriggerProps) {
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Pencil}>Revise Contract</FormTrigger>}
      title="Revise Contract & Terms"
      description="Save a new contract version with the payment schedule."
      fields={contractFields}
      columns={2}
      submitLabel="Save Contract"
    />
  )
}

export function BudgetLineFormSheet({ trigger }: TriggerProps) {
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
          options: categoryOptions,
          defaultValue: categoryOptions[0]?.value,
        },
        { name: "description", label: "Description", type: "textarea", required: true, span: 2 },
        { name: "baselineAmount", label: "Baseline (Rp)", type: "number" },
        { name: "revisedAmount", label: "Revisi (Rp)", type: "number" },
        { name: "actualAmount", label: "Actual (Rp)", type: "number" },
      ]}
      submitLabel="Save Budget"
    />
  )
}

export function RequirementFormSheet({ trigger }: TriggerProps) {
  return (
    <SchemaFormSheet
      trigger={
        trigger ?? <FormTrigger icon={Plus}>Add Requirement</FormTrigger>
      }
      title="Add Item & Rental Requirement"
      description="Record asset, consumable, rental, or service requirements for the event."
      columns={2}
      fields={[
        {
          name: "type",
          label: "Type",
          type: "select",
          options: labelOptions(["asset", "consumable", "rental", "service"]),
          defaultValue: "asset",
        },
        { name: "name", label: "Item / Service Name", required: true },
        { name: "plannedQty", label: "Qty Planned", type: "number" },
        { name: "actualQty", label: "Qty Aktual", type: "number" },
        { name: "unit", label: "Unit", placeholder: "unit / bundle / package" },
        { name: "unitCost", label: "Unit Price (Rp)", type: "number" },
      ]}
      submitLabel="Save Requirement"
    />
  )
}

export function DirectCostFormSheet({ trigger }: TriggerProps) {
  return (
    <SchemaFormSheet
      trigger={
        trigger ?? (
          <FormTrigger icon={Plus}>Record Direct Cost</FormTrigger>
        )
      }
      title="Record Direct Cost"
      description="Direct costs sit in WIP until the service is complete, then move to COGS."
      columns={2}
      fields={[
        {
          name: "categoryId",
          label: "Cost Category",
          type: "select",
          options: categoryOptions,
          defaultValue: categoryOptions[0]?.value,
        },
        { name: "description", label: "Description", type: "textarea", required: true, span: 2 },
        { name: "date", label: "Date", type: "date", required: true },
        { name: "amount", label: "Amount (Rp)", type: "number", required: true },
        {
          name: "status",
          label: "Cost Status",
          type: "select",
          options: labelOptions(["Draft", "PDP", "HPP"]),
          defaultValue: "PDP",
        },
        { name: "notes", label: "Notes", type: "textarea", span: 2 },
      ]}
      submitLabel="Save Cost"
    />
  )
}

export function PaymentFormDialog({ trigger }: TriggerProps) {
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
          options: cashAccountOptions,
          defaultValue: cashAccountOptions[0]?.value,
        },
        { name: "reference", label: "Reference", placeholder: "Transfer reference no." },
      ]}
      submitLabel="Save Payment"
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
}: {
  label: string
  title: string
  description: string
  icon?: React.ElementType
  variant?: React.ComponentProps<typeof Button>["variant"]
  className?: string
  asMenuItem?: boolean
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
      ]}
      submitLabel="Confirm"
    />
  )
}

export function EventStageActions({
  asMenuItems = false,
}: {
  asMenuItems?: boolean
} = {}) {
  return (
    <>
      <StageConfirm
        asMenuItem={asMenuItems}
        icon={CheckCircle2}
        label="Confirm Contract"
        title="Confirm Contract"
        description="Selling price and cost target will be locked as the contract version."
        variant="secondary"
      />
      <StageConfirm
        asMenuItem={asMenuItems}
        icon={CheckCircle2}
        label="Complete Service"
        title="Complete Service"
        description="Revenue is recognized and WIP moves to COGS under policy."
        variant="secondary"
      />
      <StageConfirm
        asMenuItem={asMenuItems}
        icon={Lock}
        label="Close Cost Review"
        title="Close Cost Review"
        description="Event costing is locked once cost review is complete."
        variant="secondary"
      />
      <StageConfirm
        asMenuItem={asMenuItems}
        icon={XCircle}
        label="Cancel Event (DP Forfeited)"
        title="Cancel Event (DP Forfeited)"
        description="Reservations are released, the deposit is recognized as cancellation revenue, and forfeited WIP costs are expensed separately."
        variant="secondary"
      />
    </>
  )
}

// ---------- Inventory ----------

export function ItemFormSheet({
  trigger,
  initialValues,
}: TriggerProps & { initialValues?: Record<string, string> }) {
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Plus}>Add SKU</FormTrigger>}
      title={initialValues ? "Edit Consumable SKU" : "Add Consumable SKU"}
      description="Complete the consumable master data and opening balance per location."
      initialValues={initialValues}
      columns={2}
      fields={[
        { name: "sku", label: "SKU", placeholder: "BNG001", required: true },
        { name: "name", label: "Item Name", required: true },
        { name: "category", label: "Category", placeholder: "Bunga / Bahan Dasar" },
        { name: "baseUnit", label: "Base Unit", placeholder: "bundle / piece" },
        { name: "packageConversion", label: "Konversi Kemasan", placeholder: "1 box = 12 sticks", span: 2 },
        { name: "minStock", label: "Minimum Stock", type: "number" },
        { name: "averageCost", label: "Average Cost (Rp)", type: "number" },
        {
          name: "locationId",
          label: "Opening Location",
          type: "select",
          options: locationOptions,
          defaultValue: locationOptions[0]?.value,
        },
        { name: "openingStock", label: "Opening Stock", type: "number" },
      ]}
      submitLabel="Save SKU"
    />
  )
}

export function MovementFormSheet({ trigger }: TriggerProps) {
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={ArrowLeftRight}>Record Movement</FormTrigger>}
      title="Record Stock Movement"
      description="Choose a movement type: purchase, event issue, transfer, return, damage, or stock count adjustment."
      columns={2}
      fields={[
        {
          name: "type",
          label: "Movement Type",
          type: "select",
          options: labelOptions([
            "purchase_in",
            "issue_event",
            "transfer",
            "return_event",
            "damaged",
            "opname_adjust",
          ]),
          defaultValue: "issue_event",
        },
        { name: "date", label: "Date", type: "date", required: true },
        {
          name: "skuId",
          label: "SKU",
          type: "select",
          options: skuOptions,
          defaultValue: skuOptions[0]?.value,
        },
        {
          name: "locationId",
          label: "Location",
          type: "select",
          options: locationOptions,
          defaultValue: locationOptions[0]?.value,
        },
        {
          name: "toLocationId",
          label: "Destination Location (transfer)",
          type: "select",
          options: locationOptions,
        },
        { name: "qty", label: "Qty", type: "number", required: true },
        {
          name: "eventCode",
          label: "Related Event",
          type: "select",
          options: eventOptions,
        },
        { name: "reference", label: "Reference", placeholder: "No. dokumen / sumber" },
        { name: "notes", label: "Notes", type: "textarea", span: 2 },
      ]}
      submitLabel="Save Movement"
    />
  )
}

export function OpnameFormSheet({ trigger }: TriggerProps) {
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={ClipboardCheck}>Start Stock Count</FormTrigger>}
      title="Start Stock Count"
      description="Enter the physical count to compare with system records."
      columns={2}
      fields={[
        { name: "date", label: "Count Date", type: "date", required: true },
        {
          name: "locationId",
          label: "Location",
          type: "select",
          options: locationOptions,
          defaultValue: locationOptions[0]?.value,
        },
        {
          name: "skuId",
          label: "SKU",
          type: "select",
          options: skuOptions,
          defaultValue: skuOptions[0]?.value,
        },
        { name: "physicalQty", label: "Qty Fisik", type: "number", required: true },
        { name: "reason", label: "Variance Reason", type: "textarea", placeholder: "If there is a variance", span: 2 },
        { name: "notes", label: "Notes", type: "textarea", span: 2 },
      ]}
      submitLabel="Save Count"
    />
  )
}

export function OpnameApprovalDialog({ trigger }: TriggerProps) {
  return (
    <SchemaFormDialog
      trigger={
        trigger ?? (
          <FormTrigger variant="outline">Setujui Koreksi</FormTrigger>
        )
      }
      title="Approve Stock Adjustment"
      description="Approved adjustments create correction movements and audit trail entries."
      fields={[
        { name: "approver", label: "Approver Name", required: true },
        { name: "reason", label: "Approval Reason", type: "textarea" },
      ]}
      submitLabel="Approve"
    />
  )
}

export function WarehouseMovementSheet({ trigger }: TriggerProps) {
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Package}>Record Item Out</FormTrigger>}
      title="Record Item Out / Return"
      description="Record items going out or coming back with their condition."
      columns={2}
      fields={[
        {
          name: "eventCode",
          label: "Event",
          type: "select",
          options: eventOptions,
          defaultValue: eventOptions[0]?.value,
        },
        { name: "item", label: "Item Name / Code", type: "textarea", required: true, span: 2 },
        { name: "qty", label: "Qty", type: "number", required: true },
        {
          name: "condition",
          label: "Condition",
          type: "select",
          options: labelOptions(["good", "damaged", "lost"]),
          defaultValue: "good",
        },
        { name: "notes", label: "Notes", type: "textarea", span: 2 },
      ]}
      submitLabel="Save"
    />
  )
}

// ---------- Purchasing ----------

export function PurchaseOrderFormSheet({ trigger }: TriggerProps) {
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
          options: vendorOptions,
          defaultValue: vendorOptions[0]?.value,
        },
        {
          name: "type",
          label: "Type",
          type: "select",
          options: labelOptions(["consumable", "asset", "service", "direct_event"]),
          defaultValue: "consumable",
        },
        { name: "eventCode", label: "Related Event", type: "select", options: eventOptions },
        { name: "date", label: "Date", type: "date", required: true },
        { name: "description", label: "Goods / Service Description", type: "textarea", required: true, span: 2 },
        { name: "qty", label: "Qty", type: "number", required: true },
        { name: "unit", label: "Unit", placeholder: "unit / bundle" },
        { name: "unitPrice", label: "Unit Price (Rp)", type: "number" },
        { name: "notes", label: "Notes", type: "textarea", span: 2 },
      ]}
      submitLabel="Save Order"
    />
  )
}

export function ReceiptFormSheet({ trigger }: TriggerProps) {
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
          options: vendorOptions,
          defaultValue: vendorOptions[0]?.value,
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
    />
  )
}

export function RentalFormSheet({ trigger }: TriggerProps) {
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
          options: vendorOptions,
          defaultValue: vendorOptions[0]?.value,
        },
        {
          name: "eventCode",
          label: "Event",
          type: "select",
          options: eventOptions,
          defaultValue: eventOptions[0]?.value,
        },
        { name: "startDate", label: "Pickup Date", type: "date", required: true },
        { name: "endDate", label: "Return Date", type: "date", required: true },
        { name: "item", label: "Item Rental", type: "textarea", required: true, span: 2 },
        { name: "qty", label: "Qty", type: "number", required: true },
        { name: "unitPrice", label: "Unit Price (Rp)", type: "number" },
        { name: "deposit", label: "Deposit (Rp)", type: "number" },
      ]}
      submitLabel="Save Rental"
    />
  )
}

export function RentalReturnSheet({ trigger }: TriggerProps) {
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
    />
  )
}

export function VendorFormDialog({ trigger }: TriggerProps) {
  return (
    <SchemaFormDialog
      trigger={trigger ?? <FormTrigger icon={UserPlus}>Add Vendor</FormTrigger>}
      title="Add Vendor"
      description="Complete vendor master data (florist, rental, supplier, transport, crew)."
      fields={[
        { name: "name", label: "Vendor Name", required: true },
        {
          name: "category",
          label: "Category",
          type: "select",
          options: labelOptions(["florist", "rental", "supplier", "transport", "crew"]),
          defaultValue: "supplier",
        },
        { name: "contactName", label: "Contact Name" },
        { name: "phone", label: "Phone" },
        { name: "address", label: "Address", type: "textarea" },
      ]}
      submitLabel="Save Vendor"
    />
  )
}

// ---------- Finance ----------

export function TransactionFormSheet({ trigger }: TriggerProps) {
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
          options: cashAccountOptions,
          defaultValue: cashAccountOptions[0]?.value,
        },
        {
          name: "toAccountId",
          label: "Destination Account (transfer)",
          type: "select",
          options: cashAccountOptions,
        },
        { name: "amount", label: "Amount (Rp)", type: "number", required: true },
        { name: "transferFee", label: "Transfer Fee (Rp)", type: "number" },
        { name: "counterparty", label: "Counterparty", placeholder: "Customer / vendor name" },
        { name: "eventCode", label: "Related Event", type: "select", options: eventOptions },
        { name: "reference", label: "Reference", placeholder: "Receipt / transfer no." },
        { name: "description", label: "Description", type: "textarea", required: true, span: 2 },
      ]}
      submitLabel="Save Transaction"
    />
  )
}

export function PaymentAllocationSheet({ trigger }: TriggerProps) {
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
          options: [
            { label: "INVWD00101 - WD001", value: "INVWD00101" },
            { label: "DPWD002 - WD002", value: "DPWD002" },
          ],
          defaultValue: "INVWD00101",
        },
        { name: "date", label: "Date", type: "date", required: true },
        { name: "amount", label: "Amount (Rp)", type: "number", required: true },
        {
          name: "accountId",
          label: "Account",
          type: "select",
          options: cashAccountOptions,
          defaultValue: cashAccountOptions[0]?.value,
        },
        { name: "reference", label: "Reference" },
        { name: "notes", label: "Notes", type: "textarea", span: 2 },
      ]}
      submitLabel="Save Allocation"
    />
  )
}

export function VendorBillFormSheet({ trigger }: TriggerProps) {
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
          options: vendorOptions,
          defaultValue: vendorOptions[0]?.value,
        },
        { name: "eventCode", label: "Related Event", type: "select", options: eventOptions },
        { name: "date", label: "Invoice Date", type: "date", required: true },
        { name: "dueDate", label: "Due Date", type: "date", required: true },
        { name: "invoiceNumber", label: "Invoice No.", required: true },
        { name: "amount", label: "Nominal (Rp)", type: "number", required: true },
        { name: "notes", label: "Notes", type: "textarea", span: 2 },
      ]}
      submitLabel="Save Bill"
    />
  )
}

export function BankImportDialog({ trigger }: TriggerProps) {
  return (
    <SchemaFormDialog
      trigger={trigger ?? <FormTrigger icon={Upload}>Import Bank Statement (CSV)</FormTrigger>}
      title="Import Bank Statement (CSV)"
      description="Upload a bank statement file to match system transactions."
      fields={[
        {
          name: "accountId",
          label: "Bank Account",
          type: "select",
          options: cashAccountOptions,
          defaultValue: cashAccountOptions[0]?.value,
        },
        { name: "period", label: "Periods", placeholder: "2026-07" },
        { name: "file", label: "File CSV", type: "file", required: true },
        { name: "notes", label: "Notes", type: "textarea" },
      ]}
      submitLabel="Import"
    />
  )
}

export function BankFeeDialog({ trigger }: TriggerProps) {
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
          options: cashAccountOptions,
          defaultValue: cashAccountOptions[0]?.value,
        },
        { name: "description", label: "Description", type: "textarea", required: true, span: 2 },
        { name: "amount", label: "Amount (Rp)", type: "number", required: true },
      ]}
      submitLabel="Save"
    />
  )
}

export function ManualJournalSheet({ trigger }: TriggerProps) {
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Plus}>Create Manual Journal</FormTrigger>}
      title="Create Manual Journal"
      description="Manual double-entry journal for authorized Finance/Owner users with evidence and review."
      columns={2}
      fields={[
        { name: "date", label: "Date", type: "date", required: true },
        { name: "period", label: "Periods", placeholder: "2026-07", required: true },
        { name: "description", label: "Description", type: "textarea", required: true, span: 2 },
        {
          name: "debitAccountId",
          label: "Debit Account",
          type: "select",
          options: ledgerAccountOptions,
          defaultValue: ledgerAccountOptions[0]?.value,
        },
        {
          name: "creditAccountId",
          label: "Credit Account",
          type: "select",
          options: ledgerAccountOptions,
          defaultValue: ledgerAccountOptions[0]?.value,
        },
        { name: "amount", label: "Amount (Rp)", type: "number", required: true },
        { name: "eventCode", label: "Related Event", type: "select", options: eventOptions },
      ]}
      submitLabel="Post Journal"
    />
  )
}

export function ReversalDialog({ trigger }: TriggerProps) {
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
    />
  )
}

export function ClosePeriodDialog({ trigger }: TriggerProps) {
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
          options: accountingPeriods.map((period) => ({
            label: period.period,
            value: period.period,
          })),
          defaultValue: accountingPeriods[0]?.period,
        },
        { name: "reason", label: "Notes / Reason", type: "textarea" },
      ]}
      submitLabel="Lock Period"
    />
  )
}

// ---------- Assets ----------

const assetFields: FormFieldDef[] = [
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
  { name: "residualValue", label: "Residual Value (Rp)", type: "number" },
  { name: "usefulLifeMonths", label: "Useful Life (months)", type: "number" },
  {
    name: "locationId",
    label: "Location",
    type: "select",
    options: locationOptions,
    defaultValue: locationOptions[0]?.value,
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

export function AssetFormSheet({
  trigger,
  initialValues,
}: TriggerProps & { initialValues?: Record<string, string> }) {
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Plus}>Add Asset</FormTrigger>}
      title={initialValues ? "Edit Asset" : "Add Asset"}
      description="Complete hybrid asset master data (serial unit or group/lot)."
      fields={assetFields}
      initialValues={initialValues}
      columns={2}
      submitLabel="Save Asset"
    />
  )
}

export function ReservationFormSheet({ trigger }: TriggerProps) {
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={CalendarPlus}>Create Reservation</FormTrigger>}
      title="Create Asset Reservation"
      description="A reservation checks the setup and teardown window for schedule conflicts."
      columns={2}
      fields={[
        {
          name: "assetId",
          label: "Assets",
          type: "select",
          options: assetOptions,
          defaultValue: assetOptions[0]?.value,
        },
        {
          name: "eventCode",
          label: "Event",
          type: "select",
          options: eventOptions,
          defaultValue: eventOptions[0]?.value,
        },
        { name: "startDate", label: "Start Date", type: "date", required: true },
        { name: "endDate", label: "End Date", type: "date", required: true },
        { name: "qty", label: "Qty", type: "number", required: true },
        { name: "notes", label: "Notes", type: "textarea", span: 2 },
      ]}
      submitLabel="Save Reservation"
    />
  )
}

export function AssetMovementSheet({ trigger }: TriggerProps) {
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Plus}>Record Usage</FormTrigger>}
      title="Out → Return → Asset Inspection"
      description="Record assets issued to an event, their return date, and inspection condition."
      columns={2}
      fields={[
        {
          name: "assetId",
          label: "Assets",
          type: "select",
          options: assetOptions,
          defaultValue: assetOptions[0]?.value,
        },
        {
          name: "eventCode",
          label: "Event",
          type: "select",
          options: eventOptions,
          defaultValue: eventOptions[0]?.value,
        },
        { name: "outDate", label: "Out Date", type: "date", required: true },
        { name: "returnDate", label: "Return Date", type: "date" },
        { name: "qty", label: "Qty", type: "number", required: true },
        {
          name: "conditionOnReturn",
          label: "Return Condition",
          type: "select",
          options: labelOptions(["good", "damaged", "lost"]),
          defaultValue: "good",
        },
        { name: "notes", label: "Notes", type: "textarea", span: 2 },
      ]}
      submitLabel="Save"
    />
  )
}

export function MaintenanceFormSheet({
  trigger,
  defaultLabel = "Schedule Maintenance",
}: TriggerProps & { defaultLabel?: string }) {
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
          options: assetOptions,
          defaultValue: assetOptions[0]?.value,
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
        { name: "eventCode", label: "Related Event", type: "select", options: eventOptions },
        {
          name: "status",
          label: "Status",
          type: "select",
          options: labelOptions(["planned", "done"]),
          defaultValue: "planned",
        },
      ]}
      submitLabel="Save Maintenance"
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
        { name: "period", label: "Periods", defaultValue: "2026-07", required: true },
        { name: "notes", label: "Notes", type: "textarea" },
      ]}
      submitLabel="Run"
    />
  )
}

export function RecoveryTargetSheet({ trigger }: TriggerProps) {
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
          options: assetOptions,
          defaultValue: assetOptions[0]?.value,
        },
        { name: "targetAmount", label: "Target Amount (Rp)", type: "number", required: true },
        { name: "targetUses", label: "Target Usage Count", type: "number", required: true },
        { name: "tariffPerUse", label: "Tarif Internal / Pakai (Rp)", type: "number" },
        { name: "notes", label: "Notes", type: "textarea", span: 2 },
      ]}
      submitLabel="Save Target"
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
    />
  )
}

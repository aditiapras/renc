export type UserRole =
  | "owner"
  | "event_admin"
  | "warehouse"
  | "finance"
  | "auditor"

export type OperationalStatus =
  | "Inquiry"
  | "Confirmed"
  | "Preparation"
  | "In Progress"
  | "Completed"
  | "Cancelled"

export type CostReviewStatus = "Draft" | "Needs Review" | "Closed"

export type PaymentStatus =
  | "Unpaid"
  | "Partial"
  | "Paid"
  | "Overpaid"
  | "Overdue"

export type PostingStatus = "Draft" | "Approved" | "Posted" | "Reversed"

export interface User {
  id: string
  name: string
  email: string
  role: UserRole
  active: boolean
}

export interface Customer {
  id: string
  name: string
  phone: string
  email: string
  address: string
  avatarUrl?: string
}

export type VendorCategory =
  | "florist"
  | "tenda"
  | "stage"
  | "lighting"
  | "karpet"
  | "kain"
  | "catering"
  | "dekorasi"
  | "rental"
  | "supplier"
  | "transport"
  | "crew"

export interface Vendor {
  id: string
  code: string
  name: string
  category: VendorCategory
  contactName: string
  phone: string
  address: string
  openingPayable: number
}

export interface Location {
  id: string
  code: string
  name: string
  type: "warehouse" | "event"
}

export interface Unit {
  id: string
  code: string
  name: string
  baseUnitId?: string
  conversionFactor?: number
}

export type CostCategoryGroup =
  | "consumable"
  | "labor"
  | "service"
  | "rental"
  | "transport"
  | "overhead"
  | "asset"

export interface CostCategory {
  id: string
  code: string
  name: string
  group: CostCategoryGroup
}

export interface CashAccount {
  id: string
  code: string
  name: string
  type: "bank" | "cash"
  openingBalance: number
  openingDate?: string
  openingPeriod?: string
}

export type LedgerAccountType =
  | "asset"
  | "liability"
  | "equity"
  | "revenue"
  | "expense"

export interface LedgerAccount {
  id: string
  code: string
  name: string
  type: LedgerAccountType
  normalBalance: "debit" | "credit"
}

export type DividendFrequency = "monthly" | "quarterly" | "yearly"

export interface DividendOwner {
  name: string
  pct: number
}

export type OpexMode = "auto" | "manual"

export interface DividendPolicy {
  enabled: boolean
  frequency: DividendFrequency
  coverageMonths: number
  billDueDays: number
  minCashReserve: number
  monthlyOpexEstimate: number
  /** Sumber opex rutin; absen = auto (kebijakan lama). */
  opexMode?: OpexMode
  owners: DividendOwner[]
}

export type DividendDecisionStatus = "distributed" | "skipped" | "reversed"

export interface DividendShareLine {
  ownerName: string
  pct: number
  amount: number
}

export interface DividendDecision {
  id: string
  period: string
  periodStart: string
  periodEnd: string
  status: DividendDecisionStatus
  date: string
  totalAmount: number
  shares: DividendShareLine[]
  accountId?: string
  notes?: string
  force: boolean
  cashTransactionIds: string[]
  reversalTransactionIds?: string[]
  reversalDate?: string
  reversalNotes?: string
}

export interface PolicySettings {
  currency: "IDR"
  timezone: string
  capitalizationThreshold: number
  dpPolicy: "forfeited"
  depreciationTreatment: "period_expense"
  revenueRecognition: "on_service_completion"
  inventoryValuation: "moving_average"
  /** Kebijakan dividen (plan dividen v4 §3.1). */
  dividendPolicy?: DividendPolicy
}

export interface PaymentTerm {
  id: string
  label: string
  amount: number
  dueDate: string
  status: "Unpaid" | "Partial" | "Paid"
}

export interface ContractVersion {
  id: string
  version: number
  number?: string
  date: string
  originalValue: number
  discount: number
  netValue: number
  notes: string
}

export interface BudgetLine {
  id: string
  categoryId: string
  description: string
  baselineAmount: number
  revisedAmount: number
  actualAmount: number
  /** Turunan server (Convex): total aktual baris = actualAmount + directCosts + consumables + rentals. */
  actualTotal?: number
}

export interface EventRequirement {
  id: string
  type: "asset" | "consumable" | "rental" | "service"
  itemId?: string
  budgetLineId?: string
  category?: string
  name: string
  plannedQty: number
  actualQty: number
  unit: string
  unitCost?: number
}

export interface ItemCategory {
  id: string
  code: string
  name: string
}

export interface EventConsumable {
  id: string
  date: string
  budgetLineId: string
  category: string
  name: string
  qty: number
  unit: string
  amount: number
  notes?: string
  vendorId?: string
}

export interface EventDirectCost {
  id: string
  date: string
  budgetLineId: string
  description: string
  amount: number
  notes?: string
  vendorId?: string
}

export interface EventActivity {
  id: string
  date: string
  title: string
  description: string
  actor: string
}

export interface EventRecord {
  id: string
  code: string
  customerId: string
  customerName: string
  venue: string
  type: "Wedding" | "Engagement" | "Pengajian" | "Lainnya"
  eventDate: string
  setupDate: string
  teardownDate: string
  operationalStatus: OperationalStatus
  statusBeforeStage?: OperationalStatus
  costReviewStatus: CostReviewStatus
  paymentStatus: PaymentStatus
  postingStatus: PostingStatus
  contractValue: number
  budgetBaseline: number
  // Target budget yang diinput user; budgetBaseline diturunkan = total baseline lines.
  budgetTarget?: number
  actualHpp: number
  recognizedRevenue: number
  recognizedDate?: string
  /** Termin pada kontrak saat revenue diakui; status termin mengikuti ini, bukan termin hasil revisi setelah selesai (BETA-044). */
  recognizedTerms?: PaymentTerm[]
  /** Snapshot pengakuan sebelum cancel; dipulihkan Undo Cancel (BETA-049). */
  recognitionBeforeCancel?: {
    recognizedRevenue: number
    recognizedDate?: string
    actualHpp: number
    dpReceived: number
    recognizedTerms?: PaymentTerm[]
  }
  cancelledDate?: string
  cancellationRevenue?: number
  dpReceived: number
  totalPaid: number
  contractVersions: ContractVersion[]
  paymentTerms: PaymentTerm[]
  budgetLines: BudgetLine[]
  requirements?: EventRequirement[]
  consumables?: EventConsumable[]
  directCosts?: EventDirectCost[]
  activities: EventActivity[]
  notes?: string
}

export interface ConsumableItem {
  id: string
  sku: string
  name: string
  category: string
  baseUnit: string
  packageConversion?: string
  minStockScaled: number
  averageCost: number
  locations: Array<{ locationId: string; qtyScaled: number }>
}

export type InventoryMovementType =
  | "opening"
  | "purchase_in"
  | "issue_event"
  | "return_event"
  | "transfer_out"
  | "transfer_in"
  | "opname_adjust"
  | "damaged"

export interface InventoryMovement {
  id: string
  date: string
  skuId: string
  sku: string
  locationId: string
  type: InventoryMovementType
  qtyScaled: number
  unitCost: number
  value: number
  eventId?: string
  reference: string
  actor: string
}

export interface StockOpname {
  id: string
  date: string
  locationId: string
  status: "Draft" | "Approved"
  lines: Array<{
    skuId: string
    sku: string
    systemQtyScaled: number
    physicalQtyScaled: number
    differenceScaled: number
    reason?: string
  }>
}

export type AssetClass = "fixed_asset" | "operational"
export type AssetTracking = "unit" | "lot"
export type AssetCondition =
  | "available"
  | "in_use"
  | "maintenance"
  | "damaged"
  | "lost"

export interface AssetSerialUnit {
  serial: string
  condition: AssetCondition
  locationId: string
}

export interface AssetRecord {
  id: string
  code: string
  name: string
  class: AssetClass
  tracking: AssetTracking
  category: string
  acquisitionDate: string
  acquisitionCost: number
  residualValue: number
  usefulLifeMonths: number
  accumulatedDepreciation: number
  bookValue: number
  locationId: string
  condition: AssetCondition
  quantity: number
  unit: string
  monthlyDepreciation: number
  lot?: string
  serialUnits?: AssetSerialUnit[]
  durasiPakai?: number
  unitPrice?: number
}

export interface AssetReservation {
  id: string
  assetId: string
  eventId: string
  startDate: string
  endDate: string
  qty: number
  status: "reserved" | "out" | "returned" | "conflict"
  conflict?: boolean
  notes?: string
}

export interface AssetUsage {
  id: string
  assetId: string
  eventId: string
  startDate?: string
  endDate?: string
  status?: "reserved" | "out" | "returned" | "conflict"
  /** Status sebelum baris otomatis dilepas saat event Complete/Cancelled; dipakai untuk restore saat undo. */
  statusBeforeRelease?: "reserved" | "out" | "conflict"
  outDate?: string
  returnDate?: string
  qty: number
  conditionOnReturn?: "good" | "damaged" | "lost"
  notes?: string
  allocatedCost?: number
}

export interface MaintenanceJob {
  id: string
  assetId: string
  date: string
  type: "routine" | "repair"
  description: string
  cost: number
  eventId?: string
  status: "planned" | "done"
}

export interface DepreciationEntry {
  id: string
  assetId: string
  period: string
  amount: number
  accumulatedAfter: number
  bookValueAfter: number
  notes?: string
}

export interface RecoveryTarget {
  assetId: string
  targetAmount: number
  targetUses: number
  tariffPerUse: number
  actualUses: number
  accumulatedRecovery: number
  remaining: number
  progressPercent: number
  status: "in_progress" | "achieved"
}

export interface PurchaseLine {
  id: string
  description: string
  skuId?: string
  qty: number
  unit: string
  unitPrice: number
  total: number
}

export interface PurchaseOrder {
  id: string
  number: string
  date: string
  vendorId: string
  type: "consumable" | "asset" | "service" | "direct_event"
  eventId?: string
  status: "draft" | "ordered" | "partial" | "received" | "billed" | "paid"
  lines: PurchaseLine[]
  total: number
}

export interface ReceiptLine {
  id: string
  description: string
  skuId?: string
  qty: number
  unit: string
  unitPrice: number
  total: number
}

export interface Receipt {
  id: string
  number: string
  date: string
  purchaseOrderId?: string
  vendorId: string
  eventId?: string
  lines: ReceiptLine[]
  total: number
  status: "received" | "accrued" | "billed"
  invoiceNumber?: string
  /** Tanggal invoice vendor diterima; akrual 2300 dialihkan ke utang 2200 tanggal ini (BETA-046). */
  billedDate?: string
}

export interface RentalItemLine {
  id: string
  description: string
  qty: number
  unit: string
  unitPrice: number
  total: number
}

export interface RentalOrder {
  id: string
  number: string
  vendorId: string
  eventId: string
  startDate: string
  endDate: string
  status: "reserved" | "active" | "returned" | "completed"
  lines: RentalItemLine[]
  total: number
  deposit: number
  depositStatus: "held" | "returned" | "deducted" | "applied"
  returnCondition?: "good" | "damaged"
  returnNotes?: string
  returnDate?: string
  depositDeduction?: number
  budgetLineId?: string
  /** Snapshot status sebelum event dibatalkan — dipakai Undo Cancel (BETA-034). */
  beforeCancel?: {
    status: RentalOrder["status"]
    depositStatus: RentalOrder["depositStatus"]
    returnDate?: string
    returnNotes?: string
    depositDeduction?: number
    returnCondition?: "good" | "damaged"
  }
}

export type CashTransactionType =
  | "receipt"
  | "payment"
  | "transfer"
  | "capital"
  | "dividend"
  | "dividend_reversal"

export type CashFlowCategory = "operating" | "investing" | "financing" | "transfer"

export interface CashTransaction {
  id: string
  date: string
  type: CashTransactionType
  accountId: string
  toAccountId?: string
  amount: number
  description: string
  counterparty?: string
  eventId?: string
  vendorId?: string
  customerId?: string
  reference?: string
  billId?: string
  /** Purchase aset tetap (BETA-054): jurnal Dr 1500 / Cr 1100, bukan overhead. */
  assetId?: string
  status: "posted" | "draft" | "needs_review" | "reversed"
  cashFlowCategory: CashFlowCategory
}

export interface CustomerInvoice {
  id: string
  number: string
  eventId: string
  customerId: string
  date: string
  dueDate: string
  /** Jatuh tempo termin terakhir apa adanya; bisa < date bila invoice dibuat setelah termin jatuh tempo (BETA-028). */
  termDueDate?: string
  amount: number
  paidAmount: number
  status: "unpaid" | "partial" | "paid" | "overdue"
}

export interface CustomerDeposit {
  id: string
  eventId: string
  customerId: string
  date: string
  amount: number
  appliedAmount: number
  status: "open" | "applied" | "forfeited"
  accountId: string
  auto?: boolean
}

export interface VendorBill {
  id: string
  number: string
  vendorId: string
  eventId?: string
  date: string
  dueDate: string
  amount: number
  paidAmount: number
  status: "unpaid" | "partial" | "paid" | "overdue"
  rentalOrderId?: string
  directCostId?: string
  consumableId?: string
  /** Tagihan yang diturunkan dari receipt billed; biayanya sudah diakui lewat jurnal receipt (BETA-046). */
  receiptId?: string
  auto?: boolean
}

export interface VendorDeposit {
  id: string
  vendorId: string
  rentalOrderId?: string
  date: string
  amount: number
  status: "held" | "returned" | "deducted" | "applied"
  auto?: boolean
}

export interface BankStatementLine {
  id: string
  accountId: string
  date: string
  description: string
  reference: string
  amount: number
  type: "credit" | "debit"
  matchedTransactionIds: string[]
  status: "matched" | "unmatched" | "partial"
}

export interface JournalLine {
  accountId: string
  accountCode: string
  accountName: string
  debit: number
  credit: number
  description?: string
}

export interface JournalEntry {
  id: string
  number: string
  date: string
  period: string
  description: string
  sourceType:
    | "opening"
    | "receipt"
    | "payment"
    | "inventory"
    | "service"
    | "depreciation"
    | "reversal"
    | "manual"
  sourceId?: string
  eventId?: string
  status: PostingStatus
  reversedBy?: string
  lines: JournalLine[]
}

export interface AccountingPeriod {
  period: string
  status: "Open" | "Closed"
  closedAt?: string
  checklist: Array<{ label: string; done: boolean; key?: string }>
}

/** BETA-060: status checklist tutup buku — auto dari data atau konfirmasi manual. */
export interface PeriodChecklistItem {
  key?: string
  label: string
  done: boolean
  /** true = status dihitung server dari data, tidak bisa dicentang manual. */
  auto: boolean
  /** true = wajib selesai sebelum periode boleh ditutup. */
  blocking: boolean
  detail?: string
}

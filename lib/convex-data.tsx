"use client"

import * as React from "react"
import { usePaginatedQuery, useQuery } from "convex/react"

import { api } from "@/convex/_generated/api"
import type {
  AssetRecord,
  AssetUsage,
  AccountingPeriod,
  BankStatementLine,
  CashAccount,
  CashTransaction,
  CostCategory,
  Customer,
  CustomerDeposit,
  CustomerInvoice,
  DepreciationEntry,
  EventRecord,
  ItemCategory,
  JournalEntry,
  LedgerAccount,
  Location,
  MaintenanceJob,
  PeriodChecklistItem,
  PolicySettings,
  PurchaseOrder,
  Receipt,
  RecoveryTarget,
  RentalOrder,
  Unit,
  User,
  Vendor,
  VendorBill,
  VendorDeposit,
} from "@/lib/dummy-data/types"
import { policy as defaultPolicy } from "@/lib/dummy-data/master"
import type { Db } from "@/lib/store"

/**
 * Lapisan data FE → Convex (Tahap 5).
 *
 * Semua halaman yang sudah dipindah memakai hook di file ini, bukan
 * useCollection/updateCollection localStorage. Bentuk data yang dikembalikan
 * tetap sama dengan tipe aplikasi (ID bisnis `id`, field nested, field
 * turunan hasil derive.sync server). Field internal Convex `_id` dan
 * `_creationTime` dibuang agar tidak bocor ke UI.
 *
 * Data pendukung yang dipaginasi di backend (kas, jurnal, tagihan, dll.)
 * dimuat penuh lewat useAllPages: halaman laporan/keuangan memang butuh
 * seluruh koleksi untuk dihitung di klien (parity laporan lama).
 */

const PAGE_SIZE = 100

function stripMeta<T>(row: T): T {
  if (!row || typeof row !== "object") return row
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(row as Record<string, unknown>)) {
    if (key === "_id" || key === "_creationTime") continue
    out[key] = value
  }
  return out as T
}

function stripList<T>(rows: T[] | undefined): T[] {
  return (rows ?? []).map((row) => stripMeta(row))
}

/** Muat semua halaman query berpaginasi (dipakai koleksi yang butuh data penuh). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function useAllPagesInternal(query: any, args: Record<string, unknown> = {}): { rows: any[]; loading: boolean } {
  const { results, status, loadMore } = usePaginatedQuery(query, args, {
    initialNumItems: PAGE_SIZE,
  })
  React.useEffect(() => {
    if (status === "CanLoadMore") loadMore(PAGE_SIZE)
  }, [status, loadMore])
  return { rows: results as any[], loading: status === "LoadingFirstPage" }
}

// ---------- Master data ----------

type RowsState<T> = { rows: T[]; loading: boolean }

function queryState<T>(query: any): RowsState<T> {
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const raw = useQuery(query, {}) as unknown as T[] | undefined
  return { rows: stripList(raw), loading: raw === undefined }
}

function allPagesState<T>(query: any): RowsState<T> {
  const { rows, loading } = useAllPagesInternal(query)
  return { rows: stripList(rows) as T[], loading }
}

export function useCustomersState(): RowsState<Customer> {
  return queryState<Customer>(api.customers.list)
}

export function useCustomers(): Customer[] {
  return useCustomersState().rows
}

export function useVendorsState(): RowsState<Vendor> {
  return queryState<Vendor>(api.vendors.list)
}

export function useVendors(): Vendor[] {
  return useVendorsState().rows
}

export function useLocationsState(): RowsState<Location> {
  return queryState<Location>(api.locations.list)
}

export function useLocations(): Location[] {
  return useLocationsState().rows
}

export function useUnitsState(): RowsState<Unit> {
  return queryState<Unit>(api.units.list)
}

export function useUnits(): Unit[] {
  return useUnitsState().rows
}

export function useCostCategoriesState(): RowsState<CostCategory> {
  return queryState<CostCategory>(api.costCategories.list)
}

export function useCostCategories(): CostCategory[] {
  return useCostCategoriesState().rows
}

export function useItemCategoriesState(): RowsState<ItemCategory> {
  return queryState<ItemCategory>(api.itemCategories.list)
}

export function useItemCategories(): ItemCategory[] {
  return useItemCategoriesState().rows
}

export function useCashAccountsState(): RowsState<CashAccount> {
  return queryState<CashAccount>(api.cashAccounts.list)
}

export function useCashAccounts(): CashAccount[] {
  return useCashAccountsState().rows
}

export function useLedgerAccountsState(): RowsState<LedgerAccount> {
  return queryState<LedgerAccount>(api.ledgerAccounts.list)
}

export function useLedgerAccounts(): LedgerAccount[] {
  return useLedgerAccountsState().rows
}

export function usePolicyState(): { policy: PolicySettings; loading: boolean } {
  const doc = useQuery(api.settings.get, {})
  if (!doc) {
    return { policy: defaultPolicy as PolicySettings, loading: doc === undefined }
  }
  const { _id, _creationTime, ...rest } = doc
  void _id
  void _creationTime
  return { policy: rest as unknown as PolicySettings, loading: false }
}

export function usePolicy(): PolicySettings {
  return usePolicyState().policy
}

/** Users belum ada di Convex — tabel & peran menyusul bersama integrasi auth. */
export function useUsers(): User[] {
  return []
}

// ---------- Event & aset ----------

export function useEventsState(): RowsState<EventRecord> {
  return queryState<EventRecord>(api.events.list)
}

export function useEvents(): EventRecord[] {
  return useEventsState().rows
}

export function useAssetsState(): RowsState<AssetRecord> {
  return queryState<AssetRecord>(api.assets.list)
}

export function useAssets(): AssetRecord[] {
  return useAssetsState().rows
}

export function useAssetUsagesState(): RowsState<AssetUsage> {
  return allPagesState<AssetUsage>(api.assetUsages.list)
}

export function useAssetUsages(): AssetUsage[] {
  return useAssetUsagesState().rows
}

export function useMaintenanceJobsState(): RowsState<MaintenanceJob> {
  return queryState<MaintenanceJob>(api.maintenanceJobs.list)
}

export function useMaintenanceJobs(): MaintenanceJob[] {
  return useMaintenanceJobsState().rows
}

export function useDepreciationEntriesState(): RowsState<DepreciationEntry> {
  return allPagesState<DepreciationEntry>(api.depreciation.list)
}

export function useDepreciationEntries(): DepreciationEntry[] {
  return useDepreciationEntriesState().rows
}

export function useRecoveryTargetsState(): RowsState<RecoveryTarget> {
  return queryState<RecoveryTarget>(api.recoveryTargets.list)
}

export function useRecoveryTargets(): RecoveryTarget[] {
  return useRecoveryTargetsState().rows
}

// ---------- Pembelian & rental ----------

export function usePurchaseOrdersState(): RowsState<PurchaseOrder> {
  return queryState<PurchaseOrder>(api.purchaseOrders.list)
}

export function usePurchaseOrders(): PurchaseOrder[] {
  return usePurchaseOrdersState().rows
}

export function useReceiptsState(): RowsState<Receipt> {
  return queryState<Receipt>(api.receipts.list)
}

export function useReceipts(): Receipt[] {
  return useReceiptsState().rows
}

export function useRentalOrdersState(): RowsState<RentalOrder> {
  return queryState<RentalOrder>(api.rentalOrders.list)
}

export function useRentalOrders(): RentalOrder[] {
  return useRentalOrdersState().rows
}

// ---------- Keuangan & akuntansi ----------

export function useCashTransactionsState(): RowsState<CashTransaction> {
  return allPagesState<CashTransaction>(api.cashTransactions.list)
}

export function useCashTransactions(): CashTransaction[] {
  return useCashTransactionsState().rows
}

export function useCustomerInvoicesState(): RowsState<CustomerInvoice> {
  return allPagesState<CustomerInvoice>(api.customerInvoices.list)
}

export function useCustomerInvoices(): CustomerInvoice[] {
  return useCustomerInvoicesState().rows
}

export function useCustomerDepositsState(): RowsState<CustomerDeposit> {
  return allPagesState<CustomerDeposit>(api.customerDeposits.list)
}

export function useCustomerDeposits(): CustomerDeposit[] {
  return useCustomerDepositsState().rows
}

export function useVendorBillsState(): RowsState<VendorBill> {
  return allPagesState<VendorBill>(api.vendorBills.list)
}

export function useVendorBills(): VendorBill[] {
  return useVendorBillsState().rows
}

export function useVendorDepositsState(): RowsState<VendorDeposit> {
  return allPagesState<VendorDeposit>(api.vendorDeposits.list)
}

export function useVendorDeposits(): VendorDeposit[] {
  return useVendorDepositsState().rows
}

export function useBankStatementLinesState(): RowsState<BankStatementLine> {
  return allPagesState<BankStatementLine>(api.bankStatementLines.list)
}

export function useBankStatementLines(): BankStatementLine[] {
  return useBankStatementLinesState().rows
}

export function useJournalEntriesState(): RowsState<JournalEntry> {
  return allPagesState<JournalEntry>(api.journalEntries.list)
}

export function useJournalEntries(): JournalEntry[] {
  return useJournalEntriesState().rows
}

export function useAccountingPeriodsState(): RowsState<AccountingPeriod> {
  return queryState<AccountingPeriod>(api.accountingPeriods.list)
}

export function useAccountingPeriods(): AccountingPeriod[] {
  return useAccountingPeriodsState().rows
}

/** BETA-060: status nyata checklist tutup buku satu periode (auto + manual). */
export function usePeriodChecklist(period: string): {
  items: PeriodChecklistItem[] | undefined
  loading: boolean
} {
  const items = useQuery(api.accountingPeriods.checklistStatus, { period }) as
    | PeriodChecklistItem[]
    | undefined
  return { items, loading: items === undefined }
}

// ---------- Db lengkap (pengganti useDb localStorage) ----------

const EMPTY_DB: Db = {
  users: [],
  policy: defaultPolicy as PolicySettings,
  customers: [],
  vendors: [],
  locations: [],
  units: [],
  costCategories: [],
  itemCategories: [],
  cashAccounts: [],
  ledgerAccounts: [],
  events: [],
  assets: [],
  assetUsages: [],
  maintenanceJobs: [],
  depreciationEntries: [],
  recoveryTargets: [],
  purchaseOrders: [],
  receipts: [],
  rentalOrders: [],
  cashTransactions: [],
  customerInvoices: [],
  customerDeposits: [],
  vendorBills: [],
  vendorDeposits: [],
  bankStatementLines: [],
  journalEntries: [],
  accountingPeriods: [],
}

const DbContext = React.createContext<Db>(EMPTY_DB)
const DbLoadingContext = React.createContext<boolean>(true)

/**
 * Berlangganan seluruh koleksi sekali di root dashboard lalu dibagikan lewat
 * context. Komponen yang hanya butuh 1-2 koleksi tetap memakai hook spesifik
 * di atas (di-dedupe oleh Convex untuk query yang sama).
 *
 * BETA-056: DbLoadingContext bernilai true selama masih ada koleksi yang belum
 * selesai dimuat, supaya laporan tidak sempat menampilkan angka nol seolah final.
 */
export function ConvexDataProvider({ children }: { children: React.ReactNode }) {
  const customers = useCustomersState()
  const vendors = useVendorsState()
  const locations = useLocationsState()
  const units = useUnitsState()
  const costCategories = useCostCategoriesState()
  const itemCategories = useItemCategoriesState()
  const cashAccounts = useCashAccountsState()
  const ledgerAccounts = useLedgerAccountsState()
  const policy = usePolicyState()
  const events = useEventsState()
  const assets = useAssetsState()
  const assetUsages = useAssetUsagesState()
  const maintenanceJobs = useMaintenanceJobsState()
  const depreciationEntries = useDepreciationEntriesState()
  const recoveryTargets = useRecoveryTargetsState()
  const purchaseOrders = usePurchaseOrdersState()
  const receipts = useReceiptsState()
  const rentalOrders = useRentalOrdersState()
  const cashTransactions = useCashTransactionsState()
  const customerInvoices = useCustomerInvoicesState()
  const customerDeposits = useCustomerDepositsState()
  const vendorBills = useVendorBillsState()
  const vendorDeposits = useVendorDepositsState()
  const bankStatementLines = useBankStatementLinesState()
  const journalEntries = useJournalEntriesState()
  const accountingPeriods = useAccountingPeriodsState()

  const loading =
    customers.loading ||
    vendors.loading ||
    locations.loading ||
    units.loading ||
    costCategories.loading ||
    itemCategories.loading ||
    cashAccounts.loading ||
    ledgerAccounts.loading ||
    policy.loading ||
    events.loading ||
    assets.loading ||
    assetUsages.loading ||
    maintenanceJobs.loading ||
    depreciationEntries.loading ||
    recoveryTargets.loading ||
    purchaseOrders.loading ||
    receipts.loading ||
    rentalOrders.loading ||
    cashTransactions.loading ||
    customerInvoices.loading ||
    customerDeposits.loading ||
    vendorBills.loading ||
    vendorDeposits.loading ||
    bankStatementLines.loading ||
    journalEntries.loading ||
    accountingPeriods.loading

  const value = React.useMemo<Db>(
    () => ({
      users: [],
      policy: policy.policy,
      customers: customers.rows,
      vendors: vendors.rows,
      locations: locations.rows,
      units: units.rows,
      costCategories: costCategories.rows,
      itemCategories: itemCategories.rows,
      cashAccounts: cashAccounts.rows,
      ledgerAccounts: ledgerAccounts.rows,
      events: events.rows,
      assets: assets.rows,
      assetUsages: assetUsages.rows,
      maintenanceJobs: maintenanceJobs.rows,
      depreciationEntries: depreciationEntries.rows,
      recoveryTargets: recoveryTargets.rows,
      purchaseOrders: purchaseOrders.rows,
      receipts: receipts.rows,
      rentalOrders: rentalOrders.rows,
      cashTransactions: cashTransactions.rows,
      customerInvoices: customerInvoices.rows,
      customerDeposits: customerDeposits.rows,
      vendorBills: vendorBills.rows,
      vendorDeposits: vendorDeposits.rows,
      bankStatementLines: bankStatementLines.rows,
      journalEntries: journalEntries.rows,
      accountingPeriods: accountingPeriods.rows,
    }),
    [
      policy.policy,
      customers.rows,
      vendors.rows,
      locations.rows,
      units.rows,
      costCategories.rows,
      itemCategories.rows,
      cashAccounts.rows,
      ledgerAccounts.rows,
      events.rows,
      assets.rows,
      assetUsages.rows,
      maintenanceJobs.rows,
      depreciationEntries.rows,
      recoveryTargets.rows,
      purchaseOrders.rows,
      receipts.rows,
      rentalOrders.rows,
      cashTransactions.rows,
      customerInvoices.rows,
      customerDeposits.rows,
      vendorBills.rows,
      vendorDeposits.rows,
      bankStatementLines.rows,
      journalEntries.rows,
      accountingPeriods.rows,
    ]
  )

  return (
    <DbContext.Provider value={value}>
      <DbLoadingContext.Provider value={loading}>
        {children}
      </DbLoadingContext.Provider>
    </DbContext.Provider>
  )
}

/** True selama koleksi Convex di dashboard belum selesai dimuat pertama kali. */
export function useDbLoading(): boolean {
  return React.useContext(DbLoadingContext)
}

/** Snapshot Db reaktif dari Convex (pengganti useDb localStorage). */
export function useDb(): Db {
  return React.useContext(DbContext)
}

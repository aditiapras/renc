import * as React from "react"

import type {
  AccountingPeriod,
  AssetRecord,
  AssetUsage,
  BankStatementLine,
  CashAccount,
  CashTransaction,
  CostCategory,
  ItemCategory,
  Customer,
  CustomerDeposit,
  CustomerInvoice,
  DepreciationEntry,
  EventRecord,
  JournalEntry,
  LedgerAccount,
  Location,
  MaintenanceJob,
  PurchaseOrder,
  PolicySettings,
  Receipt,
  RecoveryTarget,
  RentalOrder,
  Unit,
  User,
  Vendor,
  VendorBill,
  VendorDeposit,
} from "@/lib/dummy-data/types"
import { cashAccounts as defaultCashAccounts, policy } from "@/lib/dummy-data/master"
import { defaultCostCategories, defaultLedgerAccounts } from "@/lib/coa"
import { defaultItemCategories, defaultLocations, defaultUnits } from "@/lib/defaults"
import { prepareDb } from "@/lib/derive"

const seed = {
  users: [] as User[],
  policy: policy as PolicySettings,
  customers: [] as Customer[],
  vendors: [] as Vendor[],
  locations: defaultLocations as Location[],
  units: defaultUnits as Unit[],
  costCategories: defaultCostCategories as CostCategory[],
  itemCategories: defaultItemCategories as ItemCategory[],
  cashAccounts: defaultCashAccounts as CashAccount[],
  ledgerAccounts: defaultLedgerAccounts as LedgerAccount[],
  events: [] as EventRecord[],
  assets: [] as AssetRecord[],
  assetUsages: [] as AssetUsage[],
  maintenanceJobs: [] as MaintenanceJob[],
  depreciationEntries: [] as DepreciationEntry[],
  recoveryTargets: [] as RecoveryTarget[],
  purchaseOrders: [] as PurchaseOrder[],
  receipts: [] as Receipt[],
  rentalOrders: [] as RentalOrder[],
  cashTransactions: [] as CashTransaction[],
  customerInvoices: [] as CustomerInvoice[],
  customerDeposits: [] as CustomerDeposit[],
  vendorBills: [] as VendorBill[],
  vendorDeposits: [] as VendorDeposit[],
  bankStatementLines: [] as BankStatementLine[],
  journalEntries: [] as JournalEntry[],
  accountingPeriods: [] as AccountingPeriod[],
}

export type Db = typeof seed
export type CollectionKey = keyof Db

const STORAGE_KEY = "renc:db:v1"

let cache: Db | null = null
const listeners = new Set<() => void>()

function restore(stored: Partial<Db>): Db {
  const merged: Record<string, unknown> = { ...seed }
  for (const key of Object.keys(seed) as CollectionKey[]) {
    const value = stored[key] as unknown
    if (value === undefined) continue
    const defaults = seed[key] as unknown
    const emptyOverDefaults = Array.isArray(value) && value.length === 0 && Array.isArray(defaults) && defaults.length > 0
    if (!emptyOverDefaults) merged[key] = value
  }
  return merged as Db
}

function load(): Db {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    const stored = raw ? restore(JSON.parse(raw) as Partial<Db>) : seed
    const prepared = prepareDb(stored)
    if (raw) {
      const serialized = JSON.stringify(prepared)
      if (serialized !== raw) window.localStorage.setItem(STORAGE_KEY, serialized)
    }
    return prepared
  } catch {
    return seed
  }
}

function read(): Db {
  if (typeof window === "undefined") return seed
  if (!cache) cache = load()
  return cache
}

function emit() {
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function updateCollection<K extends CollectionKey>(
  key: K,
  updater: (rows: Db[K]) => Db[K]
) {
  // BETA-021: tulis selalu di atas data localStorage terbaru, bukan cache tab.
  // Tanpa ini, tab dengan cache basi menulis ulang seluruh snapshot lama dan
  // menghidupkan kembali data yang baru di-reset/diedit di tab lain.
  const current = typeof window === "undefined" ? seed : load()
  const next = prepareDb({ ...current, [key]: updater(current[key]) })
  cache = next
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  emit()
}

/** Hitung ulang data turunan (jurnal otomatis, utang, deposit, invoice) dari data mentah. */
export function syncDerived() {
  if (!cache) return
  const before = JSON.stringify(cache)
  const next = prepareDb(cache)
  if (JSON.stringify(next) === before) return
  cache = next
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  emit()
}

export function resetStore() {
  window.localStorage.removeItem(STORAGE_KEY)
  cache = null
  emit()
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY) return
    cache = null
    read()
    emit()
  })
}

export function useCollection<K extends CollectionKey>(key: K): Db[K] {
  return React.useSyncExternalStore(
    subscribe,
    () => read()[key],
    () => seed[key]
  )
}

export function getDbSnapshot(): Db {
  return read()
}

export function useDb(): Db {
  return React.useSyncExternalStore(subscribe, read, () => seed)
}

export function createId(prefix: string) {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

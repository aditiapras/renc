import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

/**
 * Schema Convex untuk Rencana Dekorasi.
 *
 * Mirror 1:1 koleksi localStorage `renc:db:v1` (lihat lib/dummy-data/types.ts
 * dan lib/store/index.ts). Konvensi:
 *
 * - `id` (string) adalah ID bisnis yang sudah dipakai seluruh aplikasi dan UI
 *   (route /events/[id], referensi lintas tabel). Ia BUKAN `_id` Convex —
 *   `_id`/`_creationTime` tetap ditambah otomatis oleh Convex.
 * - Semua referensi antar-dokumen tetap string `id` yang sama seperti di
 *   localStorage (mis. `eventId`, `accountId`, `budgetLineId`). Tidak memakai
 *   `v.id()` agar migrasi data lama langsung 1:1 tanpa pemetaan ulang.
 * - Uang tetap `v.number()` (IDR, pembulatan 2 desimal seperti `round2` di
 *   lib/event-costing.ts) demi parity dengan data dan kode FE yang ada.
 *
 * Koleksi "turunan" (vendorBills, vendorDeposits, customerInvoices,
 * customerDeposits, recoveryTargets, dan jurnal otomatis) tetap punya tabel
 * untuk menampung entri manual, tetapi baris hasil derivasi (auto:) nanti
 * dihitung ulang oleh fungsi Convex — jangan diimpor sebagai data mentah.
 *
 * Modul stok/inventory (consumableItems, inventoryMovements, stockOpnames,
 * assetReservations) sudah dihapus dari aplikasi dan tidak dimasukkan.
 * Koleksi `users` juga belum dibuat — menunggu integrasi auth (keputusan Bos).
 */

// ---------- Validator gabungan ----------

export const operationalStatus = v.union(
  v.literal("Inquiry"),
  v.literal("Confirmed"),
  v.literal("Preparation"),
  v.literal("In Progress"),
  v.literal("Completed"),
  v.literal("Cancelled")
);

export const costReviewStatus = v.union(
  v.literal("Draft"),
  v.literal("Needs Review"),
  v.literal("Closed")
);

/** Status bayar di EventRecord (kapital). Berbeda dengan status invoice/bill. */
export const eventPaymentStatus = v.union(
  v.literal("Unpaid"),
  v.literal("Partial"),
  v.literal("Paid"),
  v.literal("Overpaid"),
  v.literal("Overdue")
);

export const postingStatus = v.union(
  v.literal("Draft"),
  v.literal("Approved"),
  v.literal("Posted"),
  v.literal("Reversed")
);

export const vendorCategory = v.union(
  v.literal("florist"),
  v.literal("tenda"),
  v.literal("stage"),
  v.literal("lighting"),
  v.literal("karpet"),
  v.literal("kain"),
  v.literal("catering"),
  v.literal("dekorasi"),
  v.literal("rental"),
  v.literal("supplier"),
  v.literal("transport"),
  v.literal("crew")
);

export const locationType = v.union(v.literal("warehouse"), v.literal("event"));

export const costCategoryGroup = v.union(
  v.literal("consumable"),
  v.literal("labor"),
  v.literal("service"),
  v.literal("rental"),
  v.literal("transport"),
  v.literal("overhead"),
  v.literal("asset")
);

export const cashAccountType = v.union(v.literal("bank"), v.literal("cash"));

export const ledgerAccountType = v.union(
  v.literal("asset"),
  v.literal("liability"),
  v.literal("equity"),
  v.literal("revenue"),
  v.literal("expense")
);

export const normalBalance = v.union(v.literal("debit"), v.literal("credit"));

export const eventType = v.union(
  v.literal("Wedding"),
  v.literal("Engagement"),
  v.literal("Pengajian"),
  v.literal("Lainnya")
);

export const paymentTermStatus = v.union(
  v.literal("Unpaid"),
  v.literal("Partial"),
  v.literal("Paid")
);

/** Status invoice/tagihan vendor (huruf kecil, berbeda dari eventPaymentStatus). */
export const billInvoiceStatus = v.union(
  v.literal("unpaid"),
  v.literal("partial"),
  v.literal("paid"),
  v.literal("overdue")
);

export const assetClass = v.union(v.literal("fixed_asset"), v.literal("operational"));
export const assetTracking = v.union(v.literal("unit"), v.literal("lot"));
export const assetCondition = v.union(
  v.literal("available"),
  v.literal("in_use"),
  v.literal("maintenance"),
  v.literal("damaged"),
  v.literal("lost")
);
export const assetUsageStatus = v.union(
  v.literal("reserved"),
  v.literal("out"),
  v.literal("returned"),
  v.literal("conflict")
);
export const conditionOnReturn = v.union(
  v.literal("good"),
  v.literal("damaged"),
  v.literal("lost")
);

export const purchaseOrderType = v.union(
  v.literal("consumable"),
  v.literal("asset"),
  v.literal("service"),
  v.literal("direct_event")
);
export const purchaseOrderStatus = v.union(
  v.literal("draft"),
  v.literal("ordered"),
  v.literal("partial"),
  v.literal("received"),
  v.literal("billed"),
  v.literal("paid")
);
export const receiptStatus = v.union(
  v.literal("received"),
  v.literal("accrued"),
  v.literal("billed")
);
export const rentalOrderStatus = v.union(
  v.literal("reserved"),
  v.literal("active"),
  v.literal("returned"),
  v.literal("completed")
);
export const depositStatus = v.union(
  v.literal("held"),
  v.literal("returned"),
  v.literal("deducted"),
  v.literal("applied")
);

export const cashTransactionType = v.union(
  v.literal("receipt"),
  v.literal("payment"),
  v.literal("transfer"),
  v.literal("capital"),
  v.literal("dividend"),
  v.literal("dividend_reversal")
);
export const cashTransactionStatus = v.union(
  v.literal("posted"),
  v.literal("draft"),
  v.literal("needs_review"),
  v.literal("reversed")
);
export const cashFlowCategory = v.union(
  v.literal("operating"),
  v.literal("investing"),
  v.literal("financing"),
  v.literal("transfer")
);

export const customerDepositStatus = v.union(
  v.literal("open"),
  v.literal("applied"),
  v.literal("forfeited")
);

export const bankStatementType = v.union(v.literal("credit"), v.literal("debit"));
export const bankStatementStatus = v.union(
  v.literal("matched"),
  v.literal("unmatched"),
  v.literal("partial")
);

export const journalSourceType = v.union(
  v.literal("opening"),
  v.literal("receipt"),
  v.literal("payment"),
  v.literal("inventory"),
  v.literal("service"),
  v.literal("depreciation"),
  v.literal("reversal"),
  v.literal("manual")
);

export const maintenanceJobType = v.union(v.literal("routine"), v.literal("repair"));
export const maintenanceJobStatus = v.union(
  v.literal("planned"),
  v.literal("done")
);

export const recoveryTargetStatus = v.union(
  v.literal("in_progress"),
  v.literal("achieved")
);

export const accountingPeriodStatus = v.union(v.literal("Open"), v.literal("Closed"));

// ---------- Objek bersarang (embedded, sama seperti localStorage) ----------

const paymentTerm = v.object({
  id: v.string(),
  label: v.string(),
  amount: v.number(),
  dueDate: v.string(),
  status: paymentTermStatus,
});

const contractVersion = v.object({
  id: v.string(),
  version: v.number(),
  number: v.optional(v.string()),
  date: v.string(),
  originalValue: v.number(),
  discount: v.number(),
  netValue: v.number(),
  notes: v.string(),
});

const budgetLine = v.object({
  id: v.string(),
  categoryId: v.string(),
  description: v.string(),
  baselineAmount: v.number(),
  revisedAmount: v.number(),
  actualAmount: v.number(),
  // Turunan server (parity budgetLineActual): actualAmount manual +
  // directCosts + consumables + rentalOrders baris ini. Jangan diinput.
  actualTotal: v.optional(v.number()),
});

/** Legacy: form Requirement sudah dihapus; field opsional disimpan hanya untuk parity data lama. */
const eventRequirement = v.object({
  id: v.string(),
  type: v.union(
    v.literal("asset"),
    v.literal("consumable"),
    v.literal("rental"),
    v.literal("service")
  ),
  itemId: v.optional(v.string()),
  budgetLineId: v.optional(v.string()),
  category: v.optional(v.string()),
  name: v.string(),
  plannedQty: v.number(),
  actualQty: v.number(),
  unit: v.string(),
  unitCost: v.optional(v.number()),
});

const eventConsumable = v.object({
  id: v.string(),
  date: v.string(),
  budgetLineId: v.string(),
  category: v.string(),
  name: v.string(),
  qty: v.number(),
  unit: v.string(),
  amount: v.number(),
  notes: v.optional(v.string()),
  vendorId: v.optional(v.string()),
});

const eventDirectCost = v.object({
  id: v.string(),
  date: v.string(),
  budgetLineId: v.string(),
  description: v.string(),
  amount: v.number(),
  notes: v.optional(v.string()),
  vendorId: v.optional(v.string()),
});

const eventActivity = v.object({
  id: v.string(),
  date: v.string(),
  title: v.string(),
  description: v.string(),
  actor: v.string(),
});

const recognitionBeforeCancel = v.object({
  recognizedRevenue: v.number(),
  recognizedDate: v.optional(v.string()),
  actualHpp: v.number(),
  dpReceived: v.number(),
  recognizedTerms: v.optional(v.array(paymentTerm)),
});

const assetSerialUnit = v.object({
  serial: v.string(),
  condition: assetCondition,
  locationId: v.string(),
});

const purchaseLine = v.object({
  id: v.string(),
  description: v.string(),
  skuId: v.optional(v.string()),
  qty: v.number(),
  unit: v.string(),
  unitPrice: v.number(),
  total: v.number(),
});

const receiptLine = v.object({
  id: v.string(),
  description: v.string(),
  skuId: v.optional(v.string()),
  qty: v.number(),
  unit: v.string(),
  unitPrice: v.number(),
  total: v.number(),
});

const rentalItemLine = v.object({
  id: v.string(),
  description: v.string(),
  qty: v.number(),
  unit: v.string(),
  unitPrice: v.number(),
  total: v.number(),
});

const rentalBeforeCancel = v.object({
  status: rentalOrderStatus,
  depositStatus,
  returnDate: v.optional(v.string()),
  returnNotes: v.optional(v.string()),
  depositDeduction: v.optional(v.number()),
  returnCondition: v.optional(v.union(v.literal("good"), v.literal("damaged"))),
});

const journalLine = v.object({
  accountId: v.string(),
  accountCode: v.string(),
  accountName: v.string(),
  debit: v.number(),
  credit: v.number(),
  description: v.optional(v.string()),
});

const checklistItem = v.object({
  label: v.string(),
  done: v.boolean(),
  /** Kunci stabil item (BETA-060) — item lama tanpa key dicocokkan via label. */
  key: v.optional(v.string()),
});

const dividendOwner = v.object({
  name: v.string(),
  pct: v.number(),
});

export const dividendFrequency = v.union(
  v.literal("monthly"),
  v.literal("quarterly"),
  v.literal("yearly")
);

const dividendPolicy = v.object({
  enabled: v.boolean(),
  frequency: dividendFrequency,
  coverageMonths: v.number(),
  billDueDays: v.number(),
  minCashReserve: v.number(),
  monthlyOpexEstimate: v.number(),
  opexMode: v.optional(v.union(v.literal("auto"), v.literal("manual"))),
  owners: v.array(dividendOwner),
});

export const dividendDecisionStatus = v.union(
  v.literal("distributed"),
  v.literal("skipped"),
  v.literal("reversed")
);

// ---------- Schema ----------

export default defineSchema({
  // ===== Pengaturan =====
  /** Singleton: dulu koleksi `policy` (PolicySettings) di localStorage.
   *  Dibaca function sebagai satu dokumen (mis. `.first()`). Tabel `users`
   *  sengaja belum dibuat — menyusul bersama integrasi auth. */
  settings: defineTable({
    currency: v.literal("IDR"),
    timezone: v.string(),
    capitalizationThreshold: v.number(),
    dpPolicy: v.literal("forfeited"),
    depreciationTreatment: v.literal("period_expense"),
    revenueRecognition: v.literal("on_service_completion"),
    inventoryValuation: v.literal("moving_average"),
    /** Kebijakan dividen (plan dividen v4 §3.1). */
    dividendPolicy: v.optional(dividendPolicy),
  }),

  // ===== Master data =====
  customers: defineTable({
    id: v.string(),
    name: v.string(),
    phone: v.string(),
    email: v.string(),
    address: v.string(),
    avatarUrl: v.optional(v.string()),
  })
    .index("by_appId", ["id"])
    .index("by_phone", ["phone"]),

  vendors: defineTable({
    id: v.string(),
    code: v.string(),
    name: v.string(),
    category: vendorCategory,
    contactName: v.string(),
    phone: v.string(),
    address: v.string(),
    openingPayable: v.number(),
  })
    .index("by_appId", ["id"])
    .index("by_code", ["code"])
    .index("by_category", ["category"]),

  locations: defineTable({
    id: v.string(),
    code: v.string(),
    name: v.string(),
    type: locationType,
  })
    .index("by_appId", ["id"])
    .index("by_code", ["code"]),

  units: defineTable({
    id: v.string(),
    code: v.string(),
    name: v.string(),
    baseUnitId: v.optional(v.string()),
    conversionFactor: v.optional(v.number()),
  })
    .index("by_appId", ["id"])
    .index("by_code", ["code"]),

  costCategories: defineTable({
    id: v.string(),
    code: v.string(),
    name: v.string(),
    group: costCategoryGroup,
  })
    .index("by_appId", ["id"])
    .index("by_code", ["code"])
    .index("by_group", ["group"]),

  itemCategories: defineTable({
    id: v.string(),
    code: v.string(),
    name: v.string(),
  })
    .index("by_appId", ["id"])
    .index("by_code", ["code"]),

  cashAccounts: defineTable({
    id: v.string(),
    code: v.string(),
    name: v.string(),
    type: cashAccountType,
    openingBalance: v.number(),
    openingDate: v.optional(v.string()),
    openingPeriod: v.optional(v.string()),
  })
    .index("by_appId", ["id"])
    .index("by_code", ["code"]),

  ledgerAccounts: defineTable({
    id: v.string(),
    code: v.string(),
    name: v.string(),
    type: ledgerAccountType,
    normalBalance,
  })
    .index("by_appId", ["id"])
    .index("by_code", ["code"])
    .index("by_type", ["type"]),

  // ===== Event =====
  events: defineTable({
    id: v.string(),
    code: v.string(),
    customerId: v.string(),
    customerName: v.string(),
    venue: v.string(),
    type: eventType,
    eventDate: v.string(),
    setupDate: v.string(),
    teardownDate: v.string(),
    operationalStatus,
    statusBeforeStage: v.optional(operationalStatus),
    costReviewStatus,
    paymentStatus: eventPaymentStatus,
    postingStatus,
    contractValue: v.number(),
    budgetBaseline: v.number(),
    /** Target budget input user; budgetBaseline = total baris budget (BETA-019/037). */
    budgetTarget: v.optional(v.number()),
    /** Snapshot HPP; untuk event recognized selalu diturunkan ulang dari biaya aktual. */
    actualHpp: v.number(),
    recognizedRevenue: v.number(),
    recognizedDate: v.optional(v.string()),
    recognizedTerms: v.optional(v.array(paymentTerm)),
    recognitionBeforeCancel: v.optional(recognitionBeforeCancel),
    cancelledDate: v.optional(v.string()),
    cancellationRevenue: v.optional(v.number()),
    dpReceived: v.number(),
    /** Diturunkan dari kas (BETA-023): jangan ditulis manual. */
    totalPaid: v.number(),
    contractVersions: v.array(contractVersion),
    paymentTerms: v.array(paymentTerm),
    budgetLines: v.array(budgetLine),
    requirements: v.optional(v.array(eventRequirement)),
    consumables: v.optional(v.array(eventConsumable)),
    directCosts: v.optional(v.array(eventDirectCost)),
    activities: v.array(eventActivity),
    notes: v.optional(v.string()),
  })
    .index("by_appId", ["id"])
    .index("by_code", ["code"])
    .index("by_customerId", ["customerId"])
    .index("by_eventDate", ["eventDate"])
    .index("by_operationalStatus", ["operationalStatus"]),

  // ===== Aset & pemakaian =====
  assets: defineTable({
    id: v.string(),
    code: v.string(),
    name: v.string(),
    class: assetClass,
    tracking: assetTracking,
    category: v.string(),
    acquisitionDate: v.string(),
    acquisitionCost: v.number(),
    residualValue: v.number(),
    usefulLifeMonths: v.number(),
    /** Diturunkan: acquisitionCost - accumulatedDepreciation. */
    bookValue: v.number(),
    accumulatedDepreciation: v.number(),
    /** Diturunkan: (acquisitionCost - residualValue) / usefulLifeMonths. */
    monthlyDepreciation: v.number(),
    locationId: v.string(),
    condition: assetCondition,
    quantity: v.number(),
    unit: v.string(),
    lot: v.optional(v.string()),
    serialUnits: v.optional(v.array(assetSerialUnit)),
    durasiPakai: v.optional(v.number()),
    unitPrice: v.optional(v.number()),
  })
    .index("by_appId", ["id"])
    .index("by_code", ["code"])
    .index("by_class", ["class"])
    .index("by_category", ["category"])
    .index("by_locationId", ["locationId"]),

  assetUsages: defineTable({
    id: v.string(),
    assetId: v.string(),
    eventId: v.string(),
    startDate: v.optional(v.string()),
    endDate: v.optional(v.string()),
    status: v.optional(assetUsageStatus),
    /** Status sebelum baris dilepas saat event Complete/Cancelled (undo). */
    statusBeforeRelease: v.optional(
      v.union(
        v.literal("reserved"),
        v.literal("out"),
        v.literal("conflict")
      )
    ),
    outDate: v.optional(v.string()),
    returnDate: v.optional(v.string()),
    qty: v.number(),
    conditionOnReturn: v.optional(conditionOnReturn),
    notes: v.optional(v.string()),
    /** Diturunkan applyAssetUsageCosts: biaya HPP per pemakaian. */
    allocatedCost: v.optional(v.number()),
  })
    .index("by_appId", ["id"])
    .index("by_eventId", ["eventId"])
    .index("by_assetId", ["assetId"]),

  maintenanceJobs: defineTable({
    id: v.string(),
    assetId: v.string(),
    date: v.string(),
    type: maintenanceJobType,
    description: v.string(),
    cost: v.number(),
    eventId: v.optional(v.string()),
    status: maintenanceJobStatus,
  })
    .index("by_appId", ["id"])
    .index("by_assetId", ["assetId"])
    .index("by_eventId", ["eventId"]),

  depreciationEntries: defineTable({
    id: v.string(),
    assetId: v.string(),
    /** Periode akuntansi YYYY-MM. */
    period: v.string(),
    amount: v.number(),
    accumulatedAfter: v.number(),
    bookValueAfter: v.number(),
    notes: v.optional(v.string()),
  })
    .index("by_appId", ["id"])
    .index("by_asset_period", ["assetId", "period"])
    .index("by_period", ["period"]),

  /** Tanpa `id` di data lama: kunci alaminya adalah assetId (satu target per aset). */
  recoveryTargets: defineTable({
    assetId: v.string(),
    targetAmount: v.number(),
    targetUses: v.number(),
    tariffPerUse: v.number(),
    /** Field di bawah diturunkan ulang dari assetUsages — jangan ditulis manual. */
    actualUses: v.number(),
    accumulatedRecovery: v.number(),
    remaining: v.number(),
    progressPercent: v.number(),
    status: recoveryTargetStatus,
  }).index("by_assetId", ["assetId"]),

  // ===== Pembelian, penerimaan, rental =====
  purchaseOrders: defineTable({
    id: v.string(),
    number: v.string(),
    date: v.string(),
    vendorId: v.string(),
    type: purchaseOrderType,
    eventId: v.optional(v.string()),
    status: purchaseOrderStatus,
    lines: v.array(purchaseLine),
    total: v.number(),
  })
    .index("by_appId", ["id"])
    .index("by_number", ["number"])
    .index("by_vendorId", ["vendorId"])
    .index("by_eventId", ["eventId"])
    .index("by_status", ["status"]),

  receipts: defineTable({
    id: v.string(),
    number: v.string(),
    date: v.string(),
    purchaseOrderId: v.optional(v.string()),
    vendorId: v.string(),
    eventId: v.optional(v.string()),
    lines: v.array(receiptLine),
    total: v.number(),
    status: receiptStatus,
    invoiceNumber: v.optional(v.string()),
    /** Tanggal invoice vendor; akrual 2300 dialihkan ke utang 2200 tanggal ini. */
    billedDate: v.optional(v.string()),
  })
    .index("by_appId", ["id"])
    .index("by_number", ["number"])
    .index("by_vendorId", ["vendorId"])
    .index("by_eventId", ["eventId"])
    .index("by_status", ["status"])
    .index("by_purchaseOrderId", ["purchaseOrderId"]),

  rentalOrders: defineTable({
    id: v.string(),
    number: v.string(),
    vendorId: v.string(),
    eventId: v.string(),
    startDate: v.string(),
    endDate: v.string(),
    status: rentalOrderStatus,
    lines: v.array(rentalItemLine),
    total: v.number(),
    deposit: v.number(),
    depositStatus,
    returnCondition: v.optional(v.union(v.literal("good"), v.literal("damaged"))),
    returnNotes: v.optional(v.string()),
    returnDate: v.optional(v.string()),
    depositDeduction: v.optional(v.number()),
    budgetLineId: v.optional(v.string()),
    beforeCancel: v.optional(rentalBeforeCancel),
  })
    .index("by_appId", ["id"])
    .index("by_number", ["number"])
    .index("by_eventId", ["eventId"])
    .index("by_vendorId", ["vendorId"])
    .index("by_status", ["status"])
    .index("by_startDate", ["startDate"]),

  // ===== Keuangan =====
  cashTransactions: defineTable({
    id: v.string(),
    date: v.string(),
    type: cashTransactionType,
    accountId: v.string(),
    toAccountId: v.optional(v.string()),
    amount: v.number(),
    description: v.string(),
    counterparty: v.optional(v.string()),
    eventId: v.optional(v.string()),
    vendorId: v.optional(v.string()),
    customerId: v.optional(v.string()),
    reference: v.optional(v.string()),
    billId: v.optional(v.string()),
    /** Purchase aset tetap (BETA-054): jurnal Dr 1500 / Cr 1100, bukan overhead. */
    assetId: v.optional(v.string()),
    status: cashTransactionStatus,
    cashFlowCategory,
  })
    .index("by_appId", ["id"])
    .index("by_eventId", ["eventId"])
    .index("by_accountId", ["accountId"])
    .index("by_date", ["date"])
    .index("by_billId", ["billId"])
    .index("by_customerId", ["customerId"])
    .index("by_vendorId", ["vendorId"]),

  customerInvoices: defineTable({
    id: v.string(),
    number: v.string(),
    eventId: v.string(),
    customerId: v.string(),
    date: v.string(),
    dueDate: v.string(),
    termDueDate: v.optional(v.string()),
    amount: v.number(),
    /** paidAmount/status diturunkan dari cashTransactions — jangan ditulis manual. */
    paidAmount: v.number(),
    status: billInvoiceStatus,
  })
    .index("by_appId", ["id"])
    .index("by_number", ["number"])
    .index("by_eventId", ["eventId"])
    .index("by_customerId", ["customerId"])
    .index("by_status", ["status"])
    .index("by_dueDate", ["dueDate"]),

  customerDeposits: defineTable({
    id: v.string(),
    eventId: v.string(),
    customerId: v.string(),
    date: v.string(),
    amount: v.number(),
    appliedAmount: v.number(),
    status: customerDepositStatus,
    accountId: v.string(),
    auto: v.optional(v.boolean()),
  })
    .index("by_appId", ["id"])
    .index("by_eventId", ["eventId"])
    .index("by_customerId", ["customerId"])
    .index("by_status", ["status"]),

  vendorBills: defineTable({
    id: v.string(),
    number: v.string(),
    vendorId: v.string(),
    eventId: v.optional(v.string()),
    date: v.string(),
    dueDate: v.string(),
    amount: v.number(),
    paidAmount: v.number(),
    status: billInvoiceStatus,
    rentalOrderId: v.optional(v.string()),
    directCostId: v.optional(v.string()),
    consumableId: v.optional(v.string()),
    receiptId: v.optional(v.string()),
    auto: v.optional(v.boolean()),
  })
    .index("by_appId", ["id"])
    .index("by_number", ["number"])
    .index("by_vendorId", ["vendorId"])
    .index("by_eventId", ["eventId"])
    .index("by_status", ["status"])
    .index("by_dueDate", ["dueDate"])
    .index("by_rentalOrderId", ["rentalOrderId"]),

  vendorDeposits: defineTable({
    id: v.string(),
    vendorId: v.string(),
    rentalOrderId: v.optional(v.string()),
    date: v.string(),
    amount: v.number(),
    status: depositStatus,
    auto: v.optional(v.boolean()),
  })
    .index("by_appId", ["id"])
    .index("by_vendorId", ["vendorId"])
    .index("by_rentalOrderId", ["rentalOrderId"])
    .index("by_status", ["status"]),

  bankStatementLines: defineTable({
    id: v.string(),
    accountId: v.string(),
    date: v.string(),
    description: v.string(),
    reference: v.string(),
    amount: v.number(),
    type: bankStatementType,
    matchedTransactionIds: v.array(v.string()),
    status: bankStatementStatus,
  })
    .index("by_appId", ["id"])
    .index("by_accountId", ["accountId"])
    .index("by_date", ["date"])
    .index("by_status", ["status"]),

  // ===== Akuntansi =====
  journalEntries: defineTable({
    id: v.string(),
    number: v.string(),
    date: v.string(),
    /** Periode akuntansi YYYY-MM, diturunkan dari date. */
    period: v.string(),
    description: v.string(),
    sourceType: journalSourceType,
    sourceId: v.optional(v.string()),
    eventId: v.optional(v.string()),
    status: postingStatus,
    reversedBy: v.optional(v.string()),
    lines: v.array(journalLine),
  })
    .index("by_appId", ["id"])
    .index("by_number", ["number"])
    .index("by_eventId", ["eventId"])
    .index("by_period", ["period"])
    .index("by_date", ["date"])
    .index("by_source", ["sourceType", "sourceId"]),

  accountingPeriods: defineTable({
    period: v.string(),
    status: accountingPeriodStatus,
    closedAt: v.optional(v.string()),
    checklist: v.array(checklistItem),
  }).index("by_period", ["period"]),

  // ===== Dividen =====
  dividendDecisions: defineTable({
    id: v.string(),
    period: v.string(),
    periodStart: v.string(),
    periodEnd: v.string(),
    status: dividendDecisionStatus,
    date: v.string(),
    totalAmount: v.number(),
    shares: v.array(
      v.object({
        ownerName: v.string(),
        pct: v.number(),
        amount: v.number(),
      })
    ),
    accountId: v.optional(v.string()),
    notes: v.optional(v.string()),
    force: v.boolean(),
    cashTransactionIds: v.array(v.string()),
    reversalTransactionIds: v.optional(v.array(v.string())),
    reversalDate: v.optional(v.string()),
    reversalNotes: v.optional(v.string()),
    requestId: v.optional(v.string()),
  })
    .index("by_appId", ["id"])
    .index("by_period", ["period"])
    .index("by_status", ["status"])
    .index("by_requestId", ["requestId"]),
});

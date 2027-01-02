import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { Doc } from "../_generated/dataModel";
import type { Id } from "../_generated/dataModel";
import {
  AUTO_BILL_PREFIX,
  AUTO_CUSTOMER_DEPOSIT_PREFIX,
  AUTO_DEPOSIT_PREFIX,
  AUTO_INVOICE_PREFIX,
  isAutoJournal,
  prepareDb,
  type DeriveDb,
  type JournalRow,
  type LedgerAccountRow,
} from "./derive";

/**
 * Tulis-balik prepareDb ke Convex — parity updateCollection()+prepareDb dan
 * syncAutoJournals di lib/store + lib/journal.ts.
 *
 * - Tabel "materialized" (events, assetUsages, assets, cashAccounts,
 *   rentalOrders, recoveryTargets): field turunan dipatch bila berubah.
 * - ledgerAccounts: akun CoA default yang belum ada diinsert.
 * - Tabel "derived" (vendorBills, vendorDeposits, customerInvoices,
 *   customerDeposits, journalEntries): baris auto:* di-upsert/delete agar
 *   sama dengan hasil derivasi; baris manual & auto Reversed tidak disentuh.
 *
 * Idempoten: menjalankan sync dua kali menghasilkan nol tulisan.
 */

export type SyncStats = {
  inserted: number;
  patched: number;
  deleted: number;
};

const META_KEYS = new Set(["_id", "_creationTime"]);

/** JSON stabil (key terurut, undefined dibuang) untuk perbandingan dokumen. */
function stableStringify(value: unknown): string {
  return JSON.stringify(sortValue(value));
}

function sortValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortValue);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      const item = (value as Record<string, unknown>)[key];
      if (item !== undefined) out[key] = sortValue(item);
    }
    return out;
  }
  return value;
}

function stripMeta<T extends object>(row: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    if (!META_KEYS.has(key) && value !== undefined) out[key] = value;
  }
  return out;
}

/** Diff per-field antara dokumen tersimpan dan hasil derivasi. */
function fieldDiff(
  stored: Record<string, unknown>,
  prepared: Record<string, unknown>
): Record<string, unknown> | null {
  const patch: Record<string, unknown> = {};
  const keys = new Set([...Object.keys(stored), ...Object.keys(prepared)]);
  for (const key of keys) {
    if (META_KEYS.has(key)) continue;
    const a = stored[key];
    const b = prepared[key];
    if (stableStringify(a) !== stableStringify(b)) patch[key] = b;
  }
  return Object.keys(patch).length > 0 ? patch : null;
}

/** Muat seluruh tabel untuk prepareDb + aturan billDueDays dari settings. */
export async function loadDeriveDb(ctx: { db: QueryCtx["db"] }): Promise<DeriveDb> {
  const [
    accountingPeriods,
    assets,
    assetUsages,
    cashAccounts,
    cashTransactions,
    customerDeposits,
    customerInvoices,
    depreciationEntries,
    events,
    journalEntries,
    ledgerAccounts,
    purchaseOrders,
    receipts,
    recoveryTargets,
    rentalOrders,
    vendorBills,
    vendorDeposits,
    settings,
  ] = await Promise.all([
    ctx.db.query("accountingPeriods").collect(),
    ctx.db.query("assets").collect(),
    ctx.db.query("assetUsages").collect(),
    ctx.db.query("cashAccounts").collect(),
    ctx.db.query("cashTransactions").collect(),
    ctx.db.query("customerDeposits").collect(),
    ctx.db.query("customerInvoices").collect(),
    ctx.db.query("depreciationEntries").collect(),
    ctx.db.query("events").collect(),
    ctx.db.query("journalEntries").collect(),
    ctx.db.query("ledgerAccounts").collect(),
    ctx.db.query("purchaseOrders").collect(),
    ctx.db.query("receipts").collect(),
    ctx.db.query("recoveryTargets").collect(),
    ctx.db.query("rentalOrders").collect(),
    ctx.db.query("vendorBills").collect(),
    ctx.db.query("vendorDeposits").collect(),
    ctx.db.query("settings").first(),
  ]);
  const billDueDays = settings?.dividendPolicy?.billDueDays;
  return {
    billDueDays:
      Number.isFinite(billDueDays) && (billDueDays ?? 0) >= 0 ? billDueDays : 15,
    accountingPeriods,
    assets,
    assetUsages,
    cashAccounts,
    cashTransactions,
    customerDeposits,
    customerInvoices,
    depreciationEntries,
    events,
    journalEntries,
    ledgerAccounts,
    purchaseOrders,
    receipts,
    recoveryTargets,
    rentalOrders,
    vendorBills,
    vendorDeposits,
  };
}

type MaterializedTable =
  | "events"
  | "assetUsages"
  | "assets"
  | "cashAccounts"
  | "rentalOrders";

/** Patch field turunan untuk tabel materialized (kecuali recoveryTargets). */
async function syncMaterialized(
  ctx: MutationCtx,
  table: MaterializedTable,
  stored: Doc<MaterializedTable>[],
  prepared: Doc<MaterializedTable>[],
  stats: SyncStats
) {
  const storedById = new Map(stored.map((doc) => [doc.id as string, doc]));
  for (const row of prepared) {
    const existing = storedById.get(row.id);
    if (!existing || existing === row) continue;
    if (stableStringify(stripMeta(existing)) === stableStringify(stripMeta(row))) {
      continue;
    }
    const patch = stripMeta(row);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await ctx.db.patch(table, existing._id, patch as any);
    stats.patched += 1;
  }
}

/** recoveryTargets berkunci assetId (tanpa field id bisnis). */
async function syncRecoveryTargets(
  ctx: MutationCtx,
  stored: Doc<"recoveryTargets">[],
  prepared: Doc<"recoveryTargets">[],
  stats: SyncStats
) {
  const storedByAsset = new Map(stored.map((doc) => [doc.assetId, doc]));
  for (const row of prepared) {
    const existing = storedByAsset.get(row.assetId);
    if (!existing) continue;
    if (stableStringify(stripMeta(existing)) === stableStringify(stripMeta(row))) {
      continue;
    }
    await ctx.db.patch("recoveryTargets", existing._id, stripMeta(row) as never);
    stats.patched += 1;
  }
}

/** Merge CoA default — parity prepareDb (hanya insert yang belum ada). */
async function syncLedgerAccounts(
  ctx: MutationCtx,
  stored: LedgerAccountRow[],
  prepared: { id: string }[],
  stats: SyncStats
) {
  const storedIds = new Set(stored.map((doc) => doc.id));
  const storedById = new Map(stored.map((doc) => [doc.id, doc]));
  for (const row of prepared) {
    if (storedIds.has(row.id)) {
      const existing = storedById.get(row.id);
      if (
        existing &&
        stableStringify(stripMeta(existing)) !== stableStringify(stripMeta(row))
      ) {
        // Akun yang sudah ada tidak ditimpa — user bisa kustomisasi CoA.
        // (localStorage juga mempertahankan baris tersimpan.)
      }
      continue;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await ctx.db.insert("ledgerAccounts", stripMeta(row) as any);
    stats.inserted += 1;
  }
}

/**
 * Rekonsiliasi koleksi derived: upsert baris hasil derivasi, patch yang
 * berubah, hapus baris auto:* yang tidak lagi diturunkan. Baris manual
 * tidak disentuh.
 */
type DerivedTable =
  | "vendorBills"
  | "vendorDeposits"
  | "customerInvoices"
  | "customerDeposits";

async function syncDerivedCollection(
  ctx: MutationCtx,
  table: DerivedTable,
  stored: Doc<DerivedTable>[],
  derived: Array<Record<string, unknown>>,
  autoPrefix: string,
  stats: SyncStats
) {
  const storedById = new Map(stored.map((doc) => [doc.id as string, doc]));
  const derivedIds = new Set(derived.map((row) => row.id as string));
  for (const row of derived) {
    const id = row.id as string;
    const existing = storedById.get(id);
    if (!existing) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await ctx.db.insert(table, stripMeta(row) as any);
      stats.inserted += 1;
      continue;
    }
    const patch = fieldDiff(
      existing as unknown as Record<string, unknown>,
      row
    );
    if (patch) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await ctx.db.patch(table, existing._id, patch as any);
      stats.patched += 1;
    }
  }
  for (const doc of stored) {
    if ((doc.id as string).startsWith(autoPrefix) && !derivedIds.has(doc.id as string)) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await ctx.db.delete(table, doc._id as Id<DerivedTable>);
      stats.deleted += 1;
    }
  }
}

/**
 * Jurnal: manual + auto Reversed dibawa apa adanya; auto Posted direkonsiliasi
 * dengan hasil derivasi (insert/patch/delete).
 */
async function syncJournals(
  ctx: MutationCtx,
  stored: Doc<"journalEntries">[],
  prepared: JournalRow[],
  stats: SyncStats,
  closedPeriods: ReadonlySet<string>
) {
  const preparedById = new Map(prepared.map((row) => [row.id, row]));
  const storedIds = new Set(stored.map((doc) => doc.id));
  for (const doc of stored) {
    if (!isAutoJournal(doc) || doc.status === "Reversed") continue;
    // QA-058: jurnal auto di periode Closed adalah catatan final — derive
    // tidak boleh menghapus/menimpanya (add() sudah tidak mengeluarkannya).
    if (closedPeriods.has(doc.period)) continue;
    const derived = preparedById.get(doc.id);
    if (!derived) {
      await ctx.db.delete("journalEntries", doc._id);
      stats.deleted += 1;
      continue;
    }
    const patch = fieldDiff(
      doc as unknown as Record<string, unknown>,
      derived as unknown as Record<string, unknown>
    );
    if (patch) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await ctx.db.patch("journalEntries", doc._id, patch as any);
      stats.patched += 1;
    }
  }
  for (const row of prepared) {
    if (!isAutoJournal(row) || storedIds.has(row.id)) continue;
    if (closedPeriods.has(row.period)) continue;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await ctx.db.insert("journalEntries", stripMeta(row) as any);
    stats.inserted += 1;
  }
}

/**
 * Jalankan prepareDb atas seluruh tabel lalu tulis selisihnya.
 * Dipanggil mutation derive.sync dan di akhir eventActions (atomik).
 */
export async function syncDerived(ctx: MutationCtx): Promise<SyncStats> {
  const db = await loadDeriveDb(ctx);
  const prepared = prepareDb(db);
  const stats: SyncStats = { inserted: 0, patched: 0, deleted: 0 };

  await syncMaterialized(ctx, "events", db.events, prepared.events, stats);
  await syncMaterialized(ctx, "assetUsages", db.assetUsages, prepared.assetUsages, stats);
  await syncMaterialized(ctx, "assets", db.assets, prepared.assets, stats);
  await syncMaterialized(ctx, "cashAccounts", db.cashAccounts, prepared.cashAccounts, stats);
  await syncMaterialized(ctx, "rentalOrders", db.rentalOrders, prepared.rentalOrders, stats);
  await syncRecoveryTargets(ctx, db.recoveryTargets, prepared.recoveryTargets, stats);
  await syncLedgerAccounts(ctx, db.ledgerAccounts, prepared.ledgerAccounts, stats);

  await syncDerivedCollection(
    ctx,
    "vendorBills",
    db.vendorBills as unknown as Doc<"vendorBills">[],
    prepared.vendorBills as unknown as Array<Record<string, unknown>>,
    AUTO_BILL_PREFIX,
    stats
  );
  await syncDerivedCollection(
    ctx,
    "vendorDeposits",
    db.vendorDeposits as unknown as Doc<"vendorDeposits">[],
    prepared.vendorDeposits as unknown as Array<Record<string, unknown>>,
    AUTO_DEPOSIT_PREFIX,
    stats
  );
  await syncDerivedCollection(
    ctx,
    "customerInvoices",
    db.customerInvoices as unknown as Doc<"customerInvoices">[],
    prepared.customerInvoices as unknown as Array<Record<string, unknown>>,
    AUTO_INVOICE_PREFIX,
    stats
  );
  await syncDerivedCollection(
    ctx,
    "customerDeposits",
    db.customerDeposits as unknown as Doc<"customerDeposits">[],
    prepared.customerDeposits as unknown as Array<Record<string, unknown>>,
    AUTO_CUSTOMER_DEPOSIT_PREFIX,
    stats
  );
  const closedPeriods = new Set(
    db.accountingPeriods
      .filter((period) => period.status === "Closed")
      .map((period) => period.period)
  );
  await syncJournals(
    ctx,
    db.journalEntries as unknown as Doc<"journalEntries">[],
    prepared.journalEntries,
    stats,
    closedPeriods
  );

  return stats;
}

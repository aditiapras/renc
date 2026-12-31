import { ConvexError } from "convex/values";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { isValidDate, today } from "./common";

/** Pola periode akuntansi YYYY-MM — parity isPeriod() di lib/period.ts. */
export const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export function isPeriod(value: string): boolean {
  return PERIOD_PATTERN.test(value);
}

export function requirePeriod(value: string, field = "Periode"): string {
  if (!isPeriod(value)) {
    throw new ConvexError(`${field} tidak valid (YYYY-MM)`);
  }
  return value;
}

/** Periode akuntansi dari tanggal YYYY-MM-DD — parity periodOfDate() di lib/derive.ts. */
export function periodOfDate(date: string): string {
  return date.slice(0, 7);
}

/** YYYYMM dari tanggal — dipakai prefix nomor dokumen (PO202607…). */
export function yyyymmOf(date: string): string {
  return date.slice(0, 7).replace("-", "");
}

type Ctx = { db: MutationCtx["db"] | QueryCtx["db"] };

/** True bila periode sudah ditutup — parity isClosedPeriod() di lib/derive.ts. */
export async function isClosedPeriod(ctx: Ctx, period: string): Promise<boolean> {
  const rows = await ctx.db
    .query("accountingPeriods")
    .withIndex("by_period", (q) => q.eq("period", period))
    .collect();
  return rows.some((row) => row.status === "Closed");
}

/**
 * Port nextNumber() di components/forms/forms.tsx: prefix + nomor urut
 * padStart(pad), loncat yang sudah dipakai.
 */
export function nextSequentialNumber(
  prefix: string,
  existing: string[],
  pad = 3
): string {
  let n = existing.length + 1;
  const candidate = () => `${prefix}${String(n).padStart(pad, "0")}`;
  while (existing.includes(candidate())) n++;
  return candidate();
}

/** Ambil semua nomor di tabel untuk keperluan nextSequentialNumber. */
export async function existingNumbers(
  ctx: Ctx,
  table:
    | "purchaseOrders"
    | "receipts"
    | "rentalOrders"
    | "journalEntries",
  field: "number" = "number"
): Promise<string[]> {
  const rows = await ctx.db.query(table).collect();
  return rows.map((row) => row[field]);
}

/**
 * Port nextJournalNumber() di lib/journal.ts: prefix J<YYYYMM> pad 4 digit,
 * urutan lanjut dari jumlah entri di periode tsb.
 */
export async function nextJournalNumber(
  ctx: Ctx,
  period: string
): Promise<string> {
  const prefix = `J${period.replace("-", "")}`;
  const rows = await ctx.db
    .query("journalEntries")
    .withIndex("by_period", (q) => q.eq("period", period))
    .collect();
  const numbers = new Set(rows.map((row) => row.number));
  let sequence = rows.length + 1;
  while (numbers.has(`${prefix}${String(sequence).padStart(4, "0")}`)) sequence++;
  return `${prefix}${String(sequence).padStart(4, "0")}`;
}

/**
 * Assert tanggal valid & periodnya tidak Closed — untuk semua input yang
 * menghasilkan jurnal (transaksi kas, tagihan, tanggal stage event). QA-064.
 */
export async function assertDateOpen(
  ctx: Ctx,
  date: string,
  label = "Tanggal"
): Promise<void> {
  if (!isValidDate(date)) {
    throw new ConvexError(`${label} tidak valid (YYYY-MM-DD)`);
  }
  const period = periodOfDate(date);
  if (await isClosedPeriod(ctx, period)) {
    throw new ConvexError(`Periode ${period} sudah ditutup`);
  }
}

type AttributableEvent = {
  operationalStatus: string;
  recognizedRevenue: number;
  recognizedDate?: string;
  cancelledDate?: string;
  cancellationRevenue?: number;
  eventDate: string;
};

/**
 * Tanggal jurnal biaya event — parity costAttributionDate di lib/derive.ts:
 * biaya yang diinput setelah event selesai/dibatalkan dibebankan ke tanggal
 * pengakuan/pembatalan.
 */
export function costJournalDate(
  event: AttributableEvent | undefined,
  rawDate: string | undefined,
  fallback = today()
): string {
  const base = event?.eventDate || fallback;
  const normalized = rawDate && isValidDate(rawDate) ? rawDate : base;
  if (!event) return normalized;
  if (event.operationalStatus === "Cancelled" && event.cancellationRevenue) {
    const closedAt = event.cancelledDate ?? base;
    return normalized > closedAt ? closedAt : normalized;
  }
  if (event.recognizedRevenue > 0) {
    const recognizedAt = event.recognizedDate ?? base;
    return normalized > recognizedAt ? recognizedAt : normalized;
  }
  return normalized;
}

/**
 * Assert tanggal biaya opsional valid (bila diisi) dan periode jurnal hasil
 * atribusi event-nya tidak Closed — dipakai direct cost, consumable, pemakaian
 * aset, receipt & rental yang jurnalnya mengikuti costAttributionDate.
 */
export async function assertCostDateOpen(
  ctx: Ctx,
  event: AttributableEvent | undefined,
  rawDate: string | undefined,
  label = "Tanggal biaya"
): Promise<void> {
  if (rawDate && !isValidDate(rawDate)) {
    throw new ConvexError(`${label} tidak valid (YYYY-MM-DD)`);
  }
  const journalDate = costJournalDate(event, rawDate || undefined);
  const period = periodOfDate(journalDate);
  if (await isClosedPeriod(ctx, period)) {
    throw new ConvexError(`Periode ${period} sudah ditutup`);
  }
}

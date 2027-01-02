import { ConvexError } from "convex/values";

/** Pembulatan uang 2 desimal — parity dengan round2 di lib/event-costing.ts. */
export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** ID bisnis bergaya createId() di lib/store, tapi digenerate server-side. */
export function newId(prefix: string): string {
  return `${prefix}${Date.now().toString(36)}${crypto.randomUUID().replaceAll("-", "").slice(0, 6)}`;
}

/**
 * Tanggal hari ini YYYY-MM-DD dalam zona bisnis Asia/Jakarta.
 * Bukan UTC: tanggal dokumen (nomor PO/RO/RC, closedAt) mengikuti tanggal
 * operasional lokal. settings.timezone single-tenant default Asia/Jakarta.
 */
export function today(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Tanggal kalender valid YYYY-MM-DD — menolak format rusak ("abc") dan
 * tanggal mustahil ("2026-02-30", "2026-13-45"). QA-066.
 */
export function isValidDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function requireDate(value: string, field = "Tanggal"): string {
  if (!isValidDate(value)) {
    throw new ConvexError(`${field} tidak valid (YYYY-MM-DD)`);
  }
  return value;
}

export function requireText(value: string, field: string): string {
  const trimmed = value.trim();
  if (!trimmed) throw new ConvexError(`${field} wajib diisi`);
  return trimmed;
}

/** Hari terakhir periode akuntansi YYYY-MM (parity lastDayOfMonth di lib/period). */
export function lastDayOfPeriod(period: string): string {
  const [year, month] = period.split("-").map(Number);
  const day = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${period}-${String(day).padStart(2, "0")}`;
}

export function assertNonNegative(n: number, field: string): number {
  const rounded = round2(n);
  if (!Number.isFinite(rounded) || rounded < 0) {
    throw new ConvexError(`${field} tidak boleh negatif`);
  }
  return rounded;
}

export function assertPositive(n: number, field: string): number {
  const rounded = round2(n);
  if (!Number.isFinite(rounded) || rounded <= 0) {
    throw new ConvexError(`${field} harus lebih dari 0`);
  }
  return rounded;
}

const AUTO_ID_PREFIXES = ["auto-vb:", "auto-vd:", "auto-ci:", "auto-cd:", "auto:"];

/**
 * Baris turunan (auto-*) bukan referensi sungguhan — jangan dipakai sebagai
 * blocker hapus master data; barisnya hilang sendiri saat derive sync.
 */
export function isDerivedId(id: string): boolean {
  return AUTO_ID_PREFIXES.some((prefix) => id.startsWith(prefix));
}

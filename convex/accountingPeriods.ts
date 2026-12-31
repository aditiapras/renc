import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { accountingPeriodStatus } from "./schema";
import { today } from "./lib/common";
import { requirePeriod } from "./lib/finance";

/**
 * accountingPeriods — periode akuntansi YYYY-MM + checklist tutup buku.
 * close = ClosePeriodDialog (status Closed + closedAt); reopen untuk koreksi.
 * Periode Closed mengunci posting jurnal (dicek journalEntries & runDepreciation).
 */

const checklistItem = v.object({
  label: v.string(),
  done: v.boolean(),
});

/** Checklist baku — parity seed finance.ts. */
const DEFAULT_CHECKLIST = [
  "Rekonsiliasi kas/bank",
  "Umur piutang & utang",
  "DP & deposit",
  "Stok & PDP",
  "Penyusutan",
  "Jurnal seimbang",
].map((label) => ({ label, done: false }));

export const list = query({
  args: {},
  handler: async (ctx) => ctx.db.query("accountingPeriods").collect(),
});

export const get = query({
  args: { period: v.string() },
  handler: async (ctx, args) =>
    ctx.db
      .query("accountingPeriods")
      .withIndex("by_period", (q) => q.eq("period", args.period))
      .unique(),
});

async function findPeriod(ctx: MutationCtx, period: string) {
  return ctx.db
    .query("accountingPeriods")
    .withIndex("by_period", (q) => q.eq("period", period))
    .unique();
}

/** Buat/perbarui baris periode (checklist opsional). */
export const upsert = mutation({
  args: {
    period: v.string(),
    status: v.optional(accountingPeriodStatus),
    closedAt: v.optional(v.string()),
    checklist: v.optional(v.array(checklistItem)),
  },
  handler: async (ctx, args) => {
    const period = requirePeriod(args.period, "Periode");
    const existing = await findPeriod(ctx, period);
    // QA-064: status Closed hanya boleh lewat close (checklist + closedAt);
    // Open kembali hanya lewat reopen — upsert tidak boleh menguncik/asinkron.
    if (args.status === "Closed") {
      throw new ConvexError("Gunakan close untuk menutup periode");
    }
    if (existing?.status === "Closed" && args.status !== undefined) {
      throw new ConvexError("Periode Closed — gunakan reopen untuk membukanya");
    }
    const patch: Partial<Omit<Doc<"accountingPeriods">, "_id" | "_creationTime">> = {};
    if (args.status !== undefined) patch.status = args.status;
    if (args.closedAt !== undefined) patch.closedAt = args.closedAt || undefined;
    if (args.checklist !== undefined) {
      patch.checklist = args.checklist.map((item) => ({
        label: item.label.trim(),
        done: item.done,
      }));
    }
    if (existing) {
      await ctx.db.patch("accountingPeriods", existing._id, patch);
    } else {
      await ctx.db.insert("accountingPeriods", {
        period,
        status: args.status ?? "Open",
        closedAt: args.closedAt || undefined,
        checklist: patch.checklist ?? DEFAULT_CHECKLIST,
      });
    }
    return period;
  },
});

/** Tutup periode — parity ClosePeriodDialog. Checklist dianggap selesai. */
export const close = mutation({
  args: {
    period: v.string(),
    date: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const period = requirePeriod(args.period, "Periode");
    const existing = await findPeriod(ctx, period);
    const closedAt = args.date || today();
    const checklist = (existing?.checklist ?? DEFAULT_CHECKLIST).map((item) => ({
      ...item,
      done: true,
    }));
    if (existing) {
      await ctx.db.patch("accountingPeriods", existing._id, {
        status: "Closed",
        closedAt,
        checklist,
      });
    } else {
      await ctx.db.insert("accountingPeriods", {
        period,
        status: "Closed",
        closedAt,
        checklist,
      });
    }
    return period;
  },
});

/** Buka kembali periode yang Closed (koreksi). */
export const reopen = mutation({
  args: { period: v.string() },
  handler: async (ctx, args) => {
    const period = requirePeriod(args.period, "Periode");
    const existing = await findPeriod(ctx, period);
    if (!existing) throw new ConvexError(`Periode ${period} tidak ditemukan`);
    if (existing.status !== "Closed") {
      throw new ConvexError(`Periode ${period} tidak dalam status Closed`);
    }
    await ctx.db.patch("accountingPeriods", existing._id, { status: "Open" });
    return period;
  },
});

/** Hapus baris periode (mis. data uji / koreksi setup). */
export const remove = mutation({
  args: { period: v.string() },
  handler: async (ctx, args) => {
    const period = requirePeriod(args.period, "Periode");
    const existing = await findPeriod(ctx, period);
    if (!existing) throw new ConvexError(`Periode ${period} tidak ditemukan`);
    // QA-064: periode Closed tidak boleh dihapus — kunci hanya lepas via reopen.
    if (existing.status === "Closed") {
      throw new ConvexError(`Periode ${period} sudah ditutup — reopen dulu untuk menghapus`);
    }
    await ctx.db.delete("accountingPeriods", existing._id);
    return period;
  },
});

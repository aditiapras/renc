import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { journalSourceType, postingStatus } from "./schema";
import { newId, requireDate, requireText, round2 } from "./lib/common";
import {
  isClosedPeriod,
  isPeriod,
  nextJournalNumber,
  periodOfDate,
  requirePeriod,
} from "./lib/finance";
import { DEFAULT_LEDGER_ACCOUNTS } from "./lib/coa";
import { paginationOptsValidator } from "convex/server";

/**
 * journalEntries — jurnal double-entry.
 * create = ManualJournalSheet (sourceType manual/opening; baris auto:*
 * digenerate derive tahap 3, bukan dari sini). reverse = ReversalDialog +
 * reverseJournalsFor: entri asal ditandai Reversed + entri pembalik dibuat.
 * Entri Posted tidak bisa diubah/dihapus — koreksi lewat reverse.
 */

const AUTO_PREFIX = "auto:";

const lineInput = v.object({
  accountId: v.string(),
  debit: v.optional(v.number()),
  credit: v.optional(v.number()),
  description: v.optional(v.string()),
});

export const list = query({
  args: {
    period: v.optional(v.string()),
    eventId: v.optional(v.string()),
    status: v.optional(postingStatus),
    sourceType: v.optional(journalSourceType),
    sourceId: v.optional(v.string()),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, args) => {
    const table = ctx.db.query("journalEntries");
    let ordered;
    if (args.period) {
      ordered = table.withIndex("by_period", (q) => q.eq("period", args.period!));
    } else if (args.eventId) {
      ordered = table.withIndex("by_eventId", (q) => q.eq("eventId", args.eventId!));
    } else {
      ordered = table;
    }
    let filtered = ordered;
    if (args.status) {
      filtered = filtered.filter((q) => q.eq(q.field("status"), args.status));
    }
    if (args.sourceType) {
      filtered = filtered.filter((q) => q.eq(q.field("sourceType"), args.sourceType));
    }
    if (args.sourceId) {
      filtered = filtered.filter((q) => q.eq(q.field("sourceId"), args.sourceId));
    }
    return filtered.paginate(args.paginationOpts);
  },
});

export const get = query({
  args: { id: v.string() },
  handler: async (ctx, args) =>
    ctx.db
      .query("journalEntries")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique(),
});

async function buildJournalLines(
  ctx: MutationCtx,
  lines: Array<{
    accountId: string;
    debit?: number;
    credit?: number;
    description?: string;
  }>
): Promise<Doc<"journalEntries">["lines"]> {
  const nonZero = lines.filter(
    (line) => (line.debit ?? 0) > 0 || (line.credit ?? 0) > 0
  );
  if (nonZero.length === 0) {
    throw new ConvexError("Jurnal minimal punya satu baris debit/kredit");
  }
  const totalDebit = round2(nonZero.reduce((t, l) => t + (l.debit ?? 0), 0));
  const totalCredit = round2(nonZero.reduce((t, l) => t + (l.credit ?? 0), 0));
  if (Math.abs(totalDebit - totalCredit) > 0.005) {
    throw new ConvexError(
      `Jurnal tidak balance: debit ${totalDebit} vs kredit ${totalCredit}`
    );
  }
  const result: Doc<"journalEntries">["lines"] = [];
  for (const line of nonZero) {
    const account =
      (await ctx.db
        .query("ledgerAccounts")
        .withIndex("by_appId", (q) => q.eq("id", line.accountId))
        .unique()) ??
      // CoA default selalu tersedia (parity lib/coa.ts) walau derive.sync
      // belum pernah jalan — baris CoA baru diinsert deriveSync.
      DEFAULT_LEDGER_ACCOUNTS.find((item) => item.id === line.accountId);
    if (!account) {
      throw new ConvexError(`Akun ${line.accountId} tidak ditemukan di CoA`);
    }
    result.push({
      accountId: line.accountId,
      accountCode: account.code,
      accountName: account.name,
      debit: round2(line.debit ?? 0),
      credit: round2(line.credit ?? 0),
      description: line.description,
    });
  }
  return result;
}

/**
 * Buat jurnal manual — parity postJournal + ManualJournalSheet.
 * Idempotent: arg `id` opsional; bila sudah ada, return tanpa menulis ulang.
 */
export const create = mutation({
  args: {
    id: v.optional(v.string()),
    date: v.string(),
    period: v.optional(v.string()),
    description: v.string(),
    sourceType: v.optional(v.union(v.literal("manual"), v.literal("opening"))),
    sourceId: v.optional(v.string()),
    eventId: v.optional(v.string()),
    lines: v.array(lineInput),
  },
  handler: async (ctx, args) => {
    const description = requireText(args.description, "Deskripsi jurnal");
    const date = requireDate(args.date, "Tanggal jurnal");
    const period = args.period
      ? requirePeriod(args.period, "Periode jurnal")
      : periodOfDate(date);
    if (!isPeriod(period)) {
      throw new ConvexError(`Periode ${period} tidak valid (YYYY-MM)`);
    }
    // Tanggal jurnal harus jatuh di periode yang ditulis — period arg tidak
    // boleh dipakai untuk menyelipkan jurnal ke periode lain.
    if (periodOfDate(date) !== period) {
      throw new ConvexError(`Tanggal jurnal tidak jatuh di periode ${period}`);
    }
    if (await isClosedPeriod(ctx, period)) {
      throw new ConvexError(`Periode ${period} sudah ditutup`);
    }
    if (args.eventId) {
      const event = await ctx.db
        .query("events")
        .withIndex("by_appId", (q) => q.eq("id", args.eventId!))
        .unique();
      if (!event) throw new ConvexError(`Event ${args.eventId} tidak ditemukan`);
    }
    const lines = await buildJournalLines(ctx, args.lines);
    const id = args.id ?? newId("je");
    const dupId = await ctx.db
      .query("journalEntries")
      .withIndex("by_appId", (q) => q.eq("id", id))
      .unique();
    if (dupId) return id; // idempotent retry
    const number = await nextJournalNumber(ctx, period);
    const doc: Omit<Doc<"journalEntries">, "_id" | "_creationTime"> = {
      id,
      number,
      date,
      period,
      description,
      sourceType: args.sourceType ?? "manual",
      sourceId: args.sourceId,
      eventId: args.eventId,
      status: "Posted",
      lines,
    };
    await ctx.db.insert("journalEntries", doc);
    return id;
  },
});

/** Nomor reversal: REV<YYYYMM><seq pad3>, urut dari suffix terbesar. */
async function nextReversalNumber(ctx: MutationCtx, period: string) {
  const prefix = `REV${period.replace("-", "")}`;
  const rows = await ctx.db
    .query("journalEntries")
    .withIndex("by_period", (q) => q.eq("period", period))
    .collect();
  let max = 0;
  for (const row of rows) {
    if (!row.number.startsWith(prefix)) continue;
    const suffix = Number(row.number.slice(prefix.length));
    if (Number.isFinite(suffix) && suffix > max) max = suffix;
  }
  return `${prefix}${String(max + 1).padStart(3, "0")}`;
}

/**
 * Reverse jurnal — parity ReversalDialog/reverseJournalsFor.
 * Entri asal → status Reversed + reversedBy; entri baru sourceType "reversal"
 * dengan debit/kredit tertukar. Periode pembalik = periode tanggal reversal
 * (konsisten journal.ts & stage-action; ReversalDialog lama mewarisi period
 * asal — dianggap bug). Periode reversal yang Closed ditolak.
 */
export const reverse = mutation({
  args: {
    journalId: v.string(),
    date: v.string(),
    reason: v.string(),
  },
  handler: async (ctx, args) => {
    const original = await ctx.db
      .query("journalEntries")
      .withIndex("by_appId", (q) => q.eq("id", args.journalId))
      .unique();
    if (!original) throw new ConvexError(`Jurnal ${args.journalId} tidak ditemukan`);
    if (original.id.startsWith(AUTO_PREFIX)) {
      throw new ConvexError("Jurnal otomatis tidak bisa direverse manual");
    }
    if (original.status === "Reversed") {
      throw new ConvexError("Jurnal sudah pernah direverse");
    }
    if (original.status !== "Posted") {
      throw new ConvexError("Hanya jurnal Posted yang bisa direverse");
    }
    const reason = requireText(args.reason, "Alasan reversal");
    const reversalDate = requireDate(args.date, "Tanggal reversal");
    const period = periodOfDate(reversalDate);
    if (!isPeriod(period)) {
      throw new ConvexError(`Tanggal reversal ${reversalDate} tidak valid`);
    }
    if (await isClosedPeriod(ctx, period)) {
      throw new ConvexError(`Periode ${period} sudah ditutup`);
    }
    const reversalId = newId("je");
    const number = await nextReversalNumber(ctx, period);
    const reversal: Omit<Doc<"journalEntries">, "_id" | "_creationTime"> = {
      id: reversalId,
      number,
      date: reversalDate,
      period,
      description: `Reversal: ${reason}`,
      sourceType: "reversal",
      sourceId: original.id,
      eventId: original.eventId,
      status: "Posted",
      lines: original.lines.map((line) => ({
        ...line,
        debit: line.credit,
        credit: line.debit,
      })),
    };
    await ctx.db.patch("journalEntries", original._id, {
      status: "Reversed",
      reversedBy: reversalId,
    });
    await ctx.db.insert("journalEntries", reversal);
    return reversalId;
  },
});

/**
 * Hapus jurnal — parity localStorage (baris manual boleh dihapus).
 * Entri auto:* dilindungi (audit derive tahap 3). Dalam praktik sebaiknya
 * jurnal Posted dikoreksi via reverse, bukan delete.
 */
export const remove = mutation({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("journalEntries")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Jurnal ${args.id} tidak ditemukan`);
    if (existing.id.startsWith(AUTO_PREFIX)) {
      throw new ConvexError("Jurnal otomatis tidak bisa dihapus");
    }
    // Jurnal di periode Closed membeku — koreksi lewat reversal di periode open.
    if (await isClosedPeriod(ctx, existing.period)) {
      throw new ConvexError(`Jurnal berada di periode ${existing.period} yang sudah ditutup`);
    }
    await ctx.db.delete("journalEntries", existing._id);
    return args.id;
  },
});

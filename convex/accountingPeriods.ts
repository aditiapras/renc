import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { accountingPeriodStatus } from "./schema";
import { lastDayOfPeriod, round2, today } from "./lib/common";
import { requirePeriod } from "./lib/finance";

/**
 * accountingPeriods — periode akuntansi YYYY-MM + checklist tutup buku.
 * close = ClosePeriodDialog (status Closed + closedAt); reopen untuk koreksi.
 * Periode Closed mengunci posting jurnal (dicek journalEntries & runDepreciation).
 *
 * BETA-060: checklist bukan sekadar label — tiap item punya status nyata.
 * Item `auto` dihitung dari data (rekonsiliasi bank, jurnal balance, penyusutan);
 * item manual wajib dicentang user lewat setChecklistItem. close ditolak selama
 * masih ada item blocking yang belum selesai.
 */

const checklistItem = v.object({
  label: v.string(),
  done: v.boolean(),
  key: v.optional(v.string()),
});

type ChecklistKey =
  | "reconciliation"
  | "aging"
  | "deposits"
  | "stock"
  | "depreciation"
  | "journals";

/** Definisi item baku — parity seed finance.ts, kini ber-key. */
const CHECKLIST_DEFS: { key: ChecklistKey; auto: boolean; blocking: boolean }[] = [
  { key: "reconciliation", auto: true, blocking: true },
  { key: "aging", auto: false, blocking: true },
  { key: "deposits", auto: false, blocking: true },
  { key: "stock", auto: false, blocking: false },
  { key: "depreciation", auto: true, blocking: true },
  { key: "journals", auto: true, blocking: true },
];

const DEFAULT_LABELS: Record<ChecklistKey, string> = {
  reconciliation: "Rekonsiliasi kas/bank",
  aging: "Umur piutang & utang",
  deposits: "DP & deposit",
  stock: "Stok & PDP",
  depreciation: "Penyusutan",
  journals: "Jurnal seimbang",
};

/** Label bawaan -> key, untuk mencocokkan item lama yang belum punya key. */
const LEGACY_KEY_BY_LABEL: Record<string, ChecklistKey> = Object.fromEntries(
  CHECKLIST_DEFS.map((def) => [DEFAULT_LABELS[def.key], def.key])
);

const DEFAULT_CHECKLIST = CHECKLIST_DEFS.map((def) => ({
  key: def.key,
  label: DEFAULT_LABELS[def.key],
  done: false,
}));

export type ChecklistStatusItem = {
  key?: string;
  label: string;
  done: boolean;
  /** true = status dihitung dari data, tidak bisa dicentang manual. */
  auto: boolean;
  /** true = wajib selesai sebelum periode boleh ditutup. */
  blocking: boolean;
  /** Catatan singkat bila auto-check gagal (mis. jumlah baris belum matched). */
  detail?: string;
};

type Ctx = QueryCtx | MutationCtx;

async function findPeriod(ctx: Ctx, period: string) {
  return ctx.db
    .query("accountingPeriods")
    .withIndex("by_period", (q) => q.eq("period", period))
    .unique();
}

/** Cek otomatis per item — hanya untuk key yang `auto`. */
async function autoChecks(
  ctx: Ctx,
  period: string
): Promise<Partial<Record<ChecklistKey, { done: boolean; detail?: string }>>> {
  const from = `${period}-01`;
  const to = lastDayOfPeriod(period);
  const result: Partial<
    Record<ChecklistKey, { done: boolean; detail?: string }>
  > = {};

  // Rekonsiliasi kas/bank: semua mutasi rekening koran dalam periode harus matched.
  const statementLines = await ctx.db
    .query("bankStatementLines")
    .withIndex("by_date", (q) => q.gte("date", from).lte("date", to))
    .collect();
  const unreconciled = statementLines.filter((line) => line.status !== "matched");
  result.reconciliation = {
    done: unreconciled.length === 0,
    detail:
      unreconciled.length > 0
        ? `${unreconciled.length} baris mutasi belum matched`
        : undefined,
  };

  // Jurnal seimbang: seluruh jurnal aktif periode ini debit = credit.
  const journals = await ctx.db
    .query("journalEntries")
    .withIndex("by_period", (q) => q.eq("period", period))
    .collect();
  const unbalanced = journals.filter((entry) => {
    if (entry.status === "Reversed") return false;
    const debit = round2(entry.lines.reduce((sum, line) => sum + line.debit, 0));
    const credit = round2(entry.lines.reduce((sum, line) => sum + line.credit, 0));
    return debit !== credit;
  });
  result.journals = {
    done: unbalanced.length === 0,
    detail:
      unbalanced.length > 0
        ? `${unbalanced.length} jurnal tidak balance`
        : undefined,
  };

  // Penyusutan: aset yang sudah jatuh tempo penyusutan periode ini punya entri.
  const [assets, depEntries] = await Promise.all([
    ctx.db.query("assets").collect(),
    ctx.db
      .query("depreciationEntries")
      .withIndex("by_period", (q) => q.eq("period", period))
      .collect(),
  ]);
  const postedAssetIds = new Set(depEntries.map((entry) => entry.assetId));
  const undepr = assets.filter(
    (asset) =>
      asset.monthlyDepreciation > 0 &&
      asset.acquisitionDate <= to &&
      round2(
        asset.acquisitionCost - asset.residualValue - asset.accumulatedDepreciation
      ) > 0 &&
      !postedAssetIds.has(asset.id)
  );
  result.depreciation = {
    done: undepr.length === 0,
    detail:
      undepr.length > 0
        ? `${undepr.length} aset belum didepresiasi periode ini`
        : undefined,
  };

  return result;
}

function keyOfStoredItem(item: { label: string; key?: string }): string {
  return item.key ?? LEGACY_KEY_BY_LABEL[item.label] ?? item.label;
}

/**
 * Status checklist efektif untuk satu periode: auto dari data + manual dari
 * baris tersimpan. Item custom (label di luar definisi baku) ikut tampil
 * sebagai item manual non-blocking.
 */
async function buildChecklist(
  ctx: Ctx,
  period: string
): Promise<ChecklistStatusItem[]> {
  const [auto, existing] = await Promise.all([
    autoChecks(ctx, period),
    findPeriod(ctx, period),
  ]);
  const stored = existing?.checklist ?? [];
  const storedByKey = new Map<string, { label: string; done: boolean }>();
  const extras: { label: string; done: boolean }[] = [];
  const knownKeys = new Set<string>(CHECKLIST_DEFS.map((def) => def.key));
  for (const item of stored) {
    const key = keyOfStoredItem(item);
    if (knownKeys.has(key) && !storedByKey.has(key)) {
      storedByKey.set(key, item);
    } else {
      extras.push({ label: item.label, done: item.done });
    }
  }
  const items: ChecklistStatusItem[] = CHECKLIST_DEFS.map((def) => {
    const storedItem = storedByKey.get(def.key);
    if (def.auto) {
      const check = auto[def.key] ?? { done: false };
      return {
        key: def.key,
        label: storedItem?.label ?? DEFAULT_LABELS[def.key],
        done: check.done,
        auto: true,
        blocking: def.blocking,
        detail: check.detail,
      };
    }
    return {
      key: def.key,
      label: storedItem?.label ?? DEFAULT_LABELS[def.key],
      done: storedItem?.done ?? false,
      auto: false,
      blocking: def.blocking,
    };
  });
  for (const extra of extras) {
    items.push({
      key: extra.label,
      label: extra.label,
      done: extra.done,
      auto: false,
      blocking: false,
    });
  }
  return items;
}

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

/** BETA-060: status nyata per item checklist untuk satu periode. */
export const checklistStatus = query({
  args: { period: v.string() },
  handler: async (ctx, args) => {
    const period = requirePeriod(args.period, "Periode");
    return buildChecklist(ctx, period);
  },
});

/** Centang item checklist manual ( aging, deposit, stok/PDP, item custom ). */
export const setChecklistItem = mutation({
  args: {
    period: v.string(),
    key: v.string(),
    done: v.boolean(),
  },
  handler: async (ctx, args) => {
    const period = requirePeriod(args.period, "Periode");
    const key = args.key.trim();
    if (!key) throw new ConvexError("Item checklist wajib diisi");
    const existing = await findPeriod(ctx, period);
    if (existing?.status === "Closed") {
      throw new ConvexError(
        `Periode ${period} sudah ditutup — checklist dibekukan`
      );
    }
    const base =
      existing?.checklist ??
      DEFAULT_CHECKLIST.map((item) => ({ ...item }));
    let matched = false;
    const checklist = base.map((item) => {
      if (keyOfStoredItem(item) === key) {
        matched = true;
        return { ...item, done: args.done };
      }
      return item;
    });
    if (!matched) {
      checklist.push({ key, label: key, done: args.done });
    }
    if (existing) {
      await ctx.db.patch("accountingPeriods", existing._id, { checklist });
    } else {
      await ctx.db.insert("accountingPeriods", {
        period,
        status: "Open",
        checklist,
      });
    }
    return period;
  },
});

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
        key: item.key?.trim() || undefined,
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

/**
 * Tutup periode — BETA-060: digate checklist nyata. Item blocking harus
 * selesai (auto terhitung dari data, manual sudah dicentang); snapshot
 * checklist yang tersimpan mencerminkan status saat tutup.
 */
export const close = mutation({
  args: {
    period: v.string(),
    date: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const period = requirePeriod(args.period, "Periode");
    const existing = await findPeriod(ctx, period);
    if (existing?.status === "Closed") {
      throw new ConvexError(`Periode ${period} sudah ditutup`);
    }
    const items = await buildChecklist(ctx, period);
    const pending = items.filter((item) => item.blocking && !item.done);
    if (pending.length > 0) {
      throw new ConvexError(
        `Checklist tutup buku ${period} belum selesai: ${pending
          .map((item) => item.label)
          .join(", ")}`
      );
    }
    const closedAt = args.date || today();
    const checklist = items.map((item) => ({
      key: item.key,
      label: item.label,
      done: item.done,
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

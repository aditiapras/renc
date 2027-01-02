import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { newId, requireDate, requireText, round2, today } from "./lib/common";
import { assertDateOpen } from "./lib/finance";
import { prepareDb, type DeriveDb } from "./lib/derive";
import { loadDeriveDb, syncDerived } from "./lib/deriveSync";
import {
  computeDividendPreview,
  DEFAULT_DIVIDEND_POLICY,
  periodForDate,
  periodRange,
  periodsOverlap,
  splitShares,
  validateDividendPolicy,
  type DividendComputeInput,
  type DividendPolicy,
  type PeriodRange,
} from "./lib/dividend";

/**
 * Fitur Dividen — plan dividen v4.
 * - Query: dividendPreview, dividendHistory, getPolicy
 * - Mutation: decideDividend, reverseDividend, setDividendPolicy
 * Semua aktivitas (distribute / skip / reversal) tercatat di dividendDecisions;
 * distribusi membuat cashTransactions tipe `dividend` (auto jurnal Dr 3200 / Cr 1100),
 * reversal membuat cashTransactions tipe `dividend_reversal` (auto jurnal Dr 1100 / Cr 3200).
 */

const SETTINGS_DEFAULTS = {
  currency: "IDR" as const,
  timezone: "Asia/Jakarta",
  capitalizationThreshold: 1_000_000,
  dpPolicy: "forfeited" as const,
  depreciationTreatment: "period_expense" as const,
  revenueRecognition: "on_service_completion" as const,
  inventoryValuation: "moving_average" as const,
};

type SettingsDoc = Doc<"settings"> | null;

/**
 * Prasyarat wajib sebelum `dividendPolicy.enabled` boleh true (plan v4 §7).
 * Ubah ke true HANYA setelah keduanya benar-benar selesai:
 * 1. hppJournalFix — actualAmount budget line masuk HPP dengan jurnal Dr PDP
 *    (sekarang HPP memuat actualAmount tanpa jurnal PDP → pool laba bias).
 * 2. auth — auth + role Convex aktif (saat ini semua mutation publik).
 */
export const DIVIDEND_PREREQUISITES = {
  hppJournalFix: false,
  auth: false,
} as const;

/**
 * SEMENTARA — paksa aktif sebelum prasyarat plan §7 selesai (keputusan Bos,
 * 2027-01-02). Pool laba bisa bias karena jurnal HPP/PDP belum fix; anggap
 * angka preview sebagai simulasi. Kembalikan ke false setelah hppJournalFix
 * dan auth benar-benar selesai.
 */
const DIVIDEND_FORCE_ENABLE = true;

function prerequisitesMet() {
  return (
    DIVIDEND_FORCE_ENABLE ||
    (DIVIDEND_PREREQUISITES.hppJournalFix && DIVIDEND_PREREQUISITES.auth)
  );
}

export function resolvePolicy(settings: SettingsDoc): DividendPolicy {
  const raw = settings?.dividendPolicy;
  if (!raw) {
    return {
      ...DEFAULT_DIVIDEND_POLICY,
      owners: DEFAULT_DIVIDEND_POLICY.owners.map((owner) => ({ ...owner })),
    };
  }
  return {
    enabled: raw.enabled,
    frequency: raw.frequency,
    coverageMonths: raw.coverageMonths,
    billDueDays: raw.billDueDays,
    minCashReserve: raw.minCashReserve,
    monthlyOpexEstimate: raw.monthlyOpexEstimate,
    opexMode: raw.opexMode === "manual" ? "manual" : "auto",
    owners: raw.owners.map((owner) => ({ name: owner.name, pct: owner.pct })),
  };
}

type Ctx = { db: QueryCtx["db"] };

async function buildPreview(
  ctx: Ctx,
  asOf: string,
  requestedPeriod?: string
): Promise<{
  policy: DividendPolicy;
  range: PeriodRange;
  period: string;
  data: ReturnType<typeof computeDividendPreview>;
  prepared: DeriveDb;
}> {
  const settings = await ctx.db.query("settings").first();
  const policy = resolvePolicy(settings);
  const period = requestedPeriod ?? periodForDate(asOf, policy.frequency);
  const range = periodRange(period, policy.frequency);
  if (!range) {
    throw new ConvexError(
      `Format periode "${period}" tidak sesuai frekuensi ${policy.frequency}`
    );
  }
  const prepared = prepareDb(await loadDeriveDb(ctx));
  const input: DividendComputeInput = {
    asOf,
    period,
    policy,
    journalEntries: prepared.journalEntries,
    cashAccounts: prepared.cashAccounts,
    cashTransactions: prepared.cashTransactions,
    events: prepared.events,
    vendorBills: prepared.vendorBills,
    customerInvoices: prepared.customerInvoices,
    receipts: prepared.receipts,
    rentalOrders: prepared.rentalOrders,
  };
  return {
    policy,
    range,
    period,
    data: computeDividendPreview(input),
    prepared,
  };
}

// ---------- Queries ----------

export const getPolicy = query({
  args: {},
  handler: async (ctx) => ({
    ...resolvePolicy(await ctx.db.query("settings").first()),
    prerequisites: {
      ...DIVIDEND_PREREQUISITES,
      met: prerequisitesMet(),
      forced: DIVIDEND_FORCE_ENABLE,
    },
  }),
});

export const dividendPreview = query({
  args: {
    period: v.optional(v.string()),
    asOf: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const asOf =
      args.asOf && /^\d{4}-\d{2}-\d{2}$/.test(args.asOf) ? args.asOf : today();
    const settings = await ctx.db.query("settings").first();
    const policy = resolvePolicy(settings);
    const period = args.period ?? periodForDate(asOf, policy.frequency);
    const range = periodRange(period, policy.frequency);
    if (!range) {
      throw new ConvexError(
        `Format periode "${period}" tidak sesuai frekuensi ${policy.frequency}`
      );
    }
    const { data, prepared } = await buildPreview(ctx, asOf, period);

    const decisions = await ctx.db.query("dividendDecisions").collect();
    const blockingDecision =
      decisions.find(
        (decision) =>
          decision.status === "distributed" &&
          periodsOverlap(
            {
              periodStart: decision.periodStart,
              periodEnd: decision.periodEnd,
            },
            range
          )
      ) ?? null;
    const periodDecision =
      decisions
        .filter((decision) => decision.period === period)
        .sort(
          (a, b) =>
            b._creationTime - a._creationTime || b.date.localeCompare(a.date)
        )[0] ?? null;

    return {
      ...data,
      policy,
      prerequisites: {
        ...DIVIDEND_PREREQUISITES,
        met: prerequisitesMet(),
        forced: DIVIDEND_FORCE_ENABLE,
      },
      decision: blockingDecision ?? periodDecision,
      blockingDecision,
      periodDecision,
      // Ringkas untuk UI: saldo rekening sumber sudah termasuk di cashByAccount.
      cashAccounts: prepared.cashAccounts.map((account) => ({
        id: account.id,
        name: account.name,
      })),
    };
  },
});

export const dividendHistory = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query("dividendDecisions").collect();
    return rows.sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        b._creationTime - a._creationTime ||
        b.period.localeCompare(a.period)
    );
  },
});

// ---------- Mutations ----------

export const setDividendPolicy = mutation({
  args: {
    enabled: v.boolean(),
    frequency: v.union(
      v.literal("monthly"),
      v.literal("quarterly"),
      v.literal("yearly")
    ),
    coverageMonths: v.number(),
    billDueDays: v.number(),
    minCashReserve: v.number(),
    monthlyOpexEstimate: v.number(),
    opexMode: v.optional(v.union(v.literal("auto"), v.literal("manual"))),
    owners: v.array(
      v.object({
        name: v.string(),
        pct: v.number(),
      })
    ),
  },
  handler: async (ctx, args) => {
    const currentSettings = await ctx.db.query("settings").first();
    const currentPolicy = resolvePolicy(currentSettings);
    const next: DividendPolicy = {
      enabled: args.enabled,
      frequency: args.frequency,
      coverageMonths: args.coverageMonths,
      billDueDays: round2(args.billDueDays),
      minCashReserve: round2(args.minCashReserve),
      monthlyOpexEstimate: round2(args.monthlyOpexEstimate),
      opexMode: args.opexMode ?? "auto",
      owners: args.owners.map((owner) => ({
        name: owner.name.trim(),
        pct: round2(owner.pct),
      })),
    };
    const errors = validateDividendPolicy(next);
    if (errors.length > 0) throw new ConvexError(errors.join("; "));
    if (next.enabled && !prerequisitesMet()) {
      throw new ConvexError(
        "Kebijakan dividen belum bisa diaktifkan: perbaikan jurnal HPP/PDP dan auth + role belum selesai (plan §7)"
      );
    }

    // Ganti frekuensi tidak boleh membuat periode keputusan distributed beririsan.
    if (next.frequency !== currentPolicy.frequency) {
      const distributed = await ctx.db
        .query("dividendDecisions")
        .withIndex("by_status", (q) => q.eq("status", "distributed"))
        .collect();
      if (distributed.length > 0) {
        const ranges: PeriodRange[] = [];
        for (const decision of distributed) {
          const range = periodRange(decision.period, next.frequency);
          if (!range) {
            throw new ConvexError(
              `Frekuensi tidak bisa diubah: periode keputusan lama "${decision.period}" tidak valid untuk frekuensi baru`
            );
          }
          ranges.push(range);
        }
        for (let i = 0; i < ranges.length; i++) {
          for (let j = i + 1; j < ranges.length; j++) {
            if (periodsOverlap(ranges[i], ranges[j])) {
              throw new ConvexError(
                "Frekuensi tidak bisa diubah: periode keputusan dividen lama akan beririsan"
              );
            }
          }
        }
      }
    }

    if (currentSettings) {
      await ctx.db.patch("settings", currentSettings._id, { dividendPolicy: next });
    } else {
      await ctx.db.insert("settings", { ...SETTINGS_DEFAULTS, dividendPolicy: next });
    }
    // billDueDays ikut memengaruhi jatuh tempo tagihan otomatis vendor.
    await syncDerived(ctx);
    return next;
  },
});

export const decideDividend = mutation({
  args: {
    period: v.string(),
    action: v.union(v.literal("distribute"), v.literal("skip")),
    amount: v.optional(v.number()),
    accountId: v.optional(v.string()),
    date: v.string(),
    notes: v.optional(v.string()),
    force: v.optional(v.boolean()),
    requestId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const date = requireDate(args.date, "Tanggal keputusan");
    await assertDateOpen(ctx, date, "Tanggal keputusan");

    if (args.requestId) {
      const duplicate = await ctx.db
        .query("dividendDecisions")
        .withIndex("by_requestId", (q) => q.eq("requestId", args.requestId!))
        .first();
      if (duplicate) return duplicate.id;
    }

    const settings = await ctx.db.query("settings").first();
    const policy = resolvePolicy(settings);
    if (!policy.enabled) {
      throw new ConvexError(
        "Kebijakan dividen belum diaktifkan — aktifkan dulu di Pengaturan → Dividen"
      );
    }
    // Defense-in-depth: walau policy.enabled tersimpan true, keputusan baru
    // tetap ditolak selama prasyarat plan §7 belum selesai.
    if (!prerequisitesMet()) {
      throw new ConvexError(
        "Fitur dividen belum bisa dipakai: perbaikan jurnal HPP/PDP dan auth + role belum selesai (plan §7)"
      );
    }
    const range = periodRange(args.period, policy.frequency);
    if (!range) {
      throw new ConvexError(
        `Format periode "${args.period}" tidak sesuai frekuensi ${policy.frequency}`
      );
    }
    const notes = args.notes?.trim() || undefined;
    const decisions = await ctx.db.query("dividendDecisions").collect();

    // Hanya keputusan `distributed` yang memblokir (termasuk periode yang beririsan).
    const blocking = decisions.find(
      (decision) =>
        decision.status === "distributed" &&
        periodsOverlap(
          { periodStart: decision.periodStart, periodEnd: decision.periodEnd },
          range
        )
    );
    if (blocking) {
      throw new ConvexError(
        `Periode ${args.period} beririsan dengan dividen ${blocking.period} yang sudah dibagikan`
      );
    }

    const sameSkipped = decisions.find(
      (decision) => decision.period === args.period && decision.status === "skipped"
    );

    if (args.action === "skip") {
      if (sameSkipped) {
        await ctx.db.patch("dividendDecisions", sameSkipped._id, {
          date,
          notes,
          periodStart: range.periodStart,
          periodEnd: range.periodEnd,
          requestId: args.requestId ?? newId("req"),
        });
        return sameSkipped.id;
      }
      const id = newId("dvd");
      await ctx.db.insert("dividendDecisions", {
        id,
        period: args.period,
        periodStart: range.periodStart,
        periodEnd: range.periodEnd,
        status: "skipped",
        date,
        totalAmount: 0,
        shares: [],
        notes,
        force: false,
        cashTransactionIds: [],
        requestId: args.requestId ?? newId("req"),
      });
      return id;
    }

    // ----- distribute -----
    const amount = round2(args.amount ?? 0);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new ConvexError("Nominal dividen harus lebih dari 0");
    }
    if (!args.accountId) {
      throw new ConvexError("Rekening sumber dividen wajib dipilih");
    }
    const account = await ctx.db
      .query("cashAccounts")
      .withIndex("by_appId", (q) => q.eq("id", args.accountId!))
      .unique();
    if (!account) throw new ConvexError(`Rekening ${args.accountId} tidak ditemukan`);

    // Recompute otoritatif di server — klien tidak menentukan batas.
    const { data } = await buildPreview(ctx, date, args.period);
    const accountBalance =
      data.cashByAccount.find((row) => row.accountId === args.accountId)?.balance ?? 0;
    const ceiling = Math.min(data.pool.pool, accountBalance, data.kasTotal);
    if (amount > ceiling + 0.005) {
      throw new ConvexError(
        `Nominal melebihi batas aman yang bisa dibagikan (${ceiling})`
      );
    }
    if (amount > data.suggested + 0.005) {
      if (!args.force) {
        throw new ConvexError(
          `Nominal melebihi saran (${data.suggested}). Centang force dan isi catatan untuk override gate forecast`
        );
      }
      if (!notes) {
        throw new ConvexError("Catatan wajib diisi saat override gate forecast (force)");
      }
    }

    const shares = splitShares(amount, policy.owners).filter(
      (share) => share.amount > 0.005
    );
    // Revisi skip→distribute memakai id keputusan lama; reference transaksi
    // harus menunjuk id yang benar-benar tersimpan.
    const effectiveDecisionId = sameSkipped?.id ?? newId("dvd");
    const cashTransactionIds: string[] = [];
    for (const share of shares) {
      const txId = newId("cash");
      await ctx.db.insert("cashTransactions", {
        id: txId,
        date,
        type: "dividend",
        accountId: args.accountId,
        amount: share.amount,
        description: `Dividen ${args.period} — ${share.ownerName}`,
        counterparty: share.ownerName,
        reference: effectiveDecisionId,
        status: "posted",
        cashFlowCategory: "financing",
      });
      cashTransactionIds.push(txId);
    }

    if (sameSkipped) {
      // Skip periode persis sama boleh direvisi menjadi distribute — ganti catatan skip.
      await ctx.db.patch("dividendDecisions", sameSkipped._id, {
        status: "distributed",
        date,
        periodStart: range.periodStart,
        periodEnd: range.periodEnd,
        totalAmount: amount,
        shares,
        accountId: args.accountId,
        notes,
        force: args.force ?? false,
        cashTransactionIds,
        reversalTransactionIds: undefined,
        reversalDate: undefined,
        reversalNotes: undefined,
        requestId: args.requestId ?? newId("req"),
      });
    } else {
      await ctx.db.insert("dividendDecisions", {
        id: effectiveDecisionId,
        period: args.period,
        periodStart: range.periodStart,
        periodEnd: range.periodEnd,
        status: "distributed",
        date,
        totalAmount: amount,
        shares,
        accountId: args.accountId,
        notes,
        force: args.force ?? false,
        cashTransactionIds,
        reversalTransactionIds: [],
        requestId: args.requestId ?? newId("req"),
      });
    }
    await syncDerived(ctx);
    return effectiveDecisionId;
  },
});

export const reverseDividend = mutation({
  args: {
    decisionId: v.string(),
    reversalDate: v.string(),
    notes: v.string(),
    requestId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const decision = await ctx.db
      .query("dividendDecisions")
      .withIndex("by_appId", (q) => q.eq("id", args.decisionId))
      .unique();
    if (!decision) throw new ConvexError(`Keputusan dividen ${args.decisionId} tidak ditemukan`);
    if (decision.status === "reversed") return decision.id; // idempotent retry
    if (decision.status !== "distributed") {
      throw new ConvexError("Reversal hanya bisa untuk keputusan berstatus distributed");
    }
    const reversalDate = requireDate(args.reversalDate, "Tanggal reversal");
    await assertDateOpen(ctx, reversalDate, "Tanggal reversal");
    const notes = requireText(args.notes, "Alasan reversal");

    const reversalTransactionIds: string[] = [];
    for (let index = 0; index < decision.shares.length; index++) {
      const share = decision.shares[index];
      const originalId = decision.cashTransactionIds[index];
      const original = originalId
        ? await ctx.db
            .query("cashTransactions")
            .withIndex("by_appId", (q) => q.eq("id", originalId))
            .unique()
        : null;
      if (!original) {
        throw new ConvexError(
          `Transaksi kas asal untuk ${share.ownerName} tidak ditemukan — reversal dibatalkan`
        );
      }
      const txId = newId("cash");
      await ctx.db.insert("cashTransactions", {
        id: txId,
        date: reversalDate,
        type: "dividend_reversal",
        accountId: original.accountId,
        amount: original.amount,
        description: `Reversal dividen ${decision.period} — ${share.ownerName}`,
        counterparty: original.counterparty ?? share.ownerName,
        reference: original.id,
        status: "posted",
        cashFlowCategory: "financing",
      });
      reversalTransactionIds.push(txId);
    }

    await ctx.db.patch("dividendDecisions", decision._id, {
      status: "reversed",
      reversalTransactionIds,
      reversalDate,
      reversalNotes: notes,
    });
    await syncDerived(ctx);
    return decision.id;
  },
});

// Ekspor tipe bantu agar file lain (test/tipe FE) bisa memakai nama yang sama.
export type DividendDecisionDoc = Doc<"dividendDecisions">;

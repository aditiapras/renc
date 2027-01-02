import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import {
  cashFlowCategory,
  cashTransactionStatus,
  cashTransactionType,
} from "./schema";
import { assertPositive, newId, requireDate, requireText, round2 } from "./lib/common";
import { assertDateOpen, isClosedPeriod, periodOfDate } from "./lib/finance";
import { paginationOptsValidator } from "convex/server";

/**
 * cashTransactions — tulang punggung kas/bank.
 * create memecah transfer fee jadi transaksi payment kedua (parity
 * TransactionFormSheet). cashFlowCategory diturunkan dari type.
 * remove hanya untuk status draft/needs_review — posted/reversed tidak
 * boleh dihapus (docs skill: jangan hapus dokumen keuangan).
 */

export const list = query({
  args: {
    accountId: v.optional(v.string()),
    eventId: v.optional(v.string()),
    vendorId: v.optional(v.string()),
    customerId: v.optional(v.string()),
    billId: v.optional(v.string()),
    type: v.optional(cashTransactionType),
    status: v.optional(cashTransactionStatus),
    fromDate: v.optional(v.string()),
    toDate: v.optional(v.string()),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, args) => {
    const table = ctx.db.query("cashTransactions");
    let ordered;
    if (args.billId) {
      ordered = table.withIndex("by_billId", (q) => q.eq("billId", args.billId!));
    } else if (args.customerId) {
      ordered = table.withIndex("by_customerId", (q) => q.eq("customerId", args.customerId!));
    } else if (args.vendorId) {
      ordered = table.withIndex("by_vendorId", (q) => q.eq("vendorId", args.vendorId!));
    } else if (args.eventId) {
      ordered = table.withIndex("by_eventId", (q) => q.eq("eventId", args.eventId!));
    } else if (args.accountId) {
      ordered = table.withIndex("by_accountId", (q) => q.eq("accountId", args.accountId!));
    } else if (args.fromDate || args.toDate) {
      const from = args.fromDate;
      const to = args.toDate;
      ordered = table.withIndex("by_date", (q) =>
        from && to
          ? q.gte("date", from).lte("date", to)
          : from
            ? q.gte("date", from)
            : q.lte("date", to!)
      );
    } else {
      ordered = table;
    }
    let filtered = ordered;
    if (args.type) {
      filtered = filtered.filter((q) => q.eq(q.field("type"), args.type));
    }
    if (args.status) {
      filtered = filtered.filter((q) => q.eq(q.field("status"), args.status));
    }
    return filtered.paginate(args.paginationOpts);
  },
});

export const get = query({
  args: { id: v.string() },
  handler: async (ctx, args) =>
    ctx.db
      .query("cashTransactions")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique(),
});

function flowCategoryFor(type: Doc<"cashTransactions">["type"]) {
  if (type === "transfer") return "transfer" as const;
  if (type === "capital" || type === "dividend" || type === "dividend_reversal") {
    return "financing" as const;
  }
  return "operating" as const;
}

const DIVIDEND_TYPES = new Set(["dividend", "dividend_reversal"]);

/** Transaksi dividen hanya boleh lahir dari fitur Dividen (gate kebijakan). */
async function assertNotDividendManaged(
  ctx: MutationCtx,
  tx: { id: string; type: string }
) {
  if (DIVIDEND_TYPES.has(tx.type)) {
    throw new ConvexError(
      "Transaksi dividen tidak bisa diubah manual — gunakan fitur Dividen / Reversal Dividen"
    );
  }
  const decisions = await ctx.db.query("dividendDecisions").collect();
  const managed = decisions.some(
    (decision) =>
      decision.cashTransactionIds.includes(tx.id) ||
      (decision.reversalTransactionIds ?? []).includes(tx.id)
  );
  if (managed) {
    throw new ConvexError(
      "Transaksi ini tercatat pada keputusan dividen — tidak bisa diubah atau dihapus"
    );
  }
}

async function assertRefsExist(
  ctx: MutationCtx,
  refs: {
    accountId: string;
    toAccountId?: string;
    eventId?: string;
    vendorId?: string;
    customerId?: string;
    billId?: string;
  }
) {
  const account = await ctx.db
    .query("cashAccounts")
    .withIndex("by_appId", (q) => q.eq("id", refs.accountId))
    .unique();
  if (!account) throw new ConvexError(`Rekening ${refs.accountId} tidak ditemukan`);
  if (refs.toAccountId) {
    if (refs.toAccountId === refs.accountId) {
      throw new ConvexError("Rekening tujuan transfer harus beda dari sumber");
    }
    const to = await ctx.db
      .query("cashAccounts")
      .withIndex("by_appId", (q) => q.eq("id", refs.toAccountId!))
      .unique();
    if (!to) throw new ConvexError(`Rekening tujuan ${refs.toAccountId} tidak ditemukan`);
  }
  if (refs.eventId) {
    const event = await ctx.db
      .query("events")
      .withIndex("by_appId", (q) => q.eq("id", refs.eventId!))
      .unique();
    if (!event) throw new ConvexError(`Event ${refs.eventId} tidak ditemukan`);
  }
  if (refs.vendorId) {
    const vendor = await ctx.db
      .query("vendors")
      .withIndex("by_appId", (q) => q.eq("id", refs.vendorId!))
      .unique();
    if (!vendor) throw new ConvexError(`Vendor ${refs.vendorId} tidak ditemukan`);
  }
  if (refs.customerId) {
    const customer = await ctx.db
      .query("customers")
      .withIndex("by_appId", (q) => q.eq("id", refs.customerId!))
      .unique();
    if (!customer) throw new ConvexError(`Customer ${refs.customerId} tidak ditemukan`);
  }
  if (refs.billId) {
    const bill = await ctx.db
      .query("vendorBills")
      .withIndex("by_appId", (q) => q.eq("id", refs.billId!))
      .unique();
    if (!bill) throw new ConvexError(`Tagihan ${refs.billId} tidak ditemukan`);
  }
}

/**
 * Create transaksi kas — parity TransactionFormSheet.
 * Transfer dengan transferFee menghasilkan dua baris (transfer + fee payment).
 * Idempotent: arg `id` opsional dipakai sebagai id transaksi utama; bila sudah
 * ada, return id lama tanpa menulis ulang (retry aman).
 */
export const create = mutation({
  args: {
    id: v.optional(v.string()),
    date: v.string(),
    type: cashTransactionType,
    accountId: v.string(),
    toAccountId: v.optional(v.string()),
    amount: v.number(),
    transferFee: v.optional(v.number()),
    description: v.string(),
    counterparty: v.optional(v.string()),
    eventId: v.optional(v.string()),
    vendorId: v.optional(v.string()),
    customerId: v.optional(v.string()),
    reference: v.optional(v.string()),
    billId: v.optional(v.string()),
    status: v.optional(cashTransactionStatus),
  },
  handler: async (ctx, args) => {
    if (DIVIDEND_TYPES.has(args.type)) {
      throw new ConvexError(
        "Dividen hanya bisa dicatat lewat fitur Dividen (Kebijakan Dividen)"
      );
    }
    const description = requireText(args.description, "Deskripsi transaksi");
    const date = requireDate(args.date, "Tanggal transaksi");
    await assertDateOpen(ctx, date, "Tanggal transaksi");
    const amount = assertPositive(args.amount, "Nominal transaksi");
    if (args.type === "transfer" && !args.toAccountId) {
      throw new ConvexError("Transfer wajib pilih rekening tujuan");
    }
    const fee = round2(args.transferFee ?? 0);
    if (fee < 0) throw new ConvexError("Biaya transfer tidak boleh negatif");
    await assertRefsExist(ctx, {
      accountId: args.accountId,
      toAccountId: args.type === "transfer" ? args.toAccountId : undefined,
      eventId: args.eventId,
      vendorId: args.vendorId,
      customerId: args.customerId,
      billId: args.billId,
    });
    const id = args.id ?? newId("cash");
    const dupId = await ctx.db
      .query("cashTransactions")
      .withIndex("by_appId", (q) => q.eq("id", id))
      .unique();
    if (dupId) return id; // idempotent retry
    const base = {
      date,
      accountId: args.accountId,
      description,
      counterparty: args.counterparty?.trim() || undefined,
      eventId: args.eventId,
      vendorId: args.vendorId,
      customerId: args.customerId,
      reference: args.reference?.trim() || undefined,
      billId: args.billId,
      status: args.status ?? ("posted" as const),
    };
    const doc: Omit<Doc<"cashTransactions">, "_id" | "_creationTime"> = {
      ...base,
      id,
      type: args.type,
      toAccountId: args.type === "transfer" ? args.toAccountId : undefined,
      amount,
      cashFlowCategory: flowCategoryFor(args.type),
    };
    await ctx.db.insert("cashTransactions", doc);
    if (args.type === "transfer" && fee > 0) {
      await ctx.db.insert("cashTransactions", {
        ...base,
        id: newId("cash"),
        type: "payment",
        toAccountId: undefined,
        amount: fee,
        description: `Biaya transfer: ${description}`,
        cashFlowCategory: "operating",
      });
    }
    return id;
  },
});

export const update = mutation({
  args: {
    id: v.string(),
    date: v.optional(v.string()),
    type: v.optional(cashTransactionType),
    accountId: v.optional(v.string()),
    toAccountId: v.optional(v.string()),
    amount: v.optional(v.number()),
    description: v.optional(v.string()),
    counterparty: v.optional(v.string()),
    eventId: v.optional(v.string()),
    vendorId: v.optional(v.string()),
    customerId: v.optional(v.string()),
    reference: v.optional(v.string()),
    billId: v.optional(v.string()),
    status: v.optional(cashTransactionStatus),
    cashFlowCategory: v.optional(cashFlowCategory),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("cashTransactions")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Transaksi ${args.id} tidak ditemukan`);
    if (args.type !== undefined && DIVIDEND_TYPES.has(args.type)) {
      throw new ConvexError(
        "Dividen hanya bisa dicatat lewat fitur Dividen (Kebijakan Dividen)"
      );
    }
    // Semua edit pada transaksi dividen (nominal, tanggal, rekening, status, dll.) ditolak.
    await assertNotDividendManaged(ctx, { id: existing.id, type: existing.type });
    // Transaksi di periode Closed membeku — jurnal auto-nya tidak berubah.
    if (await isClosedPeriod(ctx, periodOfDate(existing.date))) {
      throw new ConvexError(
        `Transaksi berada di periode ${periodOfDate(existing.date)} yang sudah ditutup`
      );
    }
    const mergedType = args.type ?? existing.type;
    const mergedAccountId = args.accountId ?? existing.accountId;
    const mergedToAccountId =
      args.toAccountId !== undefined
        ? args.toAccountId || undefined
        : mergedType === "transfer"
          ? existing.toAccountId
          : undefined;
    if (args.type !== undefined || args.accountId !== undefined || args.toAccountId !== undefined) {
      if (mergedType === "transfer" && !mergedToAccountId) {
        throw new ConvexError("Transfer wajib pilih rekening tujuan");
      }
      await assertRefsExist(ctx, {
        accountId: mergedAccountId,
        toAccountId: mergedType === "transfer" ? mergedToAccountId : undefined,
        eventId: args.eventId ?? existing.eventId,
        vendorId: args.vendorId ?? existing.vendorId,
        customerId: args.customerId ?? existing.customerId,
        billId: args.billId ?? existing.billId,
      });
    } else if (
      args.eventId !== undefined ||
      args.vendorId !== undefined ||
      args.customerId !== undefined ||
      args.billId !== undefined
    ) {
      await assertRefsExist(ctx, {
        accountId: mergedAccountId,
        eventId: args.eventId ?? existing.eventId,
        vendorId: args.vendorId ?? existing.vendorId,
        customerId: args.customerId ?? existing.customerId,
        billId: args.billId ?? existing.billId,
      });
    }
    const patch: Partial<Omit<Doc<"cashTransactions">, "_id" | "_creationTime">> = {};
    if (args.date !== undefined) {
      patch.date = requireDate(args.date, "Tanggal transaksi");
      await assertDateOpen(ctx, patch.date, "Tanggal transaksi");
    }
    if (args.type !== undefined) patch.type = args.type;
    if (args.accountId !== undefined) patch.accountId = args.accountId;
    if (args.toAccountId !== undefined) {
      patch.toAccountId = mergedType === "transfer" ? mergedToAccountId : undefined;
    }
    if (args.amount !== undefined) patch.amount = assertPositive(args.amount, "Nominal transaksi");
    if (args.description !== undefined) {
      patch.description = requireText(args.description, "Deskripsi transaksi");
    }
    if (args.counterparty !== undefined) patch.counterparty = args.counterparty || undefined;
    if (args.eventId !== undefined) patch.eventId = args.eventId || undefined;
    if (args.vendorId !== undefined) patch.vendorId = args.vendorId || undefined;
    if (args.customerId !== undefined) patch.customerId = args.customerId || undefined;
    if (args.reference !== undefined) patch.reference = args.reference || undefined;
    if (args.billId !== undefined) patch.billId = args.billId || undefined;
    if (args.status !== undefined) patch.status = args.status;
    if (args.cashFlowCategory !== undefined) {
      patch.cashFlowCategory = args.cashFlowCategory;
    } else if (args.type !== undefined) {
      patch.cashFlowCategory = flowCategoryFor(args.type);
    }
    if (mergedType !== "transfer" && existing.toAccountId && args.toAccountId === undefined) {
      patch.toAccountId = undefined;
    }
    await ctx.db.patch("cashTransactions", existing._id, patch);
    return args.id;
  },
});

export const remove = mutation({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("cashTransactions")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Transaksi ${args.id} tidak ditemukan`);
    await assertNotDividendManaged(ctx, { id: existing.id, type: existing.type });
    // Transaksi di periode Closed tidak boleh dihapus.
    if (await isClosedPeriod(ctx, periodOfDate(existing.date))) {
      throw new ConvexError(
        `Transaksi berada di periode ${periodOfDate(existing.date)} yang sudah ditutup`
      );
    }
    // Parity localStorage: draft/perlu tinjau/reversed boleh dihapus.
    // Transaksi posted sebaiknya dikoreksi via status reversed (bukan delete).
    if (existing.status === "posted") {
      throw new ConvexError(
        "Transaksi posted tidak boleh dihapus — ubah status jadi reversed dulu"
      );
    }
    await ctx.db.delete("cashTransactions", existing._id);
    return args.id;
  },
});

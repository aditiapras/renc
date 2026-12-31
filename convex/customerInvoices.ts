import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { billInvoiceStatus } from "./schema";
import { assertPositive, newId, requireDate, requireText, round2 } from "./lib/common";
import { paginationOptsValidator } from "convex/server";

/**
 * customerInvoices — invoice/piutang customer.
 * paidAmount/status dikelola mutation alokasi (financeOps.allocateCustomerPayment);
 * baris auto:* (derive tahap 3) tidak boleh diubah/dihapus di sini.
 */

const AUTO_PREFIX = "auto-ci:";

function assertNotAuto(id: string) {
  if (id.startsWith(AUTO_PREFIX)) {
    throw new ConvexError("Invoice hasil derivasi tidak bisa diubah manual");
  }
}

export const list = query({
  args: {
    eventId: v.optional(v.string()),
    customerId: v.optional(v.string()),
    status: v.optional(billInvoiceStatus),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, args) => {
    const table = ctx.db.query("customerInvoices");
    let ordered;
    if (args.eventId) {
      ordered = table.withIndex("by_eventId", (q) => q.eq("eventId", args.eventId!));
    } else if (args.customerId) {
      ordered = table.withIndex("by_customerId", (q) => q.eq("customerId", args.customerId!));
    } else if (args.status) {
      ordered = table.withIndex("by_status", (q) => q.eq("status", args.status!));
    } else {
      ordered = table;
    }
    return ordered.paginate(args.paginationOpts);
  },
});

export const get = query({
  args: { id: v.string() },
  handler: async (ctx, args) =>
    ctx.db
      .query("customerInvoices")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique(),
});

export const create = mutation({
  args: {
    id: v.optional(v.string()),
    number: v.string(),
    eventId: v.string(),
    date: v.string(),
    dueDate: v.string(),
    termDueDate: v.optional(v.string()),
    amount: v.number(),
  },
  handler: async (ctx, args) => {
    const number = requireText(args.number, "Nomor invoice");
    const event = await ctx.db
      .query("events")
      .withIndex("by_appId", (q) => q.eq("id", args.eventId))
      .unique();
    if (!event) throw new ConvexError(`Event ${args.eventId} tidak ditemukan`);
    const clash = await ctx.db
      .query("customerInvoices")
      .withIndex("by_number", (q) => q.eq("number", number))
      .unique();
    if (clash) throw new ConvexError(`Nomor invoice ${number} sudah dipakai`);
    const amount = assertPositive(args.amount, "Nominal invoice");
    requireDate(args.date, "Tanggal invoice");
    requireDate(args.dueDate, "Jatuh tempo invoice");
    const id = args.id ?? newId("ci");
    const dupId = await ctx.db
      .query("customerInvoices")
      .withIndex("by_appId", (q) => q.eq("id", id))
      .unique();
    if (dupId) throw new ConvexError(`ID ${id} sudah dipakai`);
    // customerId diturunkan dari event — tidak bisa diinput terpisah.
    const doc: Omit<Doc<"customerInvoices">, "_id" | "_creationTime"> = {
      id,
      number,
      eventId: args.eventId,
      customerId: event.customerId,
      date: args.date,
      dueDate: args.dueDate,
      termDueDate: args.termDueDate,
      amount,
      paidAmount: 0,
      status: "unpaid",
    };
    await ctx.db.insert("customerInvoices", doc);
    return id;
  },
});

export const update = mutation({
  args: {
    id: v.string(),
    number: v.optional(v.string()),
    eventId: v.optional(v.string()),
    date: v.optional(v.string()),
    dueDate: v.optional(v.string()),
    termDueDate: v.optional(v.string()),
    amount: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    assertNotAuto(args.id);
    const existing = await ctx.db
      .query("customerInvoices")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Invoice ${args.id} tidak ditemukan`);
    const patch: Partial<Omit<Doc<"customerInvoices">, "_id" | "_creationTime">> = {};
    if (args.number !== undefined) {
      const number = requireText(args.number, "Nomor invoice");
      if (number !== existing.number) {
        const clash = await ctx.db
          .query("customerInvoices")
          .withIndex("by_number", (q) => q.eq("number", number))
          .unique();
        if (clash) throw new ConvexError(`Nomor invoice ${number} sudah dipakai`);
      }
      patch.number = number;
    }
    if (args.eventId !== undefined) {
      const event = await ctx.db
        .query("events")
        .withIndex("by_appId", (q) => q.eq("id", args.eventId!))
        .unique();
      if (!event) throw new ConvexError(`Event ${args.eventId} tidak ditemukan`);
      patch.eventId = args.eventId;
      patch.customerId = event.customerId;
    }
    if (args.date !== undefined) {
      requireDate(args.date, "Tanggal invoice");
      patch.date = args.date;
    }
    if (args.dueDate !== undefined) {
      requireDate(args.dueDate, "Jatuh tempo invoice");
      patch.dueDate = args.dueDate;
    }
    if (args.termDueDate !== undefined) {
      if (args.termDueDate) requireDate(args.termDueDate, "Jatuh tempo termin");
      patch.termDueDate = args.termDueDate || undefined;
    }
    if (args.amount !== undefined) {
      const amount = assertPositive(args.amount, "Nominal invoice");
      // QA-068: nominal baru tidak boleh di bawah yang sudah dialokasikan —
      // transaksi alokasi tetap ada, saldo piutang jadi negatif.
      if (amount < existing.paidAmount - 0.005) {
        throw new ConvexError(
          `Nominal invoice tidak boleh lebih kecil dari yang sudah dibayar (${existing.paidAmount})`
        );
      }
      patch.amount = amount;
      const paid = Math.min(existing.paidAmount, amount);
      patch.paidAmount = round2(paid);
      patch.status = paid >= amount - 0.005 ? "paid" : paid > 0 ? "partial" : "unpaid";
    }
    await ctx.db.patch("customerInvoices", existing._id, patch);
    return args.id;
  },
});

export const remove = mutation({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    assertNotAuto(args.id);
    const existing = await ctx.db
      .query("customerInvoices")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Invoice ${args.id} tidak ditemukan`);
    // QA-061: invoice yang sudah dialokasikan pembayaran tidak boleh dihapus.
    // paidAmount stored tidak ikut turun saat alokasi direversed, jadi bukti
    // hapus = transaksi alokasi yang masih posted.
    const payments = await ctx.db.query("cashTransactions").collect();
    const hasAllocation = payments.some(
      (tx) =>
        tx.status === "posted" &&
        tx.type === "receipt" &&
        tx.description === `Alokasi pembayaran ${existing.number}`
    );
    if (hasAllocation) {
      throw new ConvexError("Invoice sudah dialokasikan pembayaran — tidak bisa dihapus");
    }
    await ctx.db.delete("customerInvoices", existing._id);
    return args.id;
  },
});

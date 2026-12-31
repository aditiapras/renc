import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { billInvoiceStatus } from "./schema";
import { assertPositive, newId, requireText, round2 } from "./lib/common";
import { assertDateOpen, isClosedPeriod, periodOfDate } from "./lib/finance";
import { paginationOptsValidator } from "convex/server";

/**
 * vendorBills — utang vendor (manual + nanti auto:* dari derive tahap 3).
 * paidAmount/status dikelola financeOps.payVendorBill; baris auto:* tidak
 * boleh diubah/dihapus di sini.
 */

const AUTO_PREFIX = "auto-vb:";

function assertNotAuto(id: string) {
  if (id.startsWith(AUTO_PREFIX)) {
    throw new ConvexError("Tagihan hasil derivasi tidak bisa diubah manual");
  }
}

export const list = query({
  args: {
    vendorId: v.optional(v.string()),
    eventId: v.optional(v.string()),
    status: v.optional(billInvoiceStatus),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, args) => {
    const table = ctx.db.query("vendorBills");
    let ordered;
    if (args.vendorId) {
      ordered = table.withIndex("by_vendorId", (q) => q.eq("vendorId", args.vendorId!));
    } else if (args.eventId) {
      ordered = table.withIndex("by_eventId", (q) => q.eq("eventId", args.eventId!));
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
      .query("vendorBills")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique(),
});

export const getByNumber = query({
  args: { number: v.string() },
  handler: async (ctx, args) =>
    ctx.db
      .query("vendorBills")
      .withIndex("by_number", (q) => q.eq("number", args.number))
      .unique(),
});

export const create = mutation({
  args: {
    id: v.optional(v.string()),
    number: v.string(),
    vendorId: v.string(),
    eventId: v.optional(v.string()),
    date: v.string(),
    dueDate: v.string(),
    amount: v.number(),
  },
  handler: async (ctx, args) => {
    const number = requireText(args.number, "Nomor tagihan");
    const vendor = await ctx.db
      .query("vendors")
      .withIndex("by_appId", (q) => q.eq("id", args.vendorId))
      .unique();
    if (!vendor) throw new ConvexError(`Vendor ${args.vendorId} tidak ditemukan`);
    if (args.eventId) {
      const event = await ctx.db
        .query("events")
        .withIndex("by_appId", (q) => q.eq("id", args.eventId!))
        .unique();
      if (!event) throw new ConvexError(`Event ${args.eventId} tidak ditemukan`);
    }
    const clash = await ctx.db
      .query("vendorBills")
      .withIndex("by_number", (q) => q.eq("number", number))
      .unique();
    if (clash) throw new ConvexError(`Nomor tagihan ${number} sudah dipakai`);
    const amount = assertPositive(args.amount, "Nominal tagihan");
    await assertDateOpen(ctx, args.date, "Tanggal tagihan");
    const id = args.id ?? newId("vb");
    const dupId = await ctx.db
      .query("vendorBills")
      .withIndex("by_appId", (q) => q.eq("id", id))
      .unique();
    if (dupId) throw new ConvexError(`ID ${id} sudah dipakai`);
    const doc: Omit<Doc<"vendorBills">, "_id" | "_creationTime"> = {
      id,
      number,
      vendorId: args.vendorId,
      eventId: args.eventId,
      date: args.date,
      dueDate: args.dueDate,
      amount,
      paidAmount: 0,
      status: "unpaid",
    };
    await ctx.db.insert("vendorBills", doc);
    return id;
  },
});

export const update = mutation({
  args: {
    id: v.string(),
    number: v.optional(v.string()),
    vendorId: v.optional(v.string()),
    eventId: v.optional(v.string()),
    date: v.optional(v.string()),
    dueDate: v.optional(v.string()),
    amount: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    assertNotAuto(args.id);
    const existing = await ctx.db
      .query("vendorBills")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Tagihan ${args.id} tidak ditemukan`);
    // QA-064: tagihan di periode Closed membeku — jurnal auto-nya tidak
    // berubah, jadi nominal/tanggal tidak boleh diedit.
    if (await isClosedPeriod(ctx, periodOfDate(existing.date))) {
      throw new ConvexError(
        `Tagihan berada di periode ${periodOfDate(existing.date)} yang sudah ditutup`
      );
    }
    const patch: Partial<Omit<Doc<"vendorBills">, "_id" | "_creationTime">> = {};
    if (args.number !== undefined) {
      const number = requireText(args.number, "Nomor tagihan");
      if (number !== existing.number) {
        const clash = await ctx.db
          .query("vendorBills")
          .withIndex("by_number", (q) => q.eq("number", number))
          .unique();
        if (clash) throw new ConvexError(`Nomor tagihan ${number} sudah dipakai`);
      }
      patch.number = number;
    }
    if (args.vendorId !== undefined) {
      const vendor = await ctx.db
        .query("vendors")
        .withIndex("by_appId", (q) => q.eq("id", args.vendorId!))
        .unique();
      if (!vendor) throw new ConvexError(`Vendor ${args.vendorId} tidak ditemukan`);
      patch.vendorId = args.vendorId;
    }
    if (args.eventId !== undefined) {
      if (args.eventId) {
        const event = await ctx.db
          .query("events")
          .withIndex("by_appId", (q) => q.eq("id", args.eventId!))
          .unique();
        if (!event) throw new ConvexError(`Event ${args.eventId} tidak ditemukan`);
      }
      patch.eventId = args.eventId || undefined;
    }
    if (args.date !== undefined) {
      await assertDateOpen(ctx, args.date, "Tanggal tagihan");
      patch.date = args.date;
    }
    if (args.dueDate !== undefined) patch.dueDate = args.dueDate;
    if (args.amount !== undefined) {
      const amount = assertPositive(args.amount, "Nominal tagihan");
      // QA-068: nominal baru tidak boleh di bawah yang sudah dibayar —
      // pembayaran kas tetap ada, saldo utang jadi negatif.
      if (amount < existing.paidAmount - 0.005) {
        throw new ConvexError(
          `Nominal tagihan tidak boleh lebih kecil dari yang sudah dibayar (${existing.paidAmount})`
        );
      }
      patch.amount = amount;
      const paid = Math.min(existing.paidAmount, amount);
      patch.paidAmount = round2(paid);
      patch.status = paid >= amount - 0.005 ? "paid" : paid > 0 ? "partial" : "unpaid";
    }
    await ctx.db.patch("vendorBills", existing._id, patch);
    return args.id;
  },
});

export const remove = mutation({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    assertNotAuto(args.id);
    const existing = await ctx.db
      .query("vendorBills")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Tagihan ${args.id} tidak ditemukan`);
    // QA-061: tagihan yang sudah dibayar tidak boleh dihapus — pembayaran
    // kas & jurnalnya tetap ada. paidAmount stored bersifat lengket (derive
    // memakai max), jadi bukti hapus = transaksi pembayaran yang masih
    // posted; pembayaran yang sudah direversed tidak memblokir.
    const payments = await ctx.db.query("cashTransactions").collect();
    const hasPayment = payments.some(
      (tx) =>
        tx.status === "posted" &&
        tx.type === "payment" &&
        (tx.billId === existing.id ||
          tx.description === `Bayar tagihan ${existing.number}`)
    );
    if (hasPayment) {
      throw new ConvexError("Tagihan sudah dibayar via transaksi kas — tidak bisa dihapus");
    }
    // QA-064: tagihan di periode Closed ikut membeku (jurnal auto-nya).
    if (await isClosedPeriod(ctx, periodOfDate(existing.date))) {
      throw new ConvexError(
        `Tagihan berada di periode ${periodOfDate(existing.date)} yang sudah ditutup`
      );
    }
    await ctx.db.delete("vendorBills", existing._id);
    return args.id;
  },
});

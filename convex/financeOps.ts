import { ConvexError, v } from "convex/values";
import { mutation } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { assertPositive, newId, round2 } from "./lib/common";
import { assertDateOpen } from "./lib/finance";

/**
 * Operasi keuangan lintas tabel — parity form Finance:
 * - payVendorBill           = VendorPaymentDialog
 * - allocateCustomerPayment = PaymentAllocationSheet
 * - recordCustomerPayment   = PaymentFormDialog (DP / pelunasan per event)
 * - recordVendorDeposit     = VendorDepositDialog
 *
 * Semua membuat cashTransaction posted + memperbarui dokumen terkait dalam
 * SATU mutation (atomik). Arg `id` opsional = id cashTransaction yang dibuat;
 * bila sudah ada, return id lama (idempotent retry).
 * paidAmount/status tagihan dikelola di sini sampai derive tahap 3 mengambil
 * alih perhitungan dari cashTransactions.
 */

async function assertAccount(ctx: MutationCtx, accountId: string) {
  const account = await ctx.db
    .query("cashAccounts")
    .withIndex("by_appId", (q) => q.eq("id", accountId))
    .unique();
  if (!account) throw new ConvexError(`Rekening ${accountId} tidak ditemukan`);
  return account;
}

function billStatusFor(amount: number, paid: number): Doc<"vendorBills">["status"] {
  if (paid >= amount - 0.005) return "paid";
  if (paid > 0) return "partial";
  return "unpaid";
}

/** VendorPaymentDialog: bayar tagihan vendor (sebagian/seluruhnya). */
export const payVendorBill = mutation({
  args: {
    id: v.optional(v.string()),
    billId: v.string(),
    date: v.string(),
    amount: v.optional(v.number()),
    accountId: v.string(),
    reference: v.optional(v.string()),
    notes: v.optional(v.string()),
    eventId: v.optional(v.string()),
    vendorId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const bill = await ctx.db
      .query("vendorBills")
      .withIndex("by_appId", (q) => q.eq("id", args.billId))
      .unique();
    if (!bill) throw new ConvexError(`Tagihan ${args.billId} tidak ditemukan`);
    const remaining = round2(bill.amount - bill.paidAmount);
    const amount = args.amount !== undefined ? assertPositive(args.amount, "Nominal bayar") : remaining;
    if (amount <= 0) throw new ConvexError("Nominal pembayaran harus lebih dari 0");
    if (amount > remaining + 0.005) {
      throw new ConvexError(
        `Pembayaran ${amount} melebihi sisa tagihan ${remaining}`
      );
    }
    await assertDateOpen(ctx, args.date, "Tanggal pembayaran");
    await assertAccount(ctx, args.accountId);
    const cashId = args.id ?? newId("cash");
    const dup = await ctx.db
      .query("cashTransactions")
      .withIndex("by_appId", (q) => q.eq("id", cashId))
      .unique();
    if (dup) return cashId;
    const vendorId = args.vendorId ?? bill.vendorId;
    const vendor = await ctx.db
      .query("vendors")
      .withIndex("by_appId", (q) => q.eq("id", vendorId))
      .unique();
    const eventId = args.eventId ?? bill.eventId;
    await ctx.db.insert("cashTransactions", {
      id: cashId,
      date: args.date,
      type: "payment",
      accountId: args.accountId,
      amount,
      description: `Bayar tagihan ${bill.number}`,
      counterparty: vendor?.name,
      eventId,
      vendorId,
      customerId: undefined,
      reference: args.reference?.trim() || undefined,
      billId: bill.id,
      status: "posted",
      cashFlowCategory: "operating",
    });
    const paidAmount = round2(bill.paidAmount + amount);
    await ctx.db.patch("vendorBills", bill._id, {
      paidAmount,
      status: billStatusFor(bill.amount, paidAmount),
    });
    return cashId;
  },
});

/**
 * PaymentAllocationSheet: alokasi pembayaran customer ke invoice ATAU deposit.
 * target: { kind: "invoice" | "deposit", id }.
 */
export const allocateCustomerPayment = mutation({
  args: {
    id: v.optional(v.string()),
    targetKind: v.union(v.literal("invoice"), v.literal("deposit")),
    targetId: v.string(),
    date: v.string(),
    amount: v.number(),
    accountId: v.string(),
    reference: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const amount = assertPositive(args.amount, "Nominal alokasi");
    await assertDateOpen(ctx, args.date, "Tanggal alokasi");
    await assertAccount(ctx, args.accountId);
    const cashId = args.id ?? newId("cash");
    const dup = await ctx.db
      .query("cashTransactions")
      .withIndex("by_appId", (q) => q.eq("id", cashId))
      .unique();
    if (dup) return cashId;

    if (args.targetKind === "invoice") {
      const invoice = await ctx.db
        .query("customerInvoices")
        .withIndex("by_appId", (q) => q.eq("id", args.targetId))
        .unique();
      if (!invoice) throw new ConvexError(`Invoice ${args.targetId} tidak ditemukan`);
      const remaining = round2(invoice.amount - invoice.paidAmount);
      if (amount > remaining + 0.005) {
        throw new ConvexError(`Alokasi ${amount} melebihi sisa invoice ${remaining}`);
      }
      await ctx.db.insert("cashTransactions", {
        id: cashId,
        date: args.date,
        type: "receipt",
        accountId: args.accountId,
        amount,
        description: `Alokasi pembayaran ${invoice.number}`,
        reference: args.reference?.trim() || undefined,
        eventId: invoice.eventId,
        customerId: invoice.customerId,
        status: "posted",
        cashFlowCategory: "operating",
      });
      const paidAmount = round2(invoice.paidAmount + amount);
      await ctx.db.patch("customerInvoices", invoice._id, {
        paidAmount,
        status: paidAmount >= invoice.amount - 0.005 ? "paid" : "partial",
      });
      return cashId;
    }

    const deposit = await ctx.db
      .query("customerDeposits")
      .withIndex("by_appId", (q) => q.eq("id", args.targetId))
      .unique();
    if (!deposit) throw new ConvexError(`Deposit ${args.targetId} tidak ditemukan`);
    const remaining = round2(deposit.amount - deposit.appliedAmount);
    if (amount > remaining + 0.005) {
      throw new ConvexError(`Alokasi ${amount} melebihi sisa deposit ${remaining}`);
    }
    await ctx.db.insert("cashTransactions", {
      id: cashId,
      date: args.date,
      type: "receipt",
      accountId: args.accountId,
      amount,
      description: `Alokasi pembayaran DP ${deposit.id}`,
      reference: args.reference?.trim() || undefined,
      eventId: deposit.eventId,
      customerId: deposit.customerId,
      status: "posted",
      cashFlowCategory: "operating",
    });
    await ctx.db.patch("customerDeposits", deposit._id, {
      appliedAmount: round2(deposit.appliedAmount + amount),
      status: "applied",
    });
    return cashId;
  },
});

/**
 * PaymentFormDialog: catat pembayaran customer per event.
 * kind "dp" menambah event.dpReceived (field manual yang memang ditulis form);
 * kind "pelunasan" hanya mencatat kas — status pembayaran diturunkan tahap 3.
 */
export const recordCustomerPayment = mutation({
  args: {
    id: v.optional(v.string()),
    eventId: v.string(),
    kind: v.union(v.literal("dp"), v.literal("pelunasan")),
    date: v.string(),
    amount: v.number(),
    accountId: v.string(),
    reference: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const event = await ctx.db
      .query("events")
      .withIndex("by_appId", (q) => q.eq("id", args.eventId))
      .unique();
    if (!event) throw new ConvexError(`Event ${args.eventId} tidak ditemukan`);
    const amount = assertPositive(args.amount, "Nominal pembayaran");
    await assertDateOpen(ctx, args.date, "Tanggal pembayaran");
    await assertAccount(ctx, args.accountId);
    const cashId = args.id ?? newId("cash");
    const dup = await ctx.db
      .query("cashTransactions")
      .withIndex("by_appId", (q) => q.eq("id", cashId))
      .unique();
    if (dup) return cashId;
    // QA-060: tolak pembayaran customer yang melebihi nilai kontrak —
    // parity payVendorBill ("melebihi sisa tagihan").
    const expectedAmount =
      event.recognizedRevenue > 0 ? event.recognizedRevenue : event.contractValue;
    if (expectedAmount <= 0) {
      throw new ConvexError("Event belum punya nilai kontrak — isi Contract Value dulu");
    }
    const isDp = args.kind === "dp";
    // QA-069: total pembayaran customer (DP + pelunasan + alokasi) tidak
    // boleh melebihi nilai kontrak — sama untuk kind dp maupun pelunasan.
    const receipts = await ctx.db
      .query("cashTransactions")
      .withIndex("by_eventId", (q) => q.eq("eventId", event.id))
      .collect();
    const paid = receipts
      .filter(
        (tx) =>
          tx.status === "posted" &&
          tx.type === "receipt" &&
          !tx.description.startsWith("Pengembalian deposit")
      )
      .reduce((total, tx) => total + tx.amount, 0);
    const remaining = round2(expectedAmount - paid);
    if (amount > remaining + 0.005) {
      throw new ConvexError(
        `Pembayaran ${amount} melebihi sisa tagihan ${remaining}`
      );
    }
    if (isDp) {
      const dpTotal = round2(event.dpReceived + amount);
      if (dpTotal > expectedAmount + 0.005) {
        throw new ConvexError(
          `DP ${amount} melebihi nilai kontrak — total DP ${dpTotal} > ${expectedAmount}`
        );
      }
    }
    await ctx.db.insert("cashTransactions", {
      id: cashId,
      date: args.date,
      type: "receipt",
      accountId: args.accountId,
      amount,
      description: `${isDp ? "DP" : "Pelunasan"} ${event.code}`.trim(),
      reference: args.reference?.trim() || undefined,
      eventId: event.id,
      customerId: event.customerId,
      status: "posted",
      cashFlowCategory: "operating",
    });
    if (isDp) {
      await ctx.db.patch("events", event._id, {
        dpReceived: round2(event.dpReceived + amount),
      });
    }
    return cashId;
  },
});

/**
 * VendorDepositDialog: catat deposit/jaminan ke vendor.
 * Deskripsi "Deposit rental {number}" bila rentalOrderId diisi (parity form,
 * dipakai derive vendorDeposits), else "Deposit vendor {nama}".
 */
export const recordVendorDeposit = mutation({
  args: {
    id: v.optional(v.string()),
    vendorId: v.string(),
    rentalOrderId: v.optional(v.string()),
    date: v.string(),
    amount: v.number(),
    accountId: v.optional(v.string()),
    reference: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const vendor = await ctx.db
      .query("vendors")
      .withIndex("by_appId", (q) => q.eq("id", args.vendorId))
      .unique();
    if (!vendor) throw new ConvexError(`Vendor ${args.vendorId} tidak ditemukan`);
    let rental: Doc<"rentalOrders"> | null = null;
    if (args.rentalOrderId) {
      rental = await ctx.db
        .query("rentalOrders")
        .withIndex("by_appId", (q) => q.eq("id", args.rentalOrderId!))
        .unique();
      if (!rental) throw new ConvexError(`Rental ${args.rentalOrderId} tidak ditemukan`);
      if (rental.vendorId !== args.vendorId) {
        throw new ConvexError("Rental bukan milik vendor ini");
      }
    }
    const amount = assertPositive(args.amount, "Nominal deposit");
    await assertDateOpen(ctx, args.date, "Tanggal deposit");
    let accountId = args.accountId;
    if (!accountId) {
      const first = await ctx.db.query("cashAccounts").first();
      if (!first) {
        throw new ConvexError("Belum ada rekening kas — buat dulu di master data");
      }
      accountId = first.id;
    }
    await assertAccount(ctx, accountId);
    const cashId = args.id ?? newId("cash");
    const dup = await ctx.db
      .query("cashTransactions")
      .withIndex("by_appId", (q) => q.eq("id", cashId))
      .unique();
    if (dup) return cashId;
    await ctx.db.insert("cashTransactions", {
      id: cashId,
      date: args.date,
      type: "payment",
      accountId,
      amount,
      // Prefix "Deposit rental {nomor}" dipakai deriveVendorDeposits untuk
      // menautkan transaksi kas ke rental order (lib/derive.ts).
      description: rental
        ? `Deposit rental ${rental.number}`
        : `Deposit vendor ${vendor.name}`.trim(),
      counterparty: vendor.name,
      eventId: rental?.eventId,
      vendorId: args.vendorId,
      reference: args.reference?.trim() || undefined,
      status: "posted",
      cashFlowCategory: "operating",
    });
    return cashId;
  },
});

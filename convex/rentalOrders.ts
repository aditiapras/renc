import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { depositStatus, rentalOrderStatus } from "./schema";
import { isDerivedId, newId, requireDate, requireText, round2, today } from "./lib/common";
import {
  assertCostDateOpen,
  assertDateOpen,
  costJournalDate,
  existingNumbers,
  isClosedPeriod,
  nextSequentialNumber,
  periodOfDate,
  yyyymmOf,
} from "./lib/finance";

/**
 * rentalOrders — create sekalian mencatat deposit kas (parity RentalFormSheet);
 * returnRentalOrder = RentalReturnSheet (settlement deposit + refund kas).
 */

const lineInput = v.object({
  id: v.optional(v.string()),
  description: v.string(),
  qty: v.number(),
  unit: v.optional(v.string()),
  unitPrice: v.number(),
});

function buildLines(
  lines: Array<{
    id?: string;
    description: string;
    qty: number;
    unit?: string;
    unitPrice: number;
  }>
) {
  return lines.map((line) => {
    const description = requireText(line.description, "Deskripsi item rental");
    if (line.qty <= 0) throw new ConvexError(`Qty item "${description}" harus lebih dari 0`);
    const unitPrice = round2(line.unitPrice);
    if (unitPrice < 0) throw new ConvexError(`Harga satuan "${description}" tidak boleh negatif`);
    return {
      id: line.id?.trim() || newId("rl"),
      description,
      qty: line.qty,
      unit: line.unit?.trim() || "unit",
      unitPrice,
      total: round2(line.qty * unitPrice),
    };
  });
}

async function nextRentalNumber(ctx: MutationCtx) {
  const numbers = await existingNumbers(ctx, "rentalOrders");
  return nextSequentialNumber(`RO${yyyymmOf(today())}`, numbers, 4);
}

async function defaultCashAccountId(ctx: MutationCtx): Promise<string> {
  const accounts = await ctx.db.query("cashAccounts").collect();
  const first = accounts[0];
  if (!first) throw new ConvexError("Belum ada rekening kas — buat dulu di master data");
  return first.id;
}

export const list = query({
  args: {
    vendorId: v.optional(v.string()),
    eventId: v.optional(v.string()),
    status: v.optional(rentalOrderStatus),
  },
  handler: async (ctx, args) => {
    if (args.vendorId) {
      return ctx.db
        .query("rentalOrders")
        .withIndex("by_vendorId", (q) => q.eq("vendorId", args.vendorId!))
        .collect();
    }
    if (args.eventId) {
      return ctx.db
        .query("rentalOrders")
        .withIndex("by_eventId", (q) => q.eq("eventId", args.eventId!))
        .collect();
    }
    if (args.status) {
      return ctx.db
        .query("rentalOrders")
        .withIndex("by_status", (q) => q.eq("status", args.status!))
        .collect();
    }
    return ctx.db.query("rentalOrders").collect();
  },
});

export const get = query({
  args: { id: v.string() },
  handler: async (ctx, args) =>
    ctx.db
      .query("rentalOrders")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique(),
});

async function assertRefsExist(
  ctx: MutationCtx,
  vendorId: string,
  eventId: string,
  budgetLineId?: string
) {
  const vendor = await ctx.db
    .query("vendors")
    .withIndex("by_appId", (q) => q.eq("id", vendorId))
    .unique();
  if (!vendor) throw new ConvexError(`Vendor ${vendorId} tidak ditemukan`);
  const event = await ctx.db
    .query("events")
    .withIndex("by_appId", (q) => q.eq("id", eventId))
    .unique();
  if (!event) throw new ConvexError(`Event ${eventId} tidak ditemukan`);
  if (budgetLineId && !event.budgetLines.some((line) => line.id === budgetLineId)) {
    throw new ConvexError(`Budget line ${budgetLineId} tidak ada di event ${eventId}`);
  }
  return event;
}

/**
 * Create Rental Order — parity RentalFormSheet: satu baris item dari form,
 * total dihitung server, deposit > 0 otomatis membuat cashTransaction
 * payment "Deposit rental {number}" (sumber derive vendorDeposits).
 */
export const create = mutation({
  args: {
    id: v.optional(v.string()),
    number: v.optional(v.string()),
    vendorId: v.string(),
    eventId: v.string(),
    startDate: v.string(),
    endDate: v.string(),
    budgetLineId: v.optional(v.string()),
    lines: v.array(lineInput),
    deposit: v.optional(v.number()),
    depositAccountId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const event = await assertRefsExist(ctx, args.vendorId, args.eventId, args.budgetLineId);
    if (args.lines.length === 0) throw new ConvexError("Rental minimal punya satu item");
    const startDate = requireDate(args.startDate, "Tanggal mulai rental");
    const endDate = requireDate(args.endDate, "Tanggal selesai rental");
    if (startDate > endDate) {
      throw new ConvexError("Tanggal mulai rental tidak boleh setelah tanggal selesai");
    }
    // Jurnal deposit kas diposting di startDate mentah; jurnal biaya rental
    // mengikuti costAttributionDate(startDate, event) — keduanya harus open.
    await assertDateOpen(ctx, startDate, "Tanggal mulai rental");
    await assertCostDateOpen(ctx, event, startDate, "Tanggal mulai rental");
    const lines = buildLines(args.lines);
    const total = round2(lines.reduce((sum, line) => sum + line.total, 0));
    const deposit = round2(args.deposit ?? 0);
    if (deposit < 0) throw new ConvexError("Deposit tidak boleh negatif");
    const id = args.id ?? newId("ro");
    const dupId = await ctx.db
      .query("rentalOrders")
      .withIndex("by_appId", (q) => q.eq("id", id))
      .unique();
    if (dupId) throw new ConvexError(`ID ${id} sudah dipakai`);
    const number = args.number?.trim() || (await nextRentalNumber(ctx));
    if (args.number?.trim()) {
      const clash = await ctx.db
        .query("rentalOrders")
        .withIndex("by_number", (q) => q.eq("number", number))
        .unique();
      if (clash) throw new ConvexError(`Nomor rental ${number} sudah dipakai`);
    }
    const doc: Omit<Doc<"rentalOrders">, "_id" | "_creationTime"> = {
      id,
      number,
      vendorId: args.vendorId,
      eventId: args.eventId,
      startDate,
      endDate,
      status: "reserved",
      lines,
      total,
      deposit,
      depositStatus: deposit > 0 ? "held" : "returned",
      budgetLineId: args.budgetLineId,
    };
    await ctx.db.insert("rentalOrders", doc);
    if (deposit > 0) {
      const accountId = args.depositAccountId ?? (await defaultCashAccountId(ctx));
      const account = await ctx.db
        .query("cashAccounts")
        .withIndex("by_appId", (q) => q.eq("id", accountId))
        .unique();
      if (!account) throw new ConvexError(`Rekening ${accountId} tidak ditemukan`);
      await ctx.db.insert("cashTransactions", {
        id: newId("cash"),
        date: startDate,
        type: "payment",
        accountId,
        amount: deposit,
        description: `Deposit rental ${number}`,
        vendorId: args.vendorId,
        eventId: args.eventId,
        status: "posted",
        cashFlowCategory: "operating",
      });
    }
    return id;
  },
});

/**
 * Record Return & Deposit Settlement — parity RentalReturnSheet.
 * Refund = max(0, min(deposit, depositPaid) - deduction - alreadyRefunded).
 * Return hanya boleh sekali (BETA-024).
 */
export const returnRentalOrder = mutation({
  args: {
    id: v.string(),
    returnDate: v.string(),
    condition: v.union(v.literal("good"), v.literal("damaged")),
    depositStatus: v.optional(
      v.union(v.literal("returned"), v.literal("deducted"), v.literal("applied"))
    ),
    deduction: v.optional(v.number()),
    notes: v.optional(v.string()),
    refundAccountId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const rental = await ctx.db
      .query("rentalOrders")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!rental) throw new ConvexError(`Rental ${args.id} tidak ditemukan`);
    if (rental.status === "returned" || rental.returnDate) {
      throw new ConvexError("Rental sudah direturn — retur hanya boleh sekali");
    }
    const returnDate = requireDate(args.returnDate, "Tanggal retur rental");
    if (rental.startDate && returnDate < rental.startDate) {
      throw new ConvexError("Tanggal retur tidak boleh sebelum tanggal mulai rental");
    }
    // Jurnal refund deposit kas diposting di returnDate.
    await assertDateOpen(ctx, returnDate, "Tanggal retur rental");
    const deduction = round2(args.deduction ?? 0);
    if (deduction < 0) throw new ConvexError("Potongan deposit tidak boleh negatif");
    const depositStatus: Doc<"rentalOrders">["depositStatus"] =
      deduction > 0 ? "deducted" : (args.depositStatus ?? "returned");
    await ctx.db.patch("rentalOrders", rental._id, {
      status: "returned",
      returnCondition: args.condition,
      returnDate,
      depositDeduction: deduction,
      depositStatus,
      returnNotes: args.notes?.trim() || undefined,
    });
    // Refund deposit hanya untuk deposit yang benar-benar sudah dibayar via kas.
    const payments = await ctx.db
      .query("cashTransactions")
      .withIndex("by_vendorId", (q) => q.eq("vendorId", rental.vendorId))
      .collect();
    const depositPaid = payments
      .filter(
        (tx) =>
          tx.status === "posted" &&
          tx.type === "payment" &&
          tx.description === `Deposit rental ${rental.number}`
      )
      .reduce((total, tx) => total + tx.amount, 0);
    const alreadyRefunded = payments
      .filter(
        (tx) =>
          tx.status === "posted" &&
          tx.type === "receipt" &&
          tx.description === `Pengembalian deposit rental ${rental.number}`
      )
      .reduce((total, tx) => total + tx.amount, 0);
    const refund = round2(
      Math.max(0, Math.min(rental.deposit, depositPaid) - deduction - alreadyRefunded)
    );
    if (refund > 0) {
      const accountId = args.refundAccountId ?? (await defaultCashAccountId(ctx));
      const account = await ctx.db
        .query("cashAccounts")
        .withIndex("by_appId", (q) => q.eq("id", accountId))
        .unique();
      if (!account) throw new ConvexError(`Rekening ${accountId} tidak ditemukan`);
      await ctx.db.insert("cashTransactions", {
        id: newId("cash"),
        date: returnDate,
        type: "receipt",
        accountId,
        amount: refund,
        description: `Pengembalian deposit rental ${rental.number}`,
        vendorId: rental.vendorId,
        eventId: rental.eventId,
        status: "posted",
        cashFlowCategory: "operating",
      });
    }
    return args.id;
  },
});

export const update = mutation({
  args: {
    id: v.string(),
    number: v.optional(v.string()),
    vendorId: v.optional(v.string()),
    eventId: v.optional(v.string()),
    startDate: v.optional(v.string()),
    endDate: v.optional(v.string()),
    budgetLineId: v.optional(v.string()),
    lines: v.optional(v.array(lineInput)),
    deposit: v.optional(v.number()),
    depositStatus: v.optional(depositStatus),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("rentalOrders")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Rental ${args.id} tidak ditemukan`);
    const patch: Partial<Omit<Doc<"rentalOrders">, "_id" | "_creationTime">> = {};
    if (args.number !== undefined) {
      const number = requireText(args.number, "Nomor rental");
      if (number !== existing.number) {
        const clash = await ctx.db
          .query("rentalOrders")
          .withIndex("by_number", (q) => q.eq("number", number))
          .unique();
        if (clash) throw new ConvexError(`Nomor rental ${number} sudah dipakai`);
      }
      patch.number = number;
    }
    if (args.vendorId !== undefined || args.eventId !== undefined) {
      await assertRefsExist(
        ctx,
        args.vendorId ?? existing.vendorId,
        args.eventId ?? existing.eventId,
        args.budgetLineId ?? existing.budgetLineId
      );
    } else if (args.budgetLineId !== undefined) {
      await assertRefsExist(ctx, existing.vendorId, existing.eventId, args.budgetLineId);
    }
    if (args.vendorId !== undefined) patch.vendorId = args.vendorId;
    if (args.eventId !== undefined) patch.eventId = args.eventId;
    if (args.startDate !== undefined) {
      patch.startDate = requireDate(args.startDate, "Tanggal mulai rental");
    }
    if (args.endDate !== undefined) {
      patch.endDate = requireDate(args.endDate, "Tanggal selesai rental");
    }
    const merged = { ...existing, ...patch };
    if (merged.startDate && merged.endDate && merged.startDate > merged.endDate) {
      throw new ConvexError("Tanggal mulai rental tidak boleh setelah tanggal selesai");
    }
    if (args.budgetLineId !== undefined) patch.budgetLineId = args.budgetLineId;
    if (args.lines !== undefined) {
      if (args.lines.length === 0) throw new ConvexError("Rental minimal punya satu item");
      const lines = buildLines(args.lines);
      patch.lines = lines;
      patch.total = round2(lines.reduce((sum, line) => sum + line.total, 0));
    }
    if (args.deposit !== undefined) {
      const deposit = round2(args.deposit);
      if (deposit < 0) throw new ConvexError("Deposit tidak boleh negatif");
      patch.deposit = deposit;
      // depositStatus kontraktual hanya dinormalkan saat deposit diubah.
      if (deposit > 0 && existing.depositStatus === "returned" && existing.deposit === 0) {
        patch.depositStatus = "held";
      }
    }
    if (args.depositStatus !== undefined) patch.depositStatus = args.depositStatus;
    // Perubahan yang menggeser jurnal (tanggal, event, nominal, baris item)
    // ditolak bila periode jurnalnya sudah Closed (QA-064).
    if (
      args.startDate !== undefined ||
      args.endDate !== undefined ||
      args.eventId !== undefined ||
      args.lines !== undefined ||
      args.deposit !== undefined
    ) {
      const event = await ctx.db
        .query("events")
        .withIndex("by_appId", (q) => q.eq("id", merged.eventId))
        .unique();
      if (merged.startDate) {
        await assertDateOpen(ctx, merged.startDate, "Tanggal mulai rental");
        await assertCostDateOpen(ctx, event ?? undefined, merged.startDate, "Tanggal mulai rental");
      }
    }
    await ctx.db.patch("rentalOrders", existing._id, patch);
    return args.id;
  },
});

export const remove = mutation({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("rentalOrders")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Rental ${args.id} tidak ditemukan`);
    // Baris auto-vb:/auto-vd: adalah tagihan/deposit turunan dari rental ini
    // — bukan referensi nyata; hilang sendiri saat derive.sync berikutnya.
    const blockers: string[] = [];
    const bills = (
      await ctx.db
        .query("vendorBills")
        .withIndex("by_rentalOrderId", (q) => q.eq("rentalOrderId", args.id))
        .collect()
    ).filter((bill) => !isDerivedId(bill.id));
    if (bills.length > 0) blockers.push(`vendorBills (${bills.length})`);
    const deposits = (
      await ctx.db
        .query("vendorDeposits")
        .withIndex("by_rentalOrderId", (q) => q.eq("rentalOrderId", args.id))
        .collect()
    ).filter((deposit) => !isDerivedId(deposit.id));
    if (deposits.length > 0) blockers.push(`vendorDeposits (${deposits.length})`);
    if (blockers.length > 0) {
      throw new ConvexError(`Rental masih dirujuk oleh: ${blockers.join(", ")}`);
    }
    // Jurnal rental/deposit di periode Closed ikut membeku — hapus rental
    // akan meninggalkan jurnal yatim (QA-064).
    const event = await ctx.db
      .query("events")
      .withIndex("by_appId", (q) => q.eq("id", existing.eventId))
      .unique();
    const journalDate = costJournalDate(event ?? undefined, existing.startDate);
    const period = periodOfDate(journalDate);
    if (await isClosedPeriod(ctx, period)) {
      throw new ConvexError(`Rental berada di periode ${period} yang sudah ditutup`);
    }
    if (existing.deposit > 0) {
      const depositPeriod = periodOfDate(existing.startDate);
      if (await isClosedPeriod(ctx, depositPeriod)) {
        throw new ConvexError(
          `Deposit rental berada di periode ${depositPeriod} yang sudah ditutup`
        );
      }
    }
    await ctx.db.delete("rentalOrders", existing._id);
    return args.id;
  },
});

import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { depositStatus } from "./schema";
import { assertPositive, newId, requireDate, round2 } from "./lib/common";
import { paginationOptsValidator } from "convex/server";

/**
 * vendorDeposits — deposit/jaminan ke vendor.
 * Baris auto:* (derive dari cashTransactions "Deposit ..." dan rentalOrders,
 * tahap 3) tidak boleh diubah/dihapus di sini.
 */

const AUTO_PREFIX = "auto-vd:";

function assertNotAuto(id: string) {
  if (id.startsWith(AUTO_PREFIX)) {
    throw new ConvexError("Deposit hasil derivasi tidak bisa diubah manual");
  }
}

export const list = query({
  args: {
    vendorId: v.optional(v.string()),
    rentalOrderId: v.optional(v.string()),
    status: v.optional(depositStatus),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, args) => {
    const table = ctx.db.query("vendorDeposits");
    let ordered;
    if (args.vendorId) {
      ordered = table.withIndex("by_vendorId", (q) => q.eq("vendorId", args.vendorId!));
    } else if (args.rentalOrderId) {
      ordered = table.withIndex("by_rentalOrderId", (q) =>
        q.eq("rentalOrderId", args.rentalOrderId!)
      );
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
      .query("vendorDeposits")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique(),
});

export const create = mutation({
  args: {
    id: v.optional(v.string()),
    vendorId: v.string(),
    rentalOrderId: v.optional(v.string()),
    date: v.string(),
    amount: v.number(),
    status: v.optional(depositStatus),
  },
  handler: async (ctx, args) => {
    const vendor = await ctx.db
      .query("vendors")
      .withIndex("by_appId", (q) => q.eq("id", args.vendorId))
      .unique();
    if (!vendor) throw new ConvexError(`Vendor ${args.vendorId} tidak ditemukan`);
    if (args.rentalOrderId) {
      const rental = await ctx.db
        .query("rentalOrders")
        .withIndex("by_appId", (q) => q.eq("id", args.rentalOrderId!))
        .unique();
      if (!rental) throw new ConvexError(`Rental ${args.rentalOrderId} tidak ditemukan`);
      if (rental.vendorId !== args.vendorId) {
        throw new ConvexError("Vendor deposit harus sama dengan vendor rental");
      }
    }
    const amount = assertPositive(args.amount, "Nominal deposit");
    const date = requireDate(args.date, "Tanggal deposit");
    const id = args.id ?? newId("vd");
    const dupId = await ctx.db
      .query("vendorDeposits")
      .withIndex("by_appId", (q) => q.eq("id", id))
      .unique();
    if (dupId) throw new ConvexError(`ID ${id} sudah dipakai`);
    const doc: Omit<Doc<"vendorDeposits">, "_id" | "_creationTime"> = {
      id,
      vendorId: args.vendorId,
      rentalOrderId: args.rentalOrderId,
      date,
      amount,
      status: args.status ?? "held",
    };
    await ctx.db.insert("vendorDeposits", doc);
    return id;
  },
});

export const update = mutation({
  args: {
    id: v.string(),
    vendorId: v.optional(v.string()),
    rentalOrderId: v.optional(v.string()),
    date: v.optional(v.string()),
    amount: v.optional(v.number()),
    status: v.optional(depositStatus),
  },
  handler: async (ctx, args) => {
    assertNotAuto(args.id);
    const existing = await ctx.db
      .query("vendorDeposits")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Deposit ${args.id} tidak ditemukan`);
    const patch: Partial<Omit<Doc<"vendorDeposits">, "_id" | "_creationTime">> = {};
    if (args.vendorId !== undefined) {
      const vendor = await ctx.db
        .query("vendors")
        .withIndex("by_appId", (q) => q.eq("id", args.vendorId!))
        .unique();
      if (!vendor) throw new ConvexError(`Vendor ${args.vendorId} tidak ditemukan`);
      patch.vendorId = args.vendorId;
    }
    if (args.rentalOrderId !== undefined) {
      if (args.rentalOrderId) {
        const rental = await ctx.db
          .query("rentalOrders")
          .withIndex("by_appId", (q) => q.eq("id", args.rentalOrderId!))
          .unique();
        if (!rental) throw new ConvexError(`Rental ${args.rentalOrderId} tidak ditemukan`);
      }
      patch.rentalOrderId = args.rentalOrderId || undefined;
    }
    if (args.date !== undefined) {
      patch.date = requireDate(args.date, "Tanggal deposit");
    }
    if (args.amount !== undefined) patch.amount = assertPositive(args.amount, "Nominal deposit");
    if (args.status !== undefined) patch.status = args.status;
    await ctx.db.patch("vendorDeposits", existing._id, patch);
    return args.id;
  },
});

export const remove = mutation({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    assertNotAuto(args.id);
    const existing = await ctx.db
      .query("vendorDeposits")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Deposit ${args.id} tidak ditemukan`);
    // Parity localStorage: baris manual boleh dihapus.
    await ctx.db.delete("vendorDeposits", existing._id);
    return args.id;
  },
});

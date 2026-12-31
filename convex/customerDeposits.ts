import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { customerDepositStatus } from "./schema";
import { assertPositive, newId, requireDate, round2 } from "./lib/common";
import { paginationOptsValidator } from "convex/server";

/**
 * customerDeposits — DP customer per event.
 * appliedAmount/status dikelola financeOps.allocateCustomerPayment;
 * baris auto:* (derive tahap 3) tidak boleh diubah/dihapus di sini.
 */

const AUTO_PREFIX = "auto-cd:";

function assertNotAuto(id: string) {
  if (id.startsWith(AUTO_PREFIX)) {
    throw new ConvexError("Deposit hasil derivasi tidak bisa diubah manual");
  }
}

export const list = query({
  args: {
    eventId: v.optional(v.string()),
    customerId: v.optional(v.string()),
    status: v.optional(customerDepositStatus),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, args) => {
    const table = ctx.db.query("customerDeposits");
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
      .query("customerDeposits")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique(),
});

export const create = mutation({
  args: {
    id: v.optional(v.string()),
    eventId: v.string(),
    date: v.string(),
    amount: v.number(),
    accountId: v.string(),
  },
  handler: async (ctx, args) => {
    const event = await ctx.db
      .query("events")
      .withIndex("by_appId", (q) => q.eq("id", args.eventId))
      .unique();
    if (!event) throw new ConvexError(`Event ${args.eventId} tidak ditemukan`);
    const account = await ctx.db
      .query("cashAccounts")
      .withIndex("by_appId", (q) => q.eq("id", args.accountId))
      .unique();
    if (!account) throw new ConvexError(`Rekening ${args.accountId} tidak ditemukan`);
    const amount = assertPositive(args.amount, "Nominal deposit");
    const date = requireDate(args.date, "Tanggal deposit");
    const id = args.id ?? newId("cd");
    const dupId = await ctx.db
      .query("customerDeposits")
      .withIndex("by_appId", (q) => q.eq("id", id))
      .unique();
    if (dupId) throw new ConvexError(`ID ${id} sudah dipakai`);
    // customerId diturunkan dari event.
    const doc: Omit<Doc<"customerDeposits">, "_id" | "_creationTime"> = {
      id,
      eventId: args.eventId,
      customerId: event.customerId,
      date,
      amount,
      appliedAmount: 0,
      status: "open",
      accountId: args.accountId,
    };
    await ctx.db.insert("customerDeposits", doc);
    return id;
  },
});

export const update = mutation({
  args: {
    id: v.string(),
    eventId: v.optional(v.string()),
    date: v.optional(v.string()),
    amount: v.optional(v.number()),
    accountId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    assertNotAuto(args.id);
    const existing = await ctx.db
      .query("customerDeposits")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Deposit ${args.id} tidak ditemukan`);
    const patch: Partial<Omit<Doc<"customerDeposits">, "_id" | "_creationTime">> = {};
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
      patch.date = requireDate(args.date, "Tanggal deposit");
    }
    if (args.accountId !== undefined) {
      const account = await ctx.db
        .query("cashAccounts")
        .withIndex("by_appId", (q) => q.eq("id", args.accountId!))
        .unique();
      if (!account) throw new ConvexError(`Rekening ${args.accountId} tidak ditemukan`);
      patch.accountId = args.accountId;
    }
    if (args.amount !== undefined) {
      const amount = assertPositive(args.amount, "Nominal deposit");
      patch.amount = amount;
      const applied = Math.min(existing.appliedAmount, amount);
      patch.appliedAmount = round2(applied);
      patch.status = applied >= amount - 0.005 ? "applied" : existing.status === "forfeited" ? "forfeited" : "open";
    }
    await ctx.db.patch("customerDeposits", existing._id, patch);
    return args.id;
  },
});

export const remove = mutation({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    assertNotAuto(args.id);
    const existing = await ctx.db
      .query("customerDeposits")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Deposit ${args.id} tidak ditemukan`);
    // Parity localStorage: baris manual boleh dihapus.
    await ctx.db.delete("customerDeposits", existing._id);
    return args.id;
  },
});

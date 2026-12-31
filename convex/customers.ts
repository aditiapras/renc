import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { isDerivedId, newId, requireText } from "./lib/common";

/**
 * customers — mirror koleksi `customers` di localStorage.
 * Tidak ada `code`; kunci bisnisnya `id` (string, mis. "cust...").
 */

export const list = query({
  args: {},
  handler: async (ctx) => ctx.db.query("customers").collect(),
});

export const get = query({
  args: { id: v.string() },
  handler: async (ctx, args) =>
    ctx.db
      .query("customers")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique(),
});

export const create = mutation({
  args: {
    id: v.optional(v.string()),
    name: v.string(),
    phone: v.optional(v.string()),
    email: v.optional(v.string()),
    address: v.optional(v.string()),
    avatarUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const name = requireText(args.name, "Nama customer");
    const id = args.id ?? newId("cust");
    const dupId = await ctx.db
      .query("customers")
      .withIndex("by_appId", (q) => q.eq("id", id))
      .unique();
    if (dupId) throw new ConvexError(`ID ${id} sudah dipakai`);
    const doc: Omit<Doc<"customers">, "_id" | "_creationTime"> = {
      id,
      name,
      phone: args.phone ?? "",
      email: args.email ?? "",
      address: args.address ?? "",
      ...(args.avatarUrl !== undefined ? { avatarUrl: args.avatarUrl } : {}),
    };
    await ctx.db.insert("customers", doc);
    return id;
  },
});

export const update = mutation({
  args: {
    id: v.string(),
    name: v.optional(v.string()),
    phone: v.optional(v.string()),
    email: v.optional(v.string()),
    address: v.optional(v.string()),
    avatarUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("customers")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Customer ${args.id} tidak ditemukan`);
    const patch: Partial<Omit<Doc<"customers">, "_id" | "_creationTime">> = {};
    if (args.name !== undefined) patch.name = requireText(args.name, "Nama customer");
    if (args.phone !== undefined) patch.phone = args.phone;
    if (args.email !== undefined) patch.email = args.email;
    if (args.address !== undefined) patch.address = args.address;
    if (args.avatarUrl !== undefined) patch.avatarUrl = args.avatarUrl;
    await ctx.db.patch("customers", existing._id, patch);
    return args.id;
  },
});

export const remove = mutation({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("customers")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Customer ${args.id} tidak ditemukan`);
    // Tolak hapus bila masih dirujuk dokumen lain (cek lewat index by_customerId).
    const refs: Array<[string, Promise<unknown[]>]> = [
      ["events", ctx.db.query("events").withIndex("by_customerId", (q) => q.eq("customerId", args.id)).collect()],
      ["customerInvoices", ctx.db.query("customerInvoices").withIndex("by_customerId", (q) => q.eq("customerId", args.id)).collect()],
      ["customerDeposits", ctx.db.query("customerDeposits").withIndex("by_customerId", (q) => q.eq("customerId", args.id)).collect()],
      ["cashTransactions", ctx.db.query("cashTransactions").withIndex("by_customerId", (q) => q.eq("customerId", args.id)).collect()],
    ];
    const blockers: string[] = [];
    for (const [table, promise] of refs) {
      // Baris auto-ci:/auto-cd: adalah invoice/deposit turunan — bukan
      // referensi nyata, jadi tidak memblokir hapus customer.
      const rows = ((await promise) as Array<{ id: string }>).filter(
        (row) => !isDerivedId(row.id)
      );
      if (rows.length > 0) blockers.push(`${table} (${rows.length})`);
    }
    if (blockers.length > 0) {
      throw new ConvexError(`Customer masih dirujuk oleh: ${blockers.join(", ")}`);
    }
    await ctx.db.delete("customers", existing._id);
    return args.id;
  },
});

import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { vendorCategory } from "./schema";
import { isDerivedId, newId, requireText, round2 } from "./lib/common";

/** vendors — code unik (index by_code), mis. "1050001". */

export const list = query({
  args: { category: v.optional(vendorCategory) },
  handler: async (ctx, args) => {
    if (args.category) {
      return ctx.db
        .query("vendors")
        .withIndex("by_category", (q) => q.eq("category", args.category!))
        .collect();
    }
    return ctx.db.query("vendors").collect();
  },
});

export const get = query({
  args: { id: v.string() },
  handler: async (ctx, args) =>
    ctx.db
      .query("vendors")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique(),
});

async function assertCodeFree(
  ctx: { db: MutationCtx["db"] | QueryCtx["db"] },
  code: string,
  excludeId?: string
) {
  const clashes = await ctx.db
    .query("vendors")
    .withIndex("by_code", (q) => q.eq("code", code))
    .collect();
  if (clashes.some((row) => row.id !== excludeId)) {
    throw new ConvexError(`Code vendor ${code} sudah dipakai`);
  }
}

export const create = mutation({
  args: {
    id: v.optional(v.string()),
    code: v.string(),
    name: v.string(),
    category: vendorCategory,
    contactName: v.optional(v.string()),
    phone: v.optional(v.string()),
    address: v.optional(v.string()),
    openingPayable: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const code = requireText(args.code, "Code vendor");
    const name = requireText(args.name, "Nama vendor");
    const id = args.id ?? newId("vend");
    const dupId = await ctx.db
      .query("vendors")
      .withIndex("by_appId", (q) => q.eq("id", id))
      .unique();
    if (dupId) throw new ConvexError(`ID ${id} sudah dipakai`);
    await assertCodeFree(ctx, code);
    const doc: Omit<Doc<"vendors">, "_id" | "_creationTime"> = {
      id,
      code,
      name,
      category: args.category,
      contactName: args.contactName ?? "",
      phone: args.phone ?? "",
      address: args.address ?? "",
      openingPayable: round2(args.openingPayable ?? 0),
    };
    await ctx.db.insert("vendors", doc);
    return id;
  },
});

export const update = mutation({
  args: {
    id: v.string(),
    code: v.optional(v.string()),
    name: v.optional(v.string()),
    category: v.optional(vendorCategory),
    contactName: v.optional(v.string()),
    phone: v.optional(v.string()),
    address: v.optional(v.string()),
    openingPayable: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("vendors")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Vendor ${args.id} tidak ditemukan`);
    const patch: Partial<Omit<Doc<"vendors">, "_id" | "_creationTime">> = {};
    if (args.code !== undefined) {
      const code = requireText(args.code, "Code vendor");
      if (code !== existing.code) await assertCodeFree(ctx, code, args.id);
      patch.code = code;
    }
    if (args.name !== undefined) patch.name = requireText(args.name, "Nama vendor");
    if (args.category !== undefined) patch.category = args.category;
    if (args.contactName !== undefined) patch.contactName = args.contactName;
    if (args.phone !== undefined) patch.phone = args.phone;
    if (args.address !== undefined) patch.address = args.address;
    if (args.openingPayable !== undefined) patch.openingPayable = round2(args.openingPayable);
    await ctx.db.patch("vendors", existing._id, patch);
    return args.id;
  },
});

export const remove = mutation({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("vendors")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Vendor ${args.id} tidak ditemukan`);
    const refs: Array<[string, Promise<unknown[]>]> = [
      ["purchaseOrders", ctx.db.query("purchaseOrders").withIndex("by_vendorId", (q) => q.eq("vendorId", args.id)).collect()],
      ["receipts", ctx.db.query("receipts").withIndex("by_vendorId", (q) => q.eq("vendorId", args.id)).collect()],
      ["rentalOrders", ctx.db.query("rentalOrders").withIndex("by_vendorId", (q) => q.eq("vendorId", args.id)).collect()],
      ["vendorBills", ctx.db.query("vendorBills").withIndex("by_vendorId", (q) => q.eq("vendorId", args.id)).collect()],
      ["vendorDeposits", ctx.db.query("vendorDeposits").withIndex("by_vendorId", (q) => q.eq("vendorId", args.id)).collect()],
      ["cashTransactions", ctx.db.query("cashTransactions").withIndex("by_vendorId", (q) => q.eq("vendorId", args.id)).collect()],
    ];
    const blockers: string[] = [];
    for (const [table, promise] of refs) {
      // Baris auto-vb:/auto-vd: adalah tagihan/deposit turunan — bukan
      // referensi nyata, jadi tidak memblokir hapus vendor.
      const rows = ((await promise) as Array<{ id: string }>).filter(
        (row) => !isDerivedId(row.id)
      );
      if (rows.length > 0) blockers.push(`${table} (${rows.length})`);
    }
    if (blockers.length > 0) {
      throw new ConvexError(`Vendor masih dirujuk oleh: ${blockers.join(", ")}`);
    }
    await ctx.db.delete("vendors", existing._id);
    return args.id;
  },
});

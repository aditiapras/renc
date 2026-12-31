import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { cashAccountType } from "./schema";
import { newId, requireText, round2 } from "./lib/common";

/** cashAccounts — kas & bank; code unik. openingBalance boleh negatif (overdraft). */

export const list = query({
  args: { type: v.optional(cashAccountType) },
  handler: async (ctx, args) => {
    const rows = await ctx.db.query("cashAccounts").collect();
    return args.type ? rows.filter((row) => row.type === args.type) : rows;
  },
});

export const get = query({
  args: { id: v.string() },
  handler: async (ctx, args) =>
    ctx.db
      .query("cashAccounts")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique(),
});

async function assertCodeFree(
  ctx: MutationCtx | QueryCtx,
  code: string,
  excludeId?: string
) {
  const clashes = await ctx.db
    .query("cashAccounts")
    .withIndex("by_code", (q) => q.eq("code", code))
    .collect();
  if (clashes.some((row) => row.id !== excludeId)) {
    throw new ConvexError(`Code akun kas ${code} sudah dipakai`);
  }
}

export const create = mutation({
  args: {
    id: v.optional(v.string()),
    code: v.string(),
    name: v.string(),
    type: cashAccountType,
    openingBalance: v.optional(v.number()),
    openingDate: v.optional(v.string()),
    openingPeriod: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const code = requireText(args.code, "Code akun");
    const name = requireText(args.name, "Nama akun");
    const id = args.id ?? newId("acc");
    const dupId = await ctx.db
      .query("cashAccounts")
      .withIndex("by_appId", (q) => q.eq("id", id))
      .unique();
    if (dupId) throw new ConvexError(`ID ${id} sudah dipakai`);
    await assertCodeFree(ctx, code);
    const doc: Omit<Doc<"cashAccounts">, "_id" | "_creationTime"> = {
      id,
      code,
      name,
      type: args.type,
      openingBalance: round2(args.openingBalance ?? 0),
      ...(args.openingDate !== undefined ? { openingDate: args.openingDate } : {}),
      ...(args.openingPeriod !== undefined ? { openingPeriod: args.openingPeriod } : {}),
    };
    await ctx.db.insert("cashAccounts", doc);
    return id;
  },
});

export const update = mutation({
  args: {
    id: v.string(),
    code: v.optional(v.string()),
    name: v.optional(v.string()),
    type: v.optional(cashAccountType),
    openingBalance: v.optional(v.number()),
    openingDate: v.optional(v.string()),
    openingPeriod: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("cashAccounts")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Akun ${args.id} tidak ditemukan`);
    const patch: Partial<Omit<Doc<"cashAccounts">, "_id" | "_creationTime">> = {};
    if (args.code !== undefined) {
      const code = requireText(args.code, "Code akun");
      if (code !== existing.code) await assertCodeFree(ctx, code, args.id);
      patch.code = code;
    }
    if (args.name !== undefined) patch.name = requireText(args.name, "Nama akun");
    if (args.type !== undefined) patch.type = args.type;
    if (args.openingBalance !== undefined) patch.openingBalance = round2(args.openingBalance);
    if (args.openingDate !== undefined) patch.openingDate = args.openingDate;
    if (args.openingPeriod !== undefined) patch.openingPeriod = args.openingPeriod;
    await ctx.db.patch("cashAccounts", existing._id, patch);
    return args.id;
  },
});

export const remove = mutation({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("cashAccounts")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Akun ${args.id} tidak ditemukan`);
    const refs: Array<[string, Promise<unknown[]>]> = [
      ["cashTransactions.accountId", ctx.db.query("cashTransactions").withIndex("by_accountId", (q) => q.eq("accountId", args.id)).collect()],
      ["bankStatementLines", ctx.db.query("bankStatementLines").withIndex("by_accountId", (q) => q.eq("accountId", args.id)).collect()],
    ];
    const blockers: string[] = [];
    for (const [label, promise] of refs) {
      const rows = (await promise) as unknown[];
      if (rows.length > 0) blockers.push(`${label} (${rows.length})`);
    }
    if (blockers.length > 0) {
      throw new ConvexError(`Akun masih dipakai oleh: ${blockers.join(", ")}`);
    }
    // Catatan: cashTransactions.toAccountId dan customerDeposits.accountId belum
    // punya index — referensi lewat kolom itu belum dicek (tahap 2/3).
    await ctx.db.delete("cashAccounts", existing._id);
    return args.id;
  },
});

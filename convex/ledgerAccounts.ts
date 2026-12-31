import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { ledgerAccountType, normalBalance } from "./schema";
import { newId, requireText } from "./lib/common";

/** ledgerAccounts — akun akuntansi; code unik. */

export const list = query({
  args: { type: v.optional(ledgerAccountType) },
  handler: async (ctx, args) => {
    if (args.type) {
      return ctx.db
        .query("ledgerAccounts")
        .withIndex("by_type", (q) => q.eq("type", args.type!))
        .collect();
    }
    return ctx.db.query("ledgerAccounts").collect();
  },
});

export const get = query({
  args: { id: v.string() },
  handler: async (ctx, args) =>
    ctx.db
      .query("ledgerAccounts")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique(),
});

async function assertCodeFree(
  ctx: MutationCtx | QueryCtx,
  code: string,
  excludeId?: string
) {
  const clashes = await ctx.db
    .query("ledgerAccounts")
    .withIndex("by_code", (q) => q.eq("code", code))
    .collect();
  if (clashes.some((row) => row.id !== excludeId)) {
    throw new ConvexError(`Code akun ${code} sudah dipakai`);
  }
}

export const create = mutation({
  args: {
    id: v.optional(v.string()),
    code: v.string(),
    name: v.string(),
    type: ledgerAccountType,
    normalBalance,
  },
  handler: async (ctx, args) => {
    const code = requireText(args.code, "Code akun");
    const name = requireText(args.name, "Nama akun");
    const id = args.id ?? newId("lacc");
    const dupId = await ctx.db
      .query("ledgerAccounts")
      .withIndex("by_appId", (q) => q.eq("id", id))
      .unique();
    if (dupId) throw new ConvexError(`ID ${id} sudah dipakai`);
    await assertCodeFree(ctx, code);
    const doc: Omit<Doc<"ledgerAccounts">, "_id" | "_creationTime"> = {
      id,
      code,
      name,
      type: args.type,
      normalBalance: args.normalBalance,
    };
    await ctx.db.insert("ledgerAccounts", doc);
    return id;
  },
});

export const update = mutation({
  args: {
    id: v.string(),
    code: v.optional(v.string()),
    name: v.optional(v.string()),
    type: v.optional(ledgerAccountType),
    normalBalance: v.optional(normalBalance),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("ledgerAccounts")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Akun ${args.id} tidak ditemukan`);
    const patch: Partial<Omit<Doc<"ledgerAccounts">, "_id" | "_creationTime">> = {};
    if (args.code !== undefined) {
      const code = requireText(args.code, "Code akun");
      if (code !== existing.code) await assertCodeFree(ctx, code, args.id);
      patch.code = code;
    }
    if (args.name !== undefined) patch.name = requireText(args.name, "Nama akun");
    if (args.type !== undefined) patch.type = args.type;
    if (args.normalBalance !== undefined) patch.normalBalance = args.normalBalance;
    await ctx.db.patch("ledgerAccounts", existing._id, patch);
    return args.id;
  },
});

export const remove = mutation({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("ledgerAccounts")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Akun ${args.id} tidak ditemukan`);
    // Referensi ke ledgerAccounts bersifat embedded (journalEntries.lines[].accountId)
    // — tidak ada index, jadi scan seluruh jurnal (QA-062). Akun CoA default
    // yang dipakai jurnal tidak boleh hilang.
    const journals = await ctx.db.query("journalEntries").collect();
    const usedLines = journals.reduce(
      (total, journal) =>
        total + journal.lines.filter((line) => line.accountId === args.id).length,
      0
    );
    if (usedLines > 0) {
      throw new ConvexError(
        `Akun masih dipakai ${usedLines} baris jurnal — tidak bisa dihapus`
      );
    }
    await ctx.db.delete("ledgerAccounts", existing._id);
    return args.id;
  },
});

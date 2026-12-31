import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { bankStatementStatus, bankStatementType } from "./schema";
import { assertPositive, newId, requireDate, requireText, round2 } from "./lib/common";
import { paginationOptsValidator } from "convex/server";

/** bankStatementLines — mutasi rekening koran untuk rekonsiliasi. */

const lineInput = v.object({
  accountId: v.string(),
  date: v.string(),
  description: v.string(),
  reference: v.optional(v.string()),
  amount: v.number(),
  type: bankStatementType,
});

async function assertAccountExists(ctx: MutationCtx, accountId: string) {
  const account = await ctx.db
    .query("cashAccounts")
    .withIndex("by_appId", (q) => q.eq("id", accountId))
    .unique();
  if (!account) throw new ConvexError(`Rekening ${accountId} tidak ditemukan`);
}

export const list = query({
  args: {
    accountId: v.optional(v.string()),
    status: v.optional(bankStatementStatus),
    fromDate: v.optional(v.string()),
    toDate: v.optional(v.string()),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, args) => {
    const table = ctx.db.query("bankStatementLines");
    let ordered;
    if (args.accountId) {
      ordered = table.withIndex("by_accountId", (q) => q.eq("accountId", args.accountId!));
    } else if (args.fromDate || args.toDate) {
      const from = args.fromDate;
      const to = args.toDate;
      ordered = table.withIndex("by_date", (q) =>
        from && to
          ? q.gte("date", from).lte("date", to)
          : from
            ? q.gte("date", from)
            : q.lte("date", to!)
      );
    } else {
      ordered = table;
    }
    let filtered = ordered;
    if (args.status) {
      filtered = filtered.filter((q) => q.eq(q.field("status"), args.status));
    }
    return filtered.paginate(args.paginationOpts);
  },
});

export const get = query({
  args: { id: v.string() },
  handler: async (ctx, args) =>
    ctx.db
      .query("bankStatementLines")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique(),
});

export const create = mutation({
  args: {
    id: v.optional(v.string()),
    accountId: v.string(),
    date: v.string(),
    description: v.string(),
    reference: v.optional(v.string()),
    amount: v.number(),
    type: bankStatementType,
    matchedTransactionIds: v.optional(v.array(v.string())),
    status: v.optional(bankStatementStatus),
  },
  handler: async (ctx, args) => {
    await assertAccountExists(ctx, args.accountId);
    const description = requireText(args.description, "Deskripsi mutasi");
    const amount = assertPositive(args.amount, "Nominal mutasi");
    const date = requireDate(args.date, "Tanggal mutasi");
    const id = args.id ?? newId("bsl");
    const dupId = await ctx.db
      .query("bankStatementLines")
      .withIndex("by_appId", (q) => q.eq("id", id))
      .unique();
    if (dupId) throw new ConvexError(`ID ${id} sudah dipakai`);
    const doc: Omit<Doc<"bankStatementLines">, "_id" | "_creationTime"> = {
      id,
      accountId: args.accountId,
      date,
      description,
      reference: args.reference ?? "",
      amount,
      type: args.type,
      matchedTransactionIds: args.matchedTransactionIds ?? [],
      status: args.status ?? "unmatched",
    };
    await ctx.db.insert("bankStatementLines", doc);
    return id;
  },
});

/** Import banyak baris sekalian — parity BankImportDialog (CSV → baris). */
export const importLines = mutation({
  args: { lines: v.array(lineInput) },
  handler: async (ctx, args) => {
    if (args.lines.length === 0) throw new ConvexError("Tidak ada baris untuk diimport");
    const ids: string[] = [];
    for (const line of args.lines) {
      await assertAccountExists(ctx, line.accountId);
      const description = requireText(line.description, "Deskripsi mutasi");
      const amount = assertPositive(line.amount, "Nominal mutasi");
      const date = requireDate(line.date, "Tanggal mutasi");
      const id = newId("bsl");
      await ctx.db.insert("bankStatementLines", {
        id,
        accountId: line.accountId,
        date,
        description,
        reference: line.reference ?? "",
        amount,
        type: line.type,
        matchedTransactionIds: [],
        status: "unmatched",
      });
      ids.push(id);
    }
    return { imported: ids.length, ids };
  },
});

export const update = mutation({
  args: {
    id: v.string(),
    accountId: v.optional(v.string()),
    date: v.optional(v.string()),
    description: v.optional(v.string()),
    reference: v.optional(v.string()),
    amount: v.optional(v.number()),
    type: v.optional(bankStatementType),
    matchedTransactionIds: v.optional(v.array(v.string())),
    status: v.optional(bankStatementStatus),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("bankStatementLines")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Mutasi ${args.id} tidak ditemukan`);
    const patch: Partial<Omit<Doc<"bankStatementLines">, "_id" | "_creationTime">> = {};
    if (args.accountId !== undefined) {
      await assertAccountExists(ctx, args.accountId);
      patch.accountId = args.accountId;
    }
    if (args.date !== undefined) {
      patch.date = requireDate(args.date, "Tanggal mutasi");
    }
    if (args.description !== undefined) {
      patch.description = requireText(args.description, "Deskripsi mutasi");
    }
    if (args.reference !== undefined) patch.reference = args.reference;
    if (args.amount !== undefined) patch.amount = assertPositive(args.amount, "Nominal mutasi");
    if (args.type !== undefined) patch.type = args.type;
    if (args.matchedTransactionIds !== undefined) {
      patch.matchedTransactionIds = args.matchedTransactionIds;
    }
    if (args.status !== undefined) patch.status = args.status;
    await ctx.db.patch("bankStatementLines", existing._id, patch);
    return args.id;
  },
});

export const remove = mutation({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("bankStatementLines")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Mutasi ${args.id} tidak ditemukan`);
    await ctx.db.delete("bankStatementLines", existing._id);
    return args.id;
  },
});

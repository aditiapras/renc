import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { purchaseOrderStatus, purchaseOrderType } from "./schema";
import { newId, requireDate, requireText, round2, today } from "./lib/common";
import { existingNumbers, nextSequentialNumber, yyyymmOf } from "./lib/finance";

/** purchaseOrders — total & lines[].total dihitung server dari qty×unitPrice. */

const lineInput = v.object({
  id: v.optional(v.string()),
  description: v.string(),
  skuId: v.optional(v.string()),
  qty: v.number(),
  unit: v.optional(v.string()),
  unitPrice: v.number(),
});

function buildLines(
  lines: Array<{
    id?: string;
    description: string;
    skuId?: string;
    qty: number;
    unit?: string;
    unitPrice: number;
  }>
) {
  return lines.map((line) => {
    const description = requireText(line.description, "Deskripsi item PO");
    if (line.qty <= 0) throw new ConvexError(`Qty item "${description}" harus lebih dari 0`);
    const unitPrice = round2(line.unitPrice);
    if (unitPrice < 0) throw new ConvexError(`Harga satuan "${description}" tidak boleh negatif`);
    return {
      id: line.id?.trim() || newId("pol"),
      description,
      skuId: line.skuId,
      qty: line.qty,
      unit: line.unit?.trim() || "unit",
      unitPrice,
      total: round2(line.qty * unitPrice),
    };
  });
}

export const list = query({
  args: {
    vendorId: v.optional(v.string()),
    eventId: v.optional(v.string()),
    status: v.optional(purchaseOrderStatus),
    type: v.optional(purchaseOrderType),
  },
  handler: async (ctx, args) => {
    if (args.vendorId) {
      return ctx.db
        .query("purchaseOrders")
        .withIndex("by_vendorId", (q) => q.eq("vendorId", args.vendorId!))
        .collect();
    }
    if (args.eventId) {
      return ctx.db
        .query("purchaseOrders")
        .withIndex("by_eventId", (q) => q.eq("eventId", args.eventId!))
        .collect();
    }
    if (args.status) {
      return ctx.db
        .query("purchaseOrders")
        .withIndex("by_status", (q) => q.eq("status", args.status!))
        .collect();
    }
    return ctx.db.query("purchaseOrders").collect();
  },
});

export const get = query({
  args: { id: v.string() },
  handler: async (ctx, args) =>
    ctx.db
      .query("purchaseOrders")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique(),
});

export const getByNumber = query({
  args: { number: v.string() },
  handler: async (ctx, args) =>
    ctx.db
      .query("purchaseOrders")
      .withIndex("by_number", (q) => q.eq("number", args.number))
      .unique(),
});

async function assertRefsExist(
  ctx: MutationCtx,
  vendorId: string,
  eventId?: string
) {
  const vendor = await ctx.db
    .query("vendors")
    .withIndex("by_appId", (q) => q.eq("id", vendorId))
    .unique();
  if (!vendor) throw new ConvexError(`Vendor ${vendorId} tidak ditemukan`);
  if (eventId) {
    const event = await ctx.db
      .query("events")
      .withIndex("by_appId", (q) => q.eq("id", eventId))
      .unique();
    if (!event) throw new ConvexError(`Event ${eventId} tidak ditemukan`);
  }
}

async function assertNumberFree(
  ctx: MutationCtx,
  number: string,
  excludeId?: string
) {
  const clash = await ctx.db
    .query("purchaseOrders")
    .withIndex("by_number", (q) => q.eq("number", number))
    .unique();
  if (clash && clash.id !== excludeId) {
    throw new ConvexError(`Nomor PO ${number} sudah dipakai`);
  }
}

/** Nomor PO default: PO<YYYYMM><seq> — parity PurchaseOrderFormSheet. */
async function nextPoNumber(ctx: MutationCtx, date: string) {
  const numbers = await existingNumbers(ctx, "purchaseOrders");
  return nextSequentialNumber(`PO${yyyymmOf(date)}`, numbers, 4);
}

export const create = mutation({
  args: {
    id: v.optional(v.string()),
    number: v.optional(v.string()),
    date: v.string(),
    vendorId: v.string(),
    type: purchaseOrderType,
    eventId: v.optional(v.string()),
    lines: v.array(lineInput),
  },
  handler: async (ctx, args) => {
    await assertRefsExist(ctx, args.vendorId, args.eventId);
    if (args.lines.length === 0) throw new ConvexError("PO minimal punya satu item");
    const lines = buildLines(args.lines);
    const total = round2(lines.reduce((sum, line) => sum + line.total, 0));
    const date = requireDate(args.date, "Tanggal PO");
    const id = args.id ?? newId("po");
    const dupId = await ctx.db
      .query("purchaseOrders")
      .withIndex("by_appId", (q) => q.eq("id", id))
      .unique();
    if (dupId) throw new ConvexError(`ID ${id} sudah dipakai`);
    const number = args.number?.trim() || (await nextPoNumber(ctx, date));
    await assertNumberFree(ctx, number);
    const doc: Omit<Doc<"purchaseOrders">, "_id" | "_creationTime"> = {
      id,
      number,
      date,
      vendorId: args.vendorId,
      type: args.type,
      eventId: args.eventId,
      status: "ordered",
      lines,
      total,
    };
    await ctx.db.insert("purchaseOrders", doc);
    return id;
  },
});

export const update = mutation({
  args: {
    id: v.string(),
    number: v.optional(v.string()),
    date: v.optional(v.string()),
    vendorId: v.optional(v.string()),
    type: v.optional(purchaseOrderType),
    eventId: v.optional(v.string()),
    status: v.optional(purchaseOrderStatus),
    lines: v.optional(v.array(lineInput)),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("purchaseOrders")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`PO ${args.id} tidak ditemukan`);
    const patch: Partial<Omit<Doc<"purchaseOrders">, "_id" | "_creationTime">> = {};
    if (args.number !== undefined) {
      const number = requireText(args.number, "Nomor PO");
      if (number !== existing.number) await assertNumberFree(ctx, number, args.id);
      patch.number = number;
    }
    if (args.date !== undefined) {
      patch.date = requireDate(args.date, "Tanggal PO");
    }
    if (args.vendorId !== undefined || args.eventId !== undefined) {
      await assertRefsExist(
        ctx,
        args.vendorId ?? existing.vendorId,
        args.eventId ?? existing.eventId
      );
    }
    if (args.vendorId !== undefined) patch.vendorId = args.vendorId;
    if (args.type !== undefined) patch.type = args.type;
    if (args.eventId !== undefined) patch.eventId = args.eventId;
    if (args.status !== undefined) patch.status = args.status;
    if (args.lines !== undefined) {
      if (args.lines.length === 0) throw new ConvexError("PO minimal punya satu item");
      const lines = buildLines(args.lines);
      patch.lines = lines;
      patch.total = round2(lines.reduce((sum, line) => sum + line.total, 0));
    }
    await ctx.db.patch("purchaseOrders", existing._id, patch);
    return args.id;
  },
});

export const remove = mutation({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("purchaseOrders")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`PO ${args.id} tidak ditemukan`);
    const receipts = await ctx.db
      .query("receipts")
      .withIndex("by_purchaseOrderId", (q) => q.eq("purchaseOrderId", args.id))
      .collect();
    if (receipts.length > 0) {
      throw new ConvexError(`PO masih punya ${receipts.length} receipt`);
    }
    await ctx.db.delete("purchaseOrders", existing._id);
    return args.id;
  },
});

import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { receiptStatus } from "./schema";
import { newId, requireDate, requireText, round2, today } from "./lib/common";
import {
  assertCostDateOpen,
  assertDateOpen,
  existingNumbers,
  nextSequentialNumber,
  yyyymmOf,
} from "./lib/finance";

/**
 * receipts — create menautkan PO (status PO → received, parity ReceiptFormSheet).
 * markBilled = ReceiptBillDialog: status billed + PO → billed (kecuali paid).
 */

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
    const description = requireText(line.description, "Deskripsi item receipt");
    if (line.qty <= 0) throw new ConvexError(`Qty item "${description}" harus lebih dari 0`);
    const unitPrice = round2(line.unitPrice);
    if (unitPrice < 0) throw new ConvexError(`Harga satuan "${description}" tidak boleh negatif`);
    return {
      id: line.id?.trim() || newId("rcl"),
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
    status: v.optional(receiptStatus),
    purchaseOrderId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    if (args.purchaseOrderId) {
      return ctx.db
        .query("receipts")
        .withIndex("by_purchaseOrderId", (q) =>
          q.eq("purchaseOrderId", args.purchaseOrderId!)
        )
        .collect();
    }
    if (args.vendorId) {
      return ctx.db
        .query("receipts")
        .withIndex("by_vendorId", (q) => q.eq("vendorId", args.vendorId!))
        .collect();
    }
    if (args.eventId) {
      return ctx.db
        .query("receipts")
        .withIndex("by_eventId", (q) => q.eq("eventId", args.eventId!))
        .collect();
    }
    if (args.status) {
      return ctx.db
        .query("receipts")
        .withIndex("by_status", (q) => q.eq("status", args.status!))
        .collect();
    }
    return ctx.db.query("receipts").collect();
  },
});

export const get = query({
  args: { id: v.string() },
  handler: async (ctx, args) =>
    ctx.db
      .query("receipts")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique(),
});

async function nextReceiptNumber(ctx: MutationCtx, date: string) {
  const numbers = await existingNumbers(ctx, "receipts");
  return nextSequentialNumber(`RC${yyyymmOf(date)}`, numbers);
}

/** Kunci pencocokan baris receipt ↔ PO: skuId bila ada, else deskripsi. */
function receiptLineKey(line: { skuId?: string; description: string }) {
  return line.skuId
    ? `sku:${line.skuId}`
    : `desc:${line.description.trim().toLowerCase()}`;
}

/**
 * QA-066: total qty receipt per baris PO (semua receipt lain + baris baru)
 * tidak boleh melebihi qty PO. Baris receipt yang tak tertaut ke baris PO
 * dibiarkan (penerimaan di luar PO diperbolehkan).
 */
async function assertReceiptQtyWithinPo(
  ctx: MutationCtx,
  po: Doc<"purchaseOrders">,
  lines: Array<{ skuId?: string; description: string; qty: number }>,
  excludeReceiptId?: string
) {
  const prior = await ctx.db
    .query("receipts")
    .withIndex("by_purchaseOrderId", (q) => q.eq("purchaseOrderId", po.id))
    .collect();
  const receivedQty = new Map<string, number>();
  const poLineByKey = new Map(po.lines.map((line) => [receiptLineKey(line), line]));
  for (const receipt of prior) {
    if (receipt.id === excludeReceiptId) continue;
    for (const line of receipt.lines) {
      const poLine = poLineByKey.get(receiptLineKey(line));
      if (!poLine) continue;
      const key = receiptLineKey(poLine);
      receivedQty.set(key, (receivedQty.get(key) ?? 0) + line.qty);
    }
  }
  const incomingQty = new Map<string, number>();
  for (const line of lines) {
    const poLine = poLineByKey.get(receiptLineKey(line));
    if (!poLine) continue;
    const key = receiptLineKey(poLine);
    incomingQty.set(key, (incomingQty.get(key) ?? 0) + line.qty);
  }
  for (const [key, qty] of incomingQty) {
    const poLine = poLineByKey.get(key);
    if (!poLine) continue;
    const total = (receivedQty.get(key) ?? 0) + qty;
    if (total > poLine.qty + 1e-9) {
      throw new ConvexError(
        `Qty receipt untuk "${poLine.description}" melebihi qty PO (${poLine.qty})`
      );
    }
  }
}

/**
 * Assert periode jurnal receipt terbuka: jurnal penerimaan mengikuti
 * costAttributionDate(date, event); jurnal tagihan (status billed) di
 * billedDate mentah. QA-064.
 */
async function assertReceiptDatesOpen(
  ctx: MutationCtx,
  eventId: string | undefined,
  date: string,
  status: string,
  billedDate?: string
) {
  const event = eventId
    ? await ctx.db
        .query("events")
        .withIndex("by_appId", (q) => q.eq("id", eventId))
        .unique()
    : null;
  if (event) {
    await assertCostDateOpen(ctx, event, date, "Tanggal receipt");
  } else {
    await assertDateOpen(ctx, date, "Tanggal receipt");
  }
  if (status === "billed") {
    await assertDateOpen(ctx, billedDate || date, "Tanggal tagihan receipt");
  }
}

async function assertNumberFree(
  ctx: MutationCtx,
  number: string,
  excludeId?: string
) {
  const clash = await ctx.db
    .query("receipts")
    .withIndex("by_number", (q) => q.eq("number", number))
    .unique();
  if (clash && clash.id !== excludeId) {
    throw new ConvexError(`Nomor receipt ${number} sudah dipakai`);
  }
}

export const create = mutation({
  args: {
    id: v.optional(v.string()),
    number: v.optional(v.string()),
    date: v.string(),
    vendorId: v.string(),
    purchaseOrderId: v.optional(v.string()),
    eventId: v.optional(v.string()),
    lines: v.array(lineInput),
    status: v.optional(receiptStatus),
    invoiceNumber: v.optional(v.string()),
    billedDate: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const vendor = await ctx.db
      .query("vendors")
      .withIndex("by_appId", (q) => q.eq("id", args.vendorId))
      .unique();
    if (!vendor) throw new ConvexError(`Vendor ${args.vendorId} tidak ditemukan`);
    let po: Doc<"purchaseOrders"> | null = null;
    if (args.purchaseOrderId) {
      po = await ctx.db
        .query("purchaseOrders")
        .withIndex("by_appId", (q) => q.eq("id", args.purchaseOrderId!))
        .unique();
      if (!po) throw new ConvexError(`PO ${args.purchaseOrderId} tidak ditemukan`);
      if (po.vendorId !== args.vendorId) {
        throw new ConvexError("Vendor receipt harus sama dengan vendor PO");
      }
    }
    // eventId: eksplisit menang; fallback dari PO (parity form).
    const eventId = args.eventId ?? po?.eventId;
    if (eventId) {
      const event = await ctx.db
        .query("events")
        .withIndex("by_appId", (q) => q.eq("id", eventId))
        .unique();
      if (!event) throw new ConvexError(`Event ${eventId} tidak ditemukan`);
    }
    if (args.lines.length === 0) throw new ConvexError("Receipt minimal punya satu item");
    const date = requireDate(args.date, "Tanggal receipt");
    if (args.billedDate) requireDate(args.billedDate, "Tanggal tagihan receipt");
    const lines = buildLines(args.lines);
    const total = round2(lines.reduce((sum, line) => sum + line.total, 0));
    const status = args.status ?? "accrued";
    if (status === "billed" && !args.invoiceNumber?.trim()) {
      throw new ConvexError("Receipt billed wajib punya invoiceNumber");
    }
    if (po) {
      await assertReceiptQtyWithinPo(ctx, po, lines);
    }
    await assertReceiptDatesOpen(ctx, eventId, date, status, args.billedDate);
    const id = args.id ?? newId("rc");
    const dupId = await ctx.db
      .query("receipts")
      .withIndex("by_appId", (q) => q.eq("id", id))
      .unique();
    if (dupId) throw new ConvexError(`ID ${id} sudah dipakai`);
    const number = args.number?.trim() || (await nextReceiptNumber(ctx, date));
    await assertNumberFree(ctx, number);
    const doc: Omit<Doc<"receipts">, "_id" | "_creationTime"> = {
      id,
      number,
      date,
      vendorId: args.vendorId,
      purchaseOrderId: args.purchaseOrderId,
      eventId,
      lines,
      total,
      status,
      invoiceNumber: args.invoiceNumber?.trim() || undefined,
      billedDate: args.billedDate,
    };
    await ctx.db.insert("receipts", doc);
    if (po && po.status !== "paid") {
      await ctx.db.patch("purchaseOrders", po._id, { status: "received" });
    }
    return id;
  },
});

/** ReceiptBillDialog: accrued → billed, PO → billed (kecuali paid). */
export const markBilled = mutation({
  args: {
    id: v.string(),
    invoiceNumber: v.string(),
    billedDate: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const receipt = await ctx.db
      .query("receipts")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!receipt) throw new ConvexError(`Receipt ${args.id} tidak ditemukan`);
    if (receipt.status !== "accrued") {
      throw new ConvexError("Receipt tidak ditemukan atau sudah ditagih");
    }
    const invoiceNumber = requireText(args.invoiceNumber, "Nomor invoice vendor");
    // Jurnal receipt-billed diposting di billedDate (fallback receipt.date).
    const billDate = args.billedDate
      ? requireDate(args.billedDate, "Tanggal tagihan receipt")
      : receipt.date;
    await assertDateOpen(ctx, billDate, "Tanggal tagihan receipt");
    await ctx.db.patch("receipts", receipt._id, {
      status: "billed",
      invoiceNumber,
      billedDate: args.billedDate || undefined,
    });
    if (receipt.purchaseOrderId) {
      const po = await ctx.db
        .query("purchaseOrders")
        .withIndex("by_appId", (q) => q.eq("id", receipt.purchaseOrderId!))
        .unique();
      if (po && po.status !== "paid") {
        await ctx.db.patch("purchaseOrders", po._id, { status: "billed" });
      }
    }
    return args.id;
  },
});

export const update = mutation({
  args: {
    id: v.string(),
    number: v.optional(v.string()),
    date: v.optional(v.string()),
    vendorId: v.optional(v.string()),
    purchaseOrderId: v.optional(v.string()),
    eventId: v.optional(v.string()),
    lines: v.optional(v.array(lineInput)),
    status: v.optional(receiptStatus),
    invoiceNumber: v.optional(v.string()),
    billedDate: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("receipts")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Receipt ${args.id} tidak ditemukan`);
    const patch: Partial<Omit<Doc<"receipts">, "_id" | "_creationTime">> = {};
    if (args.number !== undefined) {
      const number = requireText(args.number, "Nomor receipt");
      if (number !== existing.number) await assertNumberFree(ctx, number, args.id);
      patch.number = number;
    }
    if (args.date !== undefined) {
      patch.date = requireDate(args.date, "Tanggal receipt");
    }
    if (args.billedDate !== undefined && args.billedDate) {
      requireDate(args.billedDate, "Tanggal tagihan receipt");
    }
    if (args.vendorId !== undefined) {
      const vendor = await ctx.db
        .query("vendors")
        .withIndex("by_appId", (q) => q.eq("id", args.vendorId!))
        .unique();
      if (!vendor) throw new ConvexError(`Vendor ${args.vendorId} tidak ditemukan`);
      patch.vendorId = args.vendorId;
    }
    if (args.purchaseOrderId !== undefined) {
      if (args.purchaseOrderId) {
        const po = await ctx.db
          .query("purchaseOrders")
          .withIndex("by_appId", (q) => q.eq("id", args.purchaseOrderId!))
          .unique();
        if (!po) throw new ConvexError(`PO ${args.purchaseOrderId} tidak ditemukan`);
      }
      patch.purchaseOrderId = args.purchaseOrderId || undefined;
    }
    if (args.eventId !== undefined) {
      if (args.eventId) {
        const event = await ctx.db
          .query("events")
          .withIndex("by_appId", (q) => q.eq("id", args.eventId!))
          .unique();
        if (!event) throw new ConvexError(`Event ${args.eventId} tidak ditemukan`);
      }
      patch.eventId = args.eventId || undefined;
    }
    if (args.lines !== undefined) {
      if (args.lines.length === 0) throw new ConvexError("Receipt minimal punya satu item");
      const lines = buildLines(args.lines);
      patch.lines = lines;
      patch.total = round2(lines.reduce((sum, line) => sum + line.total, 0));
    }
    if (args.status !== undefined) patch.status = args.status;
    if (args.invoiceNumber !== undefined) patch.invoiceNumber = args.invoiceNumber || undefined;
    if (args.billedDate !== undefined) patch.billedDate = args.billedDate || undefined;

    // Validasi gabungan atas nilai efektif (QA-064 periode Closed, QA-066
    // qty ≤ PO & tanggal valid) — perubahan parsial tetap dicek terhadap
    // state hasil gabungan.
    const effectiveDate = patch.date ?? existing.date;
    const effectiveEventId =
      args.eventId !== undefined ? patch.eventId : existing.eventId;
    const effectiveStatus = patch.status ?? existing.status;
    const effectiveBilledDate =
      args.billedDate !== undefined ? patch.billedDate : existing.billedDate;
    await assertReceiptDatesOpen(
      ctx,
      effectiveEventId,
      effectiveDate,
      effectiveStatus,
      effectiveBilledDate
    );
    const effectivePoId =
      args.purchaseOrderId !== undefined
        ? patch.purchaseOrderId
        : existing.purchaseOrderId;
    if (effectivePoId && (args.lines !== undefined || args.purchaseOrderId !== undefined)) {
      const po = await ctx.db
        .query("purchaseOrders")
        .withIndex("by_appId", (q) => q.eq("id", effectivePoId))
        .unique();
      if (po) {
        await assertReceiptQtyWithinPo(
          ctx,
          po,
          patch.lines ?? existing.lines,
          args.id
        );
      }
    }
    await ctx.db.patch("receipts", existing._id, patch);
    return args.id;
  },
});

export const remove = mutation({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("receipts")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Receipt ${args.id} tidak ditemukan`);
    // Receipt billed bisa sudah punya auto vendorBill (receiptId) — jangan hapus.
    if (existing.status === "billed") {
      const bills = await ctx.db.query("vendorBills").collect();
      if (bills.some((bill) => bill.receiptId === args.id)) {
        throw new ConvexError("Receipt sudah ditagih dan punya tagihan vendor");
      }
    }
    await ctx.db.delete("receipts", existing._id);
    return args.id;
  },
});

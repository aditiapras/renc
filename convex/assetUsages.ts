import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { conditionOnReturn } from "./schema";
import { computeUsagePatches } from "./lib/costing";
import { syncRecoveryTarget } from "./lib/recovery";
import { newId, requireDate, round2 } from "./lib/common";
import {
  assertCostDateOpen,
  costJournalDate,
  isClosedPeriod,
  periodOfDate,
} from "./lib/finance";
import { paginationOptsValidator } from "convex/server";

/** assetUsages — allocatedCost & status conflict dihitung server per aset. */

export const list = query({
  args: {
    assetId: v.optional(v.string()),
    eventId: v.optional(v.string()),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, args) => {
    if (args.assetId) {
      return ctx.db
        .query("assetUsages")
        .withIndex("by_assetId", (q) => q.eq("assetId", args.assetId!))
        .paginate(args.paginationOpts);
    }
    if (args.eventId) {
      return ctx.db
        .query("assetUsages")
        .withIndex("by_eventId", (q) => q.eq("eventId", args.eventId!))
        .paginate(args.paginationOpts);
    }
    return ctx.db.query("assetUsages").paginate(args.paginationOpts);
  },
});

export const get = query({
  args: { id: v.string() },
  handler: async (ctx, args) =>
    ctx.db
      .query("assetUsages")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique(),
});

async function completedEventIds(ctx: MutationCtx): Promise<Set<string>> {
  const events = await ctx.db
    .query("events")
    .withIndex("by_operationalStatus", (q) => q.eq("operationalStatus", "Completed"))
    .collect();
  return new Set(events.map((event) => event.id));
}

/**
 * Hitung ulang allocatedCost + status conflict untuk semua usage satu aset,
 * lalu patch yang berubah. Parity applyAssetUsageCosts + markConflicts.
 */
async function recomputeAssetUsages(ctx: MutationCtx, assetId: string) {
  const [usages, asset, doneIds] = await Promise.all([
    ctx.db
      .query("assetUsages")
      .withIndex("by_assetId", (q) => q.eq("assetId", assetId))
      .collect(),
    ctx.db
      .query("assets")
      .withIndex("by_appId", (q) => q.eq("id", assetId))
      .unique(),
    completedEventIds(ctx),
  ]);
  const patches = computeUsagePatches(usages, asset ?? undefined, doneIds);
  let usageCost = 0;
  for (const usage of usages) {
    const patch = patches.get(usage.id);
    if (!patch) continue;
    usageCost = round2(usageCost + patch.allocatedCost);
    const changes: {
      allocatedCost?: number;
      status?: "reserved" | "out" | "returned" | "conflict";
    } = {};
    if (patch.allocatedCost !== (usage.allocatedCost ?? 0)) {
      changes.allocatedCost = patch.allocatedCost;
    }
    if (patch.status && patch.status !== usage.status) {
      changes.status = patch.status;
    }
    if (Object.keys(changes).length > 0) {
      await ctx.db.patch("assetUsages", usage._id, changes);
    }
  }
  // BETA-061: bookValue aset ikut turun sebesar biaya pemakaian terakumulasi,
  // sinkron dengan kredit GL 1510 — tidak menunggu derive.sync berikutnya.
  if (asset) {
    const bookValue = round2(
      asset.acquisitionCost - asset.accumulatedDepreciation - usageCost
    );
    if (bookValue !== asset.bookValue) {
      await ctx.db.patch("assets", asset._id, { bookValue });
    }
  }
  await syncRecoveryTarget(ctx, assetId);
}

async function assertRefsExist(
  ctx: MutationCtx,
  assetId: string,
  eventId: string
) {
  const asset = await ctx.db
    .query("assets")
    .withIndex("by_appId", (q) => q.eq("id", assetId))
    .unique();
  if (!asset) throw new ConvexError(`Aset ${assetId} tidak ditemukan`);
  const event = await ctx.db
    .query("events")
    .withIndex("by_appId", (q) => q.eq("id", eventId))
    .unique();
  if (!event) throw new ConvexError(`Event ${eventId} tidak ditemukan`);
  return event;
}

/** QA-066: tanggal opsional harus format kalender valid & berurutan. */
function assertUsageDates(
  dates: {
    startDate?: string;
    endDate?: string;
    outDate?: string;
    returnDate?: string;
  },
  label: string
) {
  const fields: Array<[string, string | undefined]> = [
    ["startDate", dates.startDate],
    ["endDate", dates.endDate],
    ["outDate", dates.outDate],
    ["returnDate", dates.returnDate],
  ];
  for (const [field, value] of fields) {
    if (value) requireDate(value, `${label} ${field}`);
  }
  if (dates.startDate && dates.endDate && dates.startDate > dates.endDate) {
    throw new ConvexError(`${label}: tanggal mulai tidak boleh setelah selesai`);
  }
  if (dates.outDate && dates.returnDate && dates.outDate > dates.returnDate) {
    throw new ConvexError(`${label}: tanggal keluar tidak boleh setelah kembali`);
  }
}

const usageInput = {
  id: v.optional(v.string()),
  assetId: v.string(),
  eventId: v.string(),
  startDate: v.optional(v.string()),
  endDate: v.optional(v.string()),
  outDate: v.optional(v.string()),
  returnDate: v.optional(v.string()),
  qty: v.number(),
  conditionOnReturn: v.optional(conditionOnReturn),
  notes: v.optional(v.string()),
};

function statusFor(outDate?: string, returnDate?: string) {
  return returnDate ? "returned" : outDate ? "out" : "reserved";
}

export const create = mutation({
  args: usageInput,
  handler: async (ctx, args) => {
    const event = await assertRefsExist(ctx, args.assetId, args.eventId);
    if (args.qty <= 0) throw new ConvexError("Qty harus lebih dari 0");
    assertUsageDates(args, "Pemakaian aset");
    // Jurnal biaya pemakaian mengikuti costAttributionDate(outDate ?? startDate).
    await assertCostDateOpen(
      ctx,
      event,
      args.outDate ?? args.startDate,
      "Tanggal pemakaian aset"
    );
    const id = args.id ?? newId("use");
    const dupId = await ctx.db
      .query("assetUsages")
      .withIndex("by_appId", (q) => q.eq("id", id))
      .unique();
    if (dupId) throw new ConvexError(`ID ${id} sudah dipakai`);
    const doc: Omit<Doc<"assetUsages">, "_id" | "_creationTime"> = {
      id,
      assetId: args.assetId,
      eventId: args.eventId,
      startDate: args.startDate,
      endDate: args.endDate,
      status: statusFor(args.outDate, args.returnDate),
      outDate: args.outDate,
      returnDate: args.returnDate,
      qty: args.qty,
      conditionOnReturn: args.returnDate ? args.conditionOnReturn : undefined,
      notes: args.notes,
    };
    await ctx.db.insert("assetUsages", doc);
    await recomputeAssetUsages(ctx, args.assetId);
    return id;
  },
});

export const update = mutation({
  args: {
    id: v.string(),
    assetId: v.optional(v.string()),
    eventId: v.optional(v.string()),
    startDate: v.optional(v.string()),
    endDate: v.optional(v.string()),
    outDate: v.optional(v.string()),
    returnDate: v.optional(v.string()),
    qty: v.optional(v.number()),
    conditionOnReturn: v.optional(conditionOnReturn),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("assetUsages")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Pemakaian aset ${args.id} tidak ditemukan`);
    const patch: Partial<Omit<Doc<"assetUsages">, "_id" | "_creationTime">> = {};
    const nextAssetId = args.assetId ?? existing.assetId;
    const nextEventId = args.eventId ?? existing.eventId;
    if (args.assetId !== undefined || args.eventId !== undefined) {
      await assertRefsExist(ctx, nextAssetId, nextEventId);
    }
    if (args.assetId !== undefined) patch.assetId = args.assetId;
    if (args.eventId !== undefined) patch.eventId = args.eventId;
    if (args.startDate !== undefined) {
      if (args.startDate) requireDate(args.startDate, "Tanggal mulai");
      patch.startDate = args.startDate;
    }
    if (args.endDate !== undefined) {
      if (args.endDate) requireDate(args.endDate, "Tanggal selesai");
      patch.endDate = args.endDate;
    }
    if (args.outDate !== undefined) {
      if (args.outDate) requireDate(args.outDate, "Tanggal keluar");
      patch.outDate = args.outDate;
    }
    if (args.returnDate !== undefined) {
      if (args.returnDate) requireDate(args.returnDate, "Tanggal kembali");
      patch.returnDate = args.returnDate;
    }
    if (args.qty !== undefined) {
      if (args.qty <= 0) throw new ConvexError("Qty harus lebih dari 0");
      patch.qty = args.qty;
    }
    if (args.conditionOnReturn !== undefined) patch.conditionOnReturn = args.conditionOnReturn;
    if (args.notes !== undefined) patch.notes = args.notes;
    // Status lifecycle diturunkan dari tanggal aktual; conflict ditangani
    // recompute di bawah (parity form: status dari outDate/returnDate).
    const merged = { ...existing, ...patch };
    assertUsageDates(merged, "Pemakaian aset");
    if (
      args.outDate !== undefined ||
      args.returnDate !== undefined ||
      args.assetId !== undefined
    ) {
      patch.status = statusFor(merged.outDate, merged.returnDate);
    }
    // Perubahan tanggal/event menggeser jurnal biaya — periode Closed menolak.
    if (
      args.startDate !== undefined ||
      args.endDate !== undefined ||
      args.outDate !== undefined ||
      args.returnDate !== undefined ||
      args.eventId !== undefined
    ) {
      const event = await ctx.db
        .query("events")
        .withIndex("by_appId", (q) => q.eq("id", nextEventId))
        .unique();
      await assertCostDateOpen(
        ctx,
        event ?? undefined,
        merged.outDate ?? merged.startDate,
        "Tanggal pemakaian aset"
      );
    }
    await ctx.db.patch("assetUsages", existing._id, patch);
    await recomputeAssetUsages(ctx, existing.assetId);
    if (nextAssetId !== existing.assetId) {
      await recomputeAssetUsages(ctx, nextAssetId);
    }
    return args.id;
  },
});

export const remove = mutation({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("assetUsages")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Pemakaian aset ${args.id} tidak ditemukan`);
    // Jurnal biaya pemakaian di periode Closed ikut membeku — hapus usage
    // akan meninggalkan jurnal yatim (QA-064).
    const event = await ctx.db
      .query("events")
      .withIndex("by_appId", (q) => q.eq("id", existing.eventId))
      .unique();
    const journalDate = costJournalDate(
      event ?? undefined,
      existing.outDate ?? existing.startDate
    );
    const period = periodOfDate(journalDate);
    if (await isClosedPeriod(ctx, period)) {
      throw new ConvexError(`Pemakaian aset berada di periode ${period} yang sudah ditutup`);
    }
    await ctx.db.delete("assetUsages", existing._id);
    await recomputeAssetUsages(ctx, existing.assetId);
    return args.id;
  },
});

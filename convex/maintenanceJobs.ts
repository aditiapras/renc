import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { maintenanceJobStatus, maintenanceJobType } from "./schema";
import { newId, requireDate, requireText, round2 } from "./lib/common";

/** maintenanceJobs — perawatan/perbaikan aset, opsional terkait event. */

export const list = query({
  args: {
    assetId: v.optional(v.string()),
    eventId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    if (args.assetId) {
      return ctx.db
        .query("maintenanceJobs")
        .withIndex("by_assetId", (q) => q.eq("assetId", args.assetId!))
        .collect();
    }
    if (args.eventId) {
      return ctx.db
        .query("maintenanceJobs")
        .withIndex("by_eventId", (q) => q.eq("eventId", args.eventId!))
        .collect();
    }
    return ctx.db.query("maintenanceJobs").collect();
  },
});

export const get = query({
  args: { id: v.string() },
  handler: async (ctx, args) =>
    ctx.db
      .query("maintenanceJobs")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique(),
});

async function assertRefsExist(
  ctx: MutationCtx,
  assetId: string,
  eventId?: string
) {
  const asset = await ctx.db
    .query("assets")
    .withIndex("by_appId", (q) => q.eq("id", assetId))
    .unique();
  if (!asset) throw new ConvexError(`Aset ${assetId} tidak ditemukan`);
  if (eventId) {
    const event = await ctx.db
      .query("events")
      .withIndex("by_appId", (q) => q.eq("id", eventId))
      .unique();
    if (!event) throw new ConvexError(`Event ${eventId} tidak ditemukan`);
  }
}

export const create = mutation({
  args: {
    id: v.optional(v.string()),
    assetId: v.string(),
    date: v.string(),
    type: maintenanceJobType,
    description: v.string(),
    cost: v.optional(v.number()),
    eventId: v.optional(v.string()),
    status: v.optional(maintenanceJobStatus),
  },
  handler: async (ctx, args) => {
    await assertRefsExist(ctx, args.assetId, args.eventId);
    const description = requireText(args.description, "Deskripsi maintenance");
    const date = requireDate(args.date, "Tanggal maintenance");
    const cost = round2(args.cost ?? 0);
    if (cost < 0) throw new ConvexError("Biaya maintenance tidak boleh negatif");
    const id = args.id ?? newId("mnt");
    const dupId = await ctx.db
      .query("maintenanceJobs")
      .withIndex("by_appId", (q) => q.eq("id", id))
      .unique();
    if (dupId) throw new ConvexError(`ID ${id} sudah dipakai`);
    const doc: Omit<Doc<"maintenanceJobs">, "_id" | "_creationTime"> = {
      id,
      assetId: args.assetId,
      date,
      type: args.type,
      description,
      cost,
      eventId: args.eventId,
      status: args.status ?? "planned",
    };
    await ctx.db.insert("maintenanceJobs", doc);
    return id;
  },
});

export const update = mutation({
  args: {
    id: v.string(),
    assetId: v.optional(v.string()),
    date: v.optional(v.string()),
    type: v.optional(maintenanceJobType),
    description: v.optional(v.string()),
    cost: v.optional(v.number()),
    eventId: v.optional(v.string()),
    status: v.optional(maintenanceJobStatus),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("maintenanceJobs")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Maintenance ${args.id} tidak ditemukan`);
    const patch: Partial<Omit<Doc<"maintenanceJobs">, "_id" | "_creationTime">> = {};
    if (args.assetId !== undefined || args.eventId !== undefined) {
      await assertRefsExist(
        ctx,
        args.assetId ?? existing.assetId,
        args.eventId ?? existing.eventId
      );
    }
    if (args.assetId !== undefined) patch.assetId = args.assetId;
    if (args.date !== undefined) {
      patch.date = requireDate(args.date, "Tanggal maintenance");
    }
    if (args.type !== undefined) patch.type = args.type;
    if (args.description !== undefined) {
      patch.description = requireText(args.description, "Deskripsi maintenance");
    }
    if (args.cost !== undefined) {
      const cost = round2(args.cost);
      if (cost < 0) throw new ConvexError("Biaya maintenance tidak boleh negatif");
      patch.cost = cost;
    }
    if (args.eventId !== undefined) patch.eventId = args.eventId;
    if (args.status !== undefined) patch.status = args.status;
    await ctx.db.patch("maintenanceJobs", existing._id, patch);
    return args.id;
  },
});

export const remove = mutation({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("maintenanceJobs")
      .withIndex("by_appId", (q) => q.eq("id", args.id))
      .unique();
    if (!existing) throw new ConvexError(`Maintenance ${args.id} tidak ditemukan`);
    await ctx.db.delete("maintenanceJobs", existing._id);
    return args.id;
  },
});

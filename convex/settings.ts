import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";

/**
 * settings — singleton (dulu koleksi `policy` / PolicySettings di localStorage).
 * Tabel tidak punya `id` bisnis: dibaca sebagai SATU dokumen via `.first()`.
 * Field literal (currency, dpPolicy, dst.) adalah konstanta kebijakan —
 * hanya timezone dan capitalizationThreshold yang bisa diubah.
 */

const DEFAULTS: Omit<Doc<"settings">, "_id" | "_creationTime"> = {
  currency: "IDR",
  timezone: "Asia/Jakarta",
  capitalizationThreshold: 1_000_000,
  dpPolicy: "forfeited",
  depreciationTreatment: "period_expense",
  revenueRecognition: "on_service_completion",
  inventoryValuation: "moving_average",
};

export const get = query({
  args: {},
  handler: async (ctx) => ctx.db.query("settings").first(),
});

/** Upsert: patch dokumen yang ada, atau buat dari default bila belum ada. */
export const update = mutation({
  args: {
    timezone: v.optional(v.string()),
    capitalizationThreshold: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const patch: Partial<Omit<Doc<"settings">, "_id" | "_creationTime">> = {};
    if (args.timezone !== undefined) {
      const tz = args.timezone.trim();
      if (!tz) throw new ConvexError("Timezone wajib diisi");
      patch.timezone = tz;
    }
    if (args.capitalizationThreshold !== undefined) {
      if (!Number.isFinite(args.capitalizationThreshold) || args.capitalizationThreshold < 0) {
        throw new ConvexError("Capitalization threshold tidak boleh negatif");
      }
      patch.capitalizationThreshold = Math.round(args.capitalizationThreshold * 100) / 100;
    }
    const existing = await ctx.db.query("settings").first();
    if (existing) {
      await ctx.db.patch("settings", existing._id, patch);
      return existing._id;
    }
    const id = await ctx.db.insert("settings", { ...DEFAULTS, ...patch });
    return id;
  },
});

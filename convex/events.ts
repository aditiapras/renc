import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { eventType, operationalStatus } from "./schema";
import {
  assertNonNegative,
  assertPositive,
  newId,
  requireDate,
  requireText,
  round2,
  today,
} from "./lib/common";
import { assertCostDateOpen, assertDateOpen } from "./lib/finance";

/**
 * events — mirror koleksi `events` (EventRecord) di localStorage.
 *
 * Batas tahap 1 (belum ada derive port — itu tahap 3):
 * - Field turunan TIDAK bisa ditulis dari input: totalPaid, actualHpp,
 *   recognizedRevenue, dpReceived, paymentStatus, costReviewStatus,
 *   postingStatus, recognizedTerms, recognitionBeforeCancel, cancelledDate,
 *   cancellationRevenue, statusBeforeStage selalu dikelola server.
 * - budgetBaseline diturunkan dari total baselineAmount budgetLines (parity
 *   BETA-019); budgetTarget adalah input user terpisah (BETA-037).
 * - customerName diisi server dari dokumen customer (bukan input).
 * - paymentTerms[].status digabung dengan status lama berdasarkan id;
 *   termin baru selalu "Unpaid" sampai derive menghitung ulang.
 * - Aturan transisi stage (Complete/Cancel/Revise Contract, BETA-007 dll.)
 *   menyusul bersama port lib/derive.ts di tahap 3.
 */

type EventDoc = Doc<"events">;
type PaymentTermDoc = EventDoc["paymentTerms"][number];
type ContractVersionDoc = EventDoc["contractVersions"][number];
type BudgetLineDoc = EventDoc["budgetLines"][number];
type RequirementDoc = NonNullable<EventDoc["requirements"]>[number];
type ConsumableDoc = NonNullable<EventDoc["consumables"]>[number];
type DirectCostDoc = NonNullable<EventDoc["directCosts"]>[number];
type ActivityDoc = EventDoc["activities"][number];

// ---------- Validator input (id opsional — server mengisi) ----------

const paymentTermInput = v.object({
  id: v.optional(v.string()),
  label: v.string(),
  amount: v.number(),
  dueDate: v.string(),
});

const contractVersionInput = v.object({
  id: v.optional(v.string()),
  version: v.number(),
  number: v.optional(v.string()),
  date: v.string(),
  originalValue: v.number(),
  discount: v.number(),
  netValue: v.number(),
  notes: v.string(),
});

const budgetLineInput = v.object({
  id: v.optional(v.string()),
  categoryId: v.string(),
  description: v.string(),
  baselineAmount: v.number(),
  revisedAmount: v.number(),
  actualAmount: v.number(),
  // Diterima hanya agar round-trip FE tidak gagal validasi — nilainya
  // diabaikan; actualTotal adalah field turunan milik derive.sync.
  actualTotal: v.optional(v.number()),
});

const requirementInput = v.object({
  id: v.optional(v.string()),
  type: v.union(
    v.literal("asset"),
    v.literal("consumable"),
    v.literal("rental"),
    v.literal("service")
  ),
  itemId: v.optional(v.string()),
  budgetLineId: v.optional(v.string()),
  category: v.optional(v.string()),
  name: v.string(),
  plannedQty: v.number(),
  actualQty: v.number(),
  unit: v.string(),
  unitCost: v.optional(v.number()),
});

const consumableInput = v.object({
  id: v.optional(v.string()),
  date: v.string(),
  budgetLineId: v.string(),
  category: v.string(),
  name: v.string(),
  qty: v.number(),
  unit: v.string(),
  amount: v.number(),
  notes: v.optional(v.string()),
  vendorId: v.optional(v.string()),
});

const directCostInput = v.object({
  id: v.optional(v.string()),
  date: v.string(),
  budgetLineId: v.string(),
  description: v.string(),
  amount: v.number(),
  notes: v.optional(v.string()),
  vendorId: v.optional(v.string()),
});

const activityInput = v.object({
  id: v.optional(v.string()),
  date: v.string(),
  title: v.string(),
  description: v.string(),
  actor: v.string(),
});

// ---------- Normalisasi & validasi ----------

type PaymentTermInput = {
  id?: string;
  label: string;
  amount: number;
  dueDate: string;
};
type ContractVersionInput = {
  id?: string;
  version: number;
  number?: string;
  date: string;
  originalValue: number;
  discount: number;
  netValue: number;
  notes: string;
};
type BudgetLineInput = {
  id?: string;
  categoryId: string;
  description: string;
  baselineAmount: number;
  revisedAmount: number;
  actualAmount: number;
  actualTotal?: number;
};
type RequirementInput = {
  id?: string;
  type: "asset" | "consumable" | "rental" | "service";
  itemId?: string;
  budgetLineId?: string;
  category?: string;
  name: string;
  plannedQty: number;
  actualQty: number;
  unit: string;
  unitCost?: number;
};
type ConsumableInput = {
  id?: string;
  date: string;
  budgetLineId: string;
  category: string;
  name: string;
  qty: number;
  unit: string;
  amount: number;
  notes?: string;
  vendorId?: string;
};
type DirectCostInput = {
  id?: string;
  date: string;
  budgetLineId: string;
  description: string;
  amount: number;
  notes?: string;
  vendorId?: string;
};
type ActivityInput = {
  id?: string;
  date: string;
  title: string;
  description: string;
  actor: string;
};

function normalizePaymentTerms(
  input: PaymentTermInput[],
  existing?: PaymentTermDoc[]
): PaymentTermDoc[] {
  const statusById = new Map((existing ?? []).map((t) => [t.id, t.status]));
  return input.map((t) => {
    const id = t.id ?? newId("pt");
    return {
      id,
      label: requireText(t.label, "Label termin"),
      amount: assertPositive(t.amount, "Nominal termin"),
      dueDate: t.dueDate ? requireDate(t.dueDate, "Jatuh tempo termin") : t.dueDate,
      status: statusById.get(id) ?? "Unpaid",
    };
  });
}

function normalizeContractVersions(input: ContractVersionInput[]): ContractVersionDoc[] {
  return input.map((cv) => {
    if (!Number.isInteger(cv.version) || cv.version <= 0) {
      throw new ConvexError("Versi kontrak harus bilangan bulat lebih dari 0");
    }
    return {
      id: cv.id ?? newId("cv"),
      version: cv.version,
      ...(cv.number !== undefined ? { number: cv.number } : {}),
      date: requireDate(cv.date, "Tanggal kontrak"),
      originalValue: assertNonNegative(cv.originalValue, "Original value"),
      discount: assertNonNegative(cv.discount, "Diskon"),
      netValue: assertNonNegative(cv.netValue, "Net value"),
      notes: cv.notes,
    };
  });
}

function normalizeBudgetLines(
  input: BudgetLineInput[],
  existing?: BudgetLineDoc[]
): BudgetLineDoc[] {
  return input.map((line) => {
    const id = line.id ?? newId("bl");
    // actualTotal milik derive.sync — dipertahankan dari baris lama berdasar
    // id supaya update tidak menghapusnya sebelum sync berikutnya.
    const actualTotal = existing?.find((row) => row.id === id)?.actualTotal;
    return {
      id,
      categoryId: requireText(line.categoryId, "Kategori budget line"),
      description: line.description,
      baselineAmount: assertNonNegative(line.baselineAmount, "Baseline amount"),
      revisedAmount: assertNonNegative(line.revisedAmount, "Revised amount"),
      actualAmount: assertNonNegative(line.actualAmount, "Actual amount"),
      ...(actualTotal !== undefined ? { actualTotal } : {}),
    };
  });
}

function normalizeRequirements(input: RequirementInput[]): RequirementDoc[] {
  return input.map((r) => ({
    id: r.id ?? newId("req"),
    type: r.type,
    ...(r.itemId !== undefined ? { itemId: r.itemId } : {}),
    ...(r.budgetLineId !== undefined ? { budgetLineId: r.budgetLineId } : {}),
    ...(r.category !== undefined ? { category: r.category } : {}),
    name: requireText(r.name, "Nama requirement"),
    plannedQty: r.plannedQty,
    actualQty: r.actualQty,
    unit: r.unit,
    ...(r.unitCost !== undefined ? { unitCost: round2(r.unitCost) } : {}),
  }));
}

function normalizeConsumables(input: ConsumableInput[]): ConsumableDoc[] {
  return input.map((c) => ({
    id: c.id ?? newId("cons"),
    date: requireDate(c.date, "Tanggal consumable"),
    budgetLineId: requireText(c.budgetLineId, "Budget line"),
    category: requireText(c.category, "Kategori consumable"),
    name: requireText(c.name, "Nama consumable"),
    qty: c.qty,
    unit: c.unit,
    amount: assertPositive(c.amount, "Nominal consumable"),
    ...(c.notes !== undefined ? { notes: c.notes } : {}),
    ...(c.vendorId !== undefined ? { vendorId: c.vendorId } : {}),
  }));
}

function normalizeDirectCosts(input: DirectCostInput[]): DirectCostDoc[] {
  return input.map((d) => ({
    id: d.id ?? newId("dc"),
    date: requireDate(d.date, "Tanggal direct cost"),
    budgetLineId: requireText(d.budgetLineId, "Budget line"),
    description: requireText(d.description, "Deskripsi direct cost"),
    amount: assertPositive(d.amount, "Nominal direct cost"),
    ...(d.notes !== undefined ? { notes: d.notes } : {}),
    ...(d.vendorId !== undefined ? { vendorId: d.vendorId } : {}),
  }));
}

function normalizeActivities(input: ActivityInput[]): ActivityDoc[] {
  return input.map((a) => ({
    id: a.id ?? newId("act"),
    date: requireDate(a.date, "Tanggal aktivitas"),
    title: requireText(a.title, "Judul aktivitas"),
    description: a.description,
    actor: a.actor,
  }));
}

async function assertBudgetLineCategories(ctx: MutationCtx, lines: BudgetLineDoc[]) {
  if (lines.length === 0) return;
  const categories = await ctx.db.query("costCategories").collect();
  const ids = new Set(categories.map((c) => c.id));
  for (const line of lines) {
    if (!ids.has(line.categoryId)) {
      throw new ConvexError(`Budget line ${line.id}: kategori ${line.categoryId} tidak ditemukan`);
    }
  }
}

function assertBudgetLineRefs(
  items: Array<{ budgetLineId?: string }>,
  lines: BudgetLineDoc[],
  label: string
) {
  const ids = new Set(lines.map((l) => l.id));
  for (const item of items) {
    if (item.budgetLineId && !ids.has(item.budgetLineId)) {
      throw new ConvexError(`${label}: budget line ${item.budgetLineId} tidak ditemukan`);
    }
  }
}

async function assertVendorsExist(ctx: MutationCtx, vendorIds: Array<string | undefined>) {
  const unique = [...new Set(vendorIds.filter((id): id is string => !!id))];
  for (const vendorId of unique) {
    const vendor = await ctx.db
      .query("vendors")
      .withIndex("by_appId", (q) => q.eq("id", vendorId))
      .unique();
    if (!vendor) throw new ConvexError(`Vendor ${vendorId} tidak ditemukan`);
  }
}

async function findByAppId(ctx: MutationCtx | QueryCtx, appId: string) {
  return ctx.db
    .query("events")
    .withIndex("by_appId", (q) => q.eq("id", appId))
    .unique();
}

// ---------- Queries ----------

export const list = query({
  args: {
    customerId: v.optional(v.string()),
    operationalStatus: v.optional(operationalStatus),
  },
  handler: async (ctx, args) => {
    if (args.customerId) {
      const rows = await ctx.db
        .query("events")
        .withIndex("by_customerId", (q) => q.eq("customerId", args.customerId!))
        .collect();
      return args.operationalStatus
        ? rows.filter((row) => row.operationalStatus === args.operationalStatus)
        : rows;
    }
    if (args.operationalStatus) {
      return ctx.db
        .query("events")
        .withIndex("by_operationalStatus", (q) =>
          q.eq("operationalStatus", args.operationalStatus!)
        )
        .collect();
    }
    return ctx.db.query("events").withIndex("by_eventDate").order("desc").collect();
  },
});

export const get = query({
  args: { id: v.string() },
  handler: async (ctx, args) => findByAppId(ctx, args.id),
});

// ---------- Mutations ----------

const eventArgs = {
  id: v.optional(v.string()),
  code: v.string(),
  customerId: v.string(),
  type: eventType,
  eventDate: v.string(),
  setupDate: v.optional(v.string()),
  teardownDate: v.optional(v.string()),
  venue: v.string(),
  contractValue: v.optional(v.number()),
  budgetTarget: v.optional(v.number()),
  notes: v.optional(v.string()),
  operationalStatus: v.optional(operationalStatus),
  contractVersions: v.optional(v.array(contractVersionInput)),
  paymentTerms: v.optional(v.array(paymentTermInput)),
  budgetLines: v.optional(v.array(budgetLineInput)),
  requirements: v.optional(v.array(requirementInput)),
  consumables: v.optional(v.array(consumableInput)),
  directCosts: v.optional(v.array(directCostInput)),
  activities: v.optional(v.array(activityInput)),
};

export const create = mutation({
  args: eventArgs,
  handler: async (ctx, args) => {
    const code = requireText(args.code, "Code event");
    const venue = requireText(args.venue, "Venue");
    const customer = await ctx.db
      .query("customers")
      .withIndex("by_appId", (q) => q.eq("id", args.customerId))
      .unique();
    if (!customer) throw new ConvexError(`Customer ${args.customerId} tidak ditemukan`);

    // id default = code (konvensi lama: route /events/[id] memakai code).
    const id = args.id ?? code;
    const dupId = await findByAppId(ctx, id);
    if (dupId) throw new ConvexError(`ID event ${id} sudah dipakai`);
    const dupCode = await ctx.db
      .query("events")
      .withIndex("by_code", (q) => q.eq("code", code))
      .first();
    if (dupCode) throw new ConvexError(`Code event ${code} sudah dipakai`);

    const contractValue = assertNonNegative(args.contractValue ?? 0, "Contract value");
    requireDate(args.eventDate, "Tanggal event");
    if (args.setupDate) requireDate(args.setupDate, "Tanggal setup");
    if (args.teardownDate) requireDate(args.teardownDate, "Tanggal teardown");
    const budgetLines = normalizeBudgetLines(args.budgetLines ?? []);
    await assertBudgetLineCategories(ctx, budgetLines);
    const paymentTerms = normalizePaymentTerms(args.paymentTerms ?? []);
    // QA-067: event baru selalu punya contractVersions v1 — server mengisi
    // snapshot kontrak awal bila FE mengirim array kosong.
    const contractVersions =
      (args.contractVersions ?? []).length > 0
        ? normalizeContractVersions(args.contractVersions ?? [])
        : [
            {
              id: newId("cv"),
              version: 1,
              date: args.eventDate,
              originalValue: contractValue,
              discount: 0,
              netValue: contractValue,
              notes: "Versi awal",
            },
          ];
    const requirements =
      args.requirements !== undefined ? normalizeRequirements(args.requirements) : undefined;
    const consumables =
      args.consumables !== undefined ? normalizeConsumables(args.consumables) : undefined;
    const directCosts =
      args.directCosts !== undefined ? normalizeDirectCosts(args.directCosts) : undefined;
    if (requirements) assertBudgetLineRefs(requirements, budgetLines, "Requirement");
    if (consumables) {
      assertBudgetLineRefs(consumables, budgetLines, "Consumable");
      await assertVendorsExist(ctx, consumables.map((c) => c.vendorId));
      for (const item of consumables) {
        await assertDateOpen(ctx, item.date, "Tanggal consumable");
      }
    }
    if (directCosts) {
      assertBudgetLineRefs(directCosts, budgetLines, "Direct cost");
      await assertVendorsExist(ctx, directCosts.map((d) => d.vendorId));
      for (const item of directCosts) {
        await assertDateOpen(ctx, item.date, "Tanggal direct cost");
      }
    }

    const activities =
      args.activities !== undefined
        ? normalizeActivities(args.activities)
        : [
            {
              id: newId("act"),
              date: today(),
              title: "Event dibuat",
              description: "Event dibuat dari form.",
              actor: "System",
            },
          ];

    const doc: Omit<EventDoc, "_id" | "_creationTime"> = {
      id,
      code,
      customerId: customer.id,
      customerName: customer.name,
      venue,
      type: args.type,
      eventDate: requireDate(args.eventDate, "Tanggal event"),
      setupDate: args.setupDate ?? "",
      teardownDate: args.teardownDate ?? "",
      operationalStatus: args.operationalStatus ?? "Inquiry",
      costReviewStatus: "Draft",
      paymentStatus: "Unpaid",
      postingStatus: "Draft",
      contractValue,
      // Parity BETA-019: baseline = total baselineAmount lines; tanpa lines
      // fallback ke budgetTarget (input "Baseline Budget" di form lama).
      budgetBaseline:
        budgetLines.length > 0
          ? round2(budgetLines.reduce((t, l) => t + l.baselineAmount, 0))
          : round2(assertNonNegative(args.budgetTarget ?? 0, "Budget target")),
      actualHpp: 0,
      recognizedRevenue: 0,
      dpReceived: 0,
      totalPaid: 0,
      contractVersions,
      paymentTerms,
      budgetLines,
      activities,
      ...(args.budgetTarget !== undefined
        ? { budgetTarget: round2(assertNonNegative(args.budgetTarget, "Budget target")) }
        : {}),
      ...(requirements !== undefined ? { requirements } : {}),
      ...(consumables !== undefined ? { consumables } : {}),
      ...(directCosts !== undefined ? { directCosts } : {}),
      ...(args.notes !== undefined ? { notes: args.notes } : {}),
    };
    await ctx.db.insert("events", doc);
    return id;
  },
});

const eventUpdateArgs = {
  id: v.string(),
  code: v.optional(v.string()),
  customerId: v.optional(v.string()),
  type: v.optional(eventType),
  eventDate: v.optional(v.string()),
  setupDate: v.optional(v.string()),
  teardownDate: v.optional(v.string()),
  venue: v.optional(v.string()),
  contractValue: v.optional(v.number()),
  budgetTarget: v.optional(v.number()),
  notes: v.optional(v.string()),
  operationalStatus: v.optional(operationalStatus),
  contractVersions: v.optional(v.array(contractVersionInput)),
  paymentTerms: v.optional(v.array(paymentTermInput)),
  budgetLines: v.optional(v.array(budgetLineInput)),
  requirements: v.optional(v.array(requirementInput)),
  consumables: v.optional(v.array(consumableInput)),
  directCosts: v.optional(v.array(directCostInput)),
  activities: v.optional(v.array(activityInput)),
};

export const update = mutation({
  args: eventUpdateArgs,
  handler: async (ctx, args) => {
    const existing = await findByAppId(ctx, args.id);
    if (!existing) throw new ConvexError(`Event ${args.id} tidak ditemukan`);

    const patch: Partial<Omit<EventDoc, "_id" | "_creationTime">> = {};

    if (args.code !== undefined) {
      const code = requireText(args.code, "Code event");
      if (code !== existing.code) {
        const dup = await ctx.db
          .query("events")
          .withIndex("by_code", (q) => q.eq("code", code))
          .collect();
        if (dup.some((row) => row.id !== args.id)) {
          throw new ConvexError(`Code event ${code} sudah dipakai`);
        }
      }
      patch.code = code;
    }
    if (args.customerId !== undefined) {
      const customerId = args.customerId;
      const customer = await ctx.db
        .query("customers")
        .withIndex("by_appId", (q) => q.eq("id", customerId))
        .unique();
      if (!customer) throw new ConvexError(`Customer ${args.customerId} tidak ditemukan`);
      patch.customerId = customer.id;
      patch.customerName = customer.name;
    }
    if (args.type !== undefined) patch.type = args.type;
    if (args.eventDate !== undefined) {
      const eventDate = requireDate(args.eventDate, "Tanggal event");
      // QA-071: memindahkan event ke periode Closed dilarang — eventDate
      // menjadi dasar tanggal jurnal (fallback recognition/atribusi
      // biaya) dan periode Closed sudah dibekukan. Tanggal yang sama
      // (echo form) tetap boleh.
      if (eventDate !== existing.eventDate) {
        await assertDateOpen(ctx, eventDate, "Tanggal event");
      }
      patch.eventDate = eventDate;
    }
    if (args.setupDate !== undefined) {
      if (args.setupDate) requireDate(args.setupDate, "Tanggal setup");
      patch.setupDate = args.setupDate;
    }
    if (args.teardownDate !== undefined) {
      if (args.teardownDate) requireDate(args.teardownDate, "Tanggal teardown");
      patch.teardownDate = args.teardownDate;
    }
    if (args.venue !== undefined) patch.venue = requireText(args.venue, "Venue");
    if (args.contractValue !== undefined) {
      // BETA-007: nilai kontrak yang sudah diakui (Completed) terkunci —
      // revisi wajib lewat eventActions.reviseContract.
      if (
        existing.operationalStatus === "Completed" &&
        args.contractValue !== existing.contractValue
      ) {
        throw new ConvexError(
          "Event Completed: Contract Value terkunci — gunakan Revise Contract"
        );
      }
      patch.contractValue = assertNonNegative(args.contractValue, "Contract value");
    }
    if (args.budgetTarget !== undefined) {
      patch.budgetTarget = round2(assertNonNegative(args.budgetTarget, "Budget target"));
    }
    if (args.notes !== undefined) patch.notes = args.notes;
    if (args.operationalStatus !== undefined) {
      // Transisi status hanya lewat eventActions.stage (Complete/Cancel/dll
      // punya efek samping recognition, cancellationRevenue, settle deposit).
      if (args.operationalStatus !== existing.operationalStatus) {
        throw new ConvexError(
          "Perubahan status event lewat eventActions.stage, bukan update langsung"
        );
      }
    }

    // budgetLines efektif untuk validasi referensi child arrays.
    let nextBudgetLines: BudgetLineDoc[] | undefined;
    if (args.budgetLines !== undefined) {
      nextBudgetLines = normalizeBudgetLines(args.budgetLines, existing.budgetLines);
      await assertBudgetLineCategories(ctx, nextBudgetLines);
      patch.budgetLines = nextBudgetLines;
      // Parity derive: baseline dihitung ulang hanya bila ada lines.
      if (nextBudgetLines.length > 0) {
        patch.budgetBaseline = round2(
          nextBudgetLines.reduce((t, l) => t + l.baselineAmount, 0)
        );
      }
    }
    const effectiveLines = nextBudgetLines ?? existing.budgetLines;

    if (args.contractVersions !== undefined) {
      patch.contractVersions = normalizeContractVersions(args.contractVersions);
    }
    if (args.paymentTerms !== undefined) {
      patch.paymentTerms = normalizePaymentTerms(args.paymentTerms, existing.paymentTerms);
    }
    if (args.requirements !== undefined) {
      const requirements = normalizeRequirements(args.requirements);
      assertBudgetLineRefs(requirements, effectiveLines, "Requirement");
      patch.requirements = requirements;
    }
    if (args.consumables !== undefined) {
      const consumables = normalizeConsumables(args.consumables);
      assertBudgetLineRefs(consumables, effectiveLines, "Consumable");
      await assertVendorsExist(ctx, consumables.map((c) => c.vendorId));
      for (const item of consumables) {
        await assertCostDateOpen(ctx, existing, item.date, "Tanggal consumable");
      }
      patch.consumables = consumables;
    }
    if (args.directCosts !== undefined) {
      const directCosts = normalizeDirectCosts(args.directCosts);
      assertBudgetLineRefs(directCosts, effectiveLines, "Direct cost");
      await assertVendorsExist(ctx, directCosts.map((d) => d.vendorId));
      for (const item of directCosts) {
        await assertCostDateOpen(ctx, existing, item.date, "Tanggal direct cost");
      }
      patch.directCosts = directCosts;
    }
    if (args.activities !== undefined) {
      patch.activities = normalizeActivities(args.activities);
    }

    // QA-063: budget line yang masih dirujuk direct cost/consumable/
    // requirement/rental tidak boleh dihapus atau diganti ID-nya — guard
    // ada di UI saja sebelumnya, server menerimanya.
    if (nextBudgetLines) {
      const effectiveConsumables =
        patch.consumables ?? existing.consumables ?? [];
      const effectiveDirectCosts = patch.directCosts ?? existing.directCosts ?? [];
      const effectiveRequirements = patch.requirements ?? existing.requirements ?? [];
      assertBudgetLineRefs(effectiveConsumables, nextBudgetLines, "Consumable");
      assertBudgetLineRefs(effectiveDirectCosts, nextBudgetLines, "Direct cost");
      assertBudgetLineRefs(effectiveRequirements, nextBudgetLines, "Requirement");
      const rentals = await ctx.db
        .query("rentalOrders")
        .withIndex("by_eventId", (q) => q.eq("eventId", args.id))
        .collect();
      assertBudgetLineRefs(rentals, nextBudgetLines, "Rental");
    }

    await ctx.db.patch("events", existing._id, patch);
    return args.id;
  },
});

export const remove = mutation({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    const existing = await findByAppId(ctx, args.id);
    if (!existing) throw new ConvexError(`Event ${args.id} tidak ditemukan`);
    // Baris auto:* (auto-vb:/auto-ci:/auto-cd:/auto:) adalah data turunan —
    // bukan referensi sungguhan, jadi tidak ikut memblokir hapus.
    const isManual = (row: { id: string }) =>
      !row.id.startsWith("auto-vb:") &&
      !row.id.startsWith("auto-ci:") &&
      !row.id.startsWith("auto-cd:") &&
      !row.id.startsWith("auto:");
    const refs: Array<[string, Promise<unknown[]>]> = [
      ["purchaseOrders", ctx.db.query("purchaseOrders").withIndex("by_eventId", (q) => q.eq("eventId", args.id)).collect()],
      ["receipts", ctx.db.query("receipts").withIndex("by_eventId", (q) => q.eq("eventId", args.id)).collect()],
      ["rentalOrders", ctx.db.query("rentalOrders").withIndex("by_eventId", (q) => q.eq("eventId", args.id)).collect()],
      ["cashTransactions", ctx.db.query("cashTransactions").withIndex("by_eventId", (q) => q.eq("eventId", args.id)).collect()],
      ["customerInvoices", ctx.db.query("customerInvoices").withIndex("by_eventId", (q) => q.eq("eventId", args.id)).collect()],
      ["customerDeposits", ctx.db.query("customerDeposits").withIndex("by_eventId", (q) => q.eq("eventId", args.id)).collect()],
      ["vendorBills", ctx.db.query("vendorBills").withIndex("by_eventId", (q) => q.eq("eventId", args.id)).collect()],
      ["assetUsages", ctx.db.query("assetUsages").withIndex("by_eventId", (q) => q.eq("eventId", args.id)).collect()],
      ["maintenanceJobs", ctx.db.query("maintenanceJobs").withIndex("by_eventId", (q) => q.eq("eventId", args.id)).collect()],
      ["journalEntries", ctx.db.query("journalEntries").withIndex("by_eventId", (q) => q.eq("eventId", args.id)).collect()],
    ];
    const blockers: string[] = [];
    for (const [table, promise] of refs) {
      const rows = ((await promise) as Array<{ id: string }>).filter(isManual);
      if (rows.length > 0) blockers.push(`${table} (${rows.length})`);
    }
    if (blockers.length > 0) {
      throw new ConvexError(`Event masih dirujuk oleh: ${blockers.join(", ")}`);
    }
    await ctx.db.delete("events", existing._id);
    return args.id;
  },
});

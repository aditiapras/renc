import { ConvexError, v } from "convex/values";
import { mutation } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { assertNonNegative, newId, requireDate, round2, today } from "./lib/common";
import { syncDerived } from "./lib/deriveSync";
import { eventActual } from "./lib/eventCosting";
import { assertDateOpen, isClosedPeriod, periodOfDate } from "./lib/finance";

/**
 * Transisi stage event — parity runStageAction + ContractFormSheet di
 * components/forms/forms.tsx.
 *
 * - stage: confirm / undoConfirm / complete / undoComplete / closeReview /
 *   reopenReview / cancel / undoCancel. Mengubah operationalStatus,
 *   statusBeforeStage, recognizedRevenue/Date/Terms, cancellationRevenue,
 *   recognitionBeforeCancel, actualHpp, costReviewStatus, plus settle deposit
 *   rental otomatis saat cancel/undoCancel (BETA-034/049).
 * - reviseContract: simpan versi kontrak baru (BETA-007 — setelah Completed
 *   recognizedRevenue tidak berubah; selisih dicatat di aktivitas).
 *
 * Kedua mutation diakhiri syncDerived(ctx) dalam transaksi yang sama supaya
 * jurnal & koleksi turunan langsung konsisten (parity prepareDb per write).
 */

const CANCEL_REFUND_REFERENCE = "event-cancel-refund";
const CANCEL_RETURN_NOTE = "Deposit dikembalikan otomatis karena event dibatalkan";
const UNDO_CANCEL_REASON = "Undo cancel event — refund deposit rental dibalik";

type EventDoc = Doc<"events">;
type RentalDoc = Doc<"rentalOrders">;

async function findEvent(ctx: MutationCtx, eventId: string) {
  const event = await ctx.db
    .query("events")
    .withIndex("by_appId", (q) => q.eq("id", eventId))
    .unique();
  if (!event) throw new ConvexError(`Event ${eventId} tidak ditemukan`);
  return event;
}

function logActivity(title: string, note: string | undefined) {
  return {
    id: newId("act"),
    date: today(),
    title,
    description: note?.trim() || title,
    actor: "Event Admin",
  };
}

// ---------- Settle & restore deposit rental saat cancel/undoCancel ----------

/**
 * Port settleCancelledEventRentalDeposits: snapshot beforeCancel untuk semua
 * rental event, lalu untuk yang deposit-nya masih held: kembalikan deposit
 * via kas (transaksi receipt "Pengembalian deposit rental {number}") dan
 * tandai returned.
 */
async function settleCancelledEventRentalDeposits(
  ctx: MutationCtx,
  eventId: string,
  actionDate: string | undefined,
  preCancelOrders: RentalDoc[]
) {
  const event = await findEvent(ctx, eventId);
  const refundDate = actionDate || event.eventDate || today();
  const priorById = new Map(preCancelOrders.map((order) => [order.id, order]));

  const orders = await ctx.db
    .query("rentalOrders")
    .withIndex("by_eventId", (q) => q.eq("eventId", eventId))
    .collect();

  // Snapshot status pra-batal untuk SEMUA rental event (parity: sebelum
  // prepareDb menormalkan reserved/active -> returned).
  for (const order of orders) {
    if (order.beforeCancel) continue;
    const prior = priorById.get(order.id);
    if (!prior) continue;
    await ctx.db.patch("rentalOrders", order._id, {
      beforeCancel: {
        status: prior.status,
        depositStatus: prior.depositStatus,
        returnDate: prior.returnDate,
        returnNotes: prior.returnNotes,
        depositDeduction: prior.depositDeduction,
        returnCondition: prior.returnCondition,
      },
    });
  }

  const held = orders.filter(
    (order) => order.deposit > 0 && order.depositStatus === "held"
  );
  if (held.length === 0) return;

  const transactions = await ctx.db.query("cashTransactions").collect();
  const firstAccount = await ctx.db.query("cashAccounts").first();
  const accountId = firstAccount?.id ?? "cashbca";

  const refunds: Omit<Doc<"cashTransactions">, "_id" | "_creationTime">[] = [];
  for (const order of held) {
    const paid = transactions
      .filter(
        (tx) =>
          tx.status === "posted" &&
          tx.type === "payment" &&
          tx.description === `Deposit rental ${order.number}`
      )
      .reduce((total, tx) => total + tx.amount, 0);
    const alreadyRefunded = transactions
      .filter(
        (tx) =>
          tx.status === "posted" &&
          tx.type === "receipt" &&
          tx.description === `Pengembalian deposit rental ${order.number}`
      )
      .reduce((total, tx) => total + tx.amount, 0);
    const refund = Math.max(0, Math.min(order.deposit, paid) - alreadyRefunded);
    await ctx.db.patch("rentalOrders", order._id, {
      beforeCancel: order.beforeCancel ?? {
        status: order.status,
        depositStatus: order.depositStatus,
        returnDate: order.returnDate,
        returnNotes: order.returnNotes,
        depositDeduction: order.depositDeduction,
        returnCondition: order.returnCondition,
      },
      status: "returned",
      returnDate: refundDate,
      depositStatus: "returned",
      returnNotes: CANCEL_RETURN_NOTE,
    });
    if (refund > 0) {
      refunds.push({
        id: newId("cash"),
        date: refundDate,
        type: "receipt",
        accountId,
        amount: refund,
        description: `Pengembalian deposit rental ${order.number}`,
        vendorId: order.vendorId,
        eventId: order.eventId,
        reference: CANCEL_REFUND_REFERENCE,
        status: "posted",
        cashFlowCategory: "operating",
      });
    }
  }
  for (const refund of refunds) {
    await ctx.db.insert("cashTransactions", refund);
  }
}

/** Nomor reversal REV<YYYYMM><seq pad3> — parity blok reversal di
 * restoreCancelledEventRentals (prefix memakai periode jurnal asal). */
function nextReversalNumber(
  period: string,
  usedNumbers: Set<string>
): string {
  const prefix = `REV${period.replace("-", "")}`;
  let sequence = 0;
  let number = "";
  do {
    sequence++;
    number = `${prefix}${String(sequence).padStart(3, "0")}`;
  } while (usedNumbers.has(number));
  usedNumbers.add(number);
  return number;
}

/**
 * Port restoreCancelledEventRentals: kembalikan status/deposit rental ke
 * keadaan sebelum batal, tandai refund kas sebagai reversed, dan balik
 * jurnal auto receipt terkait (entri asal → Reversed + reversal Posted).
 */
async function restoreCancelledEventRentals(ctx: MutationCtx, eventId: string) {
  const todayDate = today();
  const statusByWindow = (row: RentalDoc): RentalDoc["status"] =>
    row.startDate <= todayDate && todayDate <= row.endDate ? "active" : "reserved";

  const orders = await ctx.db
    .query("rentalOrders")
    .withIndex("by_eventId", (q) => q.eq("eventId", eventId))
    .collect();
  const restored = orders.filter(
    (order) =>
      order.beforeCancel ||
      // Data lama yang diselesaikan cancel (tanpa snapshot).
      (order.depositStatus === "returned" && order.returnNotes === CANCEL_RETURN_NOTE) ||
      // Data lama yang hanya dinormalkan cancel.
      (order.status === "returned" &&
        !order.returnDate &&
        !order.returnCondition &&
        (order.depositDeduction ?? 0) === 0)
  );
  if (restored.length === 0) return;
  const restoredIds = new Set(restored.map((order) => order.id));

  for (const order of restored) {
    const beforeCancel = order.beforeCancel;
    const patch: Partial<Omit<RentalDoc, "_id" | "_creationTime">> = {};
    if (beforeCancel) {
      patch.status = beforeCancel.status;
      patch.depositStatus = beforeCancel.depositStatus;
      patch.returnDate = beforeCancel.returnDate;
      patch.returnNotes = beforeCancel.returnNotes;
      patch.depositDeduction = beforeCancel.depositDeduction;
      patch.returnCondition = beforeCancel.returnCondition;
      patch.beforeCancel = undefined;
    } else if (order.returnNotes === CANCEL_RETURN_NOTE) {
      // Data lama tanpa snapshot: kembalikan ke status wajar dari tanggal.
      patch.status = statusByWindow(order);
      patch.depositStatus = "held";
      patch.returnDate = undefined;
      patch.returnNotes = undefined;
      patch.depositDeduction = 0;
      patch.returnCondition = undefined;
    } else {
      // Hanya status yang dipaksa normalisasi cancel.
      patch.status = statusByWindow(order);
    }
    await ctx.db.patch("rentalOrders", order._id, patch);
  }

  const transactions = await ctx.db.query("cashTransactions").collect();
  const refundTxIds = new Set<string>();
  for (const order of restored) {
    // Hanya order yang benar-benar diselesaikan cancel yang punya refund kas.
    const settledByCancel = !!order.beforeCancel || order.returnNotes === CANCEL_RETURN_NOTE;
    if (!settledByCancel) continue;
    const legacy = !order.beforeCancel;
    for (const tx of transactions) {
      if (
        tx.status === "posted" &&
        tx.type === "receipt" &&
        tx.eventId === eventId &&
        tx.description === `Pengembalian deposit rental ${order.number}` &&
        (tx.reference === CANCEL_REFUND_REFERENCE || (legacy && !tx.reference))
      ) {
        refundTxIds.add(tx.id);
      }
    }
  }
  if (refundTxIds.size === 0) return;

  for (const txId of refundTxIds) {
    const tx = transactions.find((row) => row.id === txId);
    if (tx) {
      await ctx.db.patch("cashTransactions", tx._id, { status: "reversed" });
    }
  }

  // Balik jurnal auto receipt yang terkait refund (parity blok
  // updateCollection("journalEntries") di restoreCancelledEventRentals).
  const journals = await ctx.db.query("journalEntries").collect();
  const usedNumbers = new Set(journals.map((row) => row.number));
  const reversalDate = todayDate;
  const reversalPeriod = reversalDate.slice(0, 7);
  for (const txId of refundTxIds) {
    const autoId = `auto:receipt:${txId}`;
    const original = journals.find(
      (row) => row.id === autoId && row.status === "Posted"
    );
    if (!original) continue;
    const reversalId = newId("je");
    const number = nextReversalNumber(original.period, usedNumbers);
    const { _id: _originalId, _creationTime: _originalCreated, ...originalFields } =
      original;
    const reversal: Omit<Doc<"journalEntries">, "_id" | "_creationTime"> = {
      ...originalFields,
      id: reversalId,
      number,
      date: reversalDate,
      period: reversalPeriod,
      description: `Reversal: ${UNDO_CANCEL_REASON}`,
      sourceType: "reversal",
      sourceId: autoId,
      status: "Posted",
      reversedBy: undefined,
      lines: original.lines.map((line) => ({
        ...line,
        debit: line.credit,
        credit: line.debit,
      })),
    };
    await ctx.db.patch("journalEntries", original._id, {
      status: "Reversed",
      reversedBy: reversalId,
    });
    await ctx.db.insert("journalEntries", reversal);
  }
}

// ---------- Stage actions ----------

const stageAction = v.union(
  v.literal("confirm"),
  v.literal("undoConfirm"),
  v.literal("complete"),
  v.literal("undoComplete"),
  v.literal("closeReview"),
  v.literal("reopenReview"),
  v.literal("cancel"),
  v.literal("undoCancel")
);

export const stage = mutation({
  args: {
    eventId: v.string(),
    action: stageAction,
    note: v.optional(v.string()),
    actionDate: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const event = await findEvent(ctx, args.eventId);
    if (args.actionDate) requireDate(args.actionDate, "Tanggal aksi");
    // Status rental harus dicatat SEBELUM event ditandai Cancelled — parity
    // preCancelOrders di runStageAction.
    const preCancelOrders =
      args.action === "cancel"
        ? await ctx.db
            .query("rentalOrders")
            .withIndex("by_eventId", (q) => q.eq("eventId", args.eventId))
            .collect()
        : undefined;

    const before = event.operationalStatus;
    const patch: Partial<Omit<EventDoc, "_id" | "_creationTime">> = {};
    const activities = [...event.activities];

    if (args.action === "confirm") {
      patch.operationalStatus = "Confirmed";
      patch.statusBeforeStage = before;
      activities.push(logActivity("Kontrak dikonfirmasi", args.note));
    } else if (args.action === "undoConfirm") {
      patch.operationalStatus = event.statusBeforeStage ?? "Inquiry";
      patch.statusBeforeStage = undefined;
      activities.push(logActivity("Konfirmasi kontrak dibatalkan", args.note));
    } else if (args.action === "complete") {
      const [usages, rentals, receipts] = await Promise.all([
        ctx.db
          .query("assetUsages")
          .withIndex("by_eventId", (q) => q.eq("eventId", args.eventId))
          .collect(),
        ctx.db
          .query("rentalOrders")
          .withIndex("by_eventId", (q) => q.eq("eventId", args.eventId))
          .collect(),
        ctx.db
          .query("receipts")
          .withIndex("by_eventId", (q) => q.eq("eventId", args.eventId))
          .collect(),
      ]);
      const hpp = eventActual(event, usages, rentals, receipts);
      const contractValue =
        event.contractVersions.at(-1)?.netValue ?? event.contractValue;
      // Jurnal complete:* diposting di periode recognizedDate — periode
      // Closed menolak aksi ini (QA-064).
      const recognizedDate = args.actionDate || event.eventDate || today();
      await assertDateOpen(ctx, recognizedDate, "Tanggal recognized");
      patch.operationalStatus = "Completed";
      patch.statusBeforeStage = before;
      patch.recognizedRevenue = contractValue;
      patch.recognizedDate = recognizedDate;
      patch.actualHpp = hpp;
      // BETA-044: bekukan termin kontrak saat pengakuan.
      patch.recognizedTerms = event.paymentTerms;
      patch.recognitionBeforeCancel = undefined;
      activities.push(logActivity("Jasa selesai", args.note));
    } else if (args.action === "undoComplete") {
      // Jurnal complete:* berada di periode recognizedDate — bila Closed,
      // sync tidak bisa menghapusnya sehingga status tidak boleh dibalik.
      const completePeriod = periodOfDate(
        event.recognizedDate ?? event.eventDate ?? today()
      );
      if (await isClosedPeriod(ctx, completePeriod)) {
        throw new ConvexError(
          `Jurnal pengakuan berada di periode ${completePeriod} yang sudah ditutup`
        );
      }
      patch.operationalStatus = event.statusBeforeStage ?? "Confirmed";
      patch.statusBeforeStage = undefined;
      patch.recognizedRevenue = 0;
      patch.recognizedDate = undefined;
      patch.actualHpp = 0;
      patch.recognizedTerms = undefined;
      patch.recognitionBeforeCancel = undefined;
      activities.push(logActivity("Jasa selesai dibatalkan", args.note));
    } else if (args.action === "closeReview") {
      patch.costReviewStatus = "Closed";
      activities.push(logActivity("Review biaya ditutup", args.note));
    } else if (args.action === "reopenReview") {
      patch.costReviewStatus = "Needs Review";
      activities.push(logActivity("Review biaya dibuka kembali", args.note));
    } else if (args.action === "cancel") {
      // Jurnal cancel:* / cancel-reverse:* / refund deposit diposting di
      // periode cancelledDate — periode Closed menolak aksi ini (QA-064).
      const cancelledDate = args.actionDate || event.eventDate || today();
      await assertDateOpen(ctx, cancelledDate, "Tanggal pembatalan");
      patch.operationalStatus = "Cancelled";
      patch.statusBeforeStage = before;
      patch.cancelledDate = cancelledDate;
      patch.cancellationRevenue = event.dpReceived;
      // BETA-049: bekukan status pengakuan sebelum dinolkan.
      patch.recognitionBeforeCancel =
        event.recognizedRevenue > 0
          ? {
              recognizedRevenue: event.recognizedRevenue,
              recognizedDate: event.recognizedDate,
              actualHpp: event.actualHpp,
              dpReceived: event.dpReceived,
              recognizedTerms: event.recognizedTerms,
            }
          : undefined;
      patch.recognizedRevenue = 0;
      patch.recognizedDate = undefined;
      activities.push(logActivity("Event dibatalkan (DP hangus)", args.note));
    } else {
      // undoCancel — jurnal cancel:* berada di periode cancelledDate;
      // bila Closed, sync tidak bisa menghapusnya (QA-064).
      const cancelPeriod = periodOfDate(
        event.cancelledDate ?? event.eventDate ?? today()
      );
      if (await isClosedPeriod(ctx, cancelPeriod)) {
        throw new ConvexError(
          `Jurnal pembatalan berada di periode ${cancelPeriod} yang sudah ditutup`
        );
      }
      const restored = event.recognitionBeforeCancel;
      patch.operationalStatus = event.statusBeforeStage ?? "Inquiry";
      patch.statusBeforeStage = undefined;
      patch.cancelledDate = undefined;
      patch.cancellationRevenue = undefined;
      patch.recognizedRevenue = restored?.recognizedRevenue ?? event.recognizedRevenue;
      patch.recognizedDate = restored ? restored.recognizedDate : event.recognizedDate;
      patch.actualHpp = restored?.actualHpp ?? event.actualHpp;
      patch.dpReceived = restored?.dpReceived ?? event.dpReceived;
      patch.recognizedTerms = restored ? restored.recognizedTerms : event.recognizedTerms;
      patch.recognitionBeforeCancel = undefined;
      activities.push(logActivity("Pembatalan event dibatalkan", args.note));
    }

    patch.activities = activities;
    await ctx.db.patch("events", event._id, patch);

    if (args.action === "cancel") {
      await settleCancelledEventRentalDeposits(
        ctx,
        args.eventId,
        args.actionDate,
        preCancelOrders ?? []
      );
    }
    if (args.action === "undoCancel") {
      await restoreCancelledEventRentals(ctx, args.eventId);
    }
    await syncDerived(ctx);
    return args.eventId;
  },
});

/**
 * Revise Contract & Terms — parity ContractFormSheet.
 * contractValue selalu = netValue; setelah Completed recognizedRevenue tetap
 * dan selisihnya dicatat sebagai aktivitas (BETA-007). paymentTerms diganti
 * dua termin baru (DP + Pelunasan) — statusnya dihitung ulang derive.
 */
export const reviseContract = mutation({
  args: {
    eventId: v.string(),
    number: v.optional(v.string()),
    date: v.string(),
    originalValue: v.number(),
    discount: v.optional(v.number()),
    netValue: v.optional(v.number()),
    notes: v.optional(v.string()),
    dpAmount: v.optional(v.number()),
    dpDueDate: v.optional(v.string()),
    finalAmount: v.optional(v.number()),
    finalDueDate: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const event = await findEvent(ctx, args.eventId);
    // QA-065: semua nominal harus non-negatif dan total termin harus = netValue.
    const contractDate = requireDate(args.date, "Tanggal kontrak");
    const originalValue = assertNonNegative(round2(args.originalValue), "Original value");
    const discount = assertNonNegative(round2(args.discount ?? 0), "Diskon");
    const netValue = assertNonNegative(
      round2(args.netValue ?? originalValue - discount),
      "Net value"
    );
    const dpAmount = assertNonNegative(round2(args.dpAmount ?? 0), "DP");
    const finalAmount = assertNonNegative(round2(args.finalAmount ?? 0), "Pelunasan");
    if (round2(dpAmount + finalAmount) !== netValue) {
      throw new ConvexError("Total termin harus sama dengan net value kontrak");
    }
    const wasCompleted = event.operationalStatus === "Completed";
    const delta = round2(netValue - event.recognizedRevenue);

    // QA-067: event lama tanpa contractVersions (dibuat sebelum seed v1)
    // mendapat snapshot v1 dulu supaya riwayat versi tidak hilang.
    const priorVersions: EventDoc["contractVersions"] =
      event.contractVersions.length > 0
        ? event.contractVersions
        : [
            {
              id: newId("cv"),
              version: 1,
              date: event.eventDate,
              originalValue: event.contractValue,
              discount: 0,
              netValue: event.contractValue,
              notes: "Versi awal",
            },
          ];
    const contractVersions: EventDoc["contractVersions"] = [
      ...priorVersions,
      {
        id: newId("cv"),
        version: priorVersions.length + 1,
        number: args.number?.trim() || undefined,
        date: contractDate,
        originalValue,
        discount,
        netValue,
        notes: args.notes?.trim() ?? "",
      },
    ];
    const paymentTerms: EventDoc["paymentTerms"] = [
      {
        id: newId("pt"),
        label: "DP",
        amount: dpAmount,
        dueDate: args.dpDueDate ? requireDate(args.dpDueDate, "Jatuh tempo DP") : "",
        status: "Unpaid",
      },
      {
        id: newId("pt"),
        label: "Pelunasan",
        amount: finalAmount,
        dueDate: args.finalDueDate
          ? requireDate(args.finalDueDate, "Jatuh tempo pelunasan")
          : "",
        status: "Unpaid",
      },
    ];
    const activities = [...event.activities];
    if (wasCompleted) {
      activities.push({
        id: newId("act"),
        date: today(),
        title: "Kontrak direvisi setelah Completed",
        description: `Contract Value baru Rp ${netValue.toLocaleString("id-ID")}; recognized revenue tetap Rp ${event.recognizedRevenue.toLocaleString("id-ID")}; selisih Rp ${delta.toLocaleString("id-ID")}.`,
        actor: "Event Admin",
      });
    }
    await ctx.db.patch("events", event._id, {
      contractValue: netValue,
      contractVersions,
      paymentTerms,
      activities,
    });
    await syncDerived(ctx);
    return args.eventId;
  },
});

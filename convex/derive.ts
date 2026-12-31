import { mutation } from "./_generated/server";
import { syncDerived } from "./lib/deriveSync";

/**
 * derive.sync — parity syncAfterMutation()/syncDerived() di lib/store.
 * Hitung ulang seluruh data turunan (jurnal auto, utang vendor, deposit,
 * invoice/DP customer, recovery target, field turunan event/aset) lalu
 * tulis selisihnya ke database. Idempoten — aman dipanggil berulang.
 *
 * FE memanggil ini setelah mutation yang mengubah input derive
 * (cashTransactions, events, rentalOrders, receipts, dst). Mutasi
 * eventActions sudah menjalankannya di dalam transaksi yang sama.
 */
export const sync = mutation({
  args: {},
  handler: async (ctx) => syncDerived(ctx),
});

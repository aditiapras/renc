/**
 * Fixture angka — modul hitung dividen (plan v4 §9 langkah 3).
 * Jalankan: bun run tests/dividend.fixtures.ts
 * Tidak memakai framework test; assert sederhana agar tidak menambah dependency.
 */
import assert from "node:assert/strict";

import {
  computeDividendPreview,
  computeProfitPool,
  DEFAULT_DIVIDEND_POLICY,
  getCashBalance,
  periodForDate,
  periodRange,
  periodsOverlap,
  signedCashFlow,
  splitShares,
  validateDividendPolicy,
  type DividendComputeInput,
  type DividendPolicy,
} from "../convex/lib/dividend";
import { deriveJournalsFromTransactions } from "../convex/lib/derive";

const J = 1_000_000;
const jt = (n: number) => n * J;

const policy: DividendPolicy = {
  ...DEFAULT_DIVIDEND_POLICY,
  enabled: true,
  frequency: "monthly",
  coverageMonths: 3,
  billDueDays: 15,
  minCashReserve: 0,
  monthlyOpexEstimate: 0,
  owners: [
    { name: "Owner 1", pct: 39 },
    { name: "Owner 2", pct: 39 },
    { name: "Owner 3", pct: 22 },
  ],
};

function baseInput(overrides: Partial<DividendComputeInput> = {}): DividendComputeInput {
  return {
    asOf: "2027-01-02",
    policy,
    journalEntries: [],
    cashAccounts: [{ id: "bca", name: "BCA", openingBalance: 0 }],
    cashTransactions: [],
    events: [],
    vendorBills: [],
    customerInvoices: [],
    receipts: [],
    rentalOrders: [],
    ...overrides,
  };
}

let passed = 0;
function scenario(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`✓ ${name}`);
}

// ---------- 1. Pembagian kedua: pool menyusut benar (bug tanda diproteksi) ----------
scenario("1. Pembagian kedua — laba 100jt − dividen 40jt = pool 60jt", () => {
  const journals = [
    {
      status: "Posted",
      lines: [
        { accountId: "acckas", accountCode: "1100", debit: jt(100), credit: 0 },
        { accountId: "accpendapatan", accountCode: "4100", debit: 0, credit: jt(100) },
      ],
    },
    {
      status: "Posted",
      lines: [
        { accountId: "accprive", accountCode: "3200", debit: jt(40), credit: 0 },
        { accountId: "acckas", accountCode: "1100", debit: 0, credit: jt(40) },
      ],
    },
  ];
  const pool = computeProfitPool(journals);
  assert.equal(pool.labaKumulatif, jt(100));
  assert.equal(pool.totalDividen, jt(40));
  assert.equal(pool.pool, jt(60));

  // Setelah dividen kedua 25jt → pool 35jt (bukan membesar).
  journals.push({
    status: "Posted",
    lines: [
      { accountId: "accprive", accountCode: "3200", debit: jt(25), credit: 0 },
      { accountId: "acckas", accountCode: "1100", debit: 0, credit: jt(25) },
    ],
  });
  assert.equal(computeProfitPool(journals).pool, jt(35));

  // Akun kontra 4150 Diskon (debit) mengurangi laba.
  const withDiscount = computeProfitPool([
    {
      status: "Posted",
      lines: [
        { accountId: "accdiskon", accountCode: "4150", debit: jt(5), credit: 0 },
        { accountId: "accpiutang", accountCode: "1200", debit: 0, credit: jt(5) },
      ],
    },
  ]);
  assert.equal(withDiscount.labaKumulatif, -jt(5));

  // Draft tidak dihitung.
  const withDraft = computeProfitPool([
    {
      status: "Draft",
      lines: [
        { accountId: "accpendapatan", accountCode: "4100", debit: 0, credit: jt(99) },
      ],
    },
  ]);
  assert.equal(withDraft.labaKumulatif, 0);
});

// ---------- 2. Reversal setelah periode asal Closed ----------
scenario("2. Reversal setelah periode asal Closed — jurnal lawan + saldo kembali", () => {
  const dividendTx = {
    id: "cash-div-1",
    date: "2026-12-15",
    type: "dividend",
    status: "posted",
    amount: jt(40),
    accountId: "bca",
    description: "Dividen 2026-12 — Owner 1",
    cashFlowCategory: "financing",
  };
  const reversalTx = {
    id: "cash-rev-1",
    date: "2027-01-05",
    type: "dividend_reversal",
    status: "posted",
    amount: jt(40),
    accountId: "bca",
    description: "Reversal dividen 2026-12 — Owner 1",
    cashFlowCategory: "financing",
  };
  const accounts = [{ id: "bca", name: "BCA", openingBalance: jt(100) }];
  const txBefore = [
    {
      type: "receipt",
      status: "posted",
      amount: jt(100),
      accountId: "bca",
      date: "2026-12-01",
    },
  ];
  const before = getCashBalance(accounts, txBefore);
  assert.equal(before, jt(200));

  // Setelah dividen: kas turun 40jt (dividend = keluar).
  assert.equal(signedCashFlow({ ...dividendTx }), -jt(40));
  const afterDividend = getCashBalance(accounts, [...txBefore, dividendTx]);
  assert.equal(afterDividend, jt(160));

  // Arah kas dividend_reversal = MASUK → saldo kembali seperti sebelum pembagian.
  assert.equal(signedCashFlow({ ...reversalTx }), jt(40));
  const afterReversal = getCashBalance(accounts, [...txBefore, dividendTx, reversalTx]);
  assert.equal(afterReversal, before);

  // Jurnal: derive membuat mirror Dr 1100 Kas / Cr 3200 Prive untuk dividend_reversal.
  // Periode asal 2026-12 sudah Closed → jurnal dividen asli beku (tidak dibuat ulang);
  // reversal di 2027-01 (Open) tetap dijurnal.
  const minimalDb = {
    accountingPeriods: [{ period: "2026-12", status: "Closed" as const }],
    assets: [],
    assetUsages: [],
    cashAccounts: accounts.map((account) => ({
      id: account.id,
      code: "1100",
      name: account.name,
      type: "bank" as const,
      openingBalance: account.openingBalance,
    })),
    cashTransactions: [dividendTx, reversalTx],
    customerDeposits: [],
    customerInvoices: [],
    depreciationEntries: [],
    events: [],
    journalEntries: [
      // Jurnal dividen asli yang membeku di periode Closed.
      {
        id: "auto:payment:cash-div-1",
        number: "J2026120001",
        date: dividendTx.date,
        period: "2026-12",
        description: dividendTx.description,
        sourceType: "payment" as const,
        sourceId: dividendTx.id,
        status: "Posted" as const,
        lines: [
          { accountId: "accprive", accountCode: "3200", accountName: "Prive / Dividen", debit: jt(40), credit: 0 },
          { accountId: "acckas", accountCode: "1100", accountName: "Kas & Bank", debit: 0, credit: jt(40) },
        ],
      },
    ],
    ledgerAccounts: [],
    purchaseOrders: [],
    receipts: [],
    rentalOrders: [],
    recoveryTargets: [],
    vendorBills: [],
    vendorDeposits: [],
    billDueDays: 15,
  };
  const journals = deriveJournalsFromTransactions(minimalDb as never);
  const reversalJournal = journals.find((entry) => entry.sourceId === "cash-rev-1");
  assert.ok(reversalJournal, "jurnal reversal harus terbentuk");
  const debit = reversalJournal.lines.find((line) => line.accountId === "acckas");
  const credit = reversalJournal.lines.find((line) => line.accountId === "accprive");
  assert.equal(debit?.debit, jt(40));
  assert.equal(credit?.credit, jt(40));
  assert.ok(!journals.some((entry) => entry.sourceId === "cash-div-1"), "periode Closed beku");

  // Pool dengan jurnal asli (Reversed/Posted) + jurnal reversal = dividen netral.
  const pool = computeProfitPool([
    {
      status: "Posted",
      lines: [
        { accountId: "accpendapatan", accountCode: "4100", debit: 0, credit: jt(100) },
      ],
    },
    // Jurnal tersimpan = manual + auto beku (dividen asli) + auto baru (reversal).
    ...[...minimalDb.journalEntries, ...journals].map((entry) => ({
      status: entry.status,
      lines: entry.lines,
    })),
  ]);
  assert.equal(pool.totalDividen, 0);
  assert.equal(pool.pool, jt(100));
});

// ---------- 3. DP event di luar window, termin jatuh tempo di dalam window ----------
scenario("3. DP event di luar window — COGS tetap terhitung (last month)", () => {
  const input = baseInput({
    events: [
      {
        id: "E-FAR",
        code: "WD-FAR",
        operationalStatus: "Confirmed",
        eventDate: "2027-06-15",
        contractValue: jt(120),
        totalPaid: jt(20),
        paymentTerms: [
          { amount: jt(20), dueDate: "2027-01-05", status: "Paid" },
          { amount: jt(100), dueDate: "2027-02-10", status: "Unpaid" },
        ],
        budgetLines: [{ baselineAmount: jt(60), revisedAmount: jt(60) }],
      },
    ],
    cashAccounts: [{ id: "bca", name: "BCA", openingBalance: jt(10) }],
  });
  const preview = computeDividendPreview(input);
  assert.deepEqual(
    preview.months.map((m) => m.month),
    ["2027-01", "2027-02", "2027-03"]
  );
  assert.equal(preview.months[1].receipts, jt(100));
  assert.equal(preview.months[2].payments, jt(60)); // COGS di bulan terakhir window
  assert.ok(preview.warnings.some((w) => w.code === "event_beyond_horizon"));
});

// ---------- 4. Event lunas penuh di bulan depan — COGS tetap dihitung (union rule) ----------
scenario("4. Event lunas penuh bulan depan — COGS tetap dihitung", () => {
  const input = baseInput({
    events: [
      {
        id: "E-FULL",
        code: "WD-FULL",
        operationalStatus: "Confirmed",
        eventDate: "2027-02-10",
        contractValue: jt(100),
        totalPaid: jt(100),
        paymentTerms: [{ amount: jt(100), dueDate: "2027-02-05", status: "Paid" }],
        budgetLines: [{ baselineAmount: jt(60), revisedAmount: jt(60) }],
      },
    ],
    cashAccounts: [{ id: "bca", name: "BCA", openingBalance: jt(100) }],
  });
  const preview = computeDividendPreview(input);
  assert.equal(preview.months[0].receipts, 0);
  assert.equal(preview.months[1].receipts, 0); // tidak ada sisa termin
  assert.equal(preview.months[1].payments, jt(60)); // tetapi COGS tetap keluar
});

// ---------- 5. Receipt accrued hanya terhitung sekali ----------
scenario("5. Receipt accrued — masuk Payments dan committedCosts, tidak dobel", () => {
  const input = baseInput({
    events: [
      {
        id: "E-ACC",
        code: "WD-ACC",
        operationalStatus: "Confirmed",
        eventDate: "2027-02-20",
        contractValue: jt(150),
        totalPaid: 0,
        paymentTerms: [{ amount: jt(150), dueDate: "2027-02-15", status: "Unpaid" }],
        budgetLines: [{ baselineAmount: jt(100), revisedAmount: jt(100) }],
      },
    ],
    receipts: [
      { id: "rc1", number: "RC1", eventId: "E-ACC", date: "2027-01-20", total: jt(30), status: "accrued" },
    ],
    cashAccounts: [{ id: "bca", name: "BCA", openingBalance: jt(150) }],
  });
  const preview = computeDividendPreview(input);
  // Feb: accrued 30 (due 4 Feb) + expected COGS 70 = 100 (bukan 130).
  assert.equal(preview.months[1].payments, jt(100));
  assert.equal(preview.months[1].receipts, jt(150));
});

// ---------- 6. Reversal arah kas (lihat juga skenario 2) ----------
scenario("6. Arah kas dividend_reversal = masuk di getCashBalance", () => {
  const accounts = [{ id: "bca", name: "BCA", openingBalance: jt(50) }];
  const txs = [
    { type: "dividend", status: "posted", amount: jt(10), accountId: "bca", date: "2027-01-03" },
    { type: "dividend_reversal", status: "posted", amount: jt(10), accountId: "bca", date: "2027-01-04" },
  ];
  assert.equal(getCashBalance(accounts, txs), jt(50));
  // draft reversal tidak dihitung
  assert.equal(
    getCashBalance(accounts, [{ ...txs[1], status: "draft" }]),
    jt(50)
  );
});

// ---------- Tambahan: opex tidak dobel, simulasi running balance, reserve ----------
scenario("7. Opex hanya di rumus balance — tidak dobel di payments", () => {
  const withOpex = baseInput({
    policy: { ...policy, monthlyOpexEstimate: jt(5), minCashReserve: jt(10) },
    cashAccounts: [{ id: "bca", name: "BCA", openingBalance: jt(100) }],
  });
  const preview = computeDividendPreview(withOpex);
  assert.deepEqual(preview.months.map((m) => m.payments), [0, 0, 0]);
  assert.equal(preview.months[0].balanceBeforeDividend, jt(95));
  assert.equal(preview.months[1].balanceBeforeDividend, jt(90));
  assert.equal(preview.months[2].balanceBeforeDividend, jt(85));
  // D_max = 100 − 15 (3×5 opex) − 10 reserve = 75jt
  assert.equal(preview.dMax, jt(75));
});

scenario("8. Simulasi running balance — bulan terdalam yang mengikat", () => {
  const preview = computeDividendPreview(
    baseInput({
      cashAccounts: [{ id: "bca", name: "BCA", openingBalance: jt(41) }],
      journalEntries: [
        {
          status: "Posted",
          lines: [
            { accountId: "accpendapatan", accountCode: "4100", debit: 0, credit: jt(100) },
          ],
        },
      ],
      vendorBills: [
        {
          id: "vb1",
          date: "2027-01-20",
          dueDate: "2027-02-04",
          amount: jt(20),
          paidAmount: 0,
          status: "unpaid",
        },
      ],
      events: [
        {
          id: "E-1",
          code: "WD-1",
          operationalStatus: "Confirmed",
          eventDate: "2027-03-10",
          contractValue: jt(100),
          totalPaid: 0,
          paymentTerms: [{ amount: jt(70), dueDate: "2027-03-25", status: "Unpaid" }],
          budgetLines: [{ baselineAmount: jt(65), revisedAmount: jt(65) }],
        },
      ],
    })
  );
  assert.equal(preview.months[0].payments, 0);
  assert.equal(preview.months[1].payments, jt(20));
  assert.equal(preview.months[1].receipts, 0);
  assert.equal(preview.months[2].receipts, jt(70));
  assert.equal(preview.months[2].payments, jt(65)); // budget 65 belum ada committed cost
  // kas 41; Feb −20 → 21; Mar +5 → 46. D_max = 21jt.
  assert.equal(preview.dMax, jt(21));
  assert.equal(preview.suggested, jt(21));
  assert.deepEqual(
    preview.shares.map((share) => share.amount),
    [8190000, 8190000, 4620000]
  );
  assert.equal(preview.months[0].balance, 20000000);
});

scenario("9. Split share — sisa pembulatan ke owner terakhir + validasi policy", () => {
  const shares = splitShares(100, [
    { name: "A", pct: 33.33 },
    { name: "B", pct: 33.33 },
    { name: "C", pct: 33.34 },
  ]);
  assert.equal(shares[0].amount, 33.33);
  assert.equal(shares[1].amount, 33.33);
  assert.equal(shares[2].amount, 33.34);
  const sum = shares.reduce((total, share) => total + share.amount, 0);
  assert.equal(sum, 100);

  assert.equal(
    validateDividendPolicy({ ...policy, owners: [{ name: "A", pct: 39 }, { name: "B", pct: 39 }, { name: "C", pct: 21 }] }).length > 0,
    true
  );
  assert.equal(validateDividendPolicy({ ...policy, monthlyOpexEstimate: jt(2) }).length, 0);
  // Opex > 0 wajib hanya saat mode manual (auto tidak mewajibkan estimasi).
  assert.equal(
    validateDividendPolicy({ ...policy, enabled: true, opexMode: "manual", monthlyOpexEstimate: 0 }).length > 0,
    true
  );
  assert.equal(
    validateDividendPolicy({ ...policy, enabled: true, monthlyOpexEstimate: jt(2), billDueDays: 15, owners: [{ name: "A", pct: 50 }, { name: "B", pct: 50 }] }).length,
    0
  );
});

scenario("10. Periode bulanan/kuartalan/tahunan + overlap", () => {
  assert.deepEqual(periodRange("2027-02", "monthly"), {
    periodStart: "2027-02-01",
    periodEnd: "2027-02-28",
  });
  assert.deepEqual(periodRange("2027-Q1", "quarterly"), {
    periodStart: "2027-01-01",
    periodEnd: "2027-03-31",
  });
  assert.deepEqual(periodRange("2027-Q4", "quarterly"), {
    periodStart: "2027-10-01",
    periodEnd: "2027-12-31",
  });
  assert.deepEqual(periodRange("2027", "yearly"), {
    periodStart: "2027-01-01",
    periodEnd: "2027-12-31",
  });
  assert.equal(periodRange("2027-13", "monthly"), null);
  assert.equal(periodRange("2027-Q5", "quarterly"), null);
  assert.equal(periodForDate("2027-05-17", "monthly"), "2027-05");
  assert.equal(periodForDate("2027-05-17", "quarterly"), "2027-Q2");
  assert.equal(periodForDate("2027-05-17", "yearly"), "2027");
  assert.equal(
    periodsOverlap(
      { periodStart: "2027-01-01", periodEnd: "2027-01-31" },
      { periodStart: "2027-01-01", periodEnd: "2027-03-31" }
    ),
    true
  );
  assert.equal(
    periodsOverlap(
      { periodStart: "2027-01-01", periodEnd: "2027-01-31" },
      { periodStart: "2027-02-01", periodEnd: "2027-02-28" }
    ),
    false
  );
});

scenario("11. Completed — invoice dipakai, termin diabaikan; overdue tidak dihitung", () => {
  const input = baseInput({
    cashAccounts: [{ id: "bca", name: "BCA", openingBalance: jt(20) }],
    events: [
      {
        id: "E-C",
        code: "WD-C",
        operationalStatus: "Completed",
        eventDate: "2027-01-10",
        contractValue: jt(50),
        totalPaid: jt(20),
        paymentTerms: [{ amount: jt(30), dueDate: "2027-02-10", status: "Unpaid" }],
        budgetLines: [{ baselineAmount: jt(30), revisedAmount: jt(30) }],
      },
    ],
    customerInvoices: [
      {
        id: "inv1",
        number: "INV-1",
        eventId: "E-C",
        date: "2027-01-11",
        dueDate: "2027-02-15",
        amount: jt(50),
        paidAmount: jt(20),
        status: "partial",
      },
      {
        id: "inv-overdue",
        number: "INV-2",
        eventId: "E-C",
        date: "2027-01-01",
        dueDate: "2027-01-01",
        amount: jt(10),
        paidAmount: 0,
        status: "unpaid",
      },
    ],
  });
  const preview = computeDividendPreview(input);
  assert.equal(preview.months[1].receipts, jt(30)); // hanya invoice yang belum overdue
  assert.equal(preview.months.reduce((total, m) => total + m.payments, 0), 0); // Completed tidak dihitung COGS
});

scenario("12. DP > 3 bulan memberi warning kuning; pool ≤ 0 → saran 0", () => {
  const preview = computeDividendPreview(
    baseInput({
      cashAccounts: [{ id: "bca", name: "BCA", openingBalance: jt(100) }],
      events: [
        {
          id: "E-JUN",
          code: "WD-JUN",
          operationalStatus: "Confirmed",
          eventDate: "2027-07-01",
          contractValue: jt(80),
          totalPaid: jt(25),
          paymentTerms: [{ amount: jt(25), dueDate: "2027-01-05", status: "Paid" }],
          budgetLines: [],
        },
      ],
    })
  );
  // Pool 0 (tidak ada laba) → saran 0 walau kas ada.
  assert.equal(preview.suggested, 0);
  assert.ok(preview.warnings.some((w) => w.code === "no_pool"));
  assert.ok(preview.warnings.some((w) => w.code === "event_beyond_horizon"));
});

scenario("13. Transaksi kas posted bertanggal setelah asOf ikut dijadwalkan", () => {
  const preview = computeDividendPreview(
    baseInput({
      cashAccounts: [{ id: "bca", name: "BCA", openingBalance: jt(100) }],
      cashTransactions: [
        // Sudah masuk kas per asOf (2 Jan).
        { type: "receipt", status: "posted", amount: jt(20), accountId: "bca", date: "2027-01-01" },
        // Bertanggal setelah asOf: belum di kas, tapi sudah tercatat → Feb.
        { type: "payment", status: "posted", amount: jt(30), accountId: "bca", date: "2027-02-05" },
        { type: "dividend_reversal", status: "posted", amount: jt(10), accountId: "bca", date: "2027-02-10" },
      ],
    })
  );
  assert.equal(preview.kasTotal, jt(120));
  assert.equal(preview.months[0].payments, 0);
  assert.equal(preview.months[1].payments, jt(30));
  assert.equal(preview.months[1].receipts, jt(10));
  // kas 120; Feb net −20 → 100; D_max = 100jt.
  assert.equal(preview.dMax, jt(100));
});

// ---------- 14. Opex auto: rata-rata payment non-event operating ----------
scenario("14. Opex auto — payment non-event operating dirata-rata, event/investing/financing tidak ikut", () => {
  const preview = computeDividendPreview(
    baseInput({
      policy: { ...policy, monthlyOpexEstimate: jt(5) },
      cashAccounts: [{ id: "bca", name: "BCA", openingBalance: jt(100) }],
      cashTransactions: [
        // Okt: hanya receipt → bulan observasi dengan opex 0.
        { type: "receipt", status: "posted", amount: jt(10), accountId: "bca", date: "2026-10-05" },
        // Nov: opex operating 6jt + investing 2jt (asset purchase, TIDAK ikut) + event 1jt (TIDAK ikut).
        { type: "payment", status: "posted", amount: jt(6), accountId: "bca", date: "2026-11-10", cashFlowCategory: "operating" },
        { type: "payment", status: "posted", amount: jt(2), accountId: "bca", date: "2026-11-15", cashFlowCategory: "investing" },
        { type: "payment", status: "posted", amount: jt(1), accountId: "bca", date: "2026-11-20", eventId: "E-1", cashFlowCategory: "operating" },
        // Des: opex operating 3jt + financing 4jt (TIDAK ikut).
        { type: "payment", status: "posted", amount: jt(3), accountId: "bca", date: "2026-12-05", cashFlowCategory: "operating" },
        { type: "payment", status: "posted", amount: jt(4), accountId: "bca", date: "2026-12-08", cashFlowCategory: "financing" },
        // Draft tidak dihitung.
        { type: "payment", status: "draft", amount: jt(9), accountId: "bca", date: "2026-12-09", cashFlowCategory: "operating" },
      ],
    })
  );
  // Window = 3 bulan observasi terakhir (Okt/Nov/Des): (0 + 6 + 3) / 3 = 3jt.
  assert.equal(preview.opexInfo.mode, "auto");
  assert.equal(preview.opexInfo.source, "auto");
  assert.equal(preview.opexInfo.monthsUsed, 3);
  assert.equal(preview.opexInfo.autoMonthly, jt(3));
  assert.equal(preview.opexInfo.monthly, jt(3));
  for (const month of preview.months) {
    assert.equal(month.opex, jt(3));
  }
  // kas = 100 + 10 − 6 − 2 − 1 − 3 − 4 = 94jt.
  assert.equal(preview.kasTotal, jt(94));
});

// ---------- 15. Opex auto tanpa data non-event → fallback manual ----------
scenario("15. Opex auto tanpa data non-event — fallback ke estimasi manual", () => {
  const preview = computeDividendPreview(
    baseInput({
      policy: { ...policy, monthlyOpexEstimate: jt(5) },
      cashAccounts: [{ id: "bca", name: "BCA", openingBalance: jt(100) }],
      cashTransactions: [
        // Hanya receipt + payment ber-eventId → nonEventTotal = 0.
        { type: "receipt", status: "posted", amount: jt(10), accountId: "bca", date: "2026-11-05" },
        { type: "payment", status: "posted", amount: jt(7), accountId: "bca", date: "2026-11-10", eventId: "E-1", cashFlowCategory: "operating" },
      ],
    })
  );
  assert.equal(preview.opexInfo.mode, "auto");
  assert.equal(preview.opexInfo.source, "manual");
  assert.equal(preview.opexInfo.monthly, jt(5));
  assert.equal(preview.opexInfo.autoMonthly, 0);
  assert.equal(preview.months[0].opex, jt(5));
});

// ---------- 16. Mode manual selalu pakai estimasi ----------
scenario("16. Mode manual — estimasi dipakai walau data auto ada", () => {
  const preview = computeDividendPreview(
    baseInput({
      policy: { ...policy, opexMode: "manual", monthlyOpexEstimate: jt(5) },
      cashAccounts: [{ id: "bca", name: "BCA", openingBalance: jt(100) }],
      cashTransactions: [
        { type: "payment", status: "posted", amount: jt(6), accountId: "bca", date: "2026-12-05", cashFlowCategory: "operating" },
      ],
    })
  );
  assert.equal(preview.opexInfo.mode, "manual");
  assert.equal(preview.opexInfo.source, "manual");
  assert.equal(preview.opexInfo.monthly, jt(5));
  // autoMonthly tetap dihitung untuk transparansi.
  assert.equal(preview.opexInfo.autoMonthly, jt(6));
  assert.equal(preview.months[0].opex, jt(5));
});

// ---------- 17. Validasi: opex wajib hanya di mode manual ----------
scenario("17. Validasi policy — opex > 0 wajib hanya saat mode manual + enabled", () => {
  const base = { ...policy, enabled: true };
  // Auto + opex 0 → valid.
  assert.deepEqual(
    validateDividendPolicy({ ...base, opexMode: "auto", monthlyOpexEstimate: 0 }),
    []
  );
  // Manual + opex 0 → error.
  assert.ok(
    validateDividendPolicy({ ...base, opexMode: "manual", monthlyOpexEstimate: 0 }).length > 0
  );
  // Manual + opex > 0 → valid.
  assert.deepEqual(
    validateDividendPolicy({ ...base, opexMode: "manual", monthlyOpexEstimate: jt(1) }),
    []
  );
});

console.log(`\n${passed} skenario lulus.`);

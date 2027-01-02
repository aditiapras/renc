/**
 * Modul hitung dividen — MURNI (tanpa ctx / IO), parity dengan plan dividen v4.
 * Dipakai server (convex/dividends.ts) dan diuji lewat fixture angka.
 * Mirror: lib/dividend.ts (harus identik; ubah keduanya bersamaan).
 */

export type DividendFrequency = "monthly" | "quarterly" | "yearly";

export type DividendOwner = { name: string; pct: number };

/** Sumber estimasi opex rutin: auto dari transaksi non-event, atau manual. */
export type OpexMode = "auto" | "manual";

export type DividendPolicy = {
  enabled: boolean;
  frequency: DividendFrequency;
  coverageMonths: number;
  billDueDays: number;
  minCashReserve: number;
  monthlyOpexEstimate: number;
  opexMode: OpexMode;
  owners: DividendOwner[];
};

export const DEFAULT_DIVIDEND_POLICY: DividendPolicy = {
  enabled: false,
  frequency: "quarterly",
  coverageMonths: 3,
  billDueDays: 15,
  minCashReserve: 0,
  monthlyOpexEstimate: 0,
  opexMode: "auto",
  owners: [
    { name: "Owner 1", pct: 39 },
    { name: "Owner 2", pct: 39 },
    { name: "Owner 3", pct: 22 },
  ],
};

export const DEFAULT_BILL_DUE_DAYS = 15;

export type PeriodRange = { periodStart: string; periodEnd: string };

const MONTH_RE = /^(\d{4})-(0[1-9]|1[0-2])$/;
const QUARTER_RE = /^(\d{4})-Q([1-4])$/;
const YEAR_RE = /^(\d{4})$/;

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

function floor2(n: number) {
  return Math.floor(n * 100 + 1e-9) / 100;
}

function lastDayOfMonth(period: string): string {
  const [year, month] = period.split("-").map(Number);
  if (!year || !month) return `${period}-28`;
  const day = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${period}-${String(day).padStart(2, "0")}`;
}

function padMonth(month: number) {
  return String(month).padStart(2, "0");
}

export function isValidPeriod(period: string, frequency: DividendFrequency): boolean {
  if (!period) return false;
  if (frequency === "monthly") return MONTH_RE.test(period);
  if (frequency === "quarterly") return QUARTER_RE.test(period);
  return YEAR_RE.test(period);
}

/** Rentang tanggal periode; null bila format tidak valid untuk frekuensi ini. */
export function periodRange(
  period: string,
  frequency: DividendFrequency
): PeriodRange | null {
  if (frequency === "monthly") {
    const m = MONTH_RE.exec(period);
    if (!m) return null;
    return { periodStart: `${period}-01`, periodEnd: lastDayOfMonth(period) };
  }
  if (frequency === "quarterly") {
    const m = QUARTER_RE.exec(period);
    if (!m) return null;
    const year = m[1];
    const quarter = Number(m[2]);
    const startMonth = (quarter - 1) * 3 + 1;
    const endMonth = quarter * 3;
    return {
      periodStart: `${year}-${padMonth(startMonth)}-01`,
      periodEnd: lastDayOfMonth(`${year}-${padMonth(endMonth)}`),
    };
  }
  const m = YEAR_RE.exec(period);
  if (!m) return null;
  return { periodStart: `${m[1]}-01-01`, periodEnd: `${m[1]}-12-31` };
}

/** Periode (label keputusan) untuk sebuah tanggal YYYY-MM-DD. */
export function periodForDate(date: string, frequency: DividendFrequency): string {
  const year = date.slice(0, 4);
  const month = Number(date.slice(5, 7));
  if (frequency === "monthly") return date.slice(0, 7);
  if (frequency === "quarterly") return `${year}-Q${Math.floor((month - 1) / 3) + 1}`;
  return year;
}

export function periodsOverlap(a: PeriodRange, b: PeriodRange): boolean {
  return a.periodStart <= b.periodEnd && b.periodStart <= a.periodEnd;
}

/** Validasi kebijakan; array pesan kosong = valid. */
export function validateDividendPolicy(policy: DividendPolicy): string[] {
  const errors: string[] = [];
  if (!policy.owners || policy.owners.length === 0) {
    errors.push("Daftar owner wajib diisi");
  } else {
    let total = 0;
    for (const owner of policy.owners) {
      if (!owner.name || !owner.name.trim()) errors.push("Nama owner wajib diisi");
      if (!(owner.pct > 0)) errors.push("Persentase owner harus lebih dari 0");
      total += owner.pct;
    }
    if (Math.abs(total - 100) > 0.001) {
      errors.push("Total persentase owner harus 100%");
    }
  }
  if (!Number.isInteger(policy.coverageMonths) || policy.coverageMonths < 1) {
    errors.push("Coverage months minimal 1");
  }
  if (!Number.isFinite(policy.billDueDays) || policy.billDueDays < 0) {
    errors.push("billDueDays tidak boleh negatif");
  }
  if (!Number.isFinite(policy.minCashReserve) || policy.minCashReserve < 0) {
    errors.push("minCashReserve tidak boleh negatif");
  }
  if (
    policy.enabled &&
    (policy.opexMode ?? "auto") === "manual" &&
    (!Number.isFinite(policy.monthlyOpexEstimate) || policy.monthlyOpexEstimate <= 0)
  ) {
    errors.push("monthlyOpexEstimate wajib diisi (> 0) saat mode opex manual dan kebijakan diaktifkan");
  }
  if (!Number.isFinite(policy.monthlyOpexEstimate) || policy.monthlyOpexEstimate < 0) {
    errors.push("monthlyOpexEstimate tidak boleh negatif");
  }
  return errors;
}

// ---------- Pool laba kumulatif ----------

export type JournalLineLike = {
  accountId?: string;
  accountCode?: string;
  debit: number;
  credit: number;
};

export type JournalEntryLike = {
  status: string;
  lines: JournalLineLike[];
};

const PRIVE_ACCOUNT_ID = "accprive";
const PRIVE_ACCOUNT_CODE = "3200";

function isProfitLossAccount(line: JournalLineLike): boolean {
  const code = Number(line.accountCode ?? "");
  return Number.isFinite(code) && code >= 4000 && code <= 6999;
}

function isPriveAccount(line: JournalLineLike): boolean {
  return line.accountCode === PRIVE_ACCOUNT_CODE || line.accountId === PRIVE_ACCOUNT_ID;
}

export type ProfitPool = {
  labaKumulatif: number;
  totalDividen: number;
  pool: number;
};

/**
 * Pool = LabaKumulatif − TotalDividen.
 * - LabaKumulatif = Σ(kredit − debit) semua akun P&L (4xxx–6xxx)
 * - TotalDividen  = Σ(debit − kredit) akun 3200 Prive/Dividen (debit-normal)
 * Status Posted DAN Reversed dihitung — pasangan reversal saling meniadakan.
 */
export function computeProfitPool(journalEntries: JournalEntryLike[]): ProfitPool {
  let labaKumulatif = 0;
  let totalDividen = 0;
  for (const entry of journalEntries) {
    if (entry.status !== "Posted" && entry.status !== "Reversed") continue;
    for (const line of entry.lines ?? []) {
      if (isPriveAccount(line)) {
        totalDividen += line.debit - line.credit;
        continue;
      }
      if (isProfitLossAccount(line)) {
        labaKumulatif += line.credit - line.debit;
      }
    }
  }
  labaKumulatif = round2(labaKumulatif);
  totalDividen = round2(totalDividen);
  return {
    labaKumulatif,
    totalDividen,
    pool: round2(labaKumulatif - totalDividen),
  };
}

// ---------- Saldo kas ----------

export type CashAccountLike = {
  id: string;
  name?: string;
  openingBalance: number;
};

export type CashTxLike = {
  type: string;
  status: string;
  amount: number;
  accountId: string;
  toAccountId?: string;
  date: string;
  eventId?: string;
  cashFlowCategory?: string;
};

const INFLOW_TYPES = new Set(["receipt", "capital", "dividend_reversal"]);

/** Arah kas per transaksi: +1 masuk, −1 keluar, 0 transfer/bukan posted. */
export function signedCashFlow(tx: CashTxLike): number {
  if (tx.status !== "posted") return 0;
  if (tx.type === "transfer") return 0;
  return INFLOW_TYPES.has(tx.type) ? tx.amount : -tx.amount;
}

function effectiveAccountId(accounts: CashAccountLike[], accountId: string | undefined) {
  if (accountId && accounts.some((account) => account.id === accountId)) return accountId;
  return accounts[0]?.id ?? "";
}

/** Saldo per rekening per tanggal asOf (inklusif), termasuk openingBalance. */
export function getCashBalanceByAccount(
  accounts: CashAccountLike[],
  transactions: CashTxLike[],
  asOf?: string
): Array<{ accountId: string; name: string; balance: number }> {
  return accounts.map((account) => {
    const delta = transactions
      .filter(
        (tx) =>
          tx.status === "posted" &&
          (!asOf || tx.date <= asOf)
      )
      .reduce((total, tx) => {
        if (tx.type === "transfer") {
          if (effectiveAccountId(accounts, tx.accountId) === account.id) return total - tx.amount;
          if (tx.toAccountId === account.id) return total + tx.amount;
          return total;
        }
        if (effectiveAccountId(accounts, tx.accountId) !== account.id) return total;
        return total + signedCashFlow(tx);
      }, 0);
    return {
      accountId: account.id,
      name: account.name ?? account.id,
      balance: round2(account.openingBalance + delta),
    };
  });
}

export function getCashBalance(
  accounts: CashAccountLike[],
  transactions: CashTxLike[],
  asOf?: string
): number {
  return round2(
    getCashBalanceByAccount(accounts, transactions, asOf).reduce(
      (total, row) => total + row.balance,
      0
    )
  );
}

// ---------- Forecast ----------

export type PaymentTermLike = {
  amount: number;
  dueDate: string;
  status: string;
};

export type BudgetLineLike = {
  baselineAmount: number;
  revisedAmount: number;
};

export type EventLike = {
  id: string;
  code: string;
  operationalStatus: string;
  eventDate: string;
  contractValue: number;
  totalPaid?: number;
  paymentTerms?: PaymentTermLike[];
  budgetLines?: BudgetLineLike[];
  consumables?: Array<{ amount: number }>;
  directCosts?: Array<{ amount: number }>;
};

export type VendorBillLike = {
  id: string;
  number?: string;
  eventId?: string;
  date: string;
  dueDate: string;
  amount: number;
  paidAmount: number;
  status: string;
};

export type CustomerInvoiceLike = {
  id: string;
  number?: string;
  eventId: string;
  date: string;
  dueDate: string;
  amount: number;
  paidAmount: number;
  status: string;
};

export type ReceiptLike = {
  id: string;
  number?: string;
  eventId?: string;
  date: string;
  total: number;
  status: string;
};

export type RentalOrderLike = {
  id: string;
  eventId: string;
  total: number;
};

export type DividendWarning =
  | { code: "no_pool" }
  | { code: "no_capacity" }
  | {
      code: "event_beyond_horizon";
      eventCode: string;
      eventDate: string;
      contractValue: number;
    };

export type ForecastMonth = {
  month: string; // YYYY-MM
  receipts: number;
  payments: number;
  opex: number;
  net: number;
  /** Saldo akhir bulan proyeksi sebelum dividen. */
  balanceBeforeDividend: number;
  /** Saldo akhir bulan proyeksi setelah dividen saran. */
  balance: number;
};

export type DividendShare = { ownerName: string; pct: number; amount: number };

/** Hasil estimasi opex rutin untuk forecast & transparansi UI. */
export type OpexInfo = {
  /** Mode dari policy. */
  mode: OpexMode;
  /** Sumber yang benar-benar dipakai forecast. */
  source: "auto" | "manual";
  /** Opex per bulan yang dipakai forecast. */
  monthly: number;
  /** Hasil hitung otomatis (rata-rata window); 0 bila belum ada data. */
  autoMonthly: number;
  /** Jumlah bulan histori dalam window. */
  monthsUsed: number;
};

export type DividendPreviewData = {
  asOf: string;
  period: string;
  periodStart: string;
  periodEnd: string;
  pool: ProfitPool;
  kasTotal: number;
  cashByAccount: Array<{ accountId: string; name: string; balance: number }>;
  months: ForecastMonth[];
  dMax: number;
  suggested: number;
  shares: DividendShare[];
  warnings: DividendWarning[];
  opexInfo: OpexInfo;
};

export type DividendComputeInput = {
  asOf: string;
  /** Periode keputusan (opsional; default periode berjalan sesuai frekuensi). */
  period?: string;
  policy: DividendPolicy;
  journalEntries: JournalEntryLike[];
  cashAccounts: CashAccountLike[];
  cashTransactions: CashTxLike[];
  events: EventLike[];
  vendorBills: VendorBillLike[];
  customerInvoices: CustomerInvoiceLike[];
  receipts: ReceiptLike[];
  rentalOrders: RentalOrderLike[];
};

export const ACTIVE_EVENT_STATUSES = new Set(["Confirmed", "Preparation", "In Progress"]);
const COMPLETED = "Completed";

function addDays(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function shiftMonth(period: string, months: number): string {
  const [year, month] = period.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1 + months, 1));
  return `${date.getUTCFullYear()}-${padMonth(date.getUTCMonth() + 1)}`;
}

export function forecastMonths(asOf: string, coverageMonths: number): string[] {
  const first = asOf.slice(0, 7);
  const months: string[] = [];
  for (let i = 0; i < coverageMonths; i++) months.push(shiftMonth(first, i));
  return months;
}

/** Index bulan untuk tanggal; < 0 sebelum window, ≥ n setelah window. */
function monthDiff(firstMonth: string, date: string): number {
  const [y1, m1] = firstMonth.split("-").map(Number);
  const [y2, m2] = date.slice(0, 7).split("-").map(Number);
  return (y2 - y1) * 12 + (m2 - m1);
}

export function splitShares(total: number, owners: DividendOwner[]): DividendShare[] {
  if (owners.length === 0) return [];
  const shares: DividendShare[] = [];
  let allocated = 0;
  owners.forEach((owner, index) => {
    const isLast = index === owners.length - 1;
    const amount = isLast ? round2(total - allocated) : round2((total * owner.pct) / 100);
    if (!isLast) allocated = round2(allocated + amount);
    shares.push({ ownerName: owner.name, pct: owner.pct, amount });
  });
  return shares;
}

function remainingTermAmount(
  term: PaymentTermLike,
  unappliedPaid: number
): number {
  if (term.status === "Paid") return 0;
  if (term.status === "Partial") return Math.max(0, round2(term.amount - unappliedPaid));
  return Math.max(0, round2(term.amount));
}

function budgetAmount(line: BudgetLineLike): number {
  const revised = line.revisedAmount || 0;
  return revised > 0 ? revised : line.baselineAmount || 0;
}

/**
 * Opex rutin auto: rata-rata payment posted TANPA eventId dan
 * cashFlowCategory "operating" per bulan, diambil dari sampai
 * `coverageMonths` bulan observasi terakhir (bulan dengan ≥1 transaksi
 * posted, tidak lewat bulan asOf). Asset purchase (investing) sengaja
 * tidak masuk — capex sporadis sudah ditangani kas & dana darurat.
 * Mode auto jatuh ke estimasi manual bila belum ada satupun payment
 * non-event operating dalam window (belum ada data ≠ opex nol).
 */
export function computeOpexInfo(
  cashTransactions: CashTxLike[],
  asOf: string,
  coverageMonths: number,
  policy: DividendPolicy
): OpexInfo {
  const mode: OpexMode = policy.opexMode ?? "auto";
  const manual = policy.monthlyOpexEstimate || 0;
  const asOfMonth = asOf.slice(0, 7);
  const observedMonths = new Set<string>();
  const nonEventByMonth = new Map<string, number>();
  let nonEventTotal = 0;
  for (const tx of cashTransactions) {
    if (tx.status !== "posted") continue;
    const month = tx.date.slice(0, 7);
    if (month > asOfMonth) continue;
    observedMonths.add(month);
    if (
      tx.type !== "payment" ||
      tx.eventId ||
      tx.cashFlowCategory !== "operating"
    ) {
      continue;
    }
    const amount = round2(tx.amount || 0);
    nonEventByMonth.set(month, round2((nonEventByMonth.get(month) ?? 0) + amount));
    nonEventTotal = round2(nonEventTotal + amount);
  }
  const months = [...observedMonths].sort().reverse().slice(0, Math.max(1, coverageMonths));
  const autoMonthly =
    months.length === 0
      ? 0
      : round2(months.reduce((total, month) => total + (nonEventByMonth.get(month) ?? 0), 0) / months.length);
  const useAuto = mode === "auto" && nonEventTotal > 0;
  return {
    mode,
    source: useAuto ? "auto" : "manual",
    monthly: useAuto ? autoMonthly : manual,
    autoMonthly,
    monthsUsed: months.length,
  };
}

/**
 * Hitung preview dividen lengkap:
 * pool laba kumulatif, kas, forecast per bulan, D_max, saran, shares, warning.
 */
export function computeDividendPreview(input: DividendComputeInput): DividendPreviewData {
  const policy = input.policy;
  const asOf = input.asOf;
  const coverage = Math.max(1, Math.floor(policy.coverageMonths || 1));
  const months = forecastMonths(asOf, coverage);
  const firstMonth = months[0];
  const lastMonth = months[months.length - 1];
  const windowEnd = lastDayOfMonth(lastMonth);
  const bucket = (date: string): number | null => {
    const diff = monthDiff(firstMonth, date);
    if (diff < 0) return 0; // lewat jatuh tempo → bulan pertama
    if (diff >= coverage) return null; // di luar horizon
    return diff;
  };

  const receiptsByMonth = new Array<number>(coverage).fill(0);
  const paymentsByMonth = new Array<number>(coverage).fill(0);
  const suppliedEventIds = new Set<string>();
  const addReceipt = (index: number | null, amount: number, eventId?: string) => {
    if (index === null || amount <= 0.005) return;
    receiptsByMonth[index] = round2(receiptsByMonth[index] + amount);
    if (eventId) suppliedEventIds.add(eventId);
  };
  const addPayment = (index: number | null, amount: number) => {
    if (index === null || amount <= 0.005) return;
    paymentsByMonth[index] = round2(paymentsByMonth[index] + amount);
  };

  const eventsById = new Map(input.events.map((event) => [event.id, event]));

  // --- Receipts ---
  // Completed: sisa invoice; piutang overdue tidak dihitung.
  for (const invoice of input.customerInvoices) {
    const event = eventsById.get(invoice.eventId);
    if (!event || event.operationalStatus !== COMPLETED) continue;
    const outstanding = round2(invoice.amount - invoice.paidAmount);
    if (outstanding <= 0.005) continue;
    if (invoice.dueDate < asOf) continue; // overdue tidak dihitung
    if (invoice.dueDate > windowEnd) continue; // di luar horizon
    addReceipt(bucket(invoice.dueDate), outstanding, event.id);
  }

  // Non-terminal (kecuali Inquiry & Cancelled): sisa paymentTerms per dueDate.
  for (const event of input.events) {
    if (!ACTIVE_EVENT_STATUSES.has(event.operationalStatus)) continue;
    const terms = event.paymentTerms ?? [];
    const paidTermsTotal = terms
      .filter((term) => term.status === "Paid")
      .reduce((total, term) => total + term.amount, 0);
    let unappliedPaid = Math.max(0, round2((event.totalPaid ?? 0) - paidTermsTotal));
    for (const term of terms) {
      const remaining = remainingTermAmount(term, unappliedPaid);
      if (term.status === "Partial") {
        const applied = Math.max(0, round2(term.amount - remaining));
        unappliedPaid = Math.max(0, round2(unappliedPaid - applied));
      }
      if (remaining <= 0.005) continue;
      if (term.dueDate > windowEnd) continue; // di luar horizon
      addReceipt(bucket(term.dueDate), remaining, event.id);
    }
  }

  // --- Payments ---
  // Vendor bills unpaid/partial (dueDate hasil derive memakai billDueDays; manual dihormati).
  for (const bill of input.vendorBills) {
    if (bill.status === "paid") continue;
    const outstanding = round2(bill.amount - bill.paidAmount);
    if (outstanding <= 0.005) continue;
    if (bill.dueDate > windowEnd) continue;
    addPayment(bucket(bill.dueDate), outstanding);
  }

  // Receipt accrued (belum jadi bill): bayar di date + billDueDays.
  for (const receipt of input.receipts) {
    if (receipt.status !== "accrued" || receipt.total <= 0.005) continue;
    const due = addDays(receipt.date, policy.billDueDays ?? DEFAULT_BILL_DUE_DAYS);
    if (due > windowEnd) continue;
    addPayment(bucket(due), receipt.total);
  }

  // Transaksi kas posted bertanggal setelah asOf: belum masuk kasTotal, tetapi
  // sudah tercatat — jadwalkan di bulan tanggalnya agar tidak terlewat dari gate
  // (dan agar tidak dobel dengan tagihan yang sudah ditandai lunas oleh transaksi ini).
  for (const tx of input.cashTransactions) {
    if (tx.status !== "posted" || tx.type === "transfer") continue;
    if (tx.date <= asOf || tx.date > windowEnd) continue;
    const index = bucket(tx.date);
    if (index === null) continue;
    const signed = signedCashFlow(tx);
    if (signed >= 0) addReceipt(index, signed);
    else addPayment(index, -signed);
  }

  // Expected COGS: semua event non-terminal yang memenuhi union rule.
  for (const event of input.events) {
    if (!ACTIVE_EVENT_STATUSES.has(event.operationalStatus)) continue;
    const eventMonthIdx = monthDiff(firstMonth, event.eventDate);
    const inWindow = eventMonthIdx >= 0 && eventMonthIdx < coverage;
    const alreadyPast = event.eventDate < asOf;
    const suppliesReceipts = suppliedEventIds.has(event.id);
    if (!inWindow && !alreadyPast && !suppliesReceipts) continue;

    const budgetTotal = (event.budgetLines ?? []).reduce(
      (total, line) => total + budgetAmount(line),
      0
    );
    const committedConsumables = (event.consumables ?? []).reduce(
      (total, item) => total + (item.amount || 0),
      0
    );
    const committedDirect = (event.directCosts ?? []).reduce(
      (total, cost) => total + (cost.amount || 0),
      0
    );
    const committedRentals = input.rentalOrders
      .filter((order) => order.eventId === event.id)
      .reduce((total, order) => total + (order.total || 0), 0);
    const committedReceipts = input.receipts
      .filter(
        (receipt) =>
          receipt.eventId === event.id &&
          (receipt.status === "billed" || receipt.status === "accrued")
      )
      .reduce((total, receipt) => total + (receipt.total || 0), 0);
    const committedCosts = round2(
      committedConsumables +
        committedDirect +
        committedRentals +
        committedReceipts
    );
    const expectedCogs = Math.max(0, round2(budgetTotal - committedCosts));
    if (expectedCogs <= 0.005) continue;

    let placement: number;
    if (eventMonthIdx < 0) placement = 0; // sudah lewat → bulan pertama
    else if (eventMonthIdx >= coverage) placement = coverage - 1; // di luar window → bulan terakhir
    else placement = eventMonthIdx;
    addPayment(placement, expectedCogs);
  }

  // --- Pool & kas ---
  const pool = computeProfitPool(input.journalEntries);
  const cashByAccount = getCashBalanceByAccount(
    input.cashAccounts,
    input.cashTransactions,
    asOf
  );
  const kasTotal = round2(cashByAccount.reduce((total, row) => total + row.balance, 0));

  const opexInfo = computeOpexInfo(
    input.cashTransactions,
    asOf,
    coverage,
    policy
  );
  const opex = opexInfo.monthly;
  const reserve = policy.minCashReserve || 0;

  // D_max = D terbesar yang membuat saldo tiap bulan ≥ minCashReserve.
  const cumNet: number[] = [];
  let running = 0;
  let bound = Number.POSITIVE_INFINITY;
  for (let i = 0; i < coverage; i++) {
    running = round2(running + receiptsByMonth[i] - paymentsByMonth[i]);
    cumNet.push(running);
    const monthBound = kasTotal + running - (i + 1) * opex - reserve;
    if (monthBound < bound) bound = monthBound;
  }
  const dMax = Math.max(0, floor2(bound));
  const rawSuggested = Math.min(Math.max(0, pool.pool), dMax);
  const suggested = Math.max(0, floor2(rawSuggested));

  const monthsOut: ForecastMonth[] = months.map((month, i) => {
    const receipts = round2(receiptsByMonth[i]);
    const payments = round2(paymentsByMonth[i]);
    const net = round2(receipts - payments - opex);
    const before = round2(kasTotal + cumNet[i] - (i + 1) * opex);
    return {
      month,
      receipts,
      payments,
      opex: round2(opex),
      net,
      balanceBeforeDividend: before,
      balance: round2(before - suggested),
    };
  });

  const warnings: DividendWarning[] = [];
  if (pool.pool <= 0) warnings.push({ code: "no_pool" });
  if (dMax <= 0) warnings.push({ code: "no_capacity" });
  for (const event of input.events) {
    if (event.operationalStatus !== "Confirmed") continue;
    if (event.eventDate <= windowEnd) continue;
    if (!(event.contractValue > 0)) continue;
    warnings.push({
      code: "event_beyond_horizon",
      eventCode: event.code,
      eventDate: event.eventDate,
      contractValue: event.contractValue,
    });
  }

  const period =
    input.period && isValidPeriod(input.period, policy.frequency)
      ? input.period
      : periodForDate(asOf, policy.frequency);
  const range = periodRange(period, policy.frequency);
  const periodStart = range?.periodStart ?? "";
  const periodEnd = range?.periodEnd ?? "";

  return {
    asOf,
    period,
    periodStart,
    periodEnd,
    pool,
    kasTotal,
    cashByAccount,
    months: monthsOut,
    dMax,
    suggested,
    shares: splitShares(suggested, policy.owners),
    warnings,
    opexInfo,
  };
}

export const DIVIDEND_PERIOD_PREVIEW_HINT = {
  periodForDate,
  periodRange,
  isValidPeriod,
  validateDividendPolicy,
};

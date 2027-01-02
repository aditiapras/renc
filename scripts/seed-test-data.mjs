// Seed data uji: opex non-event Jan–Mar 2027 + 9 event dengan lifecycle penuh.
// Jalankan: bun scripts/seed-test-data.mjs            (full)
//           ONLY=EV-2027-001 bun scripts/seed-test-data.mjs  (satu event)
import { ConvexHttpClient } from "convex/browser";
import { api } from "../convex/_generated/api.js";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const env = readFileSync(resolve(root, ".env.local"), "utf8");
const URL = env.match(/NEXT_PUBLIC_CONVEX_URL=(\S+)/)[1];
const client = new ConvexHttpClient(URL);

const BCA = "accmyb02rljlrxl"; // BCA Rencana — satu-satunya rekening tersisa
const ONLY = process.env.ONLY || null;

// ---------- helpers ----------
const pad = (n) => String(n).padStart(2, "0");
const addDays = (date, days) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};
// RNG deterministik supaya hasil tetap reproducible
const mulberry32 = (seed) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const round = (n, to = 1000) => Math.round(n / to) * to;

// ---------- masters ----------
let [customers, vendors, costCats, assetsAll] = await Promise.all([
  client.query(api.customers.list, {}),
  client.query(api.vendors.list, {}),
  client.query(api.costCategories.list, {}),
  client.query(api.assets.list, {}),
]);

// Tambah customer baru supaya tiap event punya customer sendiri (1:1).
const newCustomers = [
  { id: "seed-cust-sari-budi", name: "Sari & Budi Pratama", phone: "0812-3456-7890", email: "sari.budi@email.com", address: "Jl. Kemang Raya No. 22, Jakarta Selatan" },
  { id: "seed-cust-dewi", name: "Dewi Lestari", phone: "0813-9876-5432", email: "dewi.lestari@email.com", address: "Jl. Tebet Raya No. 8, Jakarta Selatan" },
  { id: "seed-cust-fauzi", name: "H. Ahmad Fauzi", phone: "0817-1122-3344", email: "ahmad.fauzi@email.com", address: "Jl. Kuningan Barat No. 15, Jakarta Selatan" },
  { id: "seed-cust-aruna", name: "PT Aruna Kreasi", phone: "021-555-0188", email: "info@arunakreasi.co.id", address: "Jl. Sudirman Kav. 52-53, Jakarta Selatan" },
  { id: "seed-cust-melati", name: "Melati & Raka Santoso", phone: "0819-2233-4455", email: "melati.raka@email.com", address: "Jl. BSD Boulevard No. 9, Tangerang" },
  { id: "seed-cust-mitra", name: "CV Mitra Sukses", phone: "021-555-0199", email: "hallo@mitrasukses.co.id", address: "Kawasan Industri Jababeka, Cikarang" },
];
const existingCustIds = new Set(customers.map((c) => c.id));
for (const cu of newCustomers) {
  if (existingCustIds.has(cu.id)) continue;
  await client.mutation(api.customers.create, cu);
}
customers = await client.query(api.customers.list, {});
console.log(`customers: ${customers.length}`);

const assets = assetsAll.filter((a) => (a.durasiPakai ?? 0) > 0);
console.log(`masters: ${vendors.length} vendors, ${costCats.length} costCategories, ${assets.length}/${assetsAll.length} assets usable`);
if (customers.length < 3 || vendors.length < 5 || costCats.length < 4 || assets.length < 20) {
  throw new Error("Master data kurang — periksa customers/vendors/costCategories/assets");
}

// ---------- 1. OPEX non-event (bahan auto-opex) ----------
const opexItems = [
  { name: "Biaya marketing", amount: 1_500_000, day: 10 },
  { name: "Subscription Canva Pro", amount: 150_000, day: 1 },
  { name: "Subscription AI", amount: 180_000, day: 3 },
  { name: "Subscription SaaS", amount: 350_000, day: 3 },
];
const opexTx = [];
for (const month of ["2027-01", "2027-02", "2027-03"]) {
  for (const item of opexItems) {
    const date = `${month}-${pad(item.day)}`;
    const slug = item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const id = await client.mutation(api.cashTransactions.create, {
      id: `seed-opex-${month}-${slug}`, // idempotent — run ulang aman
      date, type: "payment", accountId: BCA, amount: item.amount,
      description: `${item.name} ${month}`,
    });
    opexTx.push(id);
  }
}
// Hampers Lebaran — hanya Maret
const hamperId = await client.mutation(api.cashTransactions.create, {
  id: "seed-opex-2027-03-hampers",
  date: "2027-03-08", type: "payment", accountId: BCA, amount: 3_000_000,
  description: "Hampers Lebaran 2027",
});
opexTx.push(hamperId);
console.log(`opex: ${opexTx.length} transaksi non-event dibuat`);

// ---------- 2. EVENTS ----------
const descByVendorCat = {
  florist: ["Buket & dekorasi bunga", "Bunga segar + vas hias"],
  catering: ["Konsumsi +- 150 pax", "Coffee break + prasmanan"],
  tenda: ["Sewa tenda + dekorasi", "Kanopi + side curtain"],
  stage: ["Panggung + backdrop", "LED screen + podium"],
  lighting: ["Lighting package", "Lampu pin + spot"],
  karpet: ["Karpet joglo +- 20x30m", "Karpet pesta + karpet jalan"],
  kain: ["Kain batik + hiasan", "Backdrop kain custom"],
  dekorasi: ["Dekorasi pelengkap", "Aksesori meja & kursi"],
  rental: ["Sewa meja kursi", "Sewa sound system"],
  supplier: ["Bahan habis pakai", "Kertas + ATK event"],
  transport: ["Transportasi alat", "Cargo + pick up"],
  crew: ["Upah crew harian", "Tim setup +- 8 orang"],
};
const consumableNames = [
  ["Dekorasi", "Kertas sketsa & kardus"], ["Dekorasi", "Balon & ribbon"],
  ["Konsumsi", "Snack tambahan"], ["ATK", "Spidol & Notes"],
  ["Bahan", "Kain sisa custom"], ["Dekorasi", "Lilin & aksen"],
];
const venues = [
  "Gedung Serbaguna Melati", "Ballroom Kusuma", "Taman Buana",
  "Gedung Serbaguna Cempaka", "Restoran Sundara", "Gedung Serbaguna Anggrek",
  "Balai Kota", "Gedung Serbaguna Kenanga", "Hotel Mulia",
];
const budgetCats = costCats.slice(0, 5); // 5 kategori budget line per event
const catWeights = [0.3, 0.25, 0.2, 0.15, 0.1];

// 1 customer = 1 event; tipe disesuaikan profil customer.
const events = [
  { code: "EV-2027-001", month: "2027-01", day: 10, type: "Wedding",    budget: 55_000_000, customer: "Andini & Rangga Wijaya" },
  { code: "EV-2027-002", month: "2027-01", day: 17, type: "Engagement", budget: 35_000_000, customer: "Kevin & Michelle Tanuwijaya" },
  { code: "EV-2027-003", month: "2027-01", day: 24, type: "Pengajian",  budget: 25_000_000, customer: "H. Ahmad Fauzi" },
  { code: "EV-2027-004", month: "2027-02", day: 7,  type: "Wedding",    budget: 90_000_000, customer: "Putri & Aditya Pratama" },
  { code: "EV-2027-005", month: "2027-02", day: 14, type: "Lainnya",    budget: 65_000_000, customer: "PT Aruna Kreasi" },
  { code: "EV-2027-006", month: "2027-02", day: 21, type: "Engagement", budget: 40_000_000, customer: "Sari & Budi Pratama" },
  { code: "EV-2027-007", month: "2027-03", day: 6,  type: "Pengajian",  budget: 30_000_000, customer: "Dewi Lestari" },
  { code: "EV-2027-008", month: "2027-03", day: 13, type: "Wedding",    budget: 50_000_000, customer: "Melati & Raka Santoso" },
  { code: "EV-2027-009", month: "2027-03", day: 20, type: "Lainnya",    budget: 45_000_000, customer: "CV Mitra Sukses" },
];

const existingEvents = new Set(
  (await client.query(api.events.list, {})).map((e) => e.code)
);
console.log(`events existing: ${[...existingEvents].join(", ") || "-"}`);

const billsToPay = []; // { number, amount, eventId, vendorId, date }
let eidx = 0;
for (const ev of events) {
  if (ONLY && ev.code !== ONLY) continue;
  if (existingEvents.has(ev.code)) {
    console.log(`${ev.code} sudah ada — skip`);
    continue;
  }
  eidx++;
  const rng = mulberry32(1000 + eidx * 77);
  const customer = customers.find((c) => c.name === ev.customer);
  if (!customer) throw new Error(`Customer tidak ditemukan: ${ev.customer}`);
  const eventDate = `${ev.month}-${pad(ev.day)}`;
  const setupDate = addDays(eventDate, -2);
  const teardownDate = addDays(eventDate, 1);
  const contractValue = Math.round(ev.budget * 1.5);
  const dp = Math.round(contractValue * 0.3);
  const pelunasan = contractValue - dp;

  // budget lines: 5 kategori, total = budget
  const lineAmounts = budgetCats.map((c, i) =>
    i === budgetCats.length - 1
      ? ev.budget - budgetCats.slice(0, -1).reduce((s, _, j) => s + round(ev.budget * catWeights[j]), 0)
      : round(ev.budget * catWeights[i])
  );
  const lineIds = budgetCats.map((_, i) => `bl-${ev.code}-${i + 1}`);
  const budgetLines = budgetCats.map((c, i) => ({
    id: lineIds[i],
    categoryId: c.id,
    description: c.name ?? `Biaya ${c.id}`,
    baselineAmount: lineAmounts[i],
    revisedAmount: lineAmounts[i],
    actualAmount: 0,
  }));

  // direct costs: 6–9 item, tanggal 12–2 hari sebelum event
  const nDirect = 6 + Math.floor(rng() * 4);
  const nConsum = 3 + Math.floor(rng() * 3);
  const costFactor = 0.85 + rng() * 0.25; // aktual 85–110% budget
  const targetCosts = ev.budget * costFactor;
  const directTarget = targetCosts * 0.62;
  const consumTarget = targetCosts - directTarget;

  const vendorPool = [...vendors].sort(() => rng() - 0.5).slice(0, 4 + Math.floor(rng() * 2));
  const directCosts = [];
  for (let i = 0; i < nDirect; i++) {
    const v = vendorPool[i % vendorPool.length];
    const templates = descByVendorCat[v.category] ?? ["Jasa vendor"];
    directCosts.push({
      date: addDays(eventDate, -(12 - Math.floor(rng() * 10))),
      budgetLineId: lineIds[Math.floor(rng() * lineIds.length)],
      description: templates[Math.floor(rng() * templates.length)],
      amount: 0, // diisi setelah scaling
      vendorId: v.id,
    });
  }
  const consumables = [];
  for (let i = 0; i < nConsum; i++) {
    const v = vendorPool[(i + 1) % vendorPool.length];
    const [cat, name] = consumableNames[Math.floor(rng() * consumableNames.length)];
    consumables.push({
      date: addDays(eventDate, -(10 - Math.floor(rng() * 8))),
      budgetLineId: lineIds[Math.floor(rng() * lineIds.length)],
      category: cat, name,
      qty: 1 + Math.floor(rng() * 4), unit: "pcs",
      amount: 0, vendorId: v.id,
    });
  }
  // scaling ke target
  const scale = (items, target) => {
    const weights = items.map(() => 0.4 + rng());
    const wsum = weights.reduce((a, b) => a + b, 0);
    let acc = 0;
    items.forEach((it, i) => {
      it.amount = i === items.length - 1
        ? round(target - acc)
        : (acc += round((target * weights[i]) / wsum), round((target * weights[i]) / wsum));
    });
    return items;
  };
  scale(directCosts, directTarget);
  scale(consumables, consumTarget);

  // payment terms: DP 30% + pelunasan 70%
  const paymentTerms = [
    { label: "DP 30%", amount: dp, dueDate: addDays(eventDate, -25) },
    { label: "Pelunasan 70%", amount: pelunasan, dueDate: addDays(eventDate, 7) },
  ];

  await client.mutation(api.events.create, {
    code: ev.code, customerId: customer.id, type: ev.type,
    eventDate, setupDate, teardownDate, venue: venues[eidx % venues.length],
    contractValue, budgetTarget: ev.budget, paymentTerms, budgetLines,
    directCosts, consumables,
  });
  console.log(`${ev.code} created — budget ${ev.budget / 1e6}jt, costs ~${Math.round(targetCosts / 1e6)}jt`);

  // asset usages: 20–24 aset per event
  const nAssets = 20 + Math.floor(rng() * 5);
  const pool = [...assets].sort(() => rng() - 0.5).slice(0, nAssets);
  for (const a of pool) {
    await client.mutation(api.assetUsages.create, {
      assetId: a.id, eventId: ev.code,
      outDate: setupDate, returnDate: teardownDate, qty: 1,
    });
  }

  // lifecycle: confirm → complete → closeReview
  await client.mutation(api.eventActions.stage, {
    eventId: ev.code, action: "confirm", actionDate: addDays(eventDate, -28),
  });
  // pembayaran customer: DP lalu pelunasan
  await client.mutation(api.cashTransactions.create, {
    date: addDays(eventDate, -25), type: "receipt", accountId: BCA,
    amount: dp, eventId: ev.code, customerId: customer.id,
    description: `DP 30% ${ev.code} — ${customer.name}`,
  });
  await client.mutation(api.eventActions.stage, {
    eventId: ev.code, action: "complete", actionDate: eventDate,
  });
  await client.mutation(api.eventActions.stage, {
    eventId: ev.code, action: "closeReview", actionDate: addDays(eventDate, 3),
  });
  await client.mutation(api.cashTransactions.create, {
    date: addDays(eventDate, 7), type: "receipt", accountId: BCA,
    amount: pelunasan, eventId: ev.code, customerId: customer.id,
    description: `Pelunasan ${ev.code} — ${customer.name}`,
  });
  console.log(`${ev.code} lifecycle selesai — usages ${nAssets}, recognized ${contractValue / 1e6}jt`);

  // tagihan vendor auto: direct D01.. + consumable C01.., bayar via deskripsi
  directCosts.forEach((c, i) => billsToPay.push({
    number: `TAG-${ev.code}-D${pad(i + 1)}`, amount: c.amount,
    eventId: ev.code, vendorId: c.vendorId, date: addDays(c.date, 18),
  }));
  consumables.forEach((c, i) => billsToPay.push({
    number: `TAG-${ev.code}-C${pad(i + 1)}`, amount: c.amount,
    eventId: ev.code, vendorId: c.vendorId, date: addDays(c.date, 18),
  }));
}

// ---------- 3. BAYAR SEMUA TAGIHAN VENDOR ----------
console.log(`vendor bills to pay: ${billsToPay.length}`);
for (const bill of billsToPay) {
  await client.mutation(api.cashTransactions.create, {
    date: bill.date, type: "payment", accountId: BCA,
    amount: bill.amount, eventId: bill.eventId, vendorId: bill.vendorId,
    description: `Bayar tagihan ${bill.number}`,
  });
}
console.log(`vendor bills paid: ${billsToPay.length}`);

// ---------- 4. sync derive ----------
await client.mutation(api.derive.sync, {});
console.log("derive sync done");

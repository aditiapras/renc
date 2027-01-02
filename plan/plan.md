# Rencana Fitur: Pembagian Dividen

> Status: **TERIMPLEMENTASI (v4) + AMANDEMEN v5**
> Dibahas: 2 Jan 2027 bersama Bos. v2–v3 mengadopsi `plan/plan-review.md`; v4 mengadopsi review ulang ke-3 (`plan-review.md` di root).
> **v5 (2 Jan 2027):** opex rutin jadi `opexMode: auto|manual` (auto = rata-rata payment non-event `operating`, asset purchase/investing tidak ikut, fallback ke estimasi manual bila belum ada data); label `minCashReserve` → **"Dana Darurat"**; `DIVIDEND_FORCE_ENABLE` sementara menyalakan fitur sebelum prasyarat §7 selesai (keputusan Bos — auth & fix jurnal HPP/PDP menyusul).

## 1. Konteks & Tujuan

Bisnis (Rencana Dekorasi) memiliki 3 owner dengan persentase kepemilikan **39% + 39% + 22%** (= 100%). Perlu fitur pembagian dividen yang:

- Bisa di-setting frekuensinya: **per bulan, per kuartal, atau per tahun**
- Terlindungi gate likuiditas: kas harus cukup untuk operasional **3 bulan ke depan**
- Memperhitungkan COGS yang berbeda-beda per event secara matang
- Setiap keputusan (bagi / skip / reversal) dan pergerakan uangnya **tercatat penuh**

## 2. Keputusan Desain (hasil diskusi + review)

| Topik | Keputusan |
|---|---|
| Basis perhitungan | **Opsi B — Laba Kumulatif**: pool = laba kumulatif − dividen yang sudah dibagi. |
| Gate likuiditas | **Net cash flow per bulan** selama `coverageMonths` (default 3) ke depan. |
| Frekuensi | Setting — bulanan / kuartalan / tahunan. Jadwal hanya pengingat, **bukan otomasi**. Skip boleh direvisi jadi distribute. |
| DP event jauh (>3 bln) | **Peringatan kuning saja**, tidak memblokir. |
| Jatuh tempo vendor bill | Satu aturan: `billDueDays` di settings, **default 15 hari** — diterapkan juga di `deriveVendorBills`; `billDueDays` masuk input `loadDeriveDb` (server + mirror klien); tagihan manual dengan `dueDate` sendiri tetap dihormati. |
| Periode Closed | Tidak bisa di-backdate; `assertDateOpen` menolak tanggal di periode tutup. |
| Pencatatan | distribute, skip, dan reversal semua tercatat. Uang keluar per owner. |
| Override di atas Saran | `force: true` + notes wajib untuk lewati **gate forecast**; batas akhir `min(pool, saldoRekening, kasTotal)` dihitung ulang di server — tidak bisa dilewati. |
| Dana darurat | `minCashReserve` di settings (default 0), label UI **"Dana Darurat"**; forecast harus ≥ nilai ini tiap bulan. |
| Opex rutin | `opexMode: "auto" \| "manual"` (v5) — **auto default**: rata-rata payment posted tanpa `eventId` & `cashFlowCategory="operating"` per bulan observasi (maks `coverageMonths` terakhir); asset purchase (`investing`) sengaja tidak ikut (capex sporadis → ranah kas & dana darurat). Auto jatuh ke `monthlyOpexEstimate` bila belum ada data non-event. Manual: estimasi input, wajib > 0 saat enabled. |
| Reversal | **Tipe transaksi baru `dividend_reversal`** — arah kas = masuk, jurnal mirror Dr 1100 / Cr 3200; catatan asal utuh. |
| Keputusan aktif | Hanya `distributed` yang memblokir; periode persis sama boleh menggantikan `skipped`/`reversed`. |

## 3. Model Data

### 3.1 Settings — `dividendPolicy`

```ts
{
  enabled: boolean,                    // hanya boleh true setelah prasyarat §7 selesai
  frequency: "monthly" | "quarterly" | "yearly",
  coverageMonths: number,              // default 3
  billDueDays: number,                 // default 15
  minCashReserve: number,              // default 0 — label UI "Dana Darurat"
  monthlyOpexEstimate: number,         // estimasi manual; wajib > 0 saat enabled + opexMode manual
  opexMode: "auto" | "manual",         // v5, default "auto" (opsional di schema; absen = auto)
  owners: [{ name: string, pct: number }]  // 39 / 39 / 22
}
```

Validasi: `sum(pct) === 100`, pct > 0, `coverageMonths ≥ 1`, `billDueDays ≥ 0`, `monthlyOpexEstimate > 0` bila enabled **dan** `opexMode === "manual"`.

### 3.2 Tabel baru — `dividendDecisions`

| Field | Tipe | Keterangan |
|---|---|---|
| `id` | string | appId standar (`dvd-…`) |
| `period` | string | `YYYY-MM` / `YYYY-Qn` / `YYYY` sesuai frequency |
| `periodStart` / `periodEnd` | string | **diturunkan server** dari `period` + `frequency` — bukan input klien |
| `status` | `"distributed" \| "skipped" \| "reversed"` | |
| `date` | string | tanggal keputusan (periode open) |
| `totalAmount` | number | 0 untuk skip |
| `shares` | `{ownerName, pct, amount}[]` | rincian per owner |
| `accountId` | string | akun kas sumber |
| `notes` | string | opsional; **wajib** bila `force` |
| `force` | boolean | override gate forecast |
| `cashTransactionIds` | string[] | mutasi kas per owner (tipe `dividend`) |
| `reversalTransactionIds` | string[] | mutasi lawan (tipe `dividend_reversal`) |
| `reversalDate` / `reversalNotes` | string | tanggal & alasan reversal |

Aturan periode:
- Hanya keputusan **`distributed`** yang memblokir periode beririsan.
- Periode yang **persis sama** boleh menggantikan `skipped` atau `reversed`.
- `distributed` hanya dibatalkan lewat `reverseDividend`, bukan delete/flip status.

### 3.3 Perubahan schema lain

- `cashTransactionType` tambah literal **`"dividend_reversal"`**
- `cashTransactions` tidak perlu field baru — arah kas ditentukan tipe

## 4. Perhitungan — modul murni `convex/lib/dividend.ts`

Fungsi hitung murni (tanpa ctx) untuk unit test fixture, mirror ke `lib/` untuk FE.

### 4.1 Pool laba kumulatif

```
LabaKumulatif = Σ(kredit − debit) semua akun P&L (4xxx–6xxx)
TotalDividen  = Σ(debit − kredit) akun 3200 Prive/Dividen   ← DEBIT-NORMAL
Pool          = LabaKumulatif − TotalDividen
```

- Baris jurnal dari **`journalEntries.lines`**.
- Hitung status `Posted` **dan** `Reversed` — pasangan reversal saling meniadakan.
- `kredit − debit` atas semua P&L membuat akun kontra (4150 Diskon) otomatis benar.
- **TotalDividen pakai `debit − kredit`** — 3200 bersaldo normal debit; kebalikannya membuat pool membengkak. *(Fixture: laba 100jt, dividen 40jt → pool 60jt.)*

### 4.2 Forecast kas per bulan (`coverageMonths`)

Bucket per bulan dari tanggal preview.

**Receipts (masuk):**
- Event **Completed**: sisa tagihan invoice (`amount − paidAmount`); piutang **overdue tidak dihitung**
- Event **non-terminal** (semua status pra-Completed/Cancelled, **kecuali Inquiry**): sisa `paymentTerms` per `dueDate`; termin overdue → bulan pertama
- Invoice dan termin untuk event yang sama **tidak dijumlahkan dua kali** — Completed pakai invoice, non-Completed pakai terms

**Payments (keluar):**
- Vendor bills `unpaid/partial`: due = `date + billDueDays`; lewat due → bulan pertama; hormati `dueDate` manual
- **Receipt `accrued`** (belum jadi bill): payment di bulan `date + billDueDays`; **ikut `committedCosts`** supaya tidak dobel hitung di expected COGS
- Expected COGS — untuk **SEMUA event non-terminal** yang memenuhi salah satu:
  - `eventDate` dalam window, **atau**
  - `eventDate` sudah lewat, **atau**
  - memasok receipts (sisa termin/invoice) di window
  ```
  expectedCOGS = max(0, Σ(budgetLines.revisedAmount || baselineAmount)
                     − committedCosts(event))
  committedCosts = Σ consumables + directCosts + rentalOrders + receipts(billed+accrued)
                   yang sudah membentuk/mestinya membentuk vendor bill untuk event itu
  ```
  - Event **lunas penuh** (tidak ada sisa termin) tetap masuk hitungan lewat syarat (a)/(b) — menutup kasus "kas 100jt kelihatan bebas padahal 60jt biaya event depan belum keluar"
  - Event **Completed dikecualikan** — sisa biayanya sudah tercakup di vendor bills/unpaid bills
  - Bulan penempatan COGS = bulan `eventDate`; sudah lewat → **bulan pertama**; di luar window → **bulan terakhir window** (konservatif)

**Opex rutin (v5):** nilai `opexInfo.monthly` dari `computeOpexInfo` dikurangi di rumus balance per bulan (§4.3) — **bukan** di daftar Payments. Sumber: `auto` = rata-rata payment non-event `operating` di ≤ `coverageMonths` bulan observasi terakhir (bulan dengan ≥1 tx posted, tidak lewat bulan asOf); fallback `manual` = `monthlyOpexEstimate` bila `opexMode` manual atau belum ada data non-event.

**Tidak dihitung:** penyusutan (non-kas), refund deposit vendor (tidak pasti), arus kas di luar horizon.

### 4.3 Saldo kas & simulasi

```
kasTotal = Σ getCashBalance(account)
```

`getCashBalance` saat ini helper **klien** (`lib/dummy-data/reports.ts` `signedCashFlow`) — logikanya **diport ke modul server** `convex/lib/` dan dipakai bersama; arah kas per tipe:
- masuk: `receipt`, `capital`, **`dividend_reversal`**
- keluar: `payment`, `dividend`
- `transfer`: sesuai arah/akun (sesuai logika existing)
- termasuk `openingBalance` per akun

Semua pembaca arah kas (`signedCashFlow`, `components/finance/finance-tables.tsx`, `components/dashboard/finance-list.tsx`, mirror `lib/derive.ts`) harus tahu tipe `dividend_reversal` = **masuk** — tanpa ini reversal justru mengurangi kas dua kali.

```
balance_m = kasTotal − D + Σ_{i≤m}(receipts_i − payments_i) − (m × opexInfo.monthly)
Syarat: balance_m ≥ minCashReserve ("Dana Darurat") untuk SEMUA m ∈ 1..coverageMonths
D_max = D terbesar yang memenuhi
```

### 4.4 Saran akhir

```
Suggested = min(Pool, D_max)
Per owner = Suggested × pct, sisa pembulatan ke owner terakhir
```

**Warnings (non-blocking):** event Confirmed dengan `eventDate > coverageMonths` dan kontrak besar → "Dana event {code} di luar horizon coverage"; Pool ≤ 0 / D_max = 0 → "tidak ada yang bisa dibagi".

## 5. Mutasi

### 5.1 `decideDividend` — `{ period, action, amount?, accountId?, date, notes?, force? }`

`periodStart`/`periodEnd` **tidak diterima dari klien** — server menurunkan dari `period` + `frequency` di settings.

**Distribute:**
1. Guard: `dividendPolicy.enabled === true`; `assertDateOpen(date)`; tidak ada keputusan `distributed` beririsan; `amount > 0`
2. Split per owner (39/39/22 + remainder ke owner terakhir)
3. **Server recompute**: `ceiling = min(Pool, saldo accountId, kasTotal)` — `amount > ceiling` ditolak; `amount > Suggested` wajib `force` + `notes`
4. Insert **3 `cashTransactions` type `"dividend"`** per owner — `cashFlowCategory: "financing"`
5. **Tanpa jurnal manual** — derive auto Dr 3200 / Cr 1100 untuk tipe `dividend`
6. Insert `dividendDecisions` status `distributed`
7. `syncDerived`

**Skip:** guard sama; status `skipped`. Boleh direvisi.

**Guard server-side:** `cashTransactions.create`/`update` **menolak** `type: "dividend"` / `"dividend_reversal"` dan **menolak SEMUA edit** (nominal, tanggal, rekening, status, dll) pada tx yang `id`-nya dirujuk `cashTransactionIds`/`reversalTransactionIds` keputusan — menutup jalan pintas bypass gate.

### 5.2 `reverseDividend` — `{ decisionId, reversalDate, notes }`

- Hanya untuk status `distributed`; `reversalDate` wajib periode open
- Insert **3 `cashTransactions` type `"dividend_reversal"`** (bukan flip status):
  - derive menjurnal mirror **Dr 1100 / Cr 3200** — arah kas masuk, konsisten dengan saldo rekening
  - deskripsi `Reversal dividen {period} — {ownerName}` + referensi tx asal
- Update keputusan → status `reversed` + `reversalTransactionIds` + `reversalDate` + `reversalNotes`
- `derive.sync`

### 5.3 `setDividendPolicy`

Validasi owners pct = 100, coverageMonths ≥ 1, billDueDays ≥ 0, `monthlyOpexEstimate > 0` saat enabled; tolak perubahan yang membuat periode existing `distributed` beririsan.

### 5.4 `deriveVendorBills` + `loadDeriveDb`

- Jatuh tempo tagihan otomatis → `date + billDueDays` (settings, default 15); tagihan manual `dueDate` eksplisit tidak diubah
- `billDueDays` masuk input `loadDeriveDb` — server **dan** mirror klien — supaya forecast dan derive membaca aturan yang sama

## 6. UI

### 6.1 Settings
"Kebijakan Dividen": status, frequency, coverage months, bill due days, **Dana Darurat** (dulu min cash reserve), sumber opex (auto/manual) + estimasi opex manual, tabel owner. Label "Dana Darurat" dan mode opex diubah di v5.

### 6.2 Finance / Laporan
- **Kartu "Peninjauan Dividen"**: muncul saat periode melewati jatuh tempo review
  - Pool laba, total kas, tabel forecast 3 bulan, D_max, Suggested, warnings
  - **Bagikan** → dialog: amount (default saran), akun kas, notes, force bila override → **ringkasan per owner sebelum konfirmasi**
  - **Skip** → dialog notes → konfirmasi
- **Riwayat Dividen**: periode, status badge, total, rincian owner, link mutasi kas + reversal
- Form transaksi kas manual: tipe `dividend`/`dividend_reversal` disembunyikan + server menolak
- Label/i18n untuk tipe `dividend_reversal` di semua daftar transaksi

### 6.3 i18n
Keys baru di `messages/en.json` + `messages/id.json`.

## 7. Prasyarat & Catatan Akuntansi

**`enabled` hanya boleh dinyalakan setelah dua prasyarat selesai** — pool laba kumulatif bergantung pada jurnal yang akurat, dan yang dibagikan uang asli:

1. **Perbaikan jurnal HPP/PDP**: `actualAmount` budget line masuk HPP tanpa jurnal Dr PDP (neraca PDP minus); biaya pemakaian aset + penyusutan berpotensi membebani aset yang sama dua kali (laba understated).
2. **Auth + role**: mutation Convex saat ini publik — auth selesai dulu (boleh dikerjakan terpisah, tapi wajib sebelum data asli).

**Status v5:** kedua prasyarat **belum selesai**, tapi Bos memutuskan force-enable lewat `DIVIDEND_FORCE_ENABLE = true` di `convex/dividends.ts` (melewati `prerequisitesMet()`; konstanta `DIVIDEND_PREREQUISITES` tetap `false` dan UI menampilkan alert "Mode paksa"). Kembalikan flag ke `false` setelah prasyarat selesai. Bias pool cenderung ke bawah (laba understated) → saran konservatif; ceiling `min(pool, rekening, kasTotal)` tetap dijaga server.

**Pajak dividen**: tidak dibahas — konfirmasi ke akuntan.

## 8. Edge Cases (final)

| Kasus | Penanganan |
|---|---|
| Pool ≤ 0 / kas ≤ reserve | Suggested = 0; skip tetap bisa dicatat |
| Forecast month di bawah reserve | D dipangkas sampai semua bulan ≥ reserve |
| Event lunas di bulan depan, biaya belum keluar | COGS tetap dihitung (union rule §4.2) |
| Event >3 bulan, kontrak besar | Warning kuning, tidak memblokir |
| Periode Closed | `assertDateOpen` menolak |
| Periode beririsan | Hanya `distributed` yang memblokir; `skipped`/`reversed` periode persis sama boleh diganti |
| Owner pct ≠ 100 | Settings validation menolak |
| Salah input nominal | `reverseDividend` — tipe `dividend_reversal`, asal utuh |
| Rekening sumber kurang | `ceiling` pakai saldo `accountId` — ditolak |
| Force override | Boleh lewati forecast, tidak boleh lewati `min(pool, rekening, kasTotal)` |
| `enabled = false` | `decideDividend` menolak |

## 9. Urutan Implementasi

1. ~~Konfirmasi owner~~ → **39/39/22** ✓
2. ~~Revisi dokumen~~ → **v4 ini** ✓
3. **Fixture angka dulu** (sebelum schema) — minimal 6 skenario:
   - Pembagian **kedua** setelah sudah ada dividen (pool menyusut benar: laba 100jt − dividen 40jt = 60jt)
   - **Reversal** setelah periode transaksi asal Closed (entry lawan di tanggal open; saldo rekening kembali sama seperti sebelum pembagian)
   - **DP event di luar window** yang terminya jatuh tempo dalam window (COGS tetap terhitung)
   - **Event lunas di bulan depan** dengan biaya belum keluar (COGS tetap dihitung — union rule)
   - **Receipt `accrued`** milik event hanya terhitung sekali (di committedCosts, bukan expectedCOGS)
   - **Reversal arah kas**: `signedCashFlow`/`getCashBalance` membaca `dividend_reversal` sebagai masuk
4. Modul hitung murni `convex/lib/dividend.ts` + unit test fixture
5. Schema: `dividendDecisions`, `dividendPolicy`, tipe `dividend_reversal`, mirror `lib/`
6. Queries: `dividendPreview`, `dividendHistory`
7. Mutations: `decideDividend`, `reverseDividend`, `setDividendPolicy` + guard server `cashTransactions` + `deriveVendorBills` due date + `loadDeriveDb` settings + port `getCashBalance` ke server + update semua pembaca arah kas
8. FE: settings, kartu peninjauan + dialog, riwayat, i18n
9. Verifikasi: tsc, convex push, uji live dengan data existing

## 10. Pertanyaan Terbuka (tersisa)

- ~~Auto-opex~~ → **terselesaikan di v5**: pakai rata-rata payment non-event `operating` (bukan filter akun 6100–6500, jadi WIP hangus & potongan deposit tidak ikut).
- Auth/role: diputuskan Bos dikerjakan **nanti**, setelah fitur jadi dan berfungsi — tetap syarat sebelum data asli.

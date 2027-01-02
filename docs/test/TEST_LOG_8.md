# TEST LOG 8 — Rencana Dekorasi: Uji End-to-End via UI (Lanjutan Convex)

- Tanggal sesi: 2 Januari 2027 (WIB)
- Penguji: Chief (OpenBot agent), atas permintaan user (Bos)
- Aplikasi: Rencana Dekorasi, http://localhost:3000 (dev server lokal), backend Convex dev
- Acuan: `docs/WIRING_FE_CONVEX.md`, `docs/SCHEMA_CONVEX.md`, TEST_LOG_4..7
- Perubahan kode selama uji: **1 fix** di `components/forms/forms.tsx` (belum di-commit) — lihat BETA-058.
- **Sesi 2 (perbaikan):** semua temuan BETA-054, BETA-059, BETA-060, BETA-061 + integrasi cost recovery sudah diperbaiki dan diverifikasi di backend Convex (deployment `dapper-trout-345`) — detail di §6. Perubahan belum di-commit.
- Data uji: melanjutkan data TEST_LOG_7 + event baru **WD0002 (E2E Rina & Bayu)** dan aset **AST0103**. Event **WD001** di-cancel lalu di-undo (kembali Inquiry).

---

## 1. Ringkasan

Alur end-to-end dijalankan lewat UI: Settings/master data → event WD0002 → budget lines → kontrak v2 & termin → Confirm → DP Rp 15 jt → pemakaian aset, consumable, direct cost, rental + deposit + retur → PO → receipt → tagihan vendor → pembayaran vendor (full & parsial) → Complete Service → invoice pelanggan auto → pelunasan Rp 35 jt → tutup & buka ulang periode → cancel/undo cancel WD001 → tambah aset tetap.

**Hasil:** alur utama lengkap dan konsisten. Semua jurnal balance (total debit = kredit = Rp 350.412.833). Laporan By Event, P&L, Balance Sheet, dan Cash Flow saling konsisten. Period lock menolak posting backdated dengan benar. Ditemukan **4 temuan baru** (1 High, 2 Medium, 1 Low) + konfirmasi ulang BETA-054.

| ID | Modul | Keparahan | Ringkasan |
|---|---|---|---|
| BETA-058 | Finance → Allocate Payment | High | **Diperbaiki saat uji.** Opsi target dipecah dengan `split(":")` — id `auto-ci:WD0002` terpotong jadi `auto-ci` → error "Invoice auto-ci tidak ditemukan". Allocate Payment ke invoice/deposit **tidak bisa dipakai sama sekali** selama id mengandung titik dua (semua auto-id). Fix: split hanya pada `:` pertama. **Status: fixed (belum commit).** |
| BETA-059 | Event → Cancel | Medium | WIP event yang di-cancel **tidak dibebankan** bila DP = 0. Jurnal `cancel-wip` di `derive.ts` berada di dalam blok `cancellationRevenue > 0`, padahal dialog menjanjikan "forfeited WIP costs are expensed separately". WD001 (tanpa DP, WIP ±Rp 4,09 jt) tetap menggantung di akun 1400 PDP; P&L tidak terpengaruh. **Status: fixed — `cancel-wip` kini diposting untuk semua event Cancelled (convex + FE derive).** |
| BETA-060 | Finance → Periods | Low | Checklist pra-tutup (rekonsiliasi kas, aging, DP, stok, penyusutan, jurnal balance) tampil sebagai teks biasa tanpa status per item yang terlihat, dan periode tetap bisa ditutup tanpa rekonsiliasi kas/bank dikerjakan. **Status: fixed — item auto (rekonsiliasi bank, jurnal balance, penyusutan) dihitung dari data; item manual (aging, deposit, stok) wajib dicentang; `close` ditolak selama item blocking belum selesai.** |
| BETA-061 | Assets → pemakaian aset | Medium | **Sub-ledger aset tidak mencatat cost recovery.** Biaya pakai aset dijurnal Dr PDP / Cr Akumulasi Penyusutan (1510) — mis. AST003 Photo Booth Props: usage `use1798872338362` Rp 10.000 (2 unit × Rp 5.000, costPerUse = unitPrice 200rb / durasiPakai 40) — tetapi `asset.accumulatedDepreciation` hanya berubah lewat `depreciationEntries` bulanan, dan `bookValue = acquisitionCost − accumulatedDepreciation`. Akibatnya GL 1510 sudah terkredit ±Rp 103rb dari biaya pakai, sementara `bookValue` semua aset tetap = acquisition cost (AST003: 1jt = 1jt). Neraca dan master aset divergen. Catatan tambahan: data seed punya `durasiPakai=40` tapi `usefulLifeMonths=0` → `monthlyDepreciation=0`, jadi penyusutan periodik juga tidak pernah jalan untuk aset-aset ini. **Status: fixed — `bookValue = acquisitionCost − accumulatedDepreciation − Σ allocatedCost` (master aset kini sinkron dengan GL 1510); `actualUses` menghitung qty unit; recovery target auto-terbuat dari `durasiPakai`/`unitPrice`/`acquisitionCost`.** |
| BETA-054 (konfirmasi ulang) | Assets | Medium | Add Asset fixed asset Rp 8 jt (AST0103, di atas threshold Rp 1 jt) tetap **tidak** membuat jurnal kapitalisasi; Neraca tidak memuat akun 1500 Aset Tetap. Form Add Asset juga tidak punya field akun kas/sumber dana, jadi sekalipun jurnal dibuat sumber pembayarannya ambigu. **Status: fixed — field "Dibayar Dari (akun kas)" di form aset → cashTransaction `asset-purchase:{id}` → jurnal Dr 1500 / Cr 1100; terbukti end-to-end (jurnal J2027010006 terbit lalu hilang saat aset dihapus). AST0103 lama belum punya transaksi perolehan — bisa dilengkapi lewat Edit Asset.** |

## 2. Yang diverifikasi bekerja

- **Settings/master data**: units (9), cost categories (10), item categories (8), cash accounts (Kas Kecil 5jt + BCA 150jt), CoA lengkap — semua terisi dan terpakai.
- **Kontrak & termin**: contract versioning (v1, v2), DP Paid, Pelunasan Unpaid.
- **DP**: kas masuk 15jt, jurnal Dr 1100 / Cr 2100 (Uang Muka Pelanggan).
- **Pembelian**: PO → receipt (invoice vendor) → vendor bill auto → pembayaran. Pembayaran **parsial** (VB-RO2027010001: 3,5jt dari 6jt) menghasilkan status "Partial" dengan benar.
- **Rental**: deposit 1,5jt → status deducted → retur → pengembalian 1,4jt via cash transaction.
- **Complete Service**: jurnal 6 baris — Dr Piutang 50jt / Cr Pendapatan 50jt; Dr Uang Muka DP 15jt / Cr Piutang 15jt; Dr HPP 26,96jt / Cr PDP 26,96jt. Invoice INV-WD0002 auto-terbit, DP auto-teraplikasi.
- **Allocate Payment** (setelah fix BETA-058): pelunasan 35jt → invoice Paid, jurnal Dr 1100 / Cr 1200.
- **Laporan**: P&L Revenue 50jt / COGS 26,96jt / Net Profit 23,04jt (margin 46,1%); Balance Sheet balance 197,39jt = 19,35jt + 178,04jt; Cash Flow operating +38,4jt dengan proyeksi tagihan vendor yang benar.
- **Period close/reopen**: Lock Period menolak posting tanggal 28 Jan dengan error "Periode 2027-01 sudah ditutup"; Reopen Period mengembalikan status Open.
- **Cancel/Undo Cancel**: WD001 → Cancelled (cancelledDate terisi), lalu Undo → kembali Inquiry.
- **Jurnal**: 19+ entri, semua balance; tidak ada jurnal unbalanced.

## 3. Catatan UX minor (bukan bug)

- Field "Payment/Recognition Date" di dialog aksi tidak punya nilai default — harus diisi manual setiap kali.
- Dropdown "Vendor Bill" selalu default ke bill pertama (bukan milik event yang sedang dibuka), rawan salah bayar bila tidak diperhatikan.

## 4. Data uji yang ditambahkan sesi ini

| Item | Detail |
|---|---|
| Event WD0002 | Completed, contract 50jt, recognizedRevenue 50jt, actualHpp 26,96jt |
| Customer invoice INV-WD0002 | Paid 50jt (DP 15jt + pelunasan 35jt) |
| Vendor bills | Semua 5 bill **Paid** (laporan user: tidak ada pembayaran yang digantung): INV-KTN-0122-E2E 8jt, VB-RO2027010001 6jt (3,5jt Kas + 2,5jt BCA), TAG-WD0002-C01 2,85jt, TAG-WD0002-D01 10jt, TAG-WD001-D01 4jt — pelunasan 4 tagihan terakhir tercatat 5 Feb 2027 dari BCA |
| Cash transactions | +35jt BCA (pelunasan), +8jt BCA→Katering, −3,5jt Kas→Tenda Jaya |
| Aset AST0103 | Kamera DSLR Mirrorless E2E, fixed_asset, 8jt, useful life 48 bln |
| Periode 2027-01 | sempat Closed lalu di-Reopen (status akhir: Open) |
| Event WD001 | di-cancel lalu undo — status akhir Inquiry |

## 5. Rekomendasi tindak lanjut

1. **BETA-058** — sudah difix lokal (belum commit); jalankan `bun run build`/typecheck lalu commit terpisah.
2. **BETA-059** — pindahkan blok `cancel-wip` keluar dari syarat `cancellationRevenue > 0` di `convex/lib/derive.ts` (~baris 1017). **→ dikerjakan di §6.**
3. **BETA-054** — putuskan desain: apakah Add Asset membuat jurnal kapitalisasi (perlu field akun kas) atau aset dianggap sudah dibeli di luar pembukuan. **→ diputuskan & dikerjakan di §6 (opsi jurnal kapitalisasi + field sumber dana).**
4. **BETA-060** — tampilkan status checklist per item + nonaktifkan Lock Period sampai semua hijau. **→ dikerjakan di §6.**
5. **BETA-061** — selaraskan cost recovery pemakaian aset dengan master aset (update `accumulatedDepreciation`/`bookValue`) atau ubah perlakuan jurnal 1510; sekalian rapikan seed `usefulLifeMonths` vs `durasiPakai`. **→ dikerjakan di §6 (opsi bookValue − Σ allocatedCost).** Catatan: seed `usefulLifeMonths=0` tetap jadi pertanyaan terpisah — penyusutan periodik untuk aset `durasiPakai`-only memang tidak jalan; sekarang terlihat sebagai item checklist "Penyusutan" yang hanya menunggu aset `monthlyDepreciation > 0`.
6. **Integrasi field aset → Cost Recovery (usulan Bos)** — field di form aset sudah cukup untuk mengisi `recoveryTargets` secara otomatis: `targetAmount = acquisitionCost`, `targetUses = durasiPakai`, `tariffPerUse = unitPrice / durasiPakai` (= `costPerUse` di `costing.ts`). Usulan: auto-create target saat aset punya `durasiPakai > 0`, tetap editable. Syaratnya `actualUses` dihitung dari `qty` terpakai, bukan jumlah baris usage (sekarang pemakaian 2 unit dihitung 1). Catatan semantik: auto-isi membuat recovery = recovery *biaya*; kalau yang diinginkan payback/pendapatan, tarif tetap input manual sebagai override.

## 6. Perbaikan temuan (sesi 2)

Semua temuan dikerjakan pada 2 Jan 2027. Backend di-push ke deployment `dapper-trout-345`; `tsc --noEmit` bersih. Belum di-commit.

### BETA-059 — WIP event batal tanpa DP
- `convex/lib/derive.ts` + `lib/derive.ts` (mirror FE untuk laporan): blok jurnal `cancel-wip` dipindah keluar dari syarat `cancellationRevenue > 0`. Kini setiap event `Cancelled` dengan WIP > 0 memposting Dr 6xxx WIP Hangus / Cr 1400 PDP, terlepas ada/tidaknya DP hangus.
- Catatan: verifikasi live belum bisa — tidak ada event berstatus Cancelled saat ini (WD001 sudah di-undo ke Inquiry). Jalur kode sama dengan yang sudah terbukti untuk event ber-DP.

### BETA-061 — bookValue aset & cost recovery
- Formula baru di semua jalur: `bookValue = acquisitionCost − accumulatedDepreciation − Σ allocatedCost` — diterapkan di `convex/lib/derive.ts` (`normalizeAssetForBooks` + `usageCostByAsset`), `convex/assets.ts` (`deriveAssetFields` + `usageCostFor`), `convex/assetUsages.ts` (patch bookValue tiap recompute), `convex/depreciation.ts` (run & remove), `convex/recoveryTargets.ts` (`backfillFromAssets`), dan mirror FE `lib/derive.ts`.
- `actualUses` kini = total `qty` unit terpakai (bukan jumlah baris usage) — rumus tunggal `recoveryProgress`/`wasUsageUsed` di `convex/lib/recovery.ts`, dipakai mutation, derive, dan backfill.
- Auto recovery target: `ensureRecoveryTarget` dipanggil dari `assets.create`/`update`; default `targetAmount = acquisitionCost`, `targetUses = durasiPakai × qty`, `tariffPerUse = costPerUse` (sama dengan `computeAllocatedCosts`). `recoveryTargets.backfillFromAssets` (idempotent) sudah dijalankan: **102 target terbuat, 4 bookValue dikoreksi**.
- Verifikasi live: AST003 bookValue 1.000.000 → **990.000** (= − Rp 10.000 biaya pakai); target-nya `targetAmount 1jt / targetUses 200 / tariff 5.000`, `actualUses 2` (qty, bukan 1 baris), `accumulatedRecovery 10.000` — sama persis dengan allocatedCost dan kredit GL 1510.

### BETA-054 — jurnal kapitalisasi aset
- `assets.create`/`update` menerima `paidFromAccountId` opsional → insert `cashTransactions` `asset-purchase:{assetId}` (type payment, status posted, `cashFlowCategory: "investing"`, id deterministik → idempotent). Koreksi `acquisitionCost`/`acquisitionDate`/`code` ikut mengoreksi transaksi tsb.; `assets.remove` ikut menghapusnya.
- `convex/schema.ts`: `cashTransactions.assetId` (opsional). `convex/lib/derive.ts` + `lib/derive.ts`: loop payment generik skip `tx.assetId`; seksi baru memposting **Dr 1500 Aset Tetap / Cr 1100 Kas & Bank**.
- Form Add/Edit Asset: field "Dibayar Dari (akun kas)" + hint, i18n EN/ID.
- Verifikasi live: aset uji `AST-T054` (100rb, Kas Kecil) → jurnal `J2027010006` Dr 1500 / Cr 1100 terbit; `assets.remove` → transaksi terhapus → `derive.sync` menghapus jurnal (deleted:1). Nol residu.
- **Sisa manual:** AST0103 (aset 8jt lama) belum punya transaksi perolehan — buka Edit Asset → pilih akun kas → jurnal kapitalisasi terbentuk. Belum dilakukan karena nominal akun kas sumbernya keputusan Bos.

### BETA-060 — checklist tutup periode
- `convex/schema.ts`: item checklist punya `key` opsional (item lama tanpa key dicocokkan via label).
- `convex/accountingPeriods.ts`: definisi item baku ber-key — auto: `reconciliation` (semua bankStatementLines periode matched), `journals` (semua jurnal non-Reversed balance), `depreciation` (aset `monthlyDepreciation > 0` yang belum punya entri periode ini); manual/blocking: `aging`, `deposits`; manual/non-blocking: `stock`. Query baru `checklistStatus(period)` mengembalikan status efektif + `detail` (mis. "3 baris mutasi belum matched"). Mutation `setChecklistItem(period, key, done)` untuk item manual (ditolak pada periode Closed). `close` kini **digate**: ConvexError "Checklist tutup buku {period} belum selesai: …" selama ada item blocking yang belum hijau; snapshot checklist tersimpan = status saat tutup.
- UI: komponen `PeriodChecklistItems` di `components/finance/finance-sections.tsx` dipakai Finance Overview + tab Periods — badge "Otomatis" untuk item auto, item manual bisa diklik untuk centang (periode Open), detail kegagalan auto-check tampil amber.
- Verifikasi live: `checklistStatus 2027-01` → depreciation `done:false` ("1 aset belum didepresiasi" — AST0103, benar karena Run Depreciation belum pernah dijalankan); `close 2027-02` → **ditolak** dengan "Umur piutang & utang, DP & deposit, Penyusutan".

### Catatan desain yang diambil
- `bookValue` sekarang mencerminkan konsumsi nilai dari DUA mekanisme (penyusutan bulanan + biaya pakai). Keduanya sama-sama mengkredit GL 1510 — inkonsistensi dobel-hitung ini sudah ada sebelumnya di jurnal; perbaikan ini menyelaraskan sub-ledger ke GL, bukan mengubah jurnal. Kalau ke depan mau satu mekanisme saja, itu keputusan terpisah.
- Item checklist manual (aging, deposit, stok) tetap butuh konfirmasi manusia — itu memang sifatnya review, bukan bisa diverifikasi mesin.

## 7. Reset data (2 Jan 2027, sore)

Atas permintaan Bos: **seluruh data dihapus kecuali settings murni dan aset** — dieksekusi via mutation admin satu kali (file sementara, sudah dihapus lagi setelah push).

- **Dihapus:** 2 events, 2 customers, 3 vendors, 2 locations, 10 cash transactions, 23 jurnal, 5 vendor bills + seluruh tagihan/deposit/invoice terkait, 4 asset usages, 102 recovery targets, 1 periode akuntansi.
- **Aset dinormalisasi (103 aset dipertahankan):** `accumulatedDepreciation` → 0, `bookValue` → harga beli, `locationId` & `serialUnits.locationId` dikosongkan (tabel locations ikut terhapus), condition `in_use` → `available`.
- **Recovery targets dibuat ulang** via `backfillFromAssets` (102 target, progress 0) — sesuai auto-create baru.
- **Jurnal:** `derive.sync` membangun ulang hanya jurnal saldo awal (J2027010001). Buku mulai dari nol.
- **Settings utuh:** units 9, cost categories 10, item categories 8, cash accounts 2 (Kas Kecil + BCA), CoA 23 akun.

## 8. Dataset demo wedding (2 Jan 2027, malam)

Atas permintaan Bos: pengisian data demo lengkap pasca-reset — **12 vendor, 1 customer, 1 event wedding WD0003 budget Rp 75 jt**, lifecycle penuh sampai semua tagihan vendor lunas.

- **Customer:** Andini & Rangga Wijaya.
- **Vendor (12):** Flora Nusantara (florist), Panggung Grand Jaya (stage), Light Up Creative (lighting), Tenda Jaya Mandiri (tenda), Karpet Sinar Jaya (karpet), Soga Textile (kain), Katering Istana Rasa (catering), Dekorasi Pelangi (dekorasi), Sound System Pro (rental), Armada Carry Bros (transport), MC & Entertainment Nusantara (crew), Toko Habis Pakai Jaya (supplier).
- **Event WD0003:** Wedding, The Glass Pavilion BSD, 17 Jan 2027 (setup 16, teardown 18). Kontrak v1: original 78jt − diskon 3jt = **net 75jt**; termin DP 30% (22,5jt, jatuh tempo 5 Jan) + Pelunasan (52,5jt, 20 Jan). 9 budget lines total baseline 75jt.
- **Isi event:** 5 requirements, 4 consumables, 5 directCosts (katering 15jt, jasa bunga 4,8jt, upah MC/kru, transport, ATK), **13 asset usages** (out 16 Jan → return 18 Jan, condition good; total allocatedCost Rp 539.417 — recovery target & bookValue ikut terpotong), **3 rental orders** (tenda+kursi+meja 7,125jt DP 1,5jt; sound+LED 5,5jt DP 1jt — retur damaged potongan 200rb; panggung 4,5jt DP 1,5jt) semua retur 19 Jan, **3 PO → receipt billed** (florist 3,2jt, supplier 1,8jt, dekorasi 1,3jt).
- **Alur:** Confirm → DP 22,5jt (5 Jan, BCA) → semua biaya → Complete Service (17 Jan) → pelunasan 52,5jt (20 Jan) → **15 vendor bills dibayar lunas** (total Rp 55.475.000, campuran BCA & Kas Kecil). Deposit rental kembali 3,8jt (2 returned + 1 deducted 200rb).
- **Hasil akhir:** revenue 75jt, HPP 56.214.417, gross profit ±18,8jt. Invoice INV-WD0003 paid 75jt; customer deposit auto-cd applied; 0 tagihan menggantung; 52+ jurnal balance (semua Dr=Cr).
- **Catatan:** `budgetLines.actualTotal` (field derived) terisi per line; `actualAmount` tetap input manual (BETA-057). Actual per line tidak mencakup receipt PO (tidak punya budgetLineId) dan asset usage — selisih vs HPP ≈ Rp 7jt, by design.

### Dataset demo engagement (2 Jan 2027, lanjutan)

Event kedua: **ENG0001 — Engagement, Kevin & Michelle Tanuwijaya, Garden Terrace Hotel PIK, 14 Feb 2027** (setup 13, teardown 15). Budget **Rp 15 jt**.

- Kontrak v1: original 16jt − diskon 1jt = net 15jt; termin DP 50% (7,5jt) + pelunasan.
- 8 budget lines baseline 15jt; 5 requirements, 3 consumables, 6 directCosts (snack/coffee break 3,5jt, jasa instalasi 2jt, rangkaian bunga 1,2jt, upah MC+kru 1,2jt, transport 500rb).
- **16 asset usages** (out 13 Feb → retur 15 Feb), allocatedCost total Rp 383.150.
- **3 rental orders** (tenda+kursi 2,2jt DP 500rb; fairy lights+uplight 1,2jt DP 300rb; sound portable 800rb DP 200rb) — semua retur 15 Feb, deposit kembali penuh.
- **3 PO → receipt billed** (supplier 850rb, kain 600rb, dekorasi 1jt).
- Lifecycle sama: Confirm → DP 7,5jt (1 Feb) → Complete (14 Feb) → pelunasan 7,5jt (20 Feb) → **15 vendor bills lunas** (total Rp 12.475.000). Invoice INV-ENG0001 paid 15jt.
- **Hasil:** revenue 15jt, HPP 16.383.150 → **over budget ±1,38jt (gross profit negatif)** — sengaja dibiarkan sebagai data variance yang realistis; budget vs actual per line terlihat di event detail.
- Verifikasi: 0 tagihan menggantung (global), semua jurnal balance (112 entri).

### Dataset demo wedding kedua (2 Jan 2027, lanjutan)

Event ketiga: **WD0004 — Wedding, Putri & Aditya Pratama, Ballroom Aruna Loka Senayan, 24 Jan 2027** (setup 23, teardown 25). Budget **Rp 85 jt** — satu bulan yang sama dengan WD0003.

- Kontrak v1: original 90jt − diskon 5jt = net 85jt; termin DP 30% (25,5jt) + pelunasan 59,5jt.
- 9 budget lines baseline 85jt; 7 requirements, 5 consumables, 6 directCosts (katering 300 pax 18jt, jasa instalasi 4jt, rangkaian bunga 3jt, upah MC/band+kru 5jt, transport 1,5jt).
- **34 asset usages** (out 23 Jan → retur 25 Jan), allocatedCost total Rp 658.223 — mix properti dekorasi, artificial flowers, furnitur display.
- **4 rental orders** (tenda 20x20 + 150 kursi + meja + karpet 9,65jt DP 2jt; panggung 8x5m 5jt DP 1,5jt; lighting ballroom 4jt DP 1jt; sound line array 3jt DP 1jt — retur damaged potongan 300rb) semua retur 26 Jan.
- **3 PO → receipt billed** (supplier 1,5jt, kain 1,2jt, dekorasi 2,1jt).
- Lifecycle: Confirm → DP 25,5jt (5 Jan) → Complete (24 Jan) → pelunasan 59,5jt (28 Jan) → **18 vendor bills lunas** (total Rp 61.275.000). Invoice INV-WD0004 paid 85jt.
- **Hasil:** revenue 85jt, HPP 66.008.223 → gross profit ±18,99jt. 0 tagihan menggantung; 197 jurnal balance.

### Revisi kontrak ENG0001 — biaya tambahan (2 Jan 2027)

Atas permintaan Bos: customer ENG0001 (yang over-budget) dikenai **biaya tambahan Rp 3 jt**. Karena event sudah Completed, jalur yang benar adalah undo → revise → complete ulang:

1. `eventActions.stage undoComplete` → status kembali Confirmed, recognizedRevenue dibersihkan.
2. `eventActions.reviseContract` → contractVersions **v2**: original 19jt − diskon 1jt = **net 18jt** (notes: scope creep +3jt); termin baru DP 7,5jt (lunas) + Pelunasan 10,5jt (partial 7,5jt).
3. `eventActions.stage complete` (actionDate tetap 14 Feb) → recognizedRevenue = netValue v2 = **18jt**.
4. `financeOps.recordCustomerPayment` pelunasan **3jt** (22 Feb, BCA, ref TRF-ADD-ENG0001) → pas dengan sisa tagihan.

**Hasil:** INV-ENG0001 15jt → **18jt paid**; kedua termin Paid; profit event berubah dari **−1.383.150 → +1.616.850**. Jurnal complete:* terbit ulang sebesar 18jt di periode Feb — semua balance.

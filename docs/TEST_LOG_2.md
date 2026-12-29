# TEST LOG 2 — Rencana Dekorasi (Pengujian Beta Kedua)

- Tanggal sesi: 29 Desember 2026 (lanjutan sesi test pertama, browser session dan localStorage `renc:db:v1` yang SAMA, tanpa Reset Data di awal maupun akhir)
- Penguji: BETA (End-to-End Beta Tester)
- Aplikasi: Rencana Dekorasi, http://localhost:3000
- Acuan aturan bisnis: `docs/CATATAN_KERJA.md`
- Kode aplikasi tidak diubah. File ini terpisah dari `docs/TEST_LOG.md` (test pertama tidak diubah). Screenshot baru: `docs/screenshots/BETA2_*.png`, screenshot test pertama tetap dipakai untuk temuan yang sama.

> Catatan integritas: sesi ini sempat beberapa kali terputus karena gangguan koneksi provider, tetapi semua data yang tercantum di bawah adalah data yang benar-benar tersimpan di localStorage dan sudah diverifikasi ulang lewat layar aplikasi pada sesi yang sama.

---

## 1. Tujuan Test Kedua

Membuktikan apakah target owner tercapai: **semua fitur lengkap dan Reports serta Finance punya nilai nyata dari event yang sudah dijalankan.**

Cakupan wajib:
1. Master aset minimal 50 aset realistis (props + bunga artificial lengkap).
2. Satu event wedding besar dengan minimal 25–30 baris pemakaian aset, qty besar, banyak budget line.
3. Minimal 6–7 vendor dari jenis berbeda, masing-masing punya rental untuk event itu dan menempel ke budget line.
4. Minimal 6–8 direct cost per event yang menempel ke budget line.
5. Alur penuh: client → event → contract → DP → pelunasan → biaya → Complete Service → Reports (By Event, Profit & Loss, Balance Sheet) dan Finance (Overview, Journals, buku kas).
6. Semua fitur yang tidak bekerja / setengah jalan ditandai di matriks kelengkapan fitur.

---

## 2. Ringkasan Data Test Kedua

### 2.1 Master aset (menu Assets)

| Kategori | Jumlah aset | Keterangan |
|---|---|---|
| Bunga Artificial | 30 | Mawar (Merah, Putih, Dusty Pink, Kuning, Navy), Lily (Putih, Pink, Peach), Hydrangea (Putih, Biru, Lavender), Baby Breath (Putih, Cream), Eustoma (Putih, Ungu), Dahlia (Merah, Kuning), Peony (Pink, Putih, Coral), Tulip (Putih, Kuning), Anggrek (Putih, Ungu), Sunflower, Ranunculus Cream, Anthurium Merah, Lisianthus Putih, Gerbera Pink, Casablanca Putih |
| Lighting | 11 | Lampu dekorasi warm white 10m, LED spot, Par LED RGB, lampu gantung kaca, string fairy 5m, mortar stage, LED strip 5m, bollard taman, kristal gantung 60cm, smoke machine 900W, bubble maker |
| Struktur | 8 | Besi siku 4x4 & 5x5, besi hollow 2x4, papan panel plywood, papan panel melamin putih, tiang soko kayu 3m, tiang soko besi 3m & 4m |
| Karpet | 5 | Karpet merah 6x4 (dari test pertama), karpet putih, sakura pink, hijau tamu, aisle runner 10m |
| Kursi | 4 | Kursi Tiffany Gold (lama), Tiffany Silver, Futura lipat, kursi akad Tiffany Putih |
| Meja | 4 | Meja angpau kayu, meja angpau akrilik, meja akad putih ukir, meja bundar 120cm |
| Tenda | 3 | Rangka tenda 6x6 (lama), Tenda Roder 8x8m, Tenda Sarnafil 5x5m |
| Panggung | 3 | Panggung kayu 6x4 (lama), panggung kayu 8x4, panggung lipat 1.2x2.4 |
| Pedestal | 3 | Silinder putih 80cm, kubus akrilik 60cm, emas 90cm |
| Kain | 3 | Shifon cream, velvet maroon, satin champagne |
| Arch | 2 | Rangka arch hexagonal 3m, gapura bunga kering 2.5m |
| Backdrop | 2 | Backdrop kayu lipat 4x2.5m, backdrop kain satin 6x3m |
| Standing Flower | 2 | Besi tinggi 180cm, putih minimalis 150cm |
| Dekorasi | 1 | Standing flower putih (dari test pertama) |
| **Total** | **81 aset** | 5 aset test pertama + 12 aset lewat form Add Asset + 64 aset lewat Import Assets (CSV). Total nilai perolehan Rp 279.710.000 |

Catatan cara input: sesuai arahan owner di tengah sesi, 64 aset terakhir diimpor sekaligus lewat menu Assets → Import Assets (CSV). Kolom CSV yang tersedia hanya `nama, kategori, Qty, Unit Price, Durasi Pakai, Nilai Beli`, sehingga aset hasil impor tidak punya Lokasi, tanggal perolehan, umur ekonomis (bulan), maupun nilai residu; `Durasi Pakai` (yang dipakai untuk HPP pemakaian aset) terisi, sedangkan `Useful Life (months)` = 0.

### 2.2 Event besar WD004 — "Ayu & Reza", Wedding, 21 Nov 2026

| Komponen | Nilai |
|---|---|
| Customer | Ayu & Reza (dibuat lewat Event → Customers → Add Customer; telepon 0813-5555-7788; alamat Jl. Bukit Resik No. 12, Bandung) |
| Venue | The Trans Luxury Hotel Grand Ballroom, Bandung (setup 20 Nov, teardown 22 Nov 2026) |
| Kontrak | Rp 250.000.000, versi kontrak 1 (tanggal 15 Sep 2026), DP Rp 75.000.000 jatuh tempo 22 Sep 2026 + Pelunasan Rp 175.000.000 jatuh tempo 14 Nov 2026 |
| Status | Completed, Paid (totalPaid Rp 250.000.000), Posting: Draft, Cost Review: Draft |
| Budget line | 8 baris, total baseline Rp 140.000.000 (field Baseline Budget event diisi Rp 160.000.000 sehingga berbeda dari total budget line — perilaku sama seperti BETA-004 test pertama) |
| Pemakaian aset | **39 baris** (dari 81 aset master; 7 baris berbiaya Rp 0 karena batas `durasiPakai` aset sudah terlampaui), total biaya aset **Rp 7.500.694** |
| Rental vendor | 7 rental dari 7 vendor berbeda, total **Rp 79.500.000**, deposit **Rp 6.800.000** (semua status `reserved`, belum di-return) |
| Direct cost | **10 baris**, total **Rp 28.450.000** |
| Consumable | 0 baris (tidak diisi untuk WD004) |
| Pembayaran | DP Rp 75.000.000 (20 Sep 2026, ref TRF-BCA-0920-WD004) + Pelunasan Rp 175.000.000 (12 Nov 2026, ref TRF-BCA-1112-WD004) = Rp 250.000.000, Payment Status Paid |
| Complete Service | Recognized Revenue **Rp 250.000.000**, HPP diakui (`actualHpp`) **Rp 115.450.694**, laba kotor **Rp 134.549.306**, margin **53,8%** |

**Rincian 8 budget line WD004:**

| Kategori | Deskripsi | Baseline | Actual (setelah Complete) |
|---|---|---|---|
| Bahan Consumables | Bahan Dekorasi — Kain, Kawat, Lem, Lakban | 12.000.000 | 2.850.000 |
| Bahan Consumables | Bunga Fresh — Mawar, Lily, Hydrangea | 22.000.000 | 1.750.000 |
| Jasa Florist | Jasa Florist & Tim Rangkai | 18.000.000 | 10.900.000 |
| Upah Kru | Upah Kru Setup & Bongkar (24 orang) | 14.000.000 | 14.300.000 |
| Konsumsi Kru | Konsumsi Kru & Vendor Selama Produksi | 6.000.000 | 6.150.000 |
| Transportasi | Transportasi Logistik & Sewa Truk | 5.500.000 | 3.650.000 |
| Rental Barang | Rental Tenda, Panggung, Lighting, Karpet, Kain | 58.000.000 | 67.000.000 |
| Bahan Consumables | Bunga Artificial & Props Tambahan | 4.500.000 | 1.350.000 |
| Pemakaian Aset (baris sintetis) | Biaya pemakaian aset sendiri | - | 7.500.694 |
| **Total** | | **140.000.000** | **115.450.694** |

**Rincian 10 direct cost WD004 (total Rp 28.450.000):**

| Tgl | Budget line | Deskripsi | Nominal |
|---|---|---|---|
| 15 Nov 2026 | Bahan Dekorasi | Lakban, kawat, lem tembak, cat semprot & ATK dekorasi | 2.850.000 |
| 17 Nov 2026 | Bunga Fresh | Bunga fresh tambahan: baby breath, eucalyptus & daun ronce | 1.750.000 |
| 17 Nov 2026 | Jasa Florist | Jasa tim rangkai harian (3 perangkai x 3 hari) | 2.400.000 |
| 20 Nov 2026 | Upah Kru | Upah kru setup & bongkar 24 orang | 12.500.000 |
| 22 Nov 2026 | Upah Kru | Uang makan & lembur kru bongkar malam | 1.800.000 |
| 20 Nov 2026 | Konsumsi Kru | Air mineral, kopi & snack kru | 950.000 |
| 19 Nov 2026 | Transportasi | Sewa 2 truk logistik PP Bandung | 3.200.000 |
| 22 Nov 2026 | Transportasi | Parkir & tol kru | 450.000 |
| 16 Nov 2026 | Bunga Artificial & Props Tambahan | Busa, foam, tangkai & kawat tambahan props | 1.350.000 |
| 23 Nov 2026 | Rental Barang | Sewa forklift bongkar panggung | 1.200.000 |

**Rincian 7 rental WD004 (semua menempel ke budget line):**

| No | Vendor | Kategori vendor | Budget line | Total | Deposit | Status |
|---|---|---|---|---|---|---|
| RO202612003 | Cahaya Tenda & Roder Abadi (VND003) | rental | Rental Barang | 24.000.000 | 3.000.000 | reserved |
| RO202612004 | Panggung Kreasi Mandiri (VND004) | rental | Rental Barang | 22.000.000 | 2.000.000 | reserved |
| RO202612005 | Terang Lighting Jaya (VND005) | rental | Rental Barang | 11.500.000 | 1.000.000 | reserved |
| RO202612006 | Karpet & Kain Sumber Makmur (VND006) | supplier | Rental Barang | 4.500.000 | 500.000 | reserved |
| RO202612007 | Toko Kain Satin Bandung (VND007) | supplier | Rental Barang | 3.800.000 | 300.000 | reserved |
| RO202612008 | Pasar Bunga Lembang (VND002) | florist | Jasa Florist | 8.500.000 | 0 | reserved |
| RO202612009 | Catering Dapur Sunda (VND008) | supplier | Konsumsi Kru | 5.200.000 | 0 | reserved |

**Rincian 39 pemakaian aset WD004** (semua qty besar, keluar 18 Nov 2026, kembali 23 Nov 2026, status `reserved`, kondisi "Not inspected" karena tanggal aktual tidak mengubah status):

- Tenda & panggung: AST036 Rangka Tenda Roder 8x8m x2, AST037 Tenda Sarnafil 5x5m x2, AST038 Panggung Kayu 8x4m x2, AST039 Panggung Lipat 1.2x2.4 x4
- Backdrop & arch: AST029 Backdrop Kayu Lipat x6, AST030 Backdrop Kain Satin x6, AST028 Rangka Arch Hexagonal x2, AST056 Gapura Bunga Kering x2
- Standing flower & pedestal: AST031 x8, AST032 x8, AST033 x6, AST034 x4, AST035 x4
- Meja & kursi: AST020 Meja Angpau Kayu x2, AST021 Meja Akad Putih Ukir x2, AST022 Kursi Akad Tiffany Putih x2, AST043 Kursi Tiffany Silver x60
- Karpet & kain: AST040 x6, AST041 x4, AST055 Aisle Runner x2, AST047 x8, AST048 x6, AST049 x8
- Lighting & efek: AST050 LED Strip x20, AST014 Lampu Warm White x12, AST015 LED Spot x12, AST017 Lampu Gantung Kaca x6, AST052 Kristal Gantung x4, AST053 Smoke Machine x2, AST054 Bubble Maker x2
- Struktur: AST026 Tiang Soko Kayu x6, AST027 Tiang Soko Besi x6, AST006 Besi Siku 4x4 x8
- Bunga artificial: AST057 Mawar Merah x120, AST058 Mawar Putih x80, AST062 Lily Putih x40, AST063 Lily Pink x30, AST065 Hydrangea Putih x30, AST068 Baby Breath Putih x50

### 2.3 Keadaan localStorage setelah test kedua

| Koleksi | Jumlah | Keterangan |
|---|---|---|
| customers | 5 | 4 dari test pertama (termasuk 1 duplikat sengaja) + Ayu & Reza |
| vendors | 10 | VND001–VND002 dari test pertama + 8 vendor baru (VND003–VND010) |
| events | 4 | WD001, EN002 (Cancelled), EN003, WD004 (Completed) |
| assets | 81 | lihat 2.1 |
| assetUsages | 46 | 7 dari test pertama + 39 WD004 |
| rentalOrders | 9 | 2 dari test pertama + 7 WD004 |
| cashTransactions | 5 | DP WD001 25,5 jt, Pelunasan WD001 59,5 jt, DP EN002 8 jt, DP WD004 75 jt, Pelunasan WD004 175 jt |
| journalEntries | 0 | tetap kosong |
| customerDeposits / customerInvoices / vendorDeposits / vendorBills | 0 | tetap kosong |
| purchaseOrders / receipts / accountingPeriods / maintenanceJobs / depreciationEntries / recoveryTargets | 0 | tidak diuji di test kedua |

Vendor baru: VND003 Cahaya Tenda & Roder Abadi (rental), VND004 Panggung Kreasi Mandiri (rental), VND005 Terang Lighting Jaya (rental), VND006 Karpet & Kain Sumber Makmur (supplier), VND007 Toko Kain Satin Bandung (supplier), VND008 Catering Dapur Sunda (supplier), VND009 Bengkel Besi Sinar Jaya (supplier), VND010 Logistik Trans Bandung (transport).

---

## 3. Angka Laporan Akhir (diverifikasi ulang di layar)

### 3.1 Reports → By Event

- Contract Value Rp 400.000.000 (4 event) · Recognized Revenue Rp 355.000.000 · Recognized COGS Rp 140.025.694 · Gross Profit Rp 214.974.306 · Margin 60,6%

| Code | Customer | Status | Contract Value | Recognized Revenue | HPP | Margin |
|---|---|---|---|---|---|---|
| WD001 | Ratna & Dimas | Completed | 85.000.000 | 85.000.000 | 22.875.000 | 73,1% |
| EN002 | Nadia & Fajar | Cancelled | 40.000.000 | 0 | 0 | — |
| EN003 | Bima & Sinta (uji edge) | Completed | 25.000.000 | 20.000.000 | 1.700.000 | 91,5% |
| WD004 | Ayu & Reza | Completed | 250.000.000 | 250.000.000 | 115.450.694 | 53,8% |

- Untuk WD004: Revenue Rp 250.000.000 − HPP Rp 115.450.694 = laba kotor Rp 134.549.306; margin 134.549.306 / 250.000.000 = 53,8%. Angka ini konsisten dengan tab Actuals & COGS WD004 dan Dashboard ("Gross Profit Margin 60,6% · Rp 214.974.306"). Screenshot: `docs/screenshots/BETA2_by_event_wd004.png`.

### 3.2 Reports → Profit & Loss

- Revenue Rp 0 · HPP Rp 0 · Gross Profit Rp 0 · Margin — · Overhead Operasional Rp 0 · Depreciation Expense Rp 0 · Net Profit for Period Rp 0. Banner "Depreciation Reconciliation: July depreciation of Rp1,000,000..." tetap muncul padahal tidak ada entri penyusutan. Screenshot: `docs/screenshots/BETA2_profit_loss_nol.png`.

### 3.3 Reports → Balance Sheet

- Total Assets Rp 0 · Total Liabilitas Rp 0 · Total Ekuitas Rp 0 · "Assets = Liabilities + Equity (balanced) Rp 0 = Rp 0 + Rp 0", "As of Jul 31, 2026". Tidak ada akun aset, hanya "39999 - Laba Periode Berjalan Rp 0".

### 3.4 Reports → Cash Flow

- Operating Cash Flow Rp 33.500.000 · Net Cash Increase Rp 33.500.000 · Opening Balance Rp 160.000.000 · Ending Balance Rp 193.500.000 · Bank BCA Rp 183.500.000 · Kas Operasional Rp 10.000.000.
- **Cash Funding Projection masih mencantumkan "10 Sep 2026 EN002 — Pelunasan Rp 32.000.000"** untuk event yang sudah dibatalkan, dan "20 Agu 2026 WD001 — Pelunasan Rp 59.500.000" yang sudah dibayar.

### 3.5 Reports → Aging & Assets & Recovery

- Aging: Open Receivables Rp 0, Open Customer Deposits Rp 0, Payables & Accruals Rp 0, Vendor Deposits Rp 0 walau ada DP masuk Rp 108.500.000 dan 7 rental dengan deposit Rp 6.800.000.
- Assets & Recovery: Acquisition Cost Rp 279.710.000 (81 aset tetap), Accumulated Depreciation Rp 0, Book Value Rp 279.710.000, Target Achieved 0, Depreciation Schedule kosong, Cost Recovery kosong.

### 3.6 Finance → Overview, Transactions, Payables & Deposits, Journals

- Overview: Total Cash Position Rp 193.500.000 ("Balance as of Jul 31, 2026") · Recognized Revenue Rp 0 ("July 2026 period") · HPP Rp 0 · Gross Profit Rp 0 · Margin — · Open Receivables & Payables Rp 0 · Open Customer Deposits Rp 0.
- Balance by Account: Bank BCA Rp 183.500.000, Kas Operasional Rp 10.000.000.
- Recent Transactions: 5 transaksi (Pelunasan WD004 +Rp 175.000.000, DP WD004 +Rp 75.000.000, Pelunasan WD001 +Rp 59.500.000, DP EN002 +Rp 8.000.000, DP WD001 +Rp 25.500.000) semua Posted.
- Payables & Deposits: Vendor Payables Rp 0 (0 open bills), Vendor Deposits Rp 0 (0 held deposits, tabel "No vendor deposits.").
- Journals: "No results." (0 jurnal).

---

## 4. Ringkasan Temuan Baru (BETA-011 dst.)

| ID | Modul | Keparahan | Ringkasan |
|---|---|---|---|
| BETA-011 | Assets (Import CSV) | High | Import CSV tidak mengisi Lokasi, tanggal perolehan, umur ekonomis, nilai residu; HPP aset impor bergantung pada `durasiPakai` yang tidak bisa diedit lewat form Edit Asset; aset impor ber-Qty >1 otomatis jadi Group/Lot tanpa pilihan tracking; kode aset melompati nomor |
| BETA-012 | Assets / Event | High | HPP pemakaian aset dipotong per baris (1 baris = 1 kali pakai) dan dihitung dari harga perolehan penuh, bukan per unit/qty: 7 dari 39 baris WD004 berbiaya Rp 0 walau qty besar, total HPP aset hanya Rp 7.500.694 dari aset bernilai Rp 279.710.000; tidak ada peringatan/diagnostik |
| BETA-013 | Event / Assets | High | Event Completed dengan 39 pemakaian aset tetap berstatus Reserved dan "Not inspected"; aset tidak pernah kembali ke status tersedia; tidak ada aksi massal tandai kembali/keluar; tanggal aktual tidak mengubah status |
| BETA-014 | Documents / Sertifikat | High | Tidak ada fitur cetak/unduh dokumen bisnis: Invoice pelanggan, kwitansi DP/pelunasan, tanda terima sewa, berita acara serah terima aset, faktur/purchase order vendor; tidak ada tombol cetak di tab Invoices & Payments maupun Purchasing |
| BETA-015 | Event / Loyalty | Medium | Tidak ada modul CRM pelanggan: riwayat event per client tidak dari satu tempat (hanya daftar Customers dengan total kontrak), tidak ada catatan kontak/lead/reminder tindak lanjut, tidak ada field referral/sumber acara |
| BETA-016 | Finance / Rentals | High | Alur uang keluar tidak lengkap: 7 rental WD004 Rp 79,5 jt dan 10 direct cost Rp 28,45 jt tidak membuat transaksi kas, utang vendor, atau penerimaan barang; Purchasing → Orders/Receipts 0, Finance Payables Rp 0; tidak ada pembayaran vendor/pelunasan utang ke vendor dari aplikasi |
| BETA-017 | Reports / Finance | High | Users tidak bisa memilih rentang tanggal atau periode laporan: By Event & Cash Flow hanya total sepanjang masa, Profit & Loss & Balance Sheet hardcode Juli 2026, Finance Overview "July 2026 period"; tidak ada filter per event/periode |
| BETA-018 | Assets | Medium | Tidak ada ekspor data master/mutasi aset (CSV/Excel) dan tidak ada impor untuk koleksi selain aset; Depreciation Schedule & Cost Recovery kosong walau 81 aset punya harga perolehan; tidak ada pembuatan jadwal penyusutan otomatis |
| BETA-019 | Event / Master | Medium | Field "Baseline Budget" event tidak sinkron dengan total budget line (WD004 160 jt vs 140 jt) dan tidak ada validasi saat simpan; Budget line bisa melebihi baseline tanpa peringatan terkunci di awal; tidak ada nomor invoice/penawaran |
| BETA-020 | Purchasing (Vendor) | Medium | Kategori vendor hanya 5 (florist/rental/supplier/transport/crew) sehingga vendor spesialis (tenda, panggung, lighting, karpet, kain) terpaksa masuk rental/supplier; tidak ada pemblokiran hapus vendor/aset yang sedang dipakai; data vendor tidak punya NPWP/bank/limit kredit |

**Jumlah per keparahan (temuan baru):** Critical 0 · High 6 · Medium 4 · **Total 10 temuan baru (BETA-011–BETA-020)**

**Temuan test pertama yang masih terbuka dan terkonfirmasi ulang di sesi ini:** BETA-001 (P&L/Neraca/Finance Rp 0), BETA-002 (HPP basi pasca-Complete), BETA-003 (pembatalan/DP hangus), BETA-004 (tanggal rencana aset), BETA-005 (return rental tanpa potongan/return sebagian), BETA-006 (status term pembayaran & deposit pelanggan), BETA-007 (edit kontrak pasca-Complete), BETA-008 (customer duplikat), BETA-009 (baris placeholder langsung tersimpan), BETA-010 (periode hardcode Juli 2026).

---

## 5. Detail Temuan Baru

### BETA-011 — Import CSV aset tidak lengkap datanya dan tidak bisa dilengkapi lewat Edit Asset
- **Tanggal:** 29 Des 2026
- **Modul:** Assets → Import Assets (CSV), Edit Asset
- **Langkah reproduksi:**
  1. Siapkan CSV berisi 64 aset (nama, kategori, Qty, Unit Price, Durasi Pakai, Nilai Beli) lalu impor lewat Assets → Import Assets (CSV).
  2. Buka salah satu aset hasil impor (misal AST036 Tenda Roder 8x8m) → Edit Assets.
  3. Lihat kolom Location, Purchase Date, Useful Life (months), Residual Value, dan Tracking.
- **Hasil diharapkan:** Hasil impor mengisi master aset lengkap: lokasi gudang, tanggal perolehan, umur ekonomis, nilai residu; pengguna bisa memilih tracking unit vs lot; `durasiPakai` bisa diisi/diedit lewat form Edit Asset.
- **Hasil aktual:** 64 aset hasil impor memiliki `locationId: ""`, `acquisitionDate: ""`, `usefulLifeMonths: 0`, `residualValue: 0`, `monthlyDepreciation: 0`, `unit: "unit"`, `tracking` dipaksa `lot` untuk Qty > 1. `durasiPakai` dan `unitPrice` terisi, tetapi **tidak ada field durasiPakai di form Add/Edit Asset** (hanya ada di CSV), sehingga pengguna tidak bisa memperbaiki nilai durasi lewat UI. Aset yang dibuat lewat form tidak punya `durasiPakai` sehingga biaya pemakaiannya Rp 0 (lihat BETA-012). Kode aset dari impor melompati nomor: aset form AST006 lalu hasil impor AST012 (AST007–AST011 kosong).
- **Keparahan:** High — master aset 81 record tampak lengkap di daftar, tetapi 64 di antaranya tidak lengkap untuk penyusutan, lokasi, dan perbaikan HPP.
- **Screenshot:** —

### BETA-012 — HPP pemakaian aset dihitung per baris, bukan per unit/qty; baris kelebihan durasi jadi Rp 0
- **Tanggal:** 29 Des 2026
- **Modul:** Event → Actuals & COGS, Assets → Reservation & Usage
- **Langkah reproduksi:**
  1. Di WD004, buat 39 baris pemakaian aset termasuk qty besar (misal Kursi Tiffany Silver qty 60, Mawar Artificial Merah qty 120, Tenda Roder 8x8m qty 2).
  2. Buka tab Actuals & COGS baris "Pemakaian Aset".
  3. Bandingkan dengan harga perolehan dan `durasiPakai` tiap aset di localStorage.
- **Hasil diharapkan:** Biaya pemakaian aset proporsional terhadap qty unit yang dipakai (misal harga perolehan / durasi pakai × jumlah unit terpakai), atau minimal biaya per unit yang jelas; baris yang tidak bisa dihitung diberi peringatan.
- **Hasil aktual:** `applyAssetUsageCosts` mengalokasikan `acquisitionCost / durasiPakai` per BARIS (sekali pakai), tanpa memperhitungkan qty. Contoh: AST036 (perolehan Rp 44.000.000, durasi 36) qty 2 → Rp 1.222.222; AST043 (Rp 5.200.000, durasi 20) qty 60 → Rp 260.000; AST057 (Rp 1.600.000, durasi 36) qty 120 → Rp 44.444. Setelah 39 baris, 7 aset yang jumlah barisnya melebihi `durasiPakai` mendapat biaya **Rp 0**: AST020 Meja Angpau Kayu (qty 2), AST021 Meja Akad Putih Ukir (qty 2), AST022 Kursi Akad Tiffany Putih (qty 2), AST014 Lampu Warm White (qty 12), AST015 LED Spot (qty 12), AST017 Lampu Gantung Kaca (qty 6), AST006 Besi Siku 4x4 (qty 8) — tanpa peringatan apa pun di layar. Total HPP aset WD004 Rp 7.500.694 dari aset bernilai perolehan Rp 279.710.000; 81 aset di Assets & Recovery menunjukkan Book Value penuh Rp 279.710.000 dan Accumulated Depreciation Rp 0.
- **Keparahan:** High — HPP event besar tidak realistis (aset mahal dengan qty besar dihitung sekali pakai), dan 7 aset yang dipakai malah nol biaya sehingga margin terlalu tinggi.
- **Screenshot:** — (angka diverifikasi di tab Actuals & COGS WD004 dan localStorage)

### BETA-013 — Aset event Completed tidak pernah dikembalikan; status tetap Reserved/"Not inspected"
- **Tanggal:** 29 Des 2026
- **Modul:** Event → Items & Rentals (Asset Reservation & Usage), Assets → Reservation & Usage
- **Langkah reproduksi:**
  1. WD004 dengan 39 baris pemakaian, isi tanggal Keluar 18 Nov 2026 dan Kembali 23 Nov 2026.
  2. Klik Complete Service (event selesai 21 Nov 2026, aset sudah kembali 23 Nov).
  3. Buka Assets → Reservation & Usage dan asset detail tiap aset.
- **Hasil diharapkan:** Saat Complete Service (atau minimal lewat aksi massal "Tandai Kembali Semua"), semua pemakaian berubah menjadi Returned, kondisi tercatat (Good/Damaged/Lost), dan qty aset tersedia lagi untuk event lain.
- **Hasil aktual:** Semua 39 pemakaian WD004 tetap berstatus `reserved` di localStorage; kolom Kondisi "Not inspected"; mengisi tanggal Kembali lewat sel tanggal tidak mengubah status (hanya dropdown status manual per baris yang bisa). Tidak ada tombol aksi massal di tabel pemakaian. Akibatnya `markConflicts` akan menganggap aset masih terpakai untuk booking lain di tanggal yang sama (kapasitas tidak pernah dilepas), dan laporan aset tidak pernah menunjukkan aset "in use" yang selesai.
- **Keparahan:** High — siklus hidup aset (keluar → kembali → tersedia) tidak berjalan otomatis dan tidak bisa ditutup massal untuk event besar.
- **Screenshot:** —

### BETA-014 — Tidak ada fitur cetak/unduh dokumen bisnis
- **Tanggal:** 29 Des 2026
- **Modul:** Event → Invoices & Payments; Purchasing; Finance; Reports
- **Langkah reproduksi:**
  1. Buka WD004 (Paid, kontrak Rp 250.000.000, DP Rp 75.000.000, pelunasan Rp 175.000.000).
  2. Cari tombol cetak/unduh invoice, kwitansi, purchase order, atau berita acara serah terima.
  3. Periksa semua tab Event, Purchasing, Finance.
- **Hasil diharapkan:** Setiap transaksi bisnis menghasilkan dokumen yang bisa dicetak/diunduh: invoice pelanggan (dari kontrak + termin), kwitansi pembayaran, purchase order ke vendor, berita acara serah terima aset, dan rekap per event.
- **Hasil aktual:** Tidak ada satu pun tombol cetak/unduh di Invoices & Payments (hanya tabel "Event Payments" dengan kolom Date, Description, Type, Amount, Reference). Purchasing tidak punya modul PO yang bisa dicetak (0 PO). Satu-satunya tombol "Export" ada di Reports, itu pun hanya tombol tanpa hasil yang bisa diverifikasi (tidak diuji isi unduhannya). Tidak ada fitur nominasi/desain/invoice PDF.
- **Keparahan:** High — dekorator tidak bisa menagih atau memberi bukti ke pelanggan/vendor dari aplikasi; target "semua fitur lengkap" tidak terpenuhi.
- **Screenshot:** —

### BETA-015 — Tidak ada modul CRM pelanggan
- **Tanggal:** 29 Des 2026
- **Modul:** Event → Customers
- **Langkah reproduksi:**
  1. Buka Event → Customers.
  2. Periksa kolom dan aksi yang tersedia (Name, Phone, Address, Total Contract Value, Add Customer).
- **Hasil diharapkan:** Data pelanggan terhubung ke riwayat event, sumber lead/referral, catatan, dan aksi tindak lanjut (telepon, meeting, kirim penawaran) untuk bisnis dekorasi.
- **Hasil aktual:** Customers hanya daftar statis nama/telepon/email/alamat + total nilai kontrak; tidak ada detail pelanggan (klik nama tidak membuka profil), tidak ada sumber acara/referral, tidak ada catatan atau reminder, tidak ada penawaran (quotation) sebelum kontrak. Duplikat pelanggan tetap diterima (BETA-008).
- **Keparahan:** Medium — belum ada pengelolaan hubungan pelanggan.
- **Screenshot:** —

### BETA-016 — Tidak ada alur uang keluar ke vendor dan pembelian langsung
- **Tanggal:** 29 Des 2026
- **Modul:** Purchasing (Orders, Receipts, Vendors), Finance (Transactions, Payables & Deposits), Event (Items & Rentals, Actuals & COGS)
- **Langkah reproduksi:**
  1. Di WD004, catat 7 rental vendor Rp 79.500.000 (deposit Rp 6.800.000) dan 10 direct cost Rp 28.450.000.
  2. Buka Purchasing → Overview, Orders, Receipts, Vendors.
  3. Buka Finance → Transactions, Payables & Deposits, Overview.
- **Hasil diharapkan:** Rental dan pembelian langsung menciptakan komitmen/utang vendor yang terlihat di Purchasing dan Finance (PO/receipt/vendor bill), pembayaran ke vendor bisa dicatat, dan saldo kas ikut berkurang; deposit rental tercatat sebagai "Open Vendor Deposits".
- **Hasil aktual:** `purchaseOrders`, `receipts`, `vendorBills`, `vendorDeposits` semuanya 0. Purchasing Overview: Total Orders 0, Unbilled Receipts 0, Open Vendor Deposits Rp 0. Finance Payables & Deposits: Vendor Payables Rp 0, Vendor Deposits Rp 0, "No vendor deposits." Cash Transactions hanya 5 penerimaan pelanggan (tidak ada pengeluaran kas sama sekali walau HPP diakui Rp 115.450.694 dan biaya nyata sudah dikeluarkan untuk 7 vendor + 10 direct cost). Tidak ada tombol "Bayar Vendor" di halaman vendor/rental. Vendor page menampilkan "Open Payables Rp 0".
- **Keparahan:** High — setengah siklus keuangan (uang keluar) tidak ada, sehingga laba kotor/laba bersih tidak pernah mencerminkan kas keluar dan utang vendor tidak terlacak.
- **Screenshot:** —

### BETA-017 — Laporan tidak punya filter periode/rentang tanggal; periode hardcode Juli 2026
- **Tanggal:** 29 Des 2026
- **Modul:** Reports (semua tab), Finance → Overview
- **Langkah reproduksi:**
  1. Jalankan event Agustus–November 2026 (WD001 Agustus, WD004 November).
  2. Buka Reports → Profit & Loss, Balance Sheet, Cash Flow, By Event; Finance → Overview.
  3. Cari kontrol pilih bulan/tanggal/periode.
- **Hasil diharapkan:** Pengguna bisa memilih periode (bulan/kuartal/tahun/rentang tanggal) dan melihat laporan per event.
- **Hasil aktual:** Tidak ada kontrol periode di UI. Profit & Loss memanggil `getProfitLoss(db, "2026-07")`, Balance Sheet `getBalanceSheet(db, "2026-07-31")` dengan label "As of Jul 31, 2026"; Finance Overview "Balance as of Jul 31, 2026" / "July 2026 period"; banner "Depreciation Reconciliation July depreciation of Rp1,000,000..." selalu tampil. By Event dan Cash Flow tidak punya filter tanggal sama sekali (total sepanjang masa). Akibatnya transaksi Juli–November 2026 tidak bisa dilihat per periode.
- **Keparahan:** High (berkaitan BETA-010 pertama, kini terbukti berpengaruh ke semua laporan)
- **Screenshot:** `docs/screenshots/BETA2_profit_loss_nol.png`

### BETA-018 — Asset Report tanpa ekspor, penyusutan & cost recovery kosong
- **Tanggal:** 29 Des 2026
- **Modul:** Reports → Assets & Recovery; Assets → Depreciation, Cost Recovery, Maintenance
- **Langkah reproduksi:**
  1. Dengan 81 aset (55 di antaranya punya Useful Life 12–36 bulan lewat form), buka Reports → Assets & Recovery, Assets → Depreciation, Assets → Cost Recovery, Assets → Maintenance.
- **Hasil diharapkan:** Jadwal penyusutan otomatis terbentuk untuk aset dengan umur ekonomis, Akumulasi Penyusutan & Book Value terhitung per bulan, target cost recovery bisa dibuat per aset/event, dan laporan aset bisa diekspor.
- **Hasil aktual:** Accumulated Depreciation Rp 0, Book Value = Acquisition Cost Rp 279.710.000, Depreciation Schedule "No data yet.", Target Achieved 0, Cost Recovery kosong, Maintenance kosong. `depreciationEntries`, `recoveryTargets`, `maintenanceJobs` semuanya 0. Tidak ada tombol ekspor laporan aset. (Tombol "Export Asset Report" ada di layar tetapi tidak ada respons yang terverifikasi.)
- **Keparahan:** Medium — fitur penyusutan & cost recovery hanya kerangka.
- **Screenshot:** —

### BETA-019 — Baseline Budget event tidak sinkron dengan budget line; tidak ada kontrol nomor dokumen
- **Tanggal:** 29 Des 2026
- **Modul:** Event (Create/Edit Event, Budget)
- **Langkah reproduksi:**
  1. Buat WD004 dengan Baseline Budget Rp 160.000.000 di form Create Event.
  2. Tambahkan 8 budget line dengan total baseline Rp 140.000.000.
  3. Buka tab Budget dan Actuals & COGS.
- **Hasil diharapkan:** Field Baseline Budget mengikuti total budget line (atau ada selisih yang ditampilkan/diingatkan); nomor kontrak/penawaran/invoice tersedia untuk dokumen bisnis.
- **Hasil aktual:** `event.budgetBaseline` Rp 160.000.000 tetapi tab Budget "Baseline Rp 140.000.000" (total baris). Tab Actuals & COGS "Baseline Budget Rp 160.000.000" sehingga selisih Rp 20.000.000 tidak konsisten antar tab. Tidak ada field nomor kontrak/penawaran/invoice di form Event maupun Contract; kontrak hanya punya versi, bukan nomor.
- **Keparahan:** Medium
- **Screenshot:** —

### BETA-020 — Master vendor terbatas 5 kategori; tidak ada perlindungan hapus/data bisnis vendor
- **Tanggal:** 29 Des 2026
- **Modul:** Purchasing → Vendors
- **Langkah reproduksi:**
  1. Tambah vendor spesialis tenda, panggung, lighting, karpet & kain (VND003–VND007) lewat form Add Vendor.
  2. Lihat pilihan Category yang tersedia.
- **Hasil diharapkan:** Kategori vendor sesuai kebutuhan dekorasi (tenda, panggung, lighting, karpet, kain, florist, katering, transport, crew) dan data vendor mencakup kontak lengkap (NPWP, rekening, termin pembayaran) untuk pembayaran.
- **Hasil aktual:** Category hanya florist/rental/supplier/transport/crew; Cahaya Tenda, Panggung Kreasi, Terang Lighting dipaksa masuk "rental"; Karpet & Kain Makmur, Toko Kain Satin, Catering Dapur Sunda masuk "supplier". Tidak ada field NPWP/rekening/termin. Tidak ada aksi hapus/blokir vendor; tidak ada pencegahan vendor dihapus saat masih punya rental.
- **Keparahan:** Medium
- **Screenshot:** —

---

## 6. Matriks Kelengkapan Fitur

Status: **Bekerja** (fungsi utama berjalan dan hasilnya benar), **Sebagian** (ada tapi tidak lengkap/bermasalah), **Tidak Ada** (belum tersedia).

| Fitur | Status | Bukti | Dampak ke target owner |
|---|---|---|---|
| Reset Data & seed master (CoA, kategori, satuan, lokasi) | Bekerja | Reset di test pertama mengosongkan `renc:db:v1` dan memulihkan seed | Fondasi data bersih terbukti |
| Master Customer (tambah, daftar) | Sebagian | 5 customer tersimpan; duplikat diterima (BETA-008); tidak ada profil/detail/riwayat per client (BETA-015) | Data client ada, tapi CRM tidak lengkap |
| Master Aset via form | Sebagian | 17 aset via form (AST001–AST022); form punya qty, harga beli, umur ekonomis, lokasi, kondisi; tetapi **tidak ada field Durasi Pakai** (hanya di CSV) | Aset bisa dibuat, tapi HPP pemakaian aset dari form selalu Rp 0 |
| Master Aset via Import CSV (banyak sekaligus) | Sebagian | 64 aset terimpor; kolom terbatas (tanpa lokasi/tanggal/umur/residu), tracking dipaksa lot (BETA-011) | 81 aset cepat dibuat, tapi 64 tidak lengkap untuk penyusutan & audit |
| Kategori aset & props (besi siku, papan panel, tiang soko, lampu, meja angpau, meja akad, kursi akad, standing flower, pedestal, arch, backdrop, karpet, tenda, panggung, kain, bunga artificial) | Bekerja | 81 aset dalam 14 kategori (lihat 2.1) | Master aset realistis tercapai |
| Master Vendor | Sebagian | 10 vendor tersimpan; hanya 5 kategori bawaan (BETA-020); tanpa NPWP/rekening | Vendor tercatat, kategori kurang spesifik |
| Event: Create, Edit, kontrak & termin, Confirm Contract | Bekerja | WD004 dibuat, kontrak Rp 250 jt v1, termin DP 75 jt + pelunasan 175 jt, status Confirmed → Completed | Alur penjualan jalan |
| Event: Budget line banyak | Bekerja | 8 budget line WD004, baseline Rp 140 jt, kategori & nominal tersimpan | Perencanaan biaya per kategori jalan |
| Event: Consumable, Direct Cost, Rental | Sebagian | 10 direct cost Rp 28,45 jt dan 7 rental Rp 79,5 jt tersimpan & menempel ke budget line; tetapi transaksi/biaya tidak tercatat di Purchasing/Finance (BETA-016) | Biaya event bisa dicatat di event, tapi tidak mengalir ke keuangan/pembelian |
| Pemakaian aset di event (reservasi & qty besar) | Sebagian | 39 baris WD004, qty besar; tetapi tanggal rencana default hari ini, status tidak otomatis Returned, tidak ada aksi massal (BETA-004, BETA-013) | Event besar bisa dicatat, tapi siklus kembali aset tidak terkelola |
| Deteksi bentrok jadwal aset | Sebagian | Bekerja matematis terhadap qty & rentang tanggal rencana; tetapi memakai tanggal rencana yang default hari ini (BETA-004) | Fitur kunci rental belum bisa dipercaya |
| Biaya pemakaian aset (HPP aset) | Sebagian | Total Rp 7.500.694 dari 39 baris; 7 baris Rp 0; bukan per unit (BETA-012) | HPP event besar tidak realistis |
| Pembayaran pelanggan (DP, Pelunasan) | Sebagian | DP 75 jt + pelunasan 175 jt → Paid, kas bertambah; tetapi termin tetap "Unpaid", tidak ada customerDeposits/invoices (BETA-006) | Kas masuk tercatat, status dokumen tidak |
| Complete Service & pengakuan pendapatan | Bekerja | WD004: Recognized Revenue Rp 250 jt, `actualHpp` Rp 115.450.694, margin 53,8% | Pendapatan & HPP per event terakui |
| Pengakuan HPP otomatis setelah biaya berubah | Sebagian | `actualHpp` hanya dihitung saat Complete; biaya tambahan pasca-Complete tidak masuk laporan (BETA-002) | Laporan bisa basi |
| Reports → By Event | Bekerja | Tabel 4 event, angka konsisten dengan tab Actuals & COGS WD004 (BETA2_by_event_wd004.png) | Ringkasan profitabilitas per event nyata |
| Reports → Profit & Loss | Tidak Ada (nilai) | Revenue/HPP/Gross Profit/Net Profit semua Rp 0 (BETA-001, BETA2_profit_loss_nol.png) | Laporan laba rugi utama tidak bernilai |
| Reports → Balance Sheet | Tidak Ada (nilai) | Total Aset/Liabilitas/Ekuitas Rp 0, "balanced 0 = 0 + 0" walau kas Rp 193,5 jt | Neraca tidak bisa dipakai |
| Reports → Cash Flow | Sebagian | Saldo kas benar Rp 193,5 jt; tetapi proyeksi masih mencantumkan EN002 batal & WD001 yang sudah dibayar, tanpa filter tanggal | Arus kas riil benar, proyeksi salah |
| Reports → Aging | Tidak Ada (nilai) | Open Receivables 0, Deposits 0 walau DP Rp 108,5 jt & piutang EN003 Rp 20 jt | Tidak bisa menagih |
| Reports → Assets & Recovery (depresiasi, cost recovery) | Tidak Ada (nilai) | Accumulated Depreciation Rp 0, Depreciation Schedule & Cost Recovery kosong (BETA-018) | Nilai aset & penyusutan tidak terkelola |
| Finance → Overview | Sebagian | Total Cash Position Rp 193,5 jt & 5 transaksi benar; Recognized Revenue/HPP/Gross Profit Rp 0, "July 2026 period" (BETA-001, BETA-017) | Ringkasan finance tidak sinkron dengan Reports By Event |
| Finance → Transactions (buku kas) | Sebagian | 5 penerimaan pelanggan Posted; tidak ada transaksi pengeluaran (BETA-016) | Buku kas hanya sisi masuk |
| Finance → Journals | Tidak Ada | 0 jurnal, "No results."; tidak ada auto-journal dari transaksi (BETA-001) | Tidak ada jejak akuntansi double-entry |
| Finance → Payables & Deposits | Tidak Ada (nilai) | Vendor Payables Rp 0, Vendor Deposits Rp 0 walau 7 rental Rp 79,5 jt + deposit Rp 6,8 jt (BETA-016) | Utang & deposit vendor tidak terlacak |
| Finance → Receivables & DP | Tidak Ada (nilai) | CustomerDeposits & invoices 0 walau DP Rp 108,5 jt (BETA-006) | Piutang & DP pelanggan tidak terlacak |
| Purchasing → Orders / Receipts / PO | Tidak Ada (alur) | 0 PO, 0 receipt; tidak ada pembuatan PO dari event/rental | Pembelian ke vendor tidak terdokumentasi |
| Purchasing → Rentals | Sebagian | 9 rental tercatat & menempel budget line; Record Return tidak menyimpan potongan/deposit (BETA-005); 7 rental WD004 belum di-return | Sewa tercatat, settlement tidak |
| Cetak/unduh dokumen (invoice, kwitansi, PO, BAST) | Tidak Ada | Tidak ada tombol cetak di Event/Purchasing/Finance (BETA-014) | Tidak bisa menagih/memberi bukti formal |
| Manajemen pelanggan/CRM (lead, referral, riwayat) | Tidak Ada | Hanya daftar Customers statis (BETA-015) | CRM tidak ada |
| Filter periode/rentang tanggal laporan | Tidak Ada | Hardcode Juli 2026, tanpa kontrol tanggal (BETA-017) | Laporan per periode tidak bisa |
| Ekspor data master/laporan (CSV/Excel) | Sebagian | Tombol Export di Reports ada tetapi tidak terverifikasi output; tidak ada ekspor aset/vendor/customer | Backup/laporan eksternal terbatas |
| Impor data selain aset (customer, vendor, event) | Tidak Ada | Hanya Import Assets (CSV) & Import Bank Statement | Input massal lain manual |
| Manajemen pengguna & hak akses | Tidak Ada (tidak diuji) | `users: []`, tidak ada menu User di sidebar | Tim tidak bisa dibagi peran |
| Pengaturan (Settings) selain Reset Data | Tidak diuji | Menu Settings ada; hanya Reset Data yang diverifikasi | Perlu uji terpisah |

---

## 7. Status Target Owner

**Target owner: SEMUA FITUR LENGKAP dan Reports serta Finance punya nilai nyata dari event yang sudah dijalankan → BELUM TERCAPAI.**

Alasan utama:
1. **Reports dan Finance belum punya nilai nyata untuk Laba Rugi, Neraca, Aging, Payables/Deposits, dan Journals.** Semua masih Rp 0 / kosong walau event besar WD004 sudah Completed dengan Revenue Rp 250.000.000 dan HPP Rp 115.450.694 (BETA-001, BETA-016, BETA-017, BETA-018). Nilai nyata hanya muncul di Reports → By Event dan sebagian Cash Flow/Finance Overview (kas).
2. **Rantai biaya tidak mengalir ke pembelian & pembayaran vendor.** 7 rental Rp 79.500.000 dan 10 direct cost Rp 28.450.000 tidak menghasilkan PO, utang vendor, penerimaan barang, transaksi kas keluar, atau deposit vendor (BETA-016).
3. **HPP aset belum benar.** 39 baris pemakaian aset hanya menghasilkan Rp 7.500.694, 7 baris Rp 0, dan biaya dihitung per baris bukan per unit/qty (BETA-012); status aset tidak pernah kembali (BETA-013).
4. **Dokumen bisnis dan CRM belum ada.** Tidak ada invoice/kwitansi/PO/BAST (BETA-014) dan tidak ada CRM pelanggan (BETA-015).

Yang sudah tercapai dari target:
- Master aset 81 item dengan props & bunga artificial lengkap (14 kategori) — tercapai.
- Satu event wedding besar WD004 dengan 8 budget line, 39 baris pemakaian aset qty besar, 7 rental dari 7 vendor, 10 direct cost, kontrak + DP + pelunasan + Complete Service — tercapai.
- Reports → By Event menampilkan angka nyata & konsisten untuk WD004 (Revenue Rp 250 jt, HPP Rp 115.450.694, laba kotor Rp 134.549.306, margin 53,8%) — tercapai.
- Kas & transaksi penerimaan pelanggan benar (saldo Rp 193.500.000) — tercapai.

---

## 8. Yang Belum Sempat Diuji / Catatan Jujur

- Tombol Export di Reports (By Event, P&L, Balance Sheet, Cash Flow, Assets & Recovery) belum diverifikasi isi unduhannya.
- Record Return untuk 7 rental WD004 belum dilakukan (sengaja dibiarkan `reserved` agar user bisa memeriksa); perilaku return sudah diuji di test pertama (BETA-005).
- Consumable khusus WD004 tidak diisi (0 baris) — fitur sudah teruji di test pertama dan EN003.
- Modul Settings selain Reset Data, Purchasing → Orders/Receipts (pembuatan PO bukan dari rental), Bank Statement import, Rekonsiliasi, Period Close, Maintenance aset, dan Manajemen User belum diuji di test kedua.
- Karena sesi terputus beberapa kali, beberapa screenshot test kedua hanya tersedia untuk Reports By Event dan Profit & Loss; temuan lain didukung angka yang diverifikasi langsung dari localStorage + layar.

---

## 9. Data Ditinggalkan untuk Review User

localStorage `renc:db:v1` **tidak di-reset** di akhir test kedua. Data test pertama dan test kedua tetap ada:
- 5 customer, 10 vendor, 4 event (WD001 Completed, EN002 Cancelled, EN003 Completed, WD004 Completed/Paid), 81 aset, 46 pemakaian aset, 9 rental, 5 transaksi kas.
- WD004 lengkap: kontrak Rp 250 jt, DP Rp 75 jt, pelunasan Rp 175 jt, 8 budget line, 39 pemakaian aset (Rp 7.500.694), 7 rental (Rp 79.500.000), 10 direct cost (Rp 28.450.000), Completed, HPP diakui Rp 115.450.694.
- Koleksi kosong: journalEntries, customerDeposits, customerInvoices, vendorDeposits, vendorBills, purchaseOrders, receipts, accountingPeriods, maintenanceJobs, depreciationEntries, recoveryTargets.

Screenshot test kedua:
- `docs/screenshots/BETA2_by_event_wd004.png`
- `docs/screenshots/BETA2_profit_loss_nol.png`

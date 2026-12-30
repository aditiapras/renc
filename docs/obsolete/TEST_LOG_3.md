# TEST LOG 3 — Rencana Dekorasi (Pengujian Beta Ketiga, sesudah perbaikan BE+FE)

- Tanggal sesi: 30 Desember 2026 (WIB dini hari; jam sistem UTC masih 29 Des 2026 — lihat BETA-033)
- Penguji: BETA (End-to-End Beta Tester)
- Aplikasi: Rencana Dekorasi, http://localhost:3000
- Acuan: `docs/HANDOFF_P0.md`, `docs/IMPROVE_PLAN.md` (U-01 s/d U-19), `docs/TEST_LOG_2.md`
- Kode aplikasi tidak diubah. `docs/TEST_LOG.md`, `docs/TEST_LOG_2.md`, dan `docs/IMPROVE_PLAN.md` tidak diubah.
- Data uji ditinggalkan utuh di localStorage `renc:db:v1` (tidak di-reset di akhir sesi).
- Screenshot bukti (1920×846, sudah diverifikasi tidak kosong): `docs/screenshots/BETA3_laba_rugi.png`, `BETA3_neraca.png`, `BETA3_jurnal.png`, `BETA3_by_event.png`, `BETA3_aset_per_unit.png`, `BETA3_kategori_vendor.png`, `BETA3_payables_deposits.png`.

> Catatan integritas: di awal sesi tombol **Reset Data** diklik dan dikonfirmasi, tetapi data lama (4 event, 81 aset, 5 customer, 10 vendor, 75 jurnal, 3 invoice, 27 bill, 7 deposit vendor, 46 usage, 9 rental, 5 kas) langsung muncul kembali dalam < 100 ms. Setelah tab/halaman lain yang masih memegang cache ditutup/ditinggalkan, localStorage berhasil kosong dan data test 3 dibangun dari nol. Semua temuan BETA-021 s/d BETA-039 dan angka di bawah berasal dari data yang benar-benar tersimpan di localStorage dan diverifikasi ulang di layar.

---

## 1. Tujuan Test Ketiga

Memverifikasi perbaikan pasca-test 2 terhadap 20 temuan lama (BETA-001 s/d BETA-020) dan mencari regresi/temuan baru pada alur nyata bisnis dekorasi:

1. Reset Data bersih di awal sesi (hanya sekali).
2. Master aset skala besar: minimal 81 aset dibuat sebagai CSV lalu diimpor lewat fitur **Import Assets (CSV)**, ditambah aset lewat form, edit aset, dan pengujian HPP per unit.
3. Beberapa customer & 10 vendor dengan kategori baru; 2+ event besar; 1 event selesai penuh (Complete Service + pelunasan), 1 event dibatalkan dengan DP hangus, 1 event dengan piutang (DP saja), event uji bentrok aset & siklus Undo.
4. Alur baru: PO/rental (utang vendor + deposit), pembayaran vendor, retur rental dengan potongan deposit, pembatalan event (DP hangus, aset/rental dilepas), edit kontrak setelah Complete, HPP aset per unit (verifikasi angka terhadap rumus), laporan per periode (P&L, Neraca, Cash Flow, By Event, Aging/Receivables/Payables, Journals debit=kredit).
5. Retest skenario U-01 s/d U-19 sejauh berlaku.

---

## 2. Ringkasan Data Test Ketiga

### 2.1 Master aset (menu Assets)

| Sumber | Jumlah | Keterangan |
|---|---|---|
| Import CSV (`assets.csv` 6 kolom: nama, kategori, Qty, Unit Price, Durasi Pakai, Nilai Beli) | 85 aset | Kode AST001–AST085 berurutan (tidak ada nomor kosong). 14 kategori: Bunga Artificial 20, Lighting 12, Struktur 8, Kursi 5, Meja 5, Karpet 5, Dekorasi 5, Tenda 4, Panggung 4, Kain 4, Pedestal 4, Arch 3, Backdrop 3, Standing Flower 3. Total perolehan **Rp 313.154.000**. Semua `locationId: ""`, `acquisitionDate: ""`, `usefulLifeMonths: 0`, `residualValue: 0`, tracking `lot` untuk Qty > 1. |
| Add Asset (form) | 1 aset | AST086 Panel Bunga Akrilik 2x2m, Dekorasi, Qty 1, harga beli Rp 6.500.000, Durasi Pakai 10, Useful Life 24 bln, Lokasi Gudang Soreang, tanggal perolehan 15 Jan 2026. `monthlyDepreciation` = Rp 270.833,33. |
| Add Asset (uji duplikat kode) | 1 aset | AST001 duplikat "Duplikat Rangka Tenda 6x6 (uji kode ganda)", harga beli Rp 18.000.000 (lihat BETA-030). |
| Edit Asset | AST002 | Diubah lewat UI: Location Gudang Soreang, Purchase Date 10 Jan 2025, Useful Life 24 bln → `monthlyDepreciation` Rp 1.833.333,33; Durasi Pakai 36 & Unit Price Rp 22.000.000 tetap tersimpan. |
| **Total record aset** | **87** | Total perolehan **Rp 337.654.000** (termasuk 1 duplikat uji). |

### 2.2 Customer & vendor

- **4 customer**: Ratna & Dimas (0812-3344-5566), Nadia & Fajar (0812-7700-1122), Bima & Sinta (0813-9900-4455), Ayu & Reza (0813-5555-7788) — semuanya dengan email & alamat.
- **10 vendor** (VND001–VND010, 10 kategori berbeda): Cahaya Tenda & Roder Abadi (tenda), Pasar Bunga Lembang (florist), Panggung Kreasi Mandiri (stage), Terang Lighting Jaya (lighting), Karpet & Kain Sumber Makmur (karpet), Toko Kain Satin Bandung (kain), Catering Dapur Sunda (catering), Bengkel Besi Sinar Jaya (supplier), Logistik Trans Bandung (transport), Kreasi Bunga & Props Mandiri (dekorasi).

### 2.3 Event yang dibuat

| Event | Customer | Tipe | Tanggal | Venue | Kontrak | Status akhir | Catatan |
|---|---|---|---|---|---|---|---|
| WD001 | Ayu & Reza | Wedding | 21 Nov 2026 | The Trans Luxury Hotel Grand Ballroom, Bandung | Rp 250.000.000 → direvisi v2 Rp 280.000.000 | **Completed**, Paid | Event besar: 8 budget line (total baseline Rp 140 jt; target awal di form Rp 160 jt), 14 baris usage aset, 1 consumable + 1 duplikat uji, 9 direct cost + 1 nol + 1 negatif-tersimpan-positif, 7 rental dari 7 vendor total Rp 79.500.000 deposit Rp 6.800.000, DP Rp 75 jt (20 Sep 2026) + Pelunasan Rp 175 jt (12 Nov 2026). |
| WD002 | Ratna & Dimas | Wedding | 21 Agu 2026 | Gedung Sate Kuningan, Bandung | Rp 85.000.000 | **Completed**, Paid | 6 budget line (Rp 57 jt), 1 consumable Rp 3.250.000, 4 direct cost Rp 27.700.000, 1 rental RO202612008 Rp 8.500.000 deposit Rp 750.000, DP Rp 25,5 jt (20 Jul 2026) + Pelunasan Rp 59,5 jt (18 Agu 2026). |
| EN003 | Nadia & Fajar | Engagement | 12 Sep 2026 | Rumah Keluarga Nadia, Jl. Ciumbuleuit | Rp 40.000.000 | **Cancelled** (DP hangus) | 4 budget line (Rp 24 jt), 2 direct cost Rp 4.200.000, 1 rental RO202612009 Rp 8.000.000 deposit Rp 500.000, 1 usage AST010 q20 Rp 80.000, DP Rp 8.000.000 (24 Jul 2026). WIP hangus Rp 12.280.000. |
| EN004 | Bima & Sinta | Engagement | 10 Okt 2026 | Aula Masjid Agung Bandung | Rp 25.000.000 | **Completed**, Partial | 3 budget line (Rp 14 jt), 1 direct cost awal Rp 2.600.000 + 1 direct cost pasca-Complete Rp 1.250.000 (uji BETA-002), 1 rental RO202612010 Rp 6.000.000 deposit Rp 300.000 (belum retur), DP Rp 5.000.000 (20 Sep 2026). |
| WD005 | Ratna & Dimas | Wedding | 21 Nov 2026 | Halaman Rumah Ratna, Bandung | Rp 0 | **Completed** (tanpa nilai kontrak) | Uji bentrok aset: AST001 q3 (21–22 Nov), selesai tanpa revenue. |
| EN006 | Bima & Sinta | Engagement | 21 Nov 2026 | Aula Kampus, Bandung | Rp 15.000.000 | Confirmed | Uji bentrok: AST001 q2 → diubah q1 (total 3+1 = kapasitas 4 → tidak bentrok), DP Rp 1.000.000 (10 Nov 2026), DP terbuka. |
| WD007 | Ayu & Reza | Wedding | 20 Des 2026 | Gedung Uji Undo Cancel | Rp 10.000.000 | Inquiry | Uji siklus Cancel → Undo Cancel dengan 1 usage AST003 q1 (reserved); tidak ada pembayaran. |

Status pembayaran/terminasi yang tersimpan (sebelum memperhatikan BETA-023): WD001 & WD002 DP+Pelunasan Paid; EN004 DP Paid & Pelunasan Partial; EN006 DP open Rp 1 jt.

### 2.4 Event uji operasional tambahan

- **PO & penerimaan**: PO202611001 (Bengkel Besi Sinar Jaya, 10 batang × Rp 85.000 = Rp 850.000, 10 Nov 2026) → Receipt RC202611001 (12 Nov 2026, status accrued, Rp 850.000). Jurnal penerimaan accrued: 6100 Beban Operasional D Rp 850.000 / 2300 Biaya Akrual C Rp 850.000.
- **Pembayaran vendor**: VB-RO202612001 (Cahaya Tenda, Rp 24.000.000) dibayar sebagian Rp 10.000.000 pada 25 Nov 2026 via akun Kas Kecil (ref TRF-VND-1125-001) → `paidAmount` Rp 10.000.000, status Partial, kas keluar + jurnal 2200 D / 1100 C Rp 10.000.000.
- **Retur rental**: 9 rental diretur (WD001 7 rental, WD002 1, RO202612001 retur pertama dengan potongan deposit Rp 350.000 → refund Rp 2.650.000; RO202612009/EN003 tidak diretur lewat form tetapi status otomatis `returned` saat cancel). RO202612010 (EN004) masih Reserved/Held.
- **Depresiasi**: dijalankan untuk Nov 2026 (1×) dan Okt 2026 (2× — uji BETA-026). Menyentuh 2 aset: AST002 & AST086.
- **Target cost recovery**: 1 target untuk AST002 (Tenda Roder 8x8m): Target Rp 44.000.000, target 72 pemakaian, tarif internal Rp 1.200.000/pakai → tampil 1/72 pakai, akumulasi Rp 1.200.000, 3%, In Progress.

### 2.5 Keadaan localStorage setelah test ketiga

| Koleksi | Jumlah | Keterangan |
|---|---|---|
| customers | 4 | Tidak ada duplikat. |
| vendors | 10 | 10 kategori berbeda (tenda/stage/lighting/karpet/kain/catering/dekorasi/florist/supplier/transport). |
| events | 7 | WD001, WD002, EN004, WD005 Completed; EN003 Cancelled; EN006 Confirmed; WD007 Inquiry. |
| assets | 87 | 85 impor + 1 form (AST086) + 1 duplikat kode AST001. Total perolehan Rp 337.654.000. |
| assetUsages | 18 | WD001 14 baris (returned), EN003 1 (returned), WD005 1 (returned, statusBeforeRelease reserved), EN006 1 (returned), WD007 1 (reserved). Total `allocatedCost` Rp 7.341.666,67. |
| rentalOrders | 10 | WD001 7 (returned), WD002 1 (returned), EN003 1 (returned otomatis), EN004 1 (reserved). Total Rp 102.000.000; deposit kontraktual Rp 8.350.000. |
| cashAccounts | 2 | BCA Operasional (opening Rp 15.000.000), Kas Kecil (opening Rp 0) — ditambahkan manual lewat Settings karena seed kosong (BETA-032). |
| cashTransactions | 24 | 13 receipt total Rp 359.200.000 (termasuk 7 refund deposit Rp 8.350.000), 11 payment total Rp 19.100.000 (deposit rental Rp 9.100.000 + 1 pembayaran vendor Rp 10.000.000). Selisih bersih +Rp 340.100.000; Total Cash Position Rp 355.100.000. |
| vendorBills | 31 | Total Rp 172.800.000; Paid Rp 10.000.000; 30 Unpaid, 1 Partial. (2 dari 31 tidak punya vendor karena input direct cost/consumable tanpa vendor.) |
| vendorDeposits | 9 | Total Rp 9.100.000: 2 Held (Rp 800.000), 7 Returned (Rp 8.300.000) — termasuk 1 baris duplikat Rp 750.000 untuk RO202612008 (BETA-025). |
| customerInvoices | 3 | INV-WD001 Rp 250 jt Paid; INV-WD002 Rp 85 jt Paid; INV-EN004 Rp 25 jt Paid Rp 5 jt (Partial/outstanding Rp 20 jt). |
| customerDeposits | 5 | WD001 75 jt applied; WD002 25,5 jt applied; EN003 8 jt forfeited; EN004 5 jt applied; EN006 1 jt open. |
| journalEntries | 81 | Semua Posted; total debit = total kredit = **Rp 1.468.145.833,32**; tidak ada jurnal tidak seimbang; tidak ada duplikat sourceId+sourceType; periode Jul 2, Agu 11, Sep 7, Okt 5, Nov 51, Des 5. |
| depreciationEntries | 6 | Nov 2026: 2 entri (Rp 2.104.166,66); Okt 2026: 4 entri (2× run, Rp 4.208.333,32). |
| recoveryTargets | 1 | AST002: target Rp 44 jt, 72 pakai, tarif Rp 1,2 jt → 1 pakai, akumulasi Rp 1,2 jt, 3%, in_progress. |
| purchaseOrders / receipts | 1 / 1 | PO202611001 (received), RC202611001 (accrued Rp 850.000). |
| accountingPeriods | 0 | Belum ada periode ditutup di sesi ini (Period Close tidak diuji). |

---

## 3. Retest Temuan Lama (BETA-001 s/d BETA-020)

| ID | Status sesudah perbaikan | Bukti |
|---|---|---|
| BETA-001 | **Sudah benar** (nilai terbentuk, jurnal seimbang) | Auto-jurnal jalan: 81 jurnal, debit=kredit Rp 1.468.145.833,32; Laba Rugi Des 2026 Revenue Rp 368.000.000, HPP Rp 167.261.667, Gross Rp 200.738.333, Net Rp 188.458.333; Neraca 31 Des 2026 seimbang Rp 360.945.833 = Rp 164.650.000 + Rp 196.295.833. Catatan: tanggal pengakuan salah periode (BETA-022) dan akun kas seed kosong (BETA-032). |
| BETA-002 | **Sudah benar** | EN004 HPP live Rp 8.600.000 → tambah direct cost Rp 1.250.000 pasca-Complete → HPP menjadi Rp 9.850.000 di tab Actuals, Reports → By Event (Oktober 2026: HPP Rp 9.850.000, margin 60,6%), field `actualHpp` = Rp 9.850.000. Tidak ada HPP basi. |
| BETA-003 | **Sebagian** | DP hangus EN003 Rp 8.000.000 masuk jurnal 2100 D / 4200 C dan Laba Rugi Des (Pendapatan Rp 368 jt = 360 jt + 8 jt); WIP hangus Rp 12.280.000 dijurnal 6500 / 1400 dan tampil sebagai Overhead Operasional; DP liability 0; usage EN003 `returned` + `statusBeforeRelease`; rental RO202612009 `returned`; Undo Cancel mengembalikan status `Confirmed` dan Cancel lagi konsisten. Sisa: liabilitas deposit rental RO202612009 (Rp 500.000) tetap Held (BETA-034); tanggal cancel jatuh 29 Des (BETA-022); `totalPaid` EN003 Rp 16 jt (BETA-023). |
| BETA-004 | **Sudah benar** | Add Asset di WD001: Rencana mulai/selesai default 20–22 Nov 2026 (tanggal setup–teardown event), bukan hari ini. Isi Tanggal Kembali 23 Nov → status otomatis `Returned`; isi Tanggal Keluar 18 Nov (belum kembali) → `out`. Bentrok: WD005 AST001 q3 + EN006 q2 = 5 > kapasitas 4 → keduanya `conflict`; EN006 diubah q1 → total 4 → keduanya kembali `reserved`. Usage EN003 yang dibatalkan tidak lagi menimbulkan bentrok. |
| BETA-005 | **Sebagian** | `returnDate`, `depositDeduction`, `depositStatus` tersimpan; RO202612001 retur 23 Nov potongan Rp 350.000 → refund kas Rp 2.650.000 + jurnal 1100/1300; deposit vendor tersinkron `held → deducted/returned`; daftar Vendor Deposits & Transaksi Kas Keluar menampilkan angka. Sisa: return sebagian per baris/qty belum ada; retur kedua pada order yang sudah returned menimbulkan refund dobel (BETA-024). |
| BETA-006 | **Sebagian** | CustomerDeposits terbentuk (WD001 75 jt applied, WD002 25,5 jt applied, EN003 8 jt forfeited, EN004 5 jt applied, EN006 1 jt open); invoices terbentuk (INV-WD001 Paid, INV-WD002 Paid, INV-EN004 Partial outstanding Rp 20 jt); `paymentTerms[].status` & `paymentStatus` dihitung ulang. Sisa: `totalPaid` dobel (BETA-023, WD001 Rp 425 jt vs kas Rp 250 jt) dan tanggal invoice jatuh setelah due date (BETA-028). |
| BETA-007 | **Sebagian** | Edit Event saat Completed: deskripsi memperingatkan "Contract Value terkunci", nilai tetap Rp 250 jt walau diketik 280 jt. Revise Contract menampilkan PERINGATAN, versi v2 CTR-WD001-02 Rp 280 jt tersimpan, `recognizedRevenue` tetap Rp 250 jt, selisih Rp 30 jt tercatat di aktivitas "Kontrak direvisi setelah Completed". Sisa: laporan By Event menampilkan Contract Rp 280 jt vs Recognized Rp 250 jt tanpa penanda selisih (BETA-035); Payment Schedule langsung berstatus Paid dari `totalPaid` dobel (BETA-023). |
| BETA-008 | **Sudah benar** | Tambah "  ratna & dimas " / telepon "0812 3344 5566" → alert "Customer duplikat: nama dan telepon sudah terdaftar sebagai Ratna & Dimas", tidak tersimpan; total customer tetap 4. |
| BETA-009 | **Sebagian** | Baris placeholder: Add Item di Budget lalu pindah tab tidak menyimpan baris; Add Consumable tanpa isian lalu pindah tab tidak menyimpan baris; Add Direct Cost baru tidak tersimpan sampai ada perubahan. Tanggal default baris baru = tanggal event (20/21 Nov 2026). Sisa kecil: dropdown Budget line pada baris Direct Cost/Consumable baru masih otomatis memilih budget line pertama ("Bahan Consumables — ...") tanpa persetujuan pengguna. |
| BETA-010 / BETA-017 | **Sebagian** | Pemilih Periode ada di Reports, Finance, Assets, Dashboard; URL `?period=2026-08`; P&L/Neraca/Cash Flow/Overview/Assets ikut berubah; hardcode "July 2026" dan banner "July depreciation Rp1.000.000" hilang; proyeksi kas tidak lagi memuat event Cancelled & termin Paid (EN003 batal tidak muncul; WD001/WD002 yang Paid tidak muncul). Sisa: daftar Finance → Transactions & Journals tidak ikut terfilter periode (BETA-039); kartu ringkasan By Event bertentangan dengan tabel (BETA-027); tanggal pengakuan salah periode (BETA-022); tombol Export tidak berfungsi (BETA-018). |
| BETA-011 | **Sebagian** | Form Add/Edit Asset kini punya field Durasi Pakai (jumlah pemakaian) dan Harga per Unit Pakai; Edit Asset AST002 menyimpan lokasi, tanggal perolehan 10 Jan 2025, Useful Life 24, `monthlyDepreciation` Rp 1.833.333,33; kode hasil impor berurutan AST001–AST085 tanpa lompat. Sisa: Import CSV masih 6 kolom tetap → 85 aset tanpa lokasi/tanggal/umur/residu; tracking Qty > 1 dipaksa `lot`; tidak ada pemetaan kolom/default lokasi saat impor. |
| BETA-012 | **Sudah benar** | Rumus per unit×qty terverifikasi 14 baris WD001: AST001 (1,5 jt/10 ×2) = Rp 300.000; AST002 (22 jt/36 ×2) = Rp 1.222.222,22; AST009 (75 rb/20 ×100) = Rp 375.000; AST017 (400 rb/25 ×20) = Rp 320.000; total HPP aset WD001 **Rp 6.661.666,67**; kapasitas & plafon biaya perolehan dihormati; tidak ada baris aktif yang Rp 0 (WD007 reserved belum dipakai wajar Rp 0). |
| BETA-013 | **Sebagian** | Complete Service: semua usage event menjadi `returned` + `statusBeforeRelease`; Undo/Cancel melepas & memulihkan status; tombol "Tandai semua kembali" tersedia dan mengubah seluruh baris; aset kembali tersedia (Available). Sisa: kondisi tetap "Not inspected" (tidak otomatis Good) dan tombol massal mengisi tanggal kembali = hari ini (29 Des 2026), bukan tanggal aktual pilihan pengguna (BETA-036). |
| BETA-014 | **Masih terjadi** | Tidak ada tombol cetak/unduh Invoice, Kwitansi, PO, BAST di Event → Invoices & Payments, Purchasing, Finance, maupun Reports. Tab Invoices & Payments hanya Record Payment + tabel Customer Deposits/Event Payments. |
| BETA-015 | **Masih terjadi** | Halaman Event → Customers hanya daftar statis (Name, Phone, Address, Total Contract Value, Add Customer). Tidak ada profil, riwayat event, lead, catatan, referral, atau pengingat tindak lanjut. |
| BETA-016 | **Sebagian besar sudah benar** | Rental membuat `vendorBills` (VB-RO…), `vendorDeposits`, kas keluar (jurnal 1300/1100), jurnal PDP/utang (1400/2200); direct cost & consumable membuat bill TAG-… + jurnal PDP/utang; Vendor Payment mengubah `paidAmount`/status + kas keluar + jurnal 2200/1100; PO & Receipt accrued berjalan (RC202611001 → 6100/2300). Purchasing Overview: Active Rentals 10, Open Vendor Deposits 2 Held Rp 800.000; Finance Payables Rp 162.800.000 (31 open bills) + Accrued Rp 850.000; Aging Payables detail lengkap. Sisa: hapus rental meninggalkan kas/deposit/jurnal yatim (BETA-025); kolom Vendor "-" pada TAG-* bila vendor tidak dipilih (field opsional); pembayaran vendor dari akun tanpa saldo diizinkan (BETA-038). |
| BETA-018 | **Sebagian** | DepreciationDialog berjalan: Nov 2026 1× → 2 entri (AST002 Rp 1.833.333,33; AST086 Rp 270.833,33), jurnal 5200 D / 1510 C Rp 2.104.166,66, Reports Assets & Recovery menampilkan Accumulated Depreciation Rp 2.104.167 & Depreciation Schedule Nov; Cost Recovery target berjalan (AST002 3%, akumulasi Rp 1.200.000, sisa Rp 42.800.000). Sisa: run 2× periode sama menimbulkan beban/akumulasi dobel (BETA-026); semua tombol **Export** (By Event, Aging, P&L, Balance Sheet, Cash Flow, Asset Report) tidak bereaksi — 0 blob/0 unduhan saat diklik; ekspor CSV master/mutasi aset belum ada; target per event belum ada. |
| BETA-019 | **Sebagian** | `budgetBaseline` event = total `baselineAmount` baris (WD001 Rp 140 jt konsisten di InfoStat/tab Budget; WD002 57 jt; EN003 24 jt; EN004 14 jt); nomor kontrak/penawaran tersedia & tersimpan (CTR-WD001-01, CTR-WD001-02, CTR-WD002-01, dst) dan tampil di riwayat versi. Sisa: target Baseline Budget yang diketik di Create Event ditimpa total baris tanpa pemberitahuan (WD001 160 jt → 140 jt) dan tidak ada peringatan bila total baris melebihi baseline awal (BETA-037); laporan tidak menjelaskan selisih kontrak vs recognized setelah revisi (BETA-035). |
| BETA-020 | **Sebagian** | Kategori vendor diperluas & dipakai (12 pilihan: Florist, Tenda, Stage / Panggung, Lighting, Karpet, Kain, Catering, Dekorasi / Props, Transport, Crew, Supplier, Rental); VND001–VND010 tersimpan dengan kategori baru dan tampil di daftar. Sisa: field NPWP (`taxId`), rekening bank, termin pembayaran, limit kredit belum ada di form/detail vendor; belum ada aksi hapus vendor/aset sehingga proteksi hapus belum dapat diuji. |

### 3.1 Status skenario retest U-01 s/d U-19

| Skenario | Hasil | Catatan |
|---|---|---|
| U-01 Laporan keuangan terhubung | **Sebagian** | P&L, Neraca seimbang, Cash Flow, Journal bernilai & debit=kredit; tetapi pengakuan masuk Desember (BETA-022) dan seed akun kas kosong (BETA-032). |
| U-02 HPP setelah biaya tambahan | **Lulus** | EN004 8,6 jt → 9,85 jt setelah direct cost 1,25 jt pasca-Complete; Actuals, By Event, `actualHpp` sama. |
| U-03 Pembatalan event dengan DP | **Sebagian** | DP hangus Rp 8 jt masuk 4200, WIP hangus Rp 12,28 jt di 6500, DP liability ditutup, usage/rental dilepas, Undo/Cancel konsisten. Sisa: deposit rental RO202612009 tetap Held (BETA-034), tanggal cancel jatuh Des (BETA-022), totalPaid dobel (BETA-023). |
| U-04 Tanggal rencana aset & bentrok | **Lulus** | Default 20–22 Nov; returnDate → Returned; outDate → Out; conflict q3+q2=5 > 4; q3+q1=4 → reserved; EN003 batal tidak menimbulkan conflict. |
| U-05 Return rental & deposit | **Sebagian** | returnDate & potongan tersimpan; sisa deposit dihitung ulang & refund kas; vendorDeposits sinkron; return sebagian per baris/qty belum ada; retur ulang menyebabkan refund dobel (BETA-024). |
| U-06 Pembayaran, DP, piutang | **Sebagian** | customerDeposits/invoices/termin terbentuk & status benar; tetapi totalPaid dobel (BETA-023) dan dueDate invoice mendahului tanggal invoice (BETA-028). |
| U-07 Edit kontrak setelah Completed | **Sebagian** | Edit Event mengunci Contract Value; Revise Contract beri peringatan & catat selisih di aktivitas; recognized tetap 250 jt. Sisa: laporan tidak menandai selisih 280 vs 250 (BETA-035). |
| U-08 Customer duplikat | **Lulus** | Duplikat nama/telepon (variasi spasi/tanda hubung) ditolak dengan alert. |
| U-09 Baris placeholder & tanggal default | **Sebagian** | Placeholder tidak tersimpan; default tanggal = tanggal event. Sisa: Budget line masih otomatis memilih baris pertama. |
| U-10 Regresi lintas modul | **Sebagian** | Angka kunci WD001/WD002/EN004, aset, kas, HPP aset, jurnal sesuai rumus; sisa temuan baru BETA-021..039. |
| U-11 Impor & edit master aset | **Sebagian** | Form/edit durasi & unitPrice/lokasi/tanggal/umur bekerja; impor masih tanpa lokasi/tanggal/umur/residu; tracking lot; kode berurutan AST001–AST085. |
| U-12 HPP pemakaian aset per unit | **Lulus** | 14 baris WD001 sesuai rumus; tidak ada baris aktif Rp 0; total Rp 6.661.666,67. |
| U-13 Siklus hidup aset setelah Complete | **Sebagian** | Semua usage jadi returned; aset kembali tersedia & conflict hilang; tombol massal bekerja; sisa kondisi "Not inspected" & tanggal massal hari ini (BETA-036). |
| U-14 Dokumen cetak/unduh | **Gagal** | Tidak ada fitur/tombol cetak invoice, kwitansi, PO, BAST. |
| U-15 Uang keluar & utang vendor | **Sebagian** | Bill/deposit/kas/jurnal/pembayaran vendor berjalan; sisa hapus rental orphan (BETA-025) & pembayaran akun bersaldo kurang (BETA-038). |
| U-16 Filter periode & proyeksi kas | **Sebagian** | P&L/BS/CF/Overview ikut periode; proyeksi kas bersih dari Cancelled & termin Paid; sisa Export inert, list Finance tidak ikut filter (BETA-039), kartu By Event beda dari tabel (BETA-027), tanggal pengakuan (BETA-022). |
| U-17 CRM pelanggan & master vendor | **Sebagian** | Kategori vendor baru bekerja & tampil; CRM pelanggan belum ada, field NPWP/rekening/termin belum ada, belum ada hapus. |
| U-18 Baseline, dokumen bernomor, penyusutan | **Sebagian** | Baseline ikut total baris; nomor kontrak ada; depreciation berjalan (bisa dobel, BETA-026); recovery target berjalan; ekspor aset belum ada. |
| U-19 Regresi data besar WD004 | **Sebagian** | Dataset setara dibuat (85 aset impor + 87 record, event besar WD001 14 usage + 7 rental + 9 direct cost + consumable); Revenue Rp 250 jt, HPP live Rp 117.961.667, Neraca seimbang. Selisih angka terhadap test 2 berasal dari tarif/durasi aset baru, tambahan biaya uji & temuan baru; bukan data test 2. |

---

## 4. Angka Laporan Akhir (diverifikasi di layar, 31 Des 2026 / sesi 30 Des 2026 WIB)

### 4.1 Reports → Profit & Loss

- **Desember 2026**: Revenue **Rp 368.000.000** (4100 Pendapatan Event Rp 360 jt + 4200 Pendapatan Pembatalan Rp 8 jt) · HPP **Rp 167.261.667** · Gross Profit **Rp 200.738.333** (Margin **54,5%**) · Overhead Operasional **Rp 12.280.000** (Beban WIP Hangus EN003) · Depreciation Expense **Rp 0** · **Net Profit Rp 188.458.333**. Screenshot: `docs/screenshots/BETA3_laba_rugi.png`.
- **Agustus 2026**: Revenue Rp 0 · HPP Rp 0 · Gross Rp 0 · Overhead Rp 0 · Depreciation Rp 0 · Net Rp 0. **September 2026**: semua Rp 0. **Oktober 2026**: Revenue Rp 0 · HPP Rp 0 · Depreciation **Rp 4.208.333** · Net **-Rp 4.208.333**. **November 2026**: Revenue Rp 0 · HPP Rp 0 · Overhead Rp 850.000 (penerimaan accrued PO) · Depreciation Rp 2.104.167 · Net **-Rp 2.954.167**.
- Angka per event sebenarnya: WD002 (Agu) Revenue Rp 85 jt/HPP Rp 39,45 jt; EN003 (Sep) DP hangus Rp 8 jt/WIP hangus Rp 12,28 jt; EN004 (Okt) Revenue Rp 25 jt/HPP Rp 9,85 jt; WD001 (Nov) Revenue Rp 250 jt/HPP Rp 117,961.667/pembatalan Rp 0 — semuanya jatuh ke Desember karena BETA-022.

### 4.2 Reports → Balance Sheet (per 31 Des 2026)

- **Total Aset Rp 360.945.833 = Total Liabilitas Rp 164.650.000 + Total Ekuitas Rp 196.295.833** — "Assets = Liabilities + Equity (balanced)". Screenshot: `docs/screenshots/BETA3_neraca.png`.
- Aset: 1100 Kas & Bank Rp 355.100.000; 1200 Piutang Pelanggan Rp 20.000.000; 1300 Uang Jaminan Vendor **-Rp 1.100.000**; 1400 PDP Rp 600.000; 1510 Akumulasi Penyusutan **-Rp 13.654.167**.
- Liabilitas: 2100 Uang Muka Pelanggan (DP) Rp 1.000.000; 2200 Utang Vendor Rp 162.800.000; 2300 Biaya Akrual Rp 850.000.
- Ekuitas: 3100 Modal Disetor Rp 15.000.000; 39999 Laba Kumulatif s.d. periode Rp 181.295.833.

### 4.3 Reports → Cash Flow

- **Desember 2026**: Operating Rp 0 · Investing Rp 0 · Financing Rp 0 · Net Increase Rp 0 · Opening/Ending Rp 355.100.000 (saldo per 31 Des 2026; saldo akun BCA Operasional Rp 365.100.000 + Kas Kecil -Rp 10.000.000 = Rp 355.100.000).
- **Agustus 2026** (sebelum transaksi September–Des): Operating **Rp 58.750.000** · Opening Rp 48.500.000 · Ending Rp 107.250.000. Angka operating ini terdistorsi Rp 750.000 oleh deposit rental RO202612008 yang tercatat 2× akibat hapus rental (BETA-025); tanpa bug seharusnya Rp 59.500.000 (Pelunasan WD002 Rp 59,5 jt + refund deposit Rp 750 rb - deposit Rp 750 rb).

### 4.4 Reports → By Event (filter periode)

- **Desember 2026**: kartu Contract Value Rp 0 (0 event) · Recognized Revenue **Rp 360.000.000** · Recognized COGS **Rp 167.261.667** · Gross Profit **Rp 192.738.333** · Margin 53,5% · Pendapatan Pembatalan **Rp 8.000.000**; tabel: **"Tidak ada event di Desember 2026."** (kontradiksi dengan kartu — BETA-027).
- **November 2026**: kartu Contract Value **Rp 295.000.000** (3 event) · Recognized Revenue Rp 0 · COGS Rp 0; tabel menampilkan WD001 Completed Contract Rp 280 jt Recognized Rp 250 jt HPP Rp 117.961.667 margin 52,8%; WD005 Rp 0/0/0; EN006 Confirmed Rp 15 jt/0/0.
- **Oktober 2026**: kartu 0; tabel menampilkan EN004 Completed Contract Rp 25 jt Recognized Rp 25 jt HPP Rp 9.850.000 margin 60,6%. Screenshot Agustus yang menunjukkan WD002 Completed Rp 85 jt/-/Rp 39,45 jt/53,6% tetapi kartu Rp 0: `docs/screenshots/BETA3_by_event.png`.
- **September 2026**: EN003 Cancelled Contract Rp 40 jt Recognized 0 HPP 0 Margin — DP Hangus "—" (kartu Pendapatan Pembatalan Rp 0, padahal nilainya Rp 8 jt karena jurnal tanggal Des).
- **Agustus 2026**: WD002 Completed Contract Rp 85 jt Recognized Rp 85 jt HPP Rp 39.450.000 margin 53,6%; kartu semua Rp 0.

### 4.5 Reports → Aging (31 Des 2026)

- Open Receivables **Rp 20.000.000** (1 tagihan: INV-EN004 due 8 Okt 2026, outstanding Rp 20 jt, Partial); Open Customer Deposits **Rp 1.000.000** (1 DP EN006); Payables & Accruals **Rp 163.650.000** (31 tagihan + 0 akrual; Finance Payables Rp 162.800.000 + Accrued Rp 850.000); Vendor Deposits **Rp 800.000** (2 held).

### 4.6 Reports → Assets & Recovery

- Acquisition Cost **Rp 337.654.000** (87 aset, termasuk 1 duplikat kode) · Accumulated Depreciation **Rp 13.654.167** (di layar Assets & Recovery: Rp 13.654.167 setelah depresiasi; terdiri dari 1510 Akumulasi Penyusutan Rp 13.654.167 = usage Rp 7.341.666,67 + depresiasi Rp 6.312.499,98) · Book Value Rp 337.654.000 - Rp 13.654.167 = Rp 324.000.000-an (angka akumulatif aset: AST002 acc Rp 5.499.999,99; AST086 acc Rp 812.499,99) · Target Achieved 0 · Schedule Okt 2026: 4 baris (dobel), Nov 2026: 2 baris · Cost Recovery: Tenda Roder 8x8m 3% akumulasi Rp 1.200.000 sisa Rp 42.800.000.

### 4.7 Finance → Overview, Payables & Deposits, Journals; Purchasing

- **Overview (Des 2026)**: Total Cash Position **Rp 355.100.000** (BCA Operasional Rp 365.100.000; Kas Kecil **-Rp 10.000.000**) · Recognized Revenue **Rp 368.000.000** · HPP **Rp 167.261.667** · Gross Profit **Rp 200.738.333** (55,5%) · Open Receivables & Payables Rp 183.650.000 (Receivables Rp 20 jt · Payables Rp 163,65 jt) · Open Customer Deposits Rp 1.000.000.
- **Payables & Deposits (Des 2026)**: Vendor Payables **Rp 162.800.000** (31 open bills) · Accrued Expenses **Rp 850.000** (1 unbilled receipt) · Vendor Deposits **Rp 800.000** (2 held deposits). Screenshot: `docs/screenshots/BETA3_payables_deposits.png`.
- **Journals (Des 2026)**: **81 entri jurnal · Total debit Rp 1.468.145.833 · Total kredit Rp 1.468.145.833 (seimbang)**. Screenshot: `docs/screenshots/BETA3_jurnal.png`.
- **Purchasing Overview**: Total Orders 1 PO · Unbilled Receipts 1 (Rp 850.000) · Active Rentals 10 rental (0 in progress — semua berstatus returned/reserved, tidak ada status active) · Open Vendor Deposits 2 held Rp 800.000 (2/9).
- **Vendors**: 10 vendor, 10 kategori tampil di daftar. Screenshot: `docs/screenshots/BETA3_kategori_vendor.png`.

### 4.8 HPP aset per unit (bukti rumus)

Screenshot tabel usage WD001: `docs/screenshots/BETA3_aset_per_unit.png` (14 baris). Contoh verifikasi:

| Aset | Harga/unit (`unitPrice` atau acq/qty) | Durasi Pakai | Qty | Biaya = unitCost/durasi × qty |
|---|---|---|---|---|
| AST001 Rangka Tenda 6x6 | Rp 1.500.000 | 10 | 2 | **Rp 300.000,00** |
| AST002 Tenda Roder 8x8m | Rp 22.000.000 | 36 | 2 | **Rp 1.222.222,22** |
| AST003 Tenda Sarnafil 5x5m | Rp 6.500.000 | 24 | 2 | **Rp 541.666,67** |
| AST006 Panggung Kayu 8x4m | Rp 8.000.000 | 24 | 2 | **Rp 666.666,67** |
| AST009 Kursi Tiffany Gold | Rp 75.000 | 20 | 100 | **Rp 375.000,00** |
| AST010 Kursi Tiffany Silver | Rp 80.000 | 20 | 60 | **Rp 240.000,00** |
| AST018 Meja Bundar Buffet 180cm | Rp 750.000 | 18 | 6 | **Rp 250.000,00** |
| AST086 Panel Bunga Akrilik (form) | acq/qty = Rp 6.500.000 | 10 | — | (belum dipakai) |

Total usage WD001 **Rp 6.661.666,67** (14 baris); total seluruh event **Rp 7.341.666,67** (WD001 + EN003 Rp 80.000 + WD005 Rp 450.000 + EN006 Rp 150.000). WD005/EN006 memakai AST001 yang sama: q2 + q3 + q1 = 6 unit-pakai dari kapasitas 10 × 4 = 40; tidak ada cap terlampaui.

---

## 5. Temuan Baru (BETA-021 s/d BETA-039)

**Jumlah temuan baru: Critical 1 · High 5 · Medium 9 · Low 4 = 19 temuan.**

| ID | Modul | Keparahan | Ringkasan |
|---|---|---|---|
| BETA-021 | Store / Settings | High | Reset Data ditimpa kembali data lama bila ada tab lain aplikasi yang masih terbuka |
| BETA-022 | Event / Reports | High | Tanggal pengakuan & pembatalan memakai tanggal sistem (UTC), bukan tanggal event/selesai pilihan pengguna; semua P&L masuk Desember |
| BETA-023 | Event Payments / Finance | High | `totalPaid` dihitung dobel saat catat pembayaran (Rp 425 jt vs kas Rp 250 jt); status/termin bisa Paid tanpa kas cukup |
| BETA-024 | Purchasing / Finance | Critical | Record Return ulang pada rental yang sudah returned melakukan refund deposit lagi → kas lebih Rp 2,65 jt, Uang Jaminan Vendor negatif |
| BETA-025 | Event Items / Purchasing | High | Hapus rental tidak menghapus/membalik transaksi kas deposit, vendorDeposit, dan jurnal → deposit yatim & dobel Rp 750 rb |
| BETA-026 | Assets / Reports | High | Run Depreciation dua kali untuk periode yang sama menimbulkan beban & akumulasi penyusutan dobel |
| BETA-027 | Reports By Event | Medium | Kartu ringkasan By Event per periode bertentangan dengan tabel di bawahnya |
| BETA-028 | Finance / Reports Aging | Medium | Tanggal invoice = recognizedDate (29 Des) setelah dueDate termin (mis. due 18 Agu); aging per periode tidak akurat |
| BETA-029 | Event Actuals & COGS | Medium | Nominal direct cost negatif (`-500000`) diam-diam tersimpan positif `500000`; tidak ada validasi |
| BETA-030 | Assets | Medium | Kode aset duplikat diterima (2 record AST001) |
| BETA-031 | Event Consumables | Medium | Baris consumable duplikat diterima tanpa peringatan → HPP dobel Rp 2.850.000 |
| BETA-032 | Store / Settings | Medium | Seed Reset Data tanpa akun kas/bank (`cashAccounts: []`) → tidak bisa catat pembayaran sampai Add Account manual |
| BETA-033 | Global tanggal | Medium | `today()` memakai UTC meski timezone Asia/Jakarta → aksi 30 Des 02:20 WIB tercatat 29 Des 2026 |
| BETA-034 | Event Cancelled / Rentals | Medium | Pembatalan event tidak menyelesaikan deposit rental RO202612009 (Rp 500.000 tetap Held) |
| BETA-035 | Event Contract / Reports | Medium | Revisi kontrak setelah Completed tidak diberi penanda selisih di laporan (Contract Rp 280 jt vs Recognized Rp 250 jt) |
| BETA-036 | Event Assets | Low | "Tandai semua kembali" mengisi tanggal kembali = hari ini dan kondisi tetap "Not inspected" |
| BETA-037 | Event Budget | Low | Baseline Budget target ditimpa total baris tanpa pemberitahuan; tidak ada peringatan over-baseline |
| BETA-038 | Finance Payables | Low | Pembayaran vendor dari rekening tanpa saldo diizinkan → Kas Kecil -Rp 10.000.000 tanpa peringatan |
| BETA-039 | Finance periode | Low | Filter Periode global tidak memfilter daftar Transactions & Journals (hanya kartu ringkasan) |

### BETA-021 — Reset Data ditimpa kembali oleh data lama saat ada tab lain aplikasi yang masih terbuka
- **Tanggal:** 30 Des 2026
- **Modul:** Settings → Reset Data; `lib/store/index.ts`
- **Langkah reproduksi:**
  1. Buka aplikasi di beberapa tab/halaman (mis. `/events` dan `/finance?period=2026-11&tabs=journals`) yang masih memegang data lama di cache memori.
  2. Di tab `/settings`, klik **Reset Data** → **Reset**.
  3. Lihat localStorage `renc:db:v1` dan halaman Events/Finance.
- **Hasil diharapkan:** `renc:db:v1` terhapus dan seluruh tab menampilkan kondisi awal kosong.
- **Hasil aktual:** Setelah konfirmasi, `renc:db:v1` langsung terisi kembali **120.603 byte** (events 4, assets 81, customers 5, vendors 10, journalEntries 75, vendorBills 27, vendorDeposits 7, customerInvoices 3, customerDeposits 3) dalam < 100 ms. Event `storage` berasal dari halaman `http://localhost:3000/events` dan `http://localhost:3000/finance?period=2026-11&tabs=journals` yang menulis ulang seluruh DB dari cache masing-masing tab. Reset baru berhasil (data kosong) setelah halaman/tab lain ditinggalkan/ditutup dan key dihapus. `resetStore()` hanya `removeItem` + `cache = null` di tab sendiri; tab lain tidak membuang cache sebelum menulis (`updateCollection` menulis seluruh snapshot `cache`).
- **Keparahan:** High — pengguna tidak bisa mengandalkan Reset Data saat aplikasi terbuka di >1 tab; tab lama juga berpotensi menimpa perubahan tab baru (last-write-wins).
- **Screenshot:** —

### BETA-022 — Tanggal pengakuan pendapatan/pembatalan memakai tanggal sistem, bukan tanggal event/selesai pilihan pengguna
- **Tanggal:** 30 Des 2026
- **Modul:** Event → Complete Service / Cancel Event; Reports P&L; Journals
- **Langkah reproduksi:**
  1. Buat event Agustus–November 2026 (WD002 Agu, EN003 Sep, EN004 Okt, WD001 Nov) lalu jalankan Complete Service / Cancel Event pada 30 Des 2026 dini hari.
  2. Buka Reports → Profit & Loss untuk Agustus, September, Oktober, November, Desember 2026.
  3. Lihat jurnal Service di Finance → Journals.
- **Hasil diharapkan:** Pendapatan & HPP diakui pada periode saat jasa selesai (tanggal event/selesai dapat diisi pengguna), sehingga P&L Agustus memuat WD002 Rp 85 jt/39,45 jt, Oktober EN004 Rp 25 jt/9,85 jt, September DP hangus EN003 Rp 8 jt + WIP hangus Rp 12,28 jt, November WD001 Rp 250 jt/117,96 jt.
- **Hasil aktual:** `runStageAction` mengisi `recognizedDate: today()` dan `cancelledDate: today()` (tanggal sistem, UTC = 29 Des 2026); Complete Service/Cancel hanya punya field Notes, tidak ada pilihan tanggal. Semua jurnal Service bertanggal **29 Des 2026** (J2026120001, J2026120003, J2026120005, J2026120009, J2026120010). P&L Agustus 2026: Revenue Rp 0, HPP Rp 0, Net Rp 0; September: semua Rp 0; Oktober: Revenue 0, HPP 0, Depreciation Rp 4.208.333, Net -Rp 4.208.333; November: Revenue 0, HPP 0, Net -Rp 2.954.167; Desember: Revenue **Rp 368.000.000**, HPP **Rp 167.261.667**, Gross Rp 200.738.333, Net Rp 188.458.333. Reports → By Event periode September menampilkan EN003 "DP Hangus —" dan Oktober EN004 Recognized Rp 25 jt padahal kartu periode 0.
- **Keparahan:** High — laporan per periode (target owner) menempatkan pendapatan/HPP/pembatalan di bulan yang salah; semua angka periode Agustus–November tidak bisa dipakai.
- **Screenshot:** `docs/screenshots/BETA3_by_event.png` (kartu Agustus 0 vs tabel WD002 Rp 85 jt), `BETA3_laba_rugi.png`.

### BETA-023 — `totalPaid` dihitung ganda saat mencatat pembayaran pelanggan
- **Tanggal:** 30 Des 2026
- **Modul:** Event → Invoices & Payments → Record Payment; `components/forms/forms.tsx` (`PaymentFormDialog`), `lib/derive.ts` (`withPaymentState`)
- **Langkah reproduksi:**
  1. Buat event dengan kontrak Rp 250.000.000 dan termin DP Rp 75 jt + Pelunasan Rp 175 jt (WD001).
  2. Catat DP Rp 75.000.000 lewat Record Payment (20 Sep 2026).
  3. Catat Pelunasan Rp 175.000.000 (12 Nov 2026).
  4. Lihat field `totalPaid`, `dpReceived`, Payment Status di localStorage / UI.
- **Hasil diharapkan:** `totalPaid` = Rp 250.000.000 (sama dengan kas masuk pelanggan); tidak pernah melebihi kontrak; status Paid hanya bila kas ≥ kontrak.
- **Hasil aktual:** Setelah DP, `withPaymentState` sudah mengisi `totalPaid` = Rp 75 jt dari kas; `PaymentFormDialog` lalu menambahkan `amount` lagi ke `row.totalPaid + amount` → **Rp 150 jt** setelah DP. Setelah Pelunasan ditambah Rp 175 jt → `totalPaid` **Rp 425.000.000** sedangkan kas pelanggan (non-refund) hanya Rp 250.000.000. Event lain: WD002 `totalPaid` Rp 144.500.000 vs kas Rp 85.000.000; EN003 Rp 16.000.000 vs kas Rp 8.000.000; EN004 Rp 10.000.000 vs kas Rp 5.000.000. Karena `withPaymentState` memakai `Math.max(event.totalPaid, fromCash)`, angka dobel tertahan permanen. Akibatwan: Payment Status/termin bisa "Paid" walau kas kurang (mis. WD001 setelah DP saja `totalPaid` sudah Rp 150 jt; bila pengguna membayar Rp 100 jt lagi, totalPaid menjadi Rp 250 jt = Paid padahal kas baru Rp 175 jt), dan Invoice WD001 `paidAmount` (dihitung dari kas = Rp 250 jt) tidak sinkron dengan `totalPaid` Rp 425 jt.
- **Keparahan:** High — status pembayaran & jadwal termin salah; risiko menagih lebih/kredit kontrol keliru; angka ringkasan pembayaran per event tidak cocok dengan buku kas.
- **Screenshot:** —

### BETA-024 — Record Return ulang me-refund deposit lagi (refund melebihi deposit; akun jaminan negatif)
- **Tanggal:** 30 Des 2026
- **Modul:** Purchasing → Rentals → Record Return & Deposit Settlement
- **Langkah reproduksi:**
  1. Buat rental dengan deposit Rp 3.000.000 dan bayar depositnya (RO202612001, kas keluar Rp 3.000.000 pada 18 Nov 2026).
  2. Isi Record Return: Return Date 23 Nov 2026, Deposit Deduction Rp 350.000 → simpan. Refund Rp 2.650.000 tercatat.
  3. Buka lagi halaman rental yang sama, klik **Record Return** sekali lagi (tombol tetap aktif walau status sudah Returned), isi Return Date 23 Nov 2026, Deduction kosong/0 → simpan.
  4. Cek kas, vendorDeposits, dan Balance Sheet → 1300 Uang Jaminan Vendor.
- **Hasil diharapkan:** Rental yang sudah returned tidak bisa di-return lagi (atau return ulang memperhitungkan refund yang sudah dibayar), sehingga total refund maksimum = deposit - potongan = Rp 2.650.000.
- **Hasil aktual:** Return kedua menimpa `depositDeduction` menjadi 0 dan mencatat refund baru Rp 3.000.000 ("Pengembalian deposit rental RO202612001", 23 Nov 2026). Total refund untuk deposit Rp 3.000.000 menjadi **Rp 5.650.000** (Rp 2.650.000 + Rp 3.000.000), kelebihan kas keluar-aktual Rp 2.650.000. Tidak ada pengecekan status returned atau refund sebelumnya (`RentalReturnSheet` selalu menghitung `deposit - deduction` dari nol). Saldo akun 1300 Uang Jaminan Vendor di Neraca menjadi **-Rp 1.100.000** (kredit, seharusnya aset) dan Total Cash Position naik Rp 2.650.000 dari seharusnya Rp 352.450.000 menjadi Rp 355.100.000.
- **Keparahan:** **Critical** — uang keluar lebih bayar dan neraca/kas salah tanpa peringatan; sangat mudah terjadi karena tombol Record Return tetap tampil pada rental returned.
- **Screenshot:** —

### BETA-025 — Hapus rental meninggalkan transaksi kas deposit, vendorDeposit, dan jurnal (deposit dobel Rp 750.000)
- **Tanggal:** 30 Des 2026
- **Modul:** Event → Items & Rentals → Vendor Rentals → Hapus rental
- **Langkah reproduksi:**
  1. Di WD002, buat rental RO202612008 dengan deposit Rp 750.000 → otomatis membuat kas keluar "Deposit rental RO202612008" Rp 750.000, vendorDeposit Rp 750.000, dan jurnal.
  2. Klik **Hapus rental** pada RO202612008 → konfirmasi Hapus. (Data rental hilang; kas/deposit/jurnal tidak ikut dihapus.)
  3. Buat lagi rental pengganti (RO202612008 baru dengan nomor sama karena `nextNumber` memakai jumlah baris) deposit Rp 750.000 → kas keluar & vendorDeposit kedua.
  4. Lihat kas keluar, vendorDeposits, dan Cash Flow Agustus 2026.
- **Hasil diharapkan:** Menghapus rental membalik/menghapus kas keluar deposit, vendorDeposit, dan jurnal terkait (atau blokir hapus bila sudah ada pembayaran), sehingga hanya ada 1 deposit Rp 750.000 untuk 1 rental.
- **Hasil aktual:** Setelah hapus + buat ulang, ada **2 transaksi kas** "Deposit rental RO202612008" @ Rp 750.000 (18/20 Agu 2026; ID `cashmy91u1vcgey3` dan `cashmy91un0kj5oe`), **2 baris vendorDeposits** `auto-vd:cash:…` @ Rp 750.000 untuk rentalOrderId yang sama, dan 2 jurnal 1300/1100. Daftar Vendor Deposits Finance menampilkan "Cahaya Tenda & Roder Abadi 20 Agu 2026 Rp 750.000 RO202612008" dua kali. Cash Flow Agustus: Operating Rp 58.750.000 (seharusnya Rp 59.500.000; selisih Rp 750.000), Ending Rp 107.250.000 (seharusnya Rp 108.000.000).
- **Keparahan:** High — kas keluar fiktif dan duplikasi deposit/utang; laporan arus kas & neraca terdistorsi; `deleteRental` di `event-detail.tsx` hanya menghapus baris `rentalOrders`.
- **Screenshot:** `docs/screenshots/BETA3_payables_deposits.png` (menunjukkan deposit RO202612008 tercatat 2× Rp 750.000).

### BETA-026 — Run Depreciation dua kali untuk periode yang sama menimbulkan beban & akumulasi penyusutan dobel
- **Tanggal:** 30 Des 2026
- **Modul:** Assets → Depreciation → Run Depreciation
- **Langkah reproduksi:**
  1. Dengan 2 aset ber-`monthlyDepreciation` (AST002 Rp 1.833.333,33 dan AST086 Rp 270.833,33), klik Run Depreciation untuk periode 2026-10 → simpan.
  2. Klik Run Depreciation lagi untuk periode 2026-10 → simpan.
  3. Cek `depreciationEntries`, P&L Oktober 2026, Accumulated Depreciation AST002/AST086, dan Balance Sheet.
- **Hasil diharapkan:** Satu periode hanya dapat diposting sekali per aset (idempoten) atau ada peringatan "periode sudah diposting"; bila dijalankan ulang, nilai tidak berlipat.
- **Hasil aktual:** Run kedua menambah 2 entri lagi untuk 2026-10 (total 4 entri Oktober: 1.833.333,33 + 270.833,33 + 1.833.333,33 + 270.833,33) dan menggandakan jurnal `dep:2026-10` (5200 D / 1510 C Rp 4.208.333,32). Beban penyusutan Oktober di P&L menjadi **Rp 4.208.333** (seharusnya Rp 2.104.167), `accumulatedDepreciation` AST002 menjadi **Rp 5.499.999,99** (seharusnya Rp 3.666.666,66 untuk 2 periode Okt+Nov) dan AST086 Rp 812.499,99 (seharusnya Rp 541.666,66). Dialog juga tidak menyimpan `notes` dan tidak memvalidasi format periode.
- **Keparahan:** High — beban, akumulasi penyusutan, laba, dan ekuitas salah saji permanen; mudah terpicu karena tombol Run tetap aktif.
- **Screenshot:** —

### BETA-027 — Kartu ringkasan By Event per periode bertentangan dengan tabel By Event di bawahnya
- **Tanggal:** 30 Des 2026
- **Modul:** Reports → By Event (filter periode)
- **Langkah reproduksi:**
  1. Buka Reports → By Event untuk Agustus, Oktober, November, Desember 2026.
  2. Bandingkan kartu ringkasan (Contract Value, Recognized Revenue, Recognized COGS, Gross Profit, Pendapatan Pembatalan) dengan baris tabel event.
- **Hasil diharapkan:** Kartu ringkasan periode = jumlah baris tabel pada periode yang sama.
- **Hasil aktual:** Kartu memakai jurnal per periode (tanggal pengakuan = Des) sedangkan tabel memfilter `event.eventDate` bulan terpilih dan menampilkan `recognizedRevenue`/HPP per event:
  - Desember 2026: kartu Recognized Revenue **Rp 360.000.000**, COGS **Rp 167.261.667**, Pembatalan **Rp 8.000.000**; tabel "**Tidak ada event di Desember 2026**" (0 event).
  - Oktober 2026: kartu semua Rp 0; tabel EN004 Completed Recognized Rp 25.000.000, HPP Rp 9.850.000, margin 60,6%.
  - November 2026: kartu Revenue Rp 0/COGS Rp 0; tabel WD001 Recognized Rp 250.000.000, HPP Rp 117.961.667, margin 52,8%.
  - Agustus 2026: kartu Rp 0; tabel WD002 Recognized Rp 85.000.000, HPP Rp 39.450.000, margin 53,6%.
- **Keparahan:** Medium — dalam satu halaman pengguna mendapat dua angka berbeda dan tidak tahu mana yang benar; sangat menyesatkan untuk laporan per periode.
- **Screenshot:** `docs/screenshots/BETA3_by_event.png`.

### BETA-028 — Tanggal invoice setelah jatuh tempo; Aging per periode tidak akurat
- **Tanggal:** 30 Des 2026
- **Modul:** Reports → Aging; Finance → Receivables & DP; `deriveCustomerInvoices`
- **Langkah reproduksi:**
  1. Selesaikan event dengan termin berdue date lampau (WD002: kontrak disetujui 18 Agu 2026; EN004: pelunasan jatuh tempo 8 Okt 2026).
  2. Buka Finance → Receivables & DP dan Reports → Aging per 31 Agustus 2026 / 31 Desember 2026.
- **Hasil diharapkan:** Tanggal invoice = tanggal pengakuan yang wajar (tidak mendahului event), `dueDate` ≥ tanggal invoice; Aging per tanggal tertentu menghitung piutang berdasarkan tanggal invoice & due date.
- **Hasil aktual:** `deriveCustomerInvoices` mengisi `date` = `recognizedDate` (29 Des 2026) tetapi `dueDate` = dueDate termin terakhir: INV-WD001 date 29 Des 2026 due **15 Des 2026** (due 14 hari sebelum invoice, karena revisi kontrak); INV-WD002 date 29 Des 2026 due **18 Agu 2026** (4 bulan sebelum invoice); INV-EN004 date 29 Des 2026 due **8 Okt 2026**. Aging per 31 Agustus 2026: Open Receivables Rp 0 walau WD002 sudah selesai Agustus. Outstanding EN004 Rp 20.000.000 tampil di Aging Des 2026 (umur negatif bila dihitung dari due date).
- **Keparahan:** Medium — laporan penagihan/aging dan tanggal dokumen tidak dapat dipercaya; due date sebelum invoice membingungkan penagihan.
- **Screenshot:** —

### BETA-029 — Nominal direct cost negatif diam-diam tersimpan positif
- **Tanggal:** 30 Des 2026
- **Modul:** Event → Actuals & COGS → Add Direct Cost (tabel inline `EditableCurrencyCell`)
- **Langkah reproduksi:**
  1. Di WD001, klik Add Direct Cost, isi deskripsi "Uji nominal negatif", ketik nominal `-500000` pada sel Nominal.
  2. Lihat nilai tersimpan dan HPP event.
- **Hasil diharapkan:** Input negatif ditolak dengan pesan validasi (atau tidak diterima), bukan dibalik menjadi positif.
- **Hasil aktual:** `EditableCurrencyCell` menjalankan `event.target.value.replace(/\D/g, "")` sehingga tanda "-" dibuang: input `-500000` menjadi `500000`. Tersimpan direct cost "Uji nominal negatif" **+Rp 500.000**, HPP WD001 naik dari Rp 117.461.667 menjadi Rp 117.961.667, jurnal PDP D Rp 500.000 / Utang Vendor C Rp 500.000, bill TAG-WD001-D11 Rp 500.000. Tidak ada peringatan/validasi nominal > 0. (Direct cost lain dengan nominal kosong tersimpan Rp 0 tanpa error dan tanpa bill — minor.)
- **Keparahan:** Medium — koreksi/pengurangan biaya yang diketik pengguna berubah menjadi penambahan biaya; HPP & utang salah.
- **Screenshot:** —

### BETA-030 — Kode aset duplikat diterima
- **Tanggal:** 30 Des 2026
- **Modul:** Assets → Add Asset
- **Langkah reproduksi:**
  1. Di Assets, klik Add Asset, isi Asset Code `AST001`, nama "Duplikat Rangka Tenda 6x6 (uji kode ganda)", kategori Tenda, harga beli Rp 18.000.000, Durasi 10, Qty 4, Unit.
  2. Simpan lalu cari kode AST001.
- **Hasil diharapkan:** Kode aset unik; penyimpanan ditolak dengan pesan "kode aset sudah dipakai" (kode dibuat otomatis/validasi).
- **Hasil aktual:** Tersimpan sebagai record kedua berkode **AST001** (`astmy93csklb74e`); kini ada 2 aset dengan kode AST001 di daftar, laporan aset, pilihan dropdown Asset pada pemakaian aset, dan nilai perolehan total bertambah Rp 18.000.000. Tidak ada validasi duplikat `code` di `AssetFormSheet`.
- **Keparahan:** Medium — kode referensi aset ganda membuat pemilihan aset/pelacakan audit ambigu dan laporan aset tidak dapat direkonsiliasi per kode.
- **Screenshot:** —

### BETA-031 — Baris consumable duplikat diterima tanpa peringatan
- **Tanggal:** 30 Des 2026
- **Modul:** Event → Items & Rentals → Add Consumable (dan tabel inline)
- **Langkah reproduksi:**
  1. Di WD001 sudah ada consumable "Kain Shifon, Kawat, Lem & Lakban" qty 3 Rp 2.850.000 (20 Nov 2026).
  2. Klik Add Consumable, isi nama yang sama "Kain Shifon, Kawat, Lem & Lakban", qty 2, kategori Oasis, satuan buah, nominal Rp 2.850.000 → simpan.
  3. Cek total HPP dan daftar Vendor Bills.
- **Hasil diharapkan:** Peringatan duplikat atau konfirmasi; bila tetap disimpan, pengguna sadar ada dua baris identik.
- **Hasil aktual:** Baris kedua tersimpan tanpa peringatan; total consumable WD001 menjadi **2 × Rp 2.850.000 = Rp 5.700.000**; HPP WD001 bertambah Rp 2.850.000 menjadi Rp 117.961.667; vendorBills membuat TAG-WD001-C01 dan TAG-WD001-C02 masing-masing Rp 2.850.000. Tidak ada deteksi duplikat nama/tanggal/nominal di `ConsumableFormSheet` maupun tabel inline.
- **Keparahan:** Medium — risiko HPP & utang dobel karena kecelakaan input berulang.
- **Screenshot:** —

### BETA-032 — Seed Reset Data kosong akun kas/bank; pembayaran tidak bisa dicatat tanpa Add Account manual
- **Tanggal:** 30 Des 2026
- **Modul:** Settings → Reset Data; Settings → Accounts & Ledger; Event → Record Payment; `lib/store/index.ts`
- **Langkah reproduksi:**
  1. Kosongkan data hingga kondisi seed (Reset Data bersih) lalu buka Event → Invoices & Payments → Record Payment.
  2. Lihat dropdown Destination Account; buka juga Settings → Accounts & Ledger → Cash / Bank Accounts.
- **Hasil diharapkan:** Kondisi awal sudah memiliki akun kas/bank standar (seperti default di `lib/dummy-data/master.ts`: BCA Operasional, Mandiri Bisnis, Kas Kecil) agar pembayaran/DP bisa langsung dicatat.
- **Hasil aktual:** `seed.cashAccounts` di `lib/store/index.ts` adalah `[]` dan `defaultCashAccounts` di `master.ts` tidak diimpor/dipakai store. Setelah reset bersih, Settings → Accounts & Ledger menampilkan "Cash / Bank Accounts — No data yet."; dropdown Destination Account pada Record Payment kosong sehingga pembayaran pelanggan, deposit rental, dan pembayaran vendor tidak bisa disimpan. Pada sesi ini penguji harus membuat manual 2 akun (BCA Operasional opening Rp 15.000.000; Kas Kecil opening Rp 0) lewat Settings → Add Account sebelum alur kas berjalan. Akibatnya `id` akun baru (`accmy91k…`) juga bukan `cashbca` default yang dirujuk beberapa laporan/kode.
- **Keparahan:** Medium — alur kas (inti) buntu setelah Reset Data; user non-teknis tidak tahu harus membuat akun bank dulu.
- **Screenshot:** —

### BETA-033 — Tanggal aksi memakai UTC meski timezone bisnis Asia/Jakarta
- **Tanggal:** 30 Des 2026
- **Modul:** Global (`today()` di `components/forms/forms.tsx`, `todayIso()` di `lib/derive.ts`, `yyyymm()`)
- **Langkah reproduksi:**
  1. Jalankan aplikasi pada 30 Des 2026 pukul 02:20 WIB (masih 29 Des 2026 UTC).
  2. Selesaikan satu event, batalkan satu event, dan jalankan aksi "Tandai semua kembali".
  3. Lihat tanggal yang tercatat pada `recognizedDate`, `cancelledDate`, nomor jurnal, dan `returnDate` massal.
- **Hasil diharapkan:** Tanggal mengikuti zona waktu bisnis yang dipilih (Asia/Jakarta) → 30 Des 2026.
- **Hasil aktual:** Semua `today()` memakai `new Date().toISOString().slice(0, 10)` (UTC) sehingga tercatat **2026-12-29** walau jam lokal 30 Des 2026 02:20 WIB. Jurnal Service/Depreciation & pengakuan event memakai tanggal 29 Des; di batas bulan/tahun (1 Jan 00:00–06:59 WIB) transaksi akan jatuh ke 31 Des tahun sebelumnya dan periode akuntansi salah. Policy Settings menampilkan timezone Asia/Jakarta.
- **Keparahan:** Medium — tanggal dokumen/jurnal off 1 hari untuk transaksi dini hari; berpotensi salah periode di awal bulan.
- **Screenshot:** —

### BETA-034 — Pembatalan event tidak menyelesaikan deposit rental (RO202612009 tetap Held Rp 500.000)
- **Tanggal:** 30 Des 2026
- **Modul:** Event EN003 → Cancel Event; Purchasing → Rentals RO202612009; Finance → Payables & Deposits
- **Langkah reproduksi:**
  1. Di EN003 (September), buat rental RO202612009 Rp 8.000.000 dengan deposit Rp 500.000 (dibayar 10 Sep 2026 → kas keluar & vendorDeposit Held).
  2. Klik Cancel Event (DP Forfeited) → konfirmasi.
  3. Buka Purchasing → Rentals RO202612009, Finance → Payables & Deposits, dan Balance Sheet.
- **Hasil diharapkan:** Saat event dibatalkan, rental milik event dilepas dan deposit yang masih dipegang vendor diselesaikan (dikembalikan ke kas atau dipotong) atau minimal tercatat sebagai tagihan/piutang jaminan; tidak ada deposit Held pada event batal tanpa tindak lanjut.
- **Hasil aktual:** `prepareDb` hanya menormalkan `status` rental menjadi `returned`, tetapi `depositStatus` tetap `held` dan tidak ada refund/potongan/nilai `returnDate`. RO202612009 tampil Returned + Held Rp 500.000 di Finance → Payables & Deposits (Vendor Deposits Held Rp 500.000 untuk EN003 Cancelled); kas keluar Rp 500.000 tetap mengendap di akun 1300 dan tidak ada kas masuk pengembalian. (RO202612010 EN004 juga Held wajar karena belum retur.)
- **Keparahan:** Medium — deposit vendor event batal tidak pernah selesai; perlu retur manual yang membingungkan setelah event Cancelled.
- **Screenshot:** `docs/screenshots/BETA3_payables_deposits.png`.

### BETA-035 — Revisi kontrak setelah Completed tidak diberi penanda selisih di laporan
- **Tanggal:** 30 Des 2026
- **Modul:** Event → Revise Contract; Reports → By Event / Profit & Loss
- **Langkah reproduksi:**
  1. WD001 Completed dengan Contract Rp 250.000.000 dan Recognized Revenue Rp 250.000.000.
  2. Klik Revise Contract, ubah Net Value menjadi Rp 280.000.000, simpan (muncul peringatan di dialog).
  3. Buka Reports → By Event periode November 2026.
- **Hasil diharapkan:** Sesuai U-07: laporan tidak boleh menampilkan Contract Rp 280 jt dan Recognized Rp 250 jt tanpa penjelasan; ada penanda selisih/revisi (atau recognized ikut disesuaikan).
- **Hasil aktual:** Revisi tersimpan: `contractValue` Rp 280.000.000, `recognizedRevenue` tetap Rp 250.000.000, `activities` mencatat "Contract Value baru Rp 280.000.000; recognized revenue tetap Rp 250.000.000; selisih Rp 30.000.000". Namun laporan By Event (dan Customers "Total Contract Value" Ayu & Reza Rp 280.000.000) hanya menampilkan Contract Rp 280 jt vs Recognized Rp 250 jt tanpa penanda selisih; P&L tetap Revenue Rp 250 jt; invoice tetap Rp 250 jt. Penjelasan hanya ada di tab History event.
- **Keparahan:** Medium — pembaca laporan melihat kontrak Rp 280 jt tetapi pendapatan diakui Rp 250 jt tanpa konteks; U-07 belum lulus sepenuhnya.
- **Screenshot:** `docs/screenshots/BETA3_by_event.png` (Agustus, polanya sama di November).

### BETA-036 — "Tandai semua kembali" memakai tanggal hari ini dan kondisi tetap "Not inspected"
- **Tanggal:** 30 Des 2026
- **Modul:** Event → Items & Rentals → Asset Reservation & Usage
- **Langkah reproduksi:**
  1. Di WD001 (event 21 Nov 2026, aset kembali 23 Nov 2026) atau EN006, klik "Tandai semua kembali".
  2. Lihat kolom Tanggal Kembali dan Kondisi.
- **Hasil diharapkan:** Pengguna bisa mengisi/memilih tanggal kembali aktual (atau default tanggal event) dan kondisi massal (Good/Damaged), sehingga jejak pengembalian akurat.
- **Hasil aktual:** Aksi massal mengisi `returnDate` = tanggal sistem hari ini (29 Des 2026) untuk semua baris, bukan 23 Nov 2026; `conditionOnReturn` tetap kosong sehingga kolom Kondisi "Not inspected" di semua 18 baris. Tidak ada dialog konfirmasi/tanggal/kondisi pada tombol tersebut.
- **Keparahan:** Low — data tanggal kembali & kondisi tidak akurat; audit pemakaian aset lemah.
- **Screenshot:** `docs/screenshots/BETA3_aset_per_unit.png` (semua "Not inspected").

### BETA-037 — Baseline Budget target ditimpa total baris tanpa pemberitahuan; tidak ada peringatan over-baseline
- **Tanggal:** 30 Des 2026
- **Modul:** Event → Create/Edit Event; Event → Budget
- **Langkah reproduksi:**
  1. Create Event dengan Baseline Budget Rp 160.000.000 (WD001), lalu tambahkan 8 budget line total baseline Rp 140.000.000.
  2. Buka tab Budget / Contract & Terms dan field `budgetBaseline`.
  3. Ulangi untuk WD002 (diisi 65 jt, baris 57 jt), EN003 (28 jt → 24 jt), EN004 (18 jt → 14 jt).
- **Hasil diharapkan:** Sesuai U-18: selisih target vs total baris ditampilkan/diperingatkan; bila total baris melebihi baseline awal muncul peringatan.
- **Hasil aktual:** `prepareDb` menimpa `event.budgetBaseline` = Σ `baselineAmount` begitu ada ≥1 baris: WD001 160 jt → 140 jt; WD002 65 jt → 57 jt; EN003 28 jt → 24 jt; EN004 18 jt → 14 jt. Nilai target awal yang diketik di Create Event hilang tanpa pemberitahuan; tidak ada peringatan bila total baris melebihi target awal (karena target sudah tertimpa). EN006 yang belum punya baris tetap Rp 8 jt.
- **Keparahan:** Low — konsistensi baseline vs baris tercapai, tetapi target anggaran yang dimasukkan pengguna hilang diam-diam dan validasi baseline belum ada.
- **Screenshot:** —

### BETA-038 — Pembayaran vendor dari rekening tanpa saldo diizinkan (Kas Kecil -Rp 10.000.000)
- **Tanggal:** 30 Des 2026
- **Modul:** Finance → Payables & Deposits → Record Vendor Payment
- **Langkah reproduksi:**
  1. Buat akun Kas Kecil dengan saldo Rp 0.
  2. Di Payables & Deposits, klik Record Vendor Payment, pilih VB-RO202612001 (sisa Rp 24.000.000), nominal Rp 10.000.000, Rekening Sumber Kas Kecil, tanggal 25 Nov 2026 → simpan.
  3. Buka Finance → Overview / Balance by Account.
- **Hasil diharapkan:** Peringatan saldo tidak cukup / pencegahan (atau minimal konfirmasi) karena Kas Kecil Rp 0.
- **Hasil aktual:** Pembayaran tersimpan; kas keluar Rp 10.000.000 dari akun Kas Kecil sehingga saldo **-Rp 10.000.000** (Financial Overview & Balance Sheet 1100 Kas & Bank tetap Rp 355.100.000 total karena BCA Rp 365.100.000 + Kas Kecil -Rp 10.000.000). Tidak ada validasi saldo minimum akun; `bill.paidAmount` Rp 10 jt, status Partial, jurnal 2200/1100 Rp 10 jt sesuai. (Rekening sumber juga bisa tidak dipilih; form memakai fallback akun pertama.)
- **Keparahan:** Low — akun kas bersaldo negatif dan laporan per akun menyesatkan; perlu validasi saldo/peringatan.
- **Screenshot:** `docs/screenshots/BETA3_payables_deposits.png`.

### BETA-039 — Filter Periode di Finance tidak memfilter daftar Transactions dan Journals
- **Tanggal:** 30 Des 2026
- **Modul:** Finance → Transactions; Finance → Journals; header Periode
- **Langkah reproduksi:**
  1. Buka `finance?tabs=transactions&period=2026-08` (Agustus 2026).
  2. Lihat daftar transaksi; ganti ke `finance?tabs=journals&period=2026-11`.
  3. Bandingkan label periode di header dengan baris yang tampil dan total jurnal.
- **Hasil diharapkan:** Daftar transaksi & jurnal ikut periode aktif di header (Agustus hanya transaksi Agustus; November hanya jurnal November), atau label periode dijelaskan sebagai ringkasan saja.
- **Hasil aktual:** Header "Periode Agustus 2026", tetapi Finance → Transactions tetap menampilkan semua transaksi lintas periode (20 Sep 2026 DP WD001, 12 Nov 2026 Pelunasan WD001, 20 Jul DP WD002, 18 Agu, 24 Jul, 18 Nov deposit rental, dst). Finance → Journals pada `period=2026-11` tetap menampilkan **80 entri** dengan total debit/kredit seluruh periode Rp 1.463.937.500 dan baris teratas J2026120010/J2026120009 (Desember) — hanya dropdown terpisah "Filter Periods" yang bisa memfilter. Total header jurnal tidak ikut periode.
- **Keparahan:** Low — pengguna bisa salah membaca daftar transaksi/jurnal periode; fitur filter periode belum menyeluruh (BETA-017/010 belum tuntas di halaman Finance).
- **Screenshot:** `docs/screenshots/BETA3_jurnal.png` (header Desember 2026; baris Nov ikut tampil).

---

## 6. Matriks Kelengkapan Fitur (sesudah perbaikan)

Status: **Bekerja** = fungsi utama benar; **Sebagian** = ada tapi belum lengkap/bermasalah; **Tidak Ada** = belum tersedia.

| Fitur | Status | Bukti / temuan |
|---|---|---|
| Reset Data & seed master | **Sebagian** | Membersihkan data bila tidak ada tab lain, tetapi ditimpa tab lain (BETA-021); seed tanpa akun kas/bank (BETA-032). |
| Master Customer | Sebagian | Tambah & validasi duplikat bekerja (BETA-008 benar); tanpa profil/riwayat/CRM (BETA-015). |
| Master Aset via form (Add/Edit) | **Bekerja** | Durasi Pakai, Harga per Unit Pakai, lokasi, tanggal, umur, residu tersimpan; edit AST002 menghitung `monthlyDepreciation` (BETA-011 sebagian benar). |
| Master Aset via Import CSV | Sebagian | 85 aset terimpor cepat, kode AST001–AST085 berurutan; lokasi/tanggal/umur/residu kosong, tracking lot (BETA-011 sisa). |
| Kategori/props 85 aset impor + 2 form | Bekerja | 14 kategori; total perolehan Rp 337.654.000; duplikat kode diterima (BETA-030). |
| Master Vendor | Sebagian | 10 vendor, 12 kategori baru bekerja; tanpa NPWP/rekening/termin/limit & proteksi hapus (BETA-020 sisa). |
| Event: Create/Edit, kontrak, termin, Confirm, Revise | **Bekerja** | 7 event; kontrak v2 tersimpan; Edit Event mengunci contract saat Completed; revisi beri peringatan & activity; laporan belum menandai selisih (BETA-035); Revise mengosongkan status termin lalu dihitung ulang dari totalPaid dobel. |
| Event: Budget line | Bekerja | WD001 8 baris, WD002 6, EN003 4, EN004 3; placeholder tidak tersimpan; baseline target tertimpa (BETA-037). |
| Event: Consumable, Direct Cost, Rental | **Bekerja** | Form & tabel inline menyimpan; direct cost & consumable membuat bill + jurnal; rental membuat bill + deposit + kas + jurnal; sisa input negatif dibalik (BETA-029), duplikat consumable (BETA-031), hapus rental orphan (BETA-025). |
| Pemakaian aset & deteksi bentrok | **Bekerja** | 18 baris; tanggal default event; returnDate → Returned; conflict dihitung per kapasitas/qty; release/restore saat Cancel/Complete/Undo; kondisi & tanggal massal kurang (BETA-036). |
| HPP pemakaian aset (rumus per unit) | **Bekerja** | 14 baris WD001 sesuai rumus; total Rp 6.661.666,67; kapasitas & cap biaya; tidak ada baris aktif Rp 0. |
| Pembayaran pelanggan (DP, Pelunasan) | **Sebagian** | Kas, customerDeposits, invoice, termin terbentuk; `totalPaid` dobel (BETA-023), tanggal invoice/due (BETA-028). |
| Complete Service & pengakuan | **Bekerja** | Revenue Rp 250 jt (WD001), Rp 85 jt (WD002), Rp 25 jt (EN004), Rp 0 (WD005); HPP live sinkron. Tanggal pengakuan salah periode (BETA-022). |
| Complete Service / Cancel / Undo lifecycle | Sebagian | Status aset/rental dilepas & dipulihkan; DP hangus & WIP hangus dijurnal; deposit rental batal tetap Held (BETA-034); tanggal UTC (BETA-033). |
| Reports → By Event | **Sebagian** | Tabel per event akurat; kartu ringkasan periode bertentangan dengan tabel (BETA-027). |
| Reports → Profit & Loss | **Sebagian** | Nilai nyata, margin & net profit benar total; periode salah karena tanggal pengakuan (BETA-022). |
| Reports → Balance Sheet | **Bekerja** | Seimbang Rp 360.945.833 = Rp 164.650.000 + Rp 196.295.833 (3 Des 2026); akun jaminan negatif akibat BETA-024. |
| Reports → Cash Flow | Sebagian | Saldo & arus per akun benar rumus; proyeksi kas mengecualikan Cancelled & Paid; arus Agustus terdistorsi deposit yatim (BETA-025); periode Des tanpa transaksi. |
| Reports → Aging | Sebagian | Receivables/Deposits/Payables tampil real; tanggal invoice setelah due date & aging per periode tidak akurat (BETA-028). |
| Reports → Assets & Recovery | Sebagian | Accumulated Depreciation & schedule Nov tampil; Cost Recovery tampil; run dobel (BETA-026); Export tidak berfungsi (BETA-018). |
| Finance → Overview | **Sebagian** | Total Cash, Revenue, HPP, Gross, AR/AP, Deposits, Balance by Account sinkron; satu akun negatif (BETA-038). |
| Finance → Transactions | **Bekerja** | 24 transaksi (13 receipt, 11 payment), semua Posted; filter periode global belum memfilter daftar (BETA-039). |
| Finance → Journals | **Bekerja** | 81 jurnal, debit=kredit Rp 1.468.145.833,32, auto-jurnal + depresiasi + pembayaran vendor; filter periode global belum memfilter daftar (BETA-039). |
| Finance → Payables & Deposits | **Bekerja** | Vendor Bills 31 (Rp 162,8 jt outstanding), Accrued Rp 850 rb, Deposits Rp 800 rb Held; pembayaran vendor & bill berjalan; sisa validasi saldo (BETA-038). |
| Finance → Receivables & DP | **Bekerja** | 3 invoice (2 Paid, 1 Partial Rp 20 jt), 5 customerDeposits (open/applied/forfeited); tanggal invoice (BETA-028). |
| Purchasing → Orders / Receipts | **Bekerja** | PO202611001 & RC202611001 accrued; jurnal 6100/2300; PO status received. |
| Purchasing → Rentals | **Sebagian** | 10 rental, return + potongan + refund + sinkron deposit; return sebagian belum ada; re-return refund dobel (BETA-024); hapus rental orphan (BETA-025); deposit event batal tetap Held (BETA-034). |
| Purchasing → Vendors | Sebagian | 10 vendor & 12 kategori; tanpa NPWP/rekening/termin/limit (BETA-020 sisa). |
| Cetak/unduh dokumen (invoice, kwitansi, PO, BAST) | Tidak Ada | Tidak ada tombol cetak/unduh (BETA-014 masih terjadi). |
| CRM pelanggan | Tidak Ada | Hanya daftar statis (BETA-015 masih terjadi). |
| Filter periode laporan | **Sebagian** | Reports/Overview/Assets/Dashboard terfilter; Finance Transactions & Journals tidak (BETA-039); kartu By Event vs tabel (BETA-027); tanggal pengakuan (BETA-022). |
| Ekspor data (CSV) | Tidak Ada | Semua tombol Export di Reports tidak bereaksi (BETA-018 sisa); ekspor master/mutasi aset belum ada. |
| Impor data (CSV aset & bank statement) | Sebagian | Impor aset bekerja (tanpa kolom lokasi/tanggal/umur/residu); bank statement belum diuji. |
| Depreciation & Cost Recovery | Sebagian | Dialog & target bekerja; run ganda tidak dicegah (BETA-026); export belum ada. |
| Manajemen pengguna & hak akses | Tidak diuji | `users: []`; menu Users & Roles ada tetapi tidak diuji di sesi ini. |
| Settings selain akun & reset | Tidak diuji | Master Data, Save Policies, Period Close tidak diuji. |

---

## 7. Status Target Owner

**Target owner "semua fitur lengkap dan Reports serta Finance punya nilai nyata dari event yang sudah dijalankan": BELUM TERCAPAI SEPENUHNYA, tetapi sudah jauh lebih baik.**

Yang sudah tercapai:
- Auto-jurnal & laporan utama bernilai nyata dan seimbang: 81 jurnal debit=kredit Rp 1.468.145.833,32; Laba Rugi Des 2026 Revenue Rp 368 jt · HPP Rp 167,26 jt · Laba bersih Rp 188,46 jt; Neraca seimbang Rp 360,95 jt = Rp 164,65 jt + Rp 196,30 jt.
- Alur uang keluar & utang vendor berjalan: rental membuat bill + deposit + kas + jurnal; direct cost membuat bill + jurnal; pembayaran vendor mengurangi kas & utang; PO & receipt accrued berjalan; Aging/Payables/Deposits dan Journals terisi.
- HPP aset per unit sesuai rumus dan konsisten di Actuals, Reports, `actualHpp`, dan Dashboard (WD001 Rp 117.961.667 termasuk 14 baris aset Rp 6.661.666,67; EN004 live Rp 9.850.000 setelah biaya tambahan).
- Pembatalan event: DP hangus Rp 8 jt & WIP hangus Rp 12,28 jt terpisah di jurnal & laporan; aset/rental dilepas dan bisa di-undo.
- Master vendor 12 kategori; harga per unit & durasi aset bisa diedit; validasi duplikat customer; baris placeholder tidak tersimpan; filter periode ada di Reports/Finance/Assets/Dashboard.

Belum tercapai / masih menghalangi:
1. **Integritas angka kas & status bayar:** `totalPaid` dobel (BETA-023), refund deposit dobel (BETA-024), deposit yatim akibat hapus rental (BETA-025), penyusutan bisa dobel (BETA-026), nominal negatif dibalik (BETA-029). Ini membuat angka laporan tidak bisa dipercaya penuh.
2. **Periode laporan belum benar:** semua pengakuan/pembatalan memakai tanggal sistem (BETA-022) dan kartu By Event bertentangan dengan tabel (BETA-027); Finance Transactions/Journals belum ikut filter periode (BETA-039).
3. **Dokumen, CRM, ekspor, NPWP vendor** belum ada (BETA-014, BETA-015, BETA-018 sisa, BETA-020 sisa).
4. **Reset Data** belum aman multi-tab dan seed tanpa akun kas (BETA-021, BETA-032).

---

## 8. Yang Belum Sempat Diuji / Catatan Jujur

- **Reset Data** hanya berhasil setelah halaman lain ditinggalkan; perilaku multi-tab dicatat sebagai BETA-021. Setelah reset bersih, akun kas/bank kosong dan harus dibuat manual (BETA-032) — bukan data awal dari owner.
- **Export CSV** tidak menghasilkan file untuk keenam tombol Reports (diuji dengan memantau `URL.createObjectURL`/klik anchor: 0 blob, 0 unduhan).
- **Period Close, Rekonsiliasi Bank, Import Bank Statement, Maintenance, CRUD Users, Save Policies, Master Data Settings, dan penghapusan vendor/aset** belum diuji di sesi ini (tidak ada aksi hapus vendor/aset di UI).
- **Return rental sebagian per baris/qty** belum ada di UI sehingga U-05 bagian 3 tidak dapat dijalankan; hanya retur penuh.
- **Edit rencana tanggal aset** dilakukan lewat sel tanggal inline (bukan form terpisah); sudah terverifikasi berubah dan memicu hitung ulang bentrok.
- **Retur ulang rental** dan **Run Depreciation ganda** sengaja dijalankan untuk menguji edge case; efeknya (refund dobel Rp 2,65 jt, depresiasi Okt dobel Rp 2,104 jt, hapus rental meninggalkan deposit Rp 750 rb) dibiarkan tersimpan di localStorage agar owner dapat melihat langsung, sesuai aturan sesi.
- **Data uji sengaja memuat artefak edge case**: 1 aset duplikat kode AST001, 1 consumable duplikat Rp 2,85 jt, 1 direct cost nol Rp 0, 1 direct cost negatif yang tersimpan +Rp 500 rb, 1 rental RO202612008 dengan deposit 2× Rp 750 rb, akun Kas Kecil -Rp 10 jt, serta WD005/EN006/WD007 sebagai event uji tanpa data lengkap. Angka laporan di bagian 4 adalah angka NYATA dari data yang tertinggal tersebut (bukan angka ideal).
- **Tanggal sesi** tercatat 29–30 Des 2026 karena tanggal sistem UTC (BETA-033).

---

## 9. Data Ditinggalkan untuk Review User

localStorage `renc:db:v1` **tidak di-reset** di akhir test ketiga. Isi yang tertinggal:
- 4 customer, 10 vendor, 7 event (WD001/WD002/EN004/WD005 Completed; EN003 Cancelled; EN006 Confirmed; WD007 Inquiry), 87 aset, 18 pemakaian aset, 10 rental, 31 vendor bill, 9 vendor deposit, 24 transaksi kas, 3 invoice, 5 customer deposit, 81 jurnal, 6 entri penyusutan, 1 target recovery, 1 PO, 1 receipt.
- Saldo Kas & Bank Rp 355.100.000 (BCA Operasional Rp 365.100.000 + Kas Kecil -Rp 10.000.000); Utang Vendor Rp 162.800.000; Piutang Rp 20.000.000; Uang Jaminan Vendor -Rp 1.100.000.
- Bukti temuan utama tersimpan: refund RO202612001 ganda (5,65 jt), deposit RO202612008 ganda (2×750 rb), depresiasi Okt ganda (4 baris), totalPaid WD001 Rp 425 jt, 2 record AST001, 2 consumable "Kain Shifon…", direct cost "Uji biaya nol (0)" dan "Uji nominal negatif" Rp 500 rb, jurnal Service bertanggal 29 Des 2026.
- Tidak ada commit/push yang dilakukan. Screenshot `BETA3_*.png` disimpan di `docs/screenshots/`.

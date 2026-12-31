# TEST LOG 7 — Rencana Dekorasi Tahap 6: Uji End-to-End Backend Convex (Data Fresh)

- Tanggal sesi: 31 Desember 2026 (WIB)
- Penguji: BETA (End-to-End Beta Tester)
- Aplikasi: Rencana Dekorasi, http://localhost:3000, backend Convex dev `dapper-trout-345` (repo `C:\Proj\renc`)
- Acuan: `docs/WIRING_FE_CONVEX.md`, `docs/SCHEMA_CONVEX.md`, `docs/ALUR_EVENT_DARI_CUSTOMER_SAMPAI_CLOSING.md`, `docs/PANDUAN_PENGGUNAAN.md`
- Kode aplikasi tidak diubah. Tidak ada commit/push. File yang ditulis: laporan ini dan `docs/test/screenshots/BETA7_neraca_negatif.png`.
- Data uji fresh (deployment bersih: 26 tabel kosong, hanya CoA default 23 akun + 1 settings). Tidak ada migrasi localStorage.

> **Catatan letak laporan.** Brief menyebut `docs/TEST_LOG.md` atau laporan terpisah. Riwayat uji sebelumnya ada di `docs/test/TEST_LOG_4..6.md`, jadi laporan ini diletakkan di `docs/test/TEST_LOG_7.md` agar seri tidak terputus (ID temuan melanjutkan BETA-051 → BETA-052..057). Tidak ada file `docs/TEST_LOG.md` yang dibuat/ditimpa.

---

## 1. Ringkasan

Uji end-to-end tahap 6 dijalankan penuh di browser dengan data fresh: master data → customer → event → budget lines → kontrak/termin → Confirm → DP → pemakaian aset → consumable → direct cost → rental + deposit + Record Return → PO + receipt + bill + bayar → Complete Service → pelunasan → Revise Contract → Cancel/Undo Cancel → depresiasi → cost recovery → laporan → reload/persistensi.

**Hasil:** alur utama berjalan dan data tersimpan di Convex (bukan localStorage), jurnal seimbang, angka HPP/margin/laba konsisten di Dashboard, By Event, P&L, Aging, Assets, dan Finance. Ditemukan **6 temuan** (1 High, 2 Medium, 3 Low).

| ID | Modul | Keparahan | Ringkasan |
|---|---|---|---|
| BETA-052 | Reports / Finance / Jurnal | High | Neraca salah saat pelunasan diterima **pada tanggal yang sama** dengan Complete Service: Piutang Pelanggan −Rp 42 jt dan Uang Muka Pelanggan (DP) −Rp 42 jt, Total Liabilitas −Rp 32,15 jt. Neraca tetap menyatakan "balanced". |
| BETA-053 | Event → Actuals & COGS (Direct Cost inline) | Medium | Baris Direct Cost baru langsung dikirim ke server dengan nominal Rp 0 saat user baru mengetik deskripsi → alert "Nominal direct cost harus lebih dari 0" berulang 5× dan 22 error konsol; baris tidak bisa disimpan secara wajar. |
| BETA-054 | Assets / Reports (Neraca) | Medium | Add Asset tidak membuat jurnal kapitalisasi: Neraca tidak memuat akun 1500 Aset Tetap, padahal ada 1510 Akumulasi Penyusutan −Rp 450 rb dan beban penyusutan Rp 150 rb di P&L; Kas tidak berkurang Rp 6 jt (konfirmasi ulang catatan lama, masih berlaku di Convex). |
| BETA-055 | Settings → Master Data | Low | Kolom "Type / Group" kategori biaya bisa diketik bebas; nilai di luar enum lolos di form lalu ditolak server dengan pesan validator mentah `ArgumentValidationError … v.union(...)`. |
| BETA-056 | Reports → Balance Sheet | Low | Sesaat setelah dibuka, Neraca menampilkan "Total Assets Rp 0 … balanced Rp 0 = Rp 0 + Rp 0" sebelum query Convex selesai dimuat (tidak ada indikator loading). |
| BETA-057 | Data Convex — events.budgetLines[].actualAmount | Low | Field tersimpan `actualAmount` tetap 0 untuk semua budget line, padahal UI/laporan menampilkan angka benar (dihitung ulang di klien). Konsumen data mentah melihat 0. |

Tidak ada error konsol pada halaman utama (dashboard, events, purchasing, finance, assets, reports, settings) setelah data dimuat.

---

## 2. Data uji yang dibuat (masih ada di deployment)

Semua dibuat lewat UI, deployment awalnya bersih.

| Koleksi | Jumlah | Isi |
|---|---|---|
| customers | 1 | Dina & Fajar, 0813-2222-3333, Jl. Pasteur No. 21 Bandung |
| vendors | 1 | VND001 Toko Bunga Mekar Jaya (Supplier, Sari, 0812-1111-2222, Jl. Cibaduyut 12 Bandung) |
| locations | 1 | LOC-01 Gudang Soreang (warehouse) |
| units | 1 | LS Lusin (konversi 12) |
| costCategories | 5 | CC-FLORIST Florist & Bunga (consumable), CC-TENDA Tenda & Kain (consumable), CC-KATERING Katering (service), CC-LIGHTING Lighting & Sound (rental), CC-TRANSPORT Transport & Crew (transport) |
| itemCategories | 1 | IC-FLOWER Bunga Segar |
| cashAccounts | 1 | BCA-01 BCA Operasional, saldo awal Rp 50.000.000 (Bank) |
| assets | 1 | AST001 Standing Pedestal Bunga, fixed_asset, serial unit, qty 2, perolehan Rp 6.000.000 (1 Des 2026), residual Rp 600.000, durasi 20 pakai, umur 36 bln, lot LOT-AST001, lokasi Gudang Soreang, penyusutan/bulan Rp 150.000 |
| events | 1 | WD001 Wedding Dina & Fajar, 20 Des 2026 (setup 18, teardown 21), Grand Ballroom Hotel Aston Bandung, kontrak Rp 60 jt → revisi v2 Rp 65 jt, target budget Rp 45 jt |
| budgetLines | 5 | Bunga segar & dekorasi meja Rp 8 jt; Tenda & kain dekorasi utama Rp 15 jt; Katering & buffet Rp 12 jt; Lighting & sound Rp 7 jt; Transport & crew Rp 5 jt. Total Rp 47 jt (peringatan "Baseline Budget terlampaui" tampil) |
| contractVersions | 2 | v1 CTR-WD001-01 (20 Des, Rp 60 jt), v2 CTR-WD001-02 (22 Des, Rp 65 jt, "Tambah lighting & transport") |
| paymentTerms | 2 | DP Rp 18 jt jatuh tempo 5 Des; Pelunasan Rp 42 jt jatuh tempo 18 Des → setelah revisi v2 nominal Pelunasan Rp 47 jt |
| assetUsages | 1 | AST001 qty 2, rencana 18–21 Des, keluar 18 Des, kembali 21 Des, kondisi Not inspected, HPP aset Rp 300.000 |
| consumables | 1 | Bunga segar & floral foam, kategori Bunga Segar, 3 Lusin, budget line Bunga segar & dekorasi meja, 20 Des, Rp 2.850.000 |
| directCosts | 1 | Sewa katering & buffet, 20 Des, budget line Katering & buffet, Rp 12.000.000 |
| rentalOrders | 1 | RO202612001, Toko Bunga Mekar Jaya, budget line Tenda & Kain, 18–21 Des, Tenda putih 8x12m + kain 2 unit × Rp 3.500.000 = Rp 7.000.000, deposit Rp 1.000.000 held → Deducted (retur 21 Des, kondisi Good, potongan Rp 150.000, catatan "1 unit tenda kotor, potongan cuci") |
| purchaseOrders | 1 | PO202612001, Consumable, event WD001, 15 Des, Lakban 3 lusin × Rp 50.000 = Rp 150.000 → billed |
| receipts | 1 | RC202612001, 16 Des, 3 lusin × Rp 50.000 = Rp 150.000, PO202612001 → accrued → billed, invoice INV-TBMJ-1216 (17 Des) |
| vendorBills | 4 | VB-RO202612001 Rp 7 jt Unpaid; TAG-WD001-D01 Rp 12 jt Paid; TAG-WD001-C01 Rp 2,85 jt Unpaid; INV-TBMJ-1216 Rp 150 rb Paid |
| customerInvoices | 1 | INV-WD001, Rp 60 jt, paid Rp 60 jt, Paid |
| customerDeposits | 1 | DP Rp 18 jt, applied Rp 18 jt, Applied |
| vendorDeposits | 1 | Toko Bunga Mekar Jaya, 18 Des, Rp 1 jt, RO202612001, Deducted |
| cashTransactions | 6 | DP 18 jt (5 Des), deposit rental 1 jt (18 Des), bayar INV-TBMJ-1216 150 rb (18 Des), pelunasan 42 jt (20 Des), bayar TAG-WD001-D01 12 jt (20 Des), refund deposit 850 rb (21 Des) |
| journalEntries | 16 | J2026120001–J2026120016, semua Posted, total debit = total kredit = Rp 289.200.000, tanpa nomor/id ganda, tanpa `auto:*` ganda |
| depreciationEntries | 1 | dep… periode 2026-12, AST001, Rp 150.000, notes "Penyusutan Desember 2026"; book value 5.850.000 |
| recoveryTargets | 1 | AST001, target Rp 6 jt, 20 pakai, actualUses 1, progress 0%, sisa Rp 6 jt, tarif internal Rp 0 (kosong) |
| settings / ledgerAccounts | 1 / 23 | settings default; CoA default 23 akun |

**Alur yang dijalankan (ringkas):** Master data + akun kas Rp 50 jt → customer → vendor → event WD001 (Inquiry) → 5 budget line → Set Terms v1 → Confirm Contract (catatan WA) → Record Payment DP Rp 18 jt (5 Des, BCA, ref TRF-BCA-1205-WD001) → asset usage AST001 qty 2 (18→21 Des) → Add Consumable Rp 2,85 jt → Add Direct Cost Rp 12 jt (Katering) → Create Rental RO202612001 + deposit → Purchasing Record Return RO202612001 (potongan 150 rb; refund 850 rb) → Create Order PO202612001 → Record Receipt RC202612001 → Bill INV-TBMJ-1216 → bayar INV-TBMJ-1216 Rp 150 rb → bayar TAG-WD001-D01 Rp 12 jt → Complete Service 20 Des → Record Payment Final Rp 42 jt (20 Des) → Revise Contract v2 Rp 65 jt (22 Des) → Cancel Event 23 Des → Undo Cancel Event → Run Depreciation 2026-12 → Set Recovery Target → buka laporan → reload berulang → cek data mentah Convex lewat CLI.

---

## 3. Hasil per skenario

| # | Skenario | Hasil | Catatan |
|---|---|---|---|
| 1 | Master data (customer, vendor, lokasi, unit, kategori biaya, kategori barang, akun kas, aset) | **Lulus** | Semua tersimpan; lokasi/unit/kategori/akun muncul di dropdown. Catatan BETA-055 (pesan error kategori) dan BETA-054 (aset tanpa kapitalisasi). |
| 2 | Event Inquiry → Confirm → Preparation/Complete → Cancel/Undo → Revise | **Lulus** | WD001 Inquiry → Confirmed (DP 18 jt) → Completed 20 Des; Cancel 23 Des (cancellationRevenue 18 jt, jurnal pembatalan + WIP hangus) → Undo Cancel kembali Completed; Revise Contract v1→v2: contractValue 65 jt, recognizedRevenue tetap 60 jt, selisih 5 jt dicatat di aktivitas & By Event, termin tetap Paid. |
| 3 | Budget lines, termin, kontrak | **Lulus** | 5 budget line tersimpan, total 47 jt, peringatan target 45 jt muncul; v1 & v2 tampil di riwayat; termin DP Paid, Pelunasan Paid setelah pelunasan. |
| 4 | Direct cost & consumable | **Gagal sebagian** | Nilai dan pemetaan budget line akhirnya benar (Katering 12 jt, Bunga 2,85 jt) dan masuk HPP/Jurnal, tetapi input Direct Cost inline gagal beruntun (BETA-053). |
| 5 | Pembayaran customer: DP, pelunasan, alokasi invoice/deposit | **Lulus (data), Gagal di jurnal (BETA-052)** | DP 18 jt → deposit open lalu applied; pelunasan 42 jt → Payment Paid, termin Paid, Invoice Paid, AR Rp 0 di halaman Event; jurnal pengakuan + pelunasan menghasilkan saldo Piutang −42 jt & DP −42 jt di Neraca. |
| 6 | Vendor bill + bayar tagihan | **Lulus** | TAG-WD001-D01 12 jt Paid (20 Des, BCA, ref TRF-BCA-1220-D01); INV-TBMJ-1216 150 rb Paid; sisa utang 9,85 jt = TAG-WD001-C01 2,85 jt + VB-RO202612001 7 jt. |
| 7 | Rental: deposit, Record Return, potongan | **Lulus** | Deposit 1 jt tercatat kas keluar & vendorDeposit Held; retur 21 Des → potongan 150 rb, refund 850 rb (kas masuk, jurnal Dr 1100 / Cr 1300), deposit jadi Deducted; bill VB-RO tetap 7 jt Unpaid. |
| 8 | Aset: Add Asset, usage, HPP/penyusutan, PO + receipt, rental order | **Lulus dengan catatan** | Usage qty 2 → allocatedCost 300 rb, status Reserved→Out→Returned; ubah qty 2→3 lalu kembali 2 mengubah HPP live (22,3 → 22,75 → 22,3 jt) dan konsisten; Run Depreciation 150 rb → BV 5.850.000; PO+receipt+bill+bayar 150 rb menaikkan HPP 22,3 → 22,45 jt. Catatan kapitalisasi BETA-054. |
| 9 | Laporan: By Event, P&L, Neraca, Arus Kas, Aging, Assets & Recovery, Jurnal | **Gagal sebagian** | By Event: Revenue 60 jt, HPP 22,45 jt, Gross 37,55 jt, Margin 62,6%; P&L Net 37,4 jt (depresiasi 150 rb); Arus Kas: Operating 47,7 jt, Opening 50 jt, Ending 97,7 jt (= Kas Neraca); Aging: AR 0, Payables 9,85 jt; Assets & Recovery: BV 5.550.000, accum 450 rb, target 0%; Jurnal 16 seimbang Rp 289,2 jt; **Neraca salah (BETA-052, BETA-054)**. |
| 10 | Persistensi reload & auto ganda | **Lulus** | Reload berulang halaman event, finance, reports: data tetap; jurnal tetap 16, tidak ada id/nomor ganda; tidak ada error konsol setelah data dimuat (catatan BETA-056 saat loading). |
| 11 | Regresi UI utama | **Lulus** | Dashboard (1 event, margin 62,6%, Rp 37,55 jt), Events, Purchasing (Orders/Receipts/Rentals/Vendors), Finance (Overview/Transactions/Payables/Journals/Periods), Assets (List/Depreciation/Cost Recovery), Reports (6 tab), Settings (General/Master/Accounts/Audit) terbuka tanpa error. Audit Trail mencatat 6 aktivitas event. |

---

## 4. Detail Temuan

### BETA-052 — Neraca salah saat pelunasan diterima pada tanggal yang sama dengan Complete Service (High)
- **Tanggal:** 31 Des 2026
- **Modul:** Reports → Balance Sheet; Finance → Journals; Event → Invoices & Payments
- **Data/keadaan:** WD001 Completed 20 Des 2026; DP Rp 18 jt (5 Des) + Pelunasan Rp 42 jt bertanggal **20 Des 2026** (sama dengan tanggal pengakuan).
- **Langkah reproduksi:**
  1. Buat event dengan kontrak Rp 60 jt dan termin DP 18 jt (5 Des) + Pelunasan 42 jt (18 Des).
  2. Terima DP Rp 18 jt tanggal 5 Des.
  3. Complete Service dengan tanggal pengakuan **20 Des**.
  4. Terima Pelunasan Rp 42 jt dengan tanggal bayar **20 Des** (tanggal yang sama dengan pengakuan).
  5. Buka Reports → Balance Sheet periode Des 2026, lalu Finance → Journals dan buka jurnal `J2026120004` (Pelunasan) dan `J2026120014` (Pengakuan pendapatan & HPP).
- **Hasil diharapkan:** Karena seluruh nilai kontrak (60 jt) sudah dibayar penuh (DP 18 jt + pelunasan 42 jt), saldo Piutang Pelanggan = Rp 0 dan Uang Muka Pelanggan (DP) = Rp 0. Neraca Desember: Aset = Kas Rp 97,7 jt − Akumulasi Penyusutan Rp 450 rb (+ Aset Tetap Rp 6 jt bila dikapitalisasi), Liabilitas = Utang Vendor Rp 9,85 jt, Ekuitas = Modal Rp 50 jt + Laba Rp 37,4 jt = Rp 87,4 jt. Total aset Rp 97,25 jt = liabilitas Rp 9,85 jt + ekuitas Rp 87,4 jt (tanpa memperhitungkan kapitalisasi aset, lihat BETA-054).
- **Hasil aktual:** Neraca menampilkan **Piutang Pelanggan −Rp 42.000.000** (aset) dan **Uang Muka Pelanggan (DP) −Rp 42.000.000** (liabilitas), sehingga **Total Liabilitas −Rp 32.150.000** dan Total Aset Rp 55.250.000. Banner tetap "Assets = Liabilities + Equity (balanced) Rp 55.250.000 = −Rp 32.150.000 + Rp 87.400.000". Padahal halaman Event menampilkan Accounts Receivable Rp 0, Paid, dan DP Diterapkan Rp 18 jt.
- **Akar masalah (dari data
  Convex):** Jurnal pengakuan (J2026120014, tgl 20 Des) mengkredit Piutang Rp 60 jt (DP 18 jt + pelunasan 42 jt) dan mendebit DP Rp 60 jt — melebihi saldo DP yang hanya Rp 18 jt. Lalu jurnal pelunasan (J2026120004, tgl 20 Des) juga mengkredit Piutang Rp 42 jt. Pembayaran bertanggal sama dengan pengakuan dihitung dua kali: sekali sebagai bagian `applied` di jurnal pengakuan, sekali lagi sebagai penerimaan piutang di jurnal receipt.
- **Dampak:** Laporan laba rugi/margin tidak terdampak, Arus Kas benar (ending Rp 97,7 jt), tetapi Neraca menyesatkan: aset kurang Rp 42 jt dan liabilitas tampil negatif. Bisa terjadi pada kasus nyata pelunasan di hari-H acara.
- **Keparahan:** High
- **Screenshot:** `docs/test/screenshots/BETA7_neraca_negatif.png`

### BETA-053 — Direct Cost inline gagal disimpan beruntun saat baris baru diisi (Medium)
- **Tanggal:** 31 Des 2026
- **Modul:** Event → WD001 → Actuals & COGS → Add Direct Cost
- **Langkah reproduksi:**
  1. Buka event Confirmed/Completed → tab Actuals & COGS.
  2. Klik "Add Direct Cost" (baris baru muncul dengan Deskripsi kosong, Budget Line Florist & Bunga, Nominal kosong/Rp 0).
  3. Ketik deskripsi "Sewa katering & buffet", lalu isi Nominal Rp 12.000.000 dan pindah fokus.
  4. Amati alert dan konsol.
- **Hasil diharapkan:** Baris baru ditahan lokal sampai lengkap (nominal > 0), sama seperti tabel Consumable/Budget (commitWhen), lalu tersimpan ke budget line terpilih tanpa alert berulang.
- **Hasil aktual:** Setiap perubahan pada baris baru mengirim seluruh array `directCosts` ke server dengan `amount: 0` → server menolak `Nominal direct cost harus lebih dari 0`. Alert muncul berulang (5 kali dalam pengujian), konsol mencatat 22 error `[CONVEX M(events:update)] … Nominal direct cost harus lebih dari 0`. Baris baru tidak kunjung tersimpan sampai nominal diubah dalam satu event tanpa memicu blur/ketik sebelumnya. Tidak ada `validateRow`/`commitWhen` pada `EventDirectCostTable`.
- **Dampak:** User yang mengisi Direct Cost secara wajar mendapat alert error beruntun; data tidak rusak (server menolak), tetapi alur input rusak dan konsol kotor.
- **Keparahan:** Medium
- **Bukti:** pesan alert & 22 console error di sesi; directCosts akhir: `{id: dc1798655232752, description: "Sewa katering & buffet", budgetLineId: bl1798654637925 (Katering), date: 2026-12-20, amount: 12000000}`.

### BETA-054 — Aset belum dikapitalisasi: Neraca tanpa akun 1500 Aset Tetap tetapi ada 1510 Akumulasi Penyusutan (Medium, konfirmasi ulang di Convex)
- **Tanggal:** 31 Des 2026
- **Modul:** Assets (Add Asset, Depreciation), Reports → Balance Sheet, Profit & Loss
- **Langkah reproduksi:**
  1. Add Asset AST001 Standing Pedestal Bunga Rp 6.000.000 (perolehan 1 Des 2026, residual 600 rb, durasi 20, umur 36 bln), tanpa mencatat transaksi pembelian/PO asset.
  2. Pakai aset di WD001 qty 2 (18–21 Des), lalu Run Depreciation 2026-12.
  3. Buka Reports → Balance Sheet dan Profit & Loss Desember 2026.
- **Hasil diharapkan:** Neraca memuat Aset Tetap Rp 6.000.000 dan Akumulasi Penyusutan −Rp 450.000 (neto Rp 5.550.000), dengan Kas berkurang Rp 6.000.000 (atau utang bertambah) sesuai cara perolehan. Beban penyusutan Rp 150.000 masuk Laba Rugi dan ekuitas.
- **Hasil aktual:** Neraca hanya memuat 1100 Kas & Bank Rp 97.700.000, 1200 Piutang Pelanggan −Rp 42.000.000, 1510 Akumulasi Penyusutan −Rp 450.000. Akun 1500 Aset Tetap **tidak ada**. P&L mencatat Depreciation Expense Rp 150.000 (Net Rp 37.400.000), Assets & Recovery menampilkan Acquisition Cost Rp 6.000.000 / Accumulated Rp 450.000 / Book Value Rp 5.550.000, dan Kas tidak berkurang Rp 6.000.000. Sesuai catatan sebelumnya bahwa Add Asset + PO `asset`+receipt belum mengotomasi kapitalisasi.
- **Dampak:** Neraca tidak mencerminkan aset tetap dan arus kas keluar perolehan; pengguna harus mencatat pengeluaran Aset Tetap manual di Finance. Bukan regresi Convex, tetapi terkonfirmasi masih ada pada data fresh tahap 6.
- **Keparahan:** Medium
- **Bukti:** data Convex `assets` 1 baris, `journalEntries` tidak ada jurnal `asset`/`1500`, `ledgerAccounts` 1500 ada di CoA tetapi saldo 0.

### BETA-055 — Form Master Data menerima grup kategori biaya bebas, lalu ditolak dengan pesan validator mentah (Low)
- **Tanggal:** 31 Des 2026
- **Modul:** Settings → Master Data → Add Master Data (Cost / Item Category)
- **Langkah reproduksi:**
  1. Buka Settings → Master Data → Add Master Data.
  2. Pilih Master Type "Cost / Item Category", isi Code/Name.
  3. Ketik "material" di kolom "Type / Group" (kolom berupa teks bebas), klik Save Master.
- **Hasil diharapkan:** Kolom "Type / Group" berupa pilihan (consumable / labor / service / rental / transport / overhead / asset) atau pesan validasi yang ramah ("Grup tidak dikenal, pilih salah satu…").
- **Hasil aktual:** Form mengizinkan ketikan, lalu server menolak dengan alert panjang: `ArgumentValidationError: Value does not match validator. Path .group Value "material" Validator: v.union(v.literal("consumable"), … )`. Setelah grup diperbaiki ke "consumable", simpan berhasil. Tidak ada data yang rusak.
- **Keparahan:** Low
- **Bukti:** pesan alert & console error `[CONVEX M(costCategories:create)]` pada sesi.

### BETA-056 — Neraca sempat menampilkan "Rp 0 … balanced" sebelum data selesai dimuat (Low)
- **Tanggal:** 31 Des 2026
- **Modul:** Reports → Balance Sheet
- **Langkah reproduksi:**
  1. Navigasi langsung ke `/reports?tabs=balance-sheet` (hard load) saat data Desember sudah ada.
  2. Amati isi kartu dan banner segera setelah halaman tampil.
- **Hasil diharapkan:** Indikator loading (skeleton/"Memuat laporan…") atau banner tidak diklaim balanced sebelum data datang, seperti state "Memuat event WD001" di halaman event.
- **Hasil aktual:** Sesaat tampil "Total Assets Rp 0 … Total Liabilitas Rp 0 … Total Ekuitas Rp 0" dan banner hijau "Assets = Liabilities + Equity (balanced) Rp 0 = Rp 0 + Rp 0", lalu berubah menjadi angka nyata setelah query selesai. Tidak ada error konsol.
- **Keparahan:** Low

### BETA-057 — `budgetLines[].actualAmount` tersimpan 0 padahal UI menampilkan angka benar (Low)
- **Tanggal:** 31 Des 2026
- **Modul:** Data Convex — events (budgetLines), Event → Budget
- **Langkah reproduksi:**
  1. Setelah WD001 Completed (consumable 2,85 jt ke baris Bunga; direct cost 12 jt ke baris Katering; rental 7 jt ke baris Tenda), baca dokumen `events` via `convex data events --format jsonArray`.
  2. Bandingkan dengan tab Budget di UI.
- **Hasil diharapkan:** Field turunan `actualAmount` per budget line mencerminkan biaya aktual yang dibebankan ke baris tersebut, atau tidak ada field tersebut sama sekali agar tidak menyesatkan.
- **Hasil aktual:** Semua `budgetLines[].actualAmount` = 0 (Bunga 0 padahal 2,85 jt; Katering 0 padahal 12 jt; Tenda 0 padahal 7 jt). UI tab Budget dan Actuals & COGS menampilkan angka benar karena menghitung ulang di klien (`budgetLineActual` dari directCosts/consumables/rentalOrders). `actualHpp` event sendiri benar (22.450.000). Ini juga terjadi di kode lama (`prepareDb`), tetapi pasca-migrasi Convex menjadi sumber data mentah bagi query/laporan/ekspor lain.
- **Keparahan:** Low

---

## 5. Angka kunci terverifikasi (Desember 2026)

| Pos | Nilai | Cek silang |
|---|---|---|
| Kas akhir | Rp 97.700.000 | Opening 50 jt + DP 18 jt + pelunasan 42 jt + refund deposit 850 rb − deposit 1 jt − bayar TAG-D01 12 jt − bayar INV-TBMJ 150 rb; sama dengan Cash Flow Ending & akun 1100 Neraca |
| Recognized Revenue WD001 | Rp 60.000.000 | By Event = P&L = Dashboard |
| HPP WD001 | Rp 22.450.000 | Consumable 2,85 jt + Direct Cost 12 jt + Rental 7 jt + Potongan deposit 150 rb + Aset 300 rb + Receipt 150 rb; = angka HPP Event/By Event/P&L |
| Laba kotor / margin | Rp 37.550.000 / 62,6% | By Event = P&L = Dashboard |
| Beban penyusutan | Rp 150.000 | P&L; Accumulated Depreciation 450 rb (300 rb usage + 150 rb periode) |
| Laba bersih | Rp 37.400.000 | P&L |
| Utang vendor | Rp 9.850.000 | TAG-WD001-C01 2,85 jt + VB-RO202612001 7 jt |
| Jurnal | 16 entri, Dr = Cr Rp 289.200.000 | Semua Posted; tidak ada `auto:*` ganda setelah reload |
| Total Aset per Neraca (aktual) | Rp 55.250.000 (salah) | Seharusnya Rp 97,25 jt sebelum kapitalisasi aset (lihat BETA-052, BETA-054) |

**Rekonsiliasi jurnal pengakuan (J2026120014, 20 Des):** Dr 1200 Rp 60 jt / Cr 4100 Rp 60 jt; Dr 2100 Rp 60 jt / Cr 1200 Rp 60 jt; Dr 5100 Rp 22,45 jt / Cr 1400 Rp 22,45 jt. Baris "Dr 2100 Rp 60 jt" melebihi saldo DP Rp 18 jt; selisih Rp 42 jt adalah pelunasan yang juga sudah dikreditkan ke 1200 di J2026120004 → saldo 1200 −Rp 42 jt dan 2100 −Rp 42 jt.

**Pembatalan & Undo (ringkas):** Cancel 23 Des → status Cancelled, cancellationRevenue Rp 18 jt, recognizedRevenue 0, jurnal `Pembatalan WD001 — DP hangus` dan `WIP hangus WD001` muncul; termin Pelunasan Partial. Undo Cancel → Completed, recognizedRevenue 60 jt, cancellationRevenue hilang, recognizedDate 20 Des, jurnal kembali 12 lalu 16 setelah pelunasan (tanpa duplikat). Riwayat aktivitas mencatat "Event dibatalkan (DP hangus)" dan "Pembatalan event dibatalkan". Nomor jurnal diturunkan ulang per periode sehingga nomor transaksi lama dapat bergeser saat ada transaksi baru bertanggal lebih awal — perilaku derivasi yang perlu diketahui untuk audit.

---

## 6. Kebersihan data uji

Deployment ditingsalkan **berisi data uji WD001** (daftar di §2) agar temuan BETA-052/054 bisa direproduksi PM/BE/FE. Tidak ada reset data (brief: jangan reset kecuali diminta; Reset Data di UI memang dinonaktifkan di tahap 5). Data uji tidak bisa dihapus lewat API biasa karena event Completed dirujuk jurnal, kas, bill, invoice, usage, dan sebagainya. Bila PM ingin QA mulai dari deployment bersih, perlu sweep terpisah oleh BE (seperti sebelum tahap 6) atau reset resmi dari Convex dashboard.

Tidak ada perubahan kode aplikasi, tidak ada commit/push. File yang ditulis: `docs/test/TEST_LOG_7.md`, `docs/test/screenshots/BETA7_neraca_negatif.png`.

---

# BAGIAN 2 — VERIFIKASI ULANG (RETEST) PERBAIKAN TAHAP 6

- Tanggal: 31 Desember 2026 (WIB)
- Penguji: BETA
- Repo: `C:\Proj\renc`, dev server `http://localhost:3000`, deployment Convex `dapper-trout-345` (awal retest bersih: hanya 23 akun CoA default + 1 settings).
- Lingkup: verifikasi ulang BETA-052, BETA-053, BETA-055, BETA-056, BETA-057 sesuai brief PM. BETA-054 (kapitalisasi aset) tidak diuji ulang — masih terbuka sesuai keputusan produk Bos.
- Tidak ada kode aplikasi yang diubah, tidak ada commit/push.

## Ringkasan hasil retest

| ID | Perbaikan | Hasil retest | Bukti kunci |
|---|---|---|---|
| BETA-052 | Neraca negatif saat pelunasan bertanggal sama dengan Complete Service | **LULUS** | Neraca: Aset Rp 97.250.000 = Liabilitas Rp 9.850.000 + Ekuitas Rp 87.400.000; tidak ada 1200/2100 negatif; jurnal pengakuan Dr 2100 Rp 18 jt / Cr 1200 Rp 18 jt |
| BETA-053 | Direct Cost inline tidak kirim baris nominal 0, error jadi banner | **LULUS** | Ketik deskripsi & blur saat nominal 0 → 0 alert, 0 console error, baris tetap lokal; isi nominal 12 jt → tersimpan; ubah nominal ke 0 → pesan inline "Nominal direct cost harus lebih dari 0." tanpa alert/console error |
| BETA-055 | Type/Group kategori biaya jadi dropdown enum + pesan ramah | **LULUS** | Type/Group berupa combobox 7 pilihan enum (Consumable, Labor, Service, Rental, Transport, Overhead, Asset); simpan 5 kategori valid berhasil; code duplikat → pesan inline "Code kategori CC-FLORIST sudah dipakai"; pemetaan `ArgumentValidationError` → "Grup kategori tidak dikenal…" ada di `lib/convex-client.ts` |
| BETA-056 | Placeholder Memuat saat laporan belum siap, export nonaktif | **LULUS** | Hard load 6 tab laporan: HTML awal "Memuat …"/"Mengambil data terbaru dari server…", tombol Export disabled + label "Memuat data...", tanpa teks "Total Assets"/"balanced". Polling UI: 3 cuplikan awal `memuat:true balanced:false zero:false`, lalu `balanced:true` |
| BETA-057 | `budgetLines[].actualTotal` dihitung server | **LULUS** | Data Convex WD001: actualTotal = Bunga 2.850.000, Tenda 7.000.000, Katering 12.000.000, Lighting 0, Transport 0; cocok dengan angka Budget/By Event |

Tidak ada temuan baru. Tidak ada error konsol pada alur retest normal (hanya info HMR/React DevTools dan 1 error Convex yang memang disengaja saat uji code duplikat kategori).

## Skenario retest yang dijalankan (data fresh, tanpa migrasi)

Master data: LOC-01 Gudang Soreang, unit LS Lusin ×12, 5 cost category (semua lewat dropdown enum), IC-FLOWER Bunga Segar, akun kas BCA-01 Rp 50 jt, vendor VND001 Toko Bunga Mekar Jaya, customer Dina & Fajar. Event WD001 Rp 60 jt, target 45 jt, 5 budget line Rp 47 jt (peringatan over-budget tampil), kontrak v1 CTR-WD001-01 (DP 18 jt jatuh tempo 5 Des, Pelunasan 42 jt jatuh tempo 18 Des), Confirm Contract, DP Rp 18 jt tgl 5 Des (BCA, TRF-BCA-1205-WD001).

Aset AST001 Standing Pedestal Bunga Rp 6 jt (qty 2, durasi 20, residual 600 rb, umur 36 bln, LOT-AST001), usage WD001 qty 2 (18–21 Des) → Returned, HPP Rp 300 rb. Consumable Bunga segar & floral foam 3 Lusin Rp 2.850.000. Direct Cost Sewa katering & buffet Rp 12 jt (budget line Katering). Rental RO202612001 Toko Bunga Rp 7 jt deposit Rp 1 jt, Record Return 21 Des potongan Rp 150 rb → refund Rp 850 rb, deposit Deducted. PO202612001 (Lakban 3 Lusin × Rp 50 rb = Rp 150 rb, billed), Receipt RC202612001 Rp 150 rb → Bill INV-TBMJ-1216 17 Des, dibayar 18 Des Rp 150 rb (TRF-BCA-1218-TBMJ). Bayar TAG-WD001-D01 Rp 12 jt 20 Des (TRF-BCA-1220-D01).

Complete Service tanggal pengakuan **20 Des 2026** → Recognized Revenue 60 jt, AR 42 jt, DP 18 jt Applied. **Pelunasan Rp 42 jt bertanggal 20 Des (sama dengan tanggal pengakuan)**, Final Payment, BCA, TRF-BCA-1220-PELUNASAN → Payment Paid, Invoice Paid, AR Rp 0. Run Depreciation 2026-12 → Rp 150 rb (BV 5.850.000). Laporan dicek setelah semua transaksi.

## Hasil per temuan (detail)

### BETA-052 — LULUS
- **Data Convex jurnal:** 16 entri (termasuk depresiasi tgl 31 Des), total debit = total kredit = **Rp 247.200.000**, semua seimbang, 16 id unik, tidak ada `auto:*` ganda setelah 3× reload halaman Journals, tidak ada Reversed.
- **Jurnal pengakuan (`auto:service:complete:WD001`, 20 Des):** Dr 1200 Rp 60 jt / Cr 4100 Rp 60 jt; **Dr 2100 Rp 18 jt / Cr 1200 Rp 18 jt** (sebelumnya Rp 60 jt); Dr 5100 Rp 22,45 jt / Cr 1400 Rp 22,45 jt. Jurnal pelunasan (`auto:receipt`, 20 Des) terpisah: Dr 1100 Rp 42 jt / Cr 1200 Rp 42 jt. Hasil: 1200 netto 0, 2100 netto 0.
- **Neraca 31 Des 2026:** 1100 Kas & Bank Rp 97.700.000; 1510 Akumulasi Penyusutan −Rp 450.000; 2200 Utang Vendor Rp 9.850.000; 3100 Modal Rp 50.000.000; 39999 Laba Kumulatif Rp 37.400.000. **Total Aset Rp 97.250.000 = Total Liabilitas Rp 9.850.000 + Total Ekuitas Rp 87.400.000**, banner "balanced" sesuai. Tidak ada saldo Piutang Pelanggan / Uang Muka Pelanggan negatif.
- **Angka lain tidak berubah:** By Event = P&L = Dashboard: Revenue Rp 60.000.000, HPP Rp 22.450.000, Gross Profit Rp 37.550.000, margin 62,6%; Depreciation Expense Rp 150.000; Net Profit Rp 37.400.000; Cash Flow Operating Rp 47.700.000, Opening Rp 50.000.000, Ending Rp 97.700.000; Aging: Open Receivables 0, Payables Rp 9.850.000 (2 tagihan: VB-RO202612001 7 jt + TAG-WD001-C01 2,85 jt); Assets & Recovery: Acquisition 6 jt, Accumulated 450 rb, BV 5.550.000; Event tab Budget: Actual Rp 22.450.000, variance −Rp 24.550.000.

### BETA-053 — LULUS
- Langkah: Add Direct Cost → ketik deskripsi "Sewa katering & buffet" (nominal masih 0) → blur → pilih budget line Katering → blur/klik di luar. Hasil: **0 alert, 0 console error**, baris tetap lokal, tabel `directCosts` Convex belum berisi (baris nominal 0 tidak terkirim).
- Isi nominal Rp 12.000.000 lalu blur → tersimpan: `directCosts` 1 dokumen `{amount: 12000000, budgetLineId: bl…(Katering), date: 2026-12-20, description: "Sewa katering & buffet"}`; Actual COGS naik ke Rp 12 jt.
- Uji balik: ubah nominal direct cost yang sudah ada menjadi 0 → muncul pesan inline di area form **"Nominal direct cost harus lebih dari 0."** (role status), **tanpa** alert beruntun, **tanpa** console error; nilai di DB tetap 12 jt (server menolak, UI menampilkan pesan wajar).
- EventConsumableTable juga diuji: tambah baris, isi nama dulu (kategori & satuan belum dipilih) → 0 alert/0 error, baris lokal; setelah kategori Bunga Segar, satuan Lusin, qty 3, nominal 2.850.000 → tersimpan (`consumables` 1 dokumen, actualTotal Bunga 2.850.000).

### BETA-055 — LULUS
- Form Add Master Data → Master Type "Cost / Item Category": kolom **Type / Group berupa combobox** (`role=combobox`, value "Consumable"), opsi dropdown: Location, Units & Conversion, Cost / Item Category, Item Category (kategori barang), Consumable, Labor, Service, Rental, Transport, Overhead, Asset. Tidak ada input teks bebas untuk grup (hanya hidden input enum + tombol select).
- Simpan 5 kategori valid lewat dropdown berhasil: CC-FLORIST (Consumable), CC-TENDA (Consumable), CC-KATERING (Service), CC-LIGHTING (Rental), CC-TRANSPORT (Transport), semua tersimpan dengan `group` sesuai enum di Convex. Simpan item category IC-FLOWER berhasil.
- Validasi: simpan code duplikat CC-FLORIST → pesan inline **"Gagal menyimpan / Code kategori CC-FLORIST sudah dipakai"** di dalam form (dialog tetap terbuka). Validasi code/name kosong juga tampil inline.
- Pemetaan error ramah: `lib/convex-client.ts` `errorMessage()` memetakan `ArgumentValidationError`/`Value does not match validator` untuk grup kategori menjadi "Grup kategori tidak dikenal. Pilih salah satu dari daftar yang tersedia." (diperiksa di sumber; input invalid tidak bisa lagi dikirim lewat UI karena field sudah dropdown).
- Catatan: saat code duplikat, browser console tetap mencatat satu error Convex mentah dari server (perilaku bawaan Convex client); UI menampilkannya ramah. Bukan regresi.

### BETA-056 — LULUS
- Hard load `/reports?tabs=balance-sheet` (SSR HTML via curl): ada role=status "Memuat neraca…" + "Mengambil data terbaru dari server.", tombol Export berstatus `disabled` dengan label "Memuat data..." dan title "Menunggu data selesai dimuat"; **tidak ada** teks "Total Assets" maupun "Assets = Liabilities + Equity (balanced)" di HTML awal.
- Diperiksa juga 6 tab (`by-event`, `aging`, `profit-loss`, `balance-sheet`, `cash-flow`, `assets-recovery`): semuanya SSR memuat placeholder "Memuat …" + tombol disabled; tidak ada angka laporan di HTML awal.
- Setelah data dimuat (polling ~150 ms): 3 cuplikan awal `{memuat:true, balanced:false, zero:false}` → `{memuat:false, balanced:true, zero:false}` dengan angka Rp 97.250.000 = Rp 9.850.000 + Rp 87.400.000. Tidak pernah tampil "Total Assets Rp 0".

### BETA-057 — LULUS
- Data Convex `events` WD001 setelah seluruh transaksi: `budgetLines[].actualTotal` = 2.850.000 (Bunga), 7.000.000 (Tenda), 12.000.000 (Katering), 0 (Lighting), 0 (Transport). Field lama `actualAmount` masih ada di data (0) tetapi tidak dipakai UI; `actualHpp` event = 22.450.000.
- Cocok dengan tab Budget UI (Actual per baris) dan laporan By Event/P&L.

## Status data uji setelah retest

Semua data uji di-sweep kembali bersih. Deployment `dapper-trout-345` saat ini hanya berisi **23 akun CoA default + 1 settings** (timezone Asia/Jakarta); semua 24 tabel lain 0 dokumen (events, journalEntries, cashTransactions, vendorBills, dst. terverifikasi 0). Backup data uji retest (snapshot Convex) disimpan di folder kerja BETA: `work/retest7/snapshot_with_data.zip` (bukan di repo). Tidak ada sisa screenshot baru.

## Status temuan lama

- **BETA-054 (aset belum dikapitalisasi):** tetap terbuka, bukan lingkup retest. Dikonfirmasi ulang secara angka: Neraca masih tanpa akun 1500 Aset Tetap (hanya Kas, Akumulasi Penyusutan, Utang Vendor, Modal, Laba Kumulatif) dan Kas tidak berkurang Rp 6 jt; P&L tetap mencatat beban penyusutan Rp 150.000. Menunggu keputusan produk Bos.

Tidak ada perubahan kode aplikasi, tidak ada commit/push. File yang ditulis: `docs/test/TEST_LOG_7.md` (bagian ini).

---

# BAGIAN 3 — UJI REGRESI & EDGE CASE QA (TAHAP 6, BACKEND CONVEX)

- Tanggal: 31 Desember 2026 (WIB)
- Penguji: QA
- Repo: `C:\Proj\renc`, dev server `http://localhost:3000`, deployment Convex dev `dapper-trout-345`
- Acuan: `docs/WIRING_FE_CONVEX.md`, `docs/SCHEMA_CONVEX.md`, `docs/ALUR_EVENT_DARI_CUSTOMER_SAMPAI_CLOSING.md`, `docs/PANDUAN_PENGGUNAAN.md`, `docs/test/TEST_LOG_7.md` Bagian 1–2
- Lingkup: fokus yang belum diuji BETA (edge case angka/akuntansi, validasi, UI, regresi fitur lama, persistensi Convex). Alur utama WD001 tidak diulang penuh; dataset ringkas dibuat ulang untuk angka kunci (16 jurnal, HPP Rp 22.450.000, kas Rp 97,7 jt, utang Rp 9,85 jt) dan angkanya cocok dengan laporan BETA.
- Tidak ada kode aplikasi diubah. Tidak ada commit/push. Semua uji destruktif memakai data uji sementara dan deployment dikembalikan fresh (23 CoA + 1 settings) setelah selesai; snapshot baseline ada di folder kerja QA `work/baseline_fresh.zip` (bukan di repo).
- Metode: (a) HTTP mutation/query langsung ke deployment dev untuk guard server, (b) browser (Playwright/OpenBot browser) untuk laporan, export, reload, URL detail, console, (c) pembacaan data mentah Convex via inline query.

## Ringkasan hasil

Total **± 160 pemeriksaan** dijalankan: **± 120 lulus**, **± 40 gagal** yang mengelompok menjadi **11 temuan QA** (3 High, 4 Medium, 4 Low). Temuan BETA-052/053/055/056/057 yang sudah diperbaiki **tidak muncul lagi** (lihat §Regresi). BETA-054 tetap terbuka dan tidak dianggap temuan baru.

| ID | Modul | Keparahan | Ringkasan |
|---|---|---|---|
| QA-058 | Finance / Akuntansi — tutup periode | High | Menutup periode (tombol Close Period di UI memanggil `accountingPeriods.close` + `derive.sync`) **menghapus semua jurnal auto periode itu**. Neraca & Laba Rugi jadi Rp 0 padahal Arus Kas tetap Rp 97,7 jt; setelah reopen + sync jurnal dibuat ulang (nomor bisa bergeser). |
| QA-059 | Event / Akuntansi — Cancel event yang sudah dibayar | High | Cancel event Completed yang sudah lunas: jurnal pengakuan pendapatan & HPP dihapus, bukan dibalik. Pendapatan 30 jt hilang total, tetapi akun 2100 DP bersisa **+Rp 20 jt** (pelunasan yang sudah diterapkan ke piutang tidak dibalik) dan 4200 hanya mencatat DP 10 jt. Neraca tetap "balanced" tapi salah. |
| QA-060 | Keuangan — validasi lebih bayar customer | High | Pembayaran customer **melebihi nilai kontrak tidak ditolak**: pelunasan 1 jt di event lunas 60 jt diterima (kas +1 jt, saldo 1200 Piutang −1 jt, totalPaid 61 jt); DP 15 jt di kontrak 10 jt diterima (dpReceived 15 jt, status Paid). Hanya pembayaran vendor yang dibatasi. |
| QA-061 | Keuangan — hapus/hitung ulang dokumen keuangan | Medium | Hapus tagihan vendor manual yang sudah dibayar (penuh/sebagian) dan hapus invoice manual yang sudah dialokasikan **diizinkan**. Pembayaran kas & jurnal tetap ada, utang/piutang jadi tidak cocok (saldo 2200 negatif setelah nominal bill diturunkan). |
| QA-062 | Master data — hapus induk yang masih dipakai | Medium | Hapus kategori biaya yang dipakai budget line dan hapus akun CoA yang dipakai jurnal **diizinkan** (referensi yatim). CoA pulih otomatis setelah `derive.sync`, kategori biaya tidak. |
| QA-063 | Event — hapus/ganti budget line yang masih dipakai | Medium | `events.update` menerima `budgetLines: []` atau ID pengganti padahal direct cost/consumable/rental masih menunjuk baris itu: direct cost jadi yatim dan **HPP event turun** (Rp 2 jt → 0) sementara jurnal tetap mencatat biaya. Guard hanya ada di UI (tombol hapus disabled), tidak di server. |
| QA-064 | Keuangan — periode Closed tidak mengunci input | Medium | `accountingPeriods.remove` bisa menghapus baris periode Closed tanpa reopen (kunci hilang), `accountingPeriods.upsert` bisa mengunci periode tanpa checklist/closedAt, dan `journalEntries.remove` masih menghapus jurnal manual Posted di periode Closed. `journalEntries.create` menerima `date` Des (Closed) dengan arg `period` Nov (Open) sehingga lolos kunci. Transaksi kas/direct cost/Complete Service bertanggal di periode Closed tetap tersimpan tanpa jurnal (HPP/recognizedRevenue naik, buku besar tidak). |
| QA-065 | Event — reviseContract | Medium | `reviseContract` tidak memvalidasi nominal: `netValue` negatif (−1 jt) diterima sehingga contractValue negatif, `dpAmount` negatif diterima, originalValue/diskon negatif diterima. Total termin juga boleh tidak sama dengan netValue (20 jt vs 55 jt). |
| QA-066 | Validasi tanggal & kuantitas | Low | Tanggal tidak divalidasi format/kalender: transaksi kas `2026-13-45` dan `abc` diterima, event `2026-02-30` diterima, pemakaian aset mulai 25 Des > selesai 18 Des diterima, retur rental 10 Des sebelum tanggal mulai 18 Des diterima, receipt qty 5 untuk PO qty 2 diterima. |
| QA-067 | UI — riwayat versi kontrak | Low | `reviseContract` menimpa array: jika event dibuat lewat form (tanpa `contractVersions` v1), revisi pertama menghasilkan versi "1" saja; riwayat v1 tidak pernah ada. Jika v1 ada, revisi menambah v2 dengan benar. Form Create Event tidak membuat contractVersion v1. |
| QA-068 | Keuangan — ubah nominal dokumen yang sudah dibayar | Low | `vendorBills.update` / `customerInvoices.update` menerima nominal baru yang lebih kecil dari yang sudah dibayar; `paidAmount` dipotong ke nominal baru, pembayaran kas tetap → saldo 2200/1200 negatif (utang −300 rb; piutang −800 rb). |

**Catatan bukan temuan (diketahui / sesuai perilaku lama):**
- BETA-054 (aset belum dikapitalisasi) tetap terbuka, tidak diuji ulang sebagai temuan baru.
- `allocatedCost` pemakaian aset = acquisitionCost / durasiPakai per pemakaian, tidak dikali qty (parity perilaku lama, sudah dikonfirmasi di kode `lib/event-costing.ts`).
- Jurnal manual Posted boleh dihapus di periode Open (keputusan desain "longgar" terdokumentasi di `docs/SCHEMA_CONVEX.md` §6b); yang dicatat QA-064 adalah di periode Closed.
- Error validasi Convex mentah tetap tercatat di console browser (bawaan client), UI sudah menampilkan pesan ramah (diverifikasi di form Master Data).
- Tombol hapus budget line di UI sudah disabled dengan benar saat baris dipakai (`deleteBlockedBy`); temuan QA-063 hanya jalur API.

## Hasil per kelompok skenario

### A. Edge case angka/akuntansi

| # | Skenario | Hasil | Bukti |
|---|---|---|---|
| A1.1 | Bayar tagihan vendor melebihi sisa (1,2 jt > 1 jt) | Lulus (ditolak) | "Pembayaran 1200000 melebihi sisa tagihan 1000000" |
| A1.2 | Bayar tagihan vendor pas, lalu bayar lagi Rp 1 | Lulus (ditolak) | "Pembayaran 1 melebihi sisa tagihan 0"; status paid |
| A1.3 | Alokasi pembayaran ke invoice yang sudah lunas | Lulus (ditolak) | "Alokasi 1000 melebihi sisa invoice 0" |
| A1.4 | Pelunasan customer melebihi nilai kontrak | **Gagal → QA-060** | Diterima; 1200 −1 jt, totalPaid 61 jt |
| A1.5 | DP melebihi nilai kontrak (15 jt > 10 jt) | **Gagal → QA-060** | dpReceived 15 jt, paymentStatus Paid |
| A2.1 | Jurnal manual seimbang (Rp 500 rb) | Lulus | Nomor J202612xxxx, accountCode/Name tersalin, Posted |
| A2.2 | Jurnal tidak seimbang / tanpa nominal / akun tidak dikenal / event tidak dikenal / tanggal invalid / deskripsi kosong | Lulus (semua ditolak) | Pesan masing-masing (mis. "Jurnal tidak balance: debit 500 vs kredit 400") |
| A2.3 | Hapus & reverse jurnal `auto:*` | Lulus (ditolak) | "Jurnal otomatis tidak bisa dihapus / direverse manual"; tetap Posted |
| A2.4 | Reverse jurnal manual Posted | Lulus | Asal Reversed + `reversedBy`; entri `REV202612001` sourceType reversal, D/K tertukar, periode ikut tanggal reversal |
| A2.5 | Reverse jurnal yang sudah Reversed / tanpa alasan / tidak ada | Lulus (ditolak) | "Jurnal sudah pernah direverse", "Alasan reversal wajib diisi" |
| A2.6 | Reverse entri reversal (chain) | Lulus dengan catatan | Diizinkan (REV202612002); net 0, seimbang. Catat sebagai perilaku |
| A2.7 | Running balance: total Dr = Cr & saldo akun | Lulus | 14 jurnal, Dr=Cr Rp 238,4 jt; saldo 1100 cocok dengan mutasi kas |
| A3.1 | Tutup periode 2026-12 → status Closed, checklist done, closedAt | Lulus | — |
| A3.2 | Jurnal manual di periode Closed / reversal ke periode Closed / runDepreciation periode Closed | Lulus (ditolak) | "Periode 2026-12 sudah ditutup" |
| A3.3 | Jurnal di periode Open (Nov), reversal di Nov | Lulus | `REV202611001`, period 2026-11 |
| A3.4 | **Menutup periode + `derive.sync` (yang dipanggil tombol Close Period UI)** | **Gagal → QA-058** | Jurnal auto Des 16 → 0; Neraca/P&L Rp 0; Arus Kas tetap Rp 97,7 jt; reopen + sync → 16 jurnal kembali |
| A3.5 | Transaksi kas bertanggal di periode Closed | **Gagal → QA-064** | Diterima; tidak ada jurnal auto; saldo 1100 tidak turun |
| A3.6 | Reopen periode, reopen periode yang tidak Closed, format periode salah, runDepreciation idempoten | Lulus | "tidak dalam status Closed", "Periode tidak valid", "Semua aset sudah diposting" |
| A3.7 | Jurnal penyusutan otomatis | Lulus | `auto:depreciation:dep:2026-12`: Dr 5200 Rp 150 rb / Cr 1510 Rp 150 rb |
| A4.1 | Cancel event Confirmed dengan DP, direct cost, usage aset reserved, rental deposit held | Lulus | Jurnal `cancel` Dr 2100 10 jt / Cr 4200 10 jt; `cancel-wip` Dr 6500 9 jt / Cr 1400 9 jt; refund deposit rental 1 jt; usage returned; seimbang |
| A4.2 | Undo Cancel event di atas | Lulus | Event kembali Confirmed, jurnal cancel hilang, refund kas `reversed`, rental `reserved/held`, usage `reserved`; Dr=Cr |
| A4.3 | Cancel event Completed yang sudah lunas penuh | **Gagal → QA-059** | Saldo 2100 +20 jt, 4100 0, 4200 10 jt; Neraca: Aset 80 jt = Liabilitas 25 jt (2100 20 jt + 2200 5 jt) + Ekuitas 55 jt; P&L Revenue 10 jt; event recognizedRevenue 0 |
| A4.4 | Undo Cancel setelah Completed (pulihkan state) | Lulus | Status, recognizedRevenue, actualHpp, totalPaid, saldo kas/piutang/DP/utang, usage, rental identik dengan sebelum cancel; jurnal seimbang; tanpa auto ganda |
| A5.1 | Revise contract sebelum Completed (40 → 45 jt) | Lulus (dengan v1 ada) | Versi 1→2, contractValue 45 jt, termin baru dihitung derive (DP Paid, Pelunasan Unpaid), jurnal seimbang |
| A5.2 | Revise contract setelah Completed (60 → 65 jt; 60 → 55 jt) | Lulus | contractValue berubah, recognizedRevenue tetap 60 jt, recognizedTerms lama dipakai, aktivitas mencatat selisih |
| A5.3 | Ubah contractValue langsung saat Completed / ubah operationalStatus langsung | Lulus (ditolak) | "Contract Value terkunci — gunakan Revise Contract", "lewat eventActions.stage" |
| A5.4 | Revise contract nominal negatif / termin tidak jumlah / total termin ≠ netValue | **Gagal → QA-065** | netValue −1 jt diterima; dpAmount −500 rb diterima; terms 20 jt vs contract 55 jt |
| A5.5 | Pelunasan SEBELUM tanggal pengakuan (15 Des < 20 Des) | Lulus | Pengakuan Dr 2100 30 jt / Cr 1200 30 jt; saldo 1200 0, 2100 0; Paid |
| A5.6 | Pelunasan SAMA dengan tanggal pengakuan (20 Des) — BETA-052 | Lulus | Dr 2100 10 jt / Cr 1200 10 jt; saldo 1200 0, 2100 0 |
| A5.7 | Pelunasan SESUDAH tanggal pengakuan (25 Des) | Lulus | Sama seperti 20 Des: pengakuan hanya menerapkan DP; pelunasan kredit 1200; saldo 0 |
| A6.1 | Aset: monthlyDepreciation/bookValue diturunkan server; cost recovery | Lulus | 6 jt/36 = 150 rb/bln; target 600 rb, tarif 300 rb → uses 1, akumulasi 300 rb, 50%, sisa 300 rb |
| A6.2 | Deteksi bentrok reservasi aset (2 usage @2 qty, aset qty 2, tumpang tindih) | Lulus | Keduanya `conflict` |
| A6.3 | Pembulatan nominal 2 desimal (1.234.567,891 → 1.234.567,89; 0,005 → 0,01) | Lulus | — |

### B. Edge case validasi (server)

| # | Skenario | Hasil |
|---|---|---|
| B1.1–B1.10 | Duplikat: ID customer, kode vendor/lokasi/satuan/kategori biaya/kategori barang/akun kas, kode aset (case-insensitive), ID & code event | **Lulus** semua ditolak dengan pesan jelas |
| B1.11–B1.25 | Referensi tidak ada: customer event, rekening/event/customer/vendor transaksi kas, transfer rekening sama/kosong, tagihan vendor, pembayaran event, vendor PO, event rental, aset/event usage, lokasi aset | **Lulus** semua ditolak |
| B1.19 | Bayar tagihan ke rekening tidak ada | Lulus (ditolak) |
| B2.1–B2.20 | Nominal negatif/0: transaksi kas, pembayaran customer, tagihan vendor, contractValue, budgetTarget, baseline budget line, acquisitionCost/qty aset, qty usage, qty/unitPrice PO, deposit rental, PO tanpa baris, consumable 0, direct cost negatif | **Lulus** semua ditolak |
| B3.1–B3.8, B3.13–B3.18 | Hapus induk yang masih dipakai (customer, vendor, lokasi, aset, akun kas, event, unit induk, aset dengan maintenance, PO dengan receipt, receipt vendor beda, billed dua kali, retur rental dua kali) | **Lulus** semua ditolak |
| B3.21–B3.22 | Hapus transaksi kas draft diizinkan; posted ditolak | Lulus |
| B3.23–B3.25 | Hapus/ubah baris `auto-vb`, `auto-vd` ditolak | Lulus |
| B3.26–B3.29 | Field turunan event/aset/usage/status jurnal dikirim manual → ditolak validator | Lulus |
| B3.30 | `actualTotal` dikirim manual (99999999) → diabaikan; tetap hasil derive 2.850.000 | Lulus |
| B4.1–B4.2 / B5.1–B5.2 | Hapus/ganti budget line yang masih dipakai direct cost lewat `events.update` | **Gagal → QA-063** (diterima; directCost yatim; HPP event 2 jt → 0 sementara jurnal tetap) |
| B4.3 / B5.4 | Hapus kategori biaya yang dipakai budget line | **Gagal → QA-062** (terhapus; 1 event menunjuk kategori hilang) |
| B4.4 / B5.5 | Hapus akun CoA yang dipakai jurnal (acckas, 22 jurnal) | **Gagal → QA-062** (terhapus; `derive.sync` memulihkan CoA default; sebelum sync laporan/CoA bolong) |
| B4.5 / B5.6–B5.7 | Hapus tagihan vendor manual yang sudah dibayar (penuh & sebagian) | **Gagal → QA-061** (terhapus; tx & jurnal bayar tetap; setelah sync bill tidak kembali) |
| B4.6 / B5.8 | Hapus invoice customer manual yang sudah dialokasikan pembayaran | **Gagal → QA-061** (terhapus; tx alokasi 200 rb tetap) |
| B5.9 | Hapus DP customer manual yang belum diaplikasikan | Diizinkan (perilaku longgar terdokumentasi) — catat |
| B5.10 | Hapus event yang hanya punya referensi turunan auto | Diizinkan; auto bill ikut terhapus saat sync — sesuai desain |
| B5.11 | Hapus baris auto-vb | Ditolak — Lulus |

### C. Regresi fitur lama (localStorage → Convex)

| # | Skenario | Hasil |
|---|---|---|
| C1.1 | Dataset padat (mirror WD001): DP 18 jt, consumable 2,85 jt, direct cost 12 jt, usage aset 2 qty, rental 7 jt + deposit 1 jt + retur potongan 150 rb, PO + receipt + bill + bayar, Complete 20 Des, pelunasan 42 jt 20 Des, depresiasi, recovery | **Lulus** — HPP 22.450.000; recognized 60 jt; Paid; budgetLines actualTotal Bunga 2,85 jt / Katering 12 jt / Tenda 7 jt |
| C1.2 | Saldo akun kunci | **Lulus** — Kas 97,7 jt; Piutang 0; DP 0; PDP 0; Utang vendor 9,85 jt; HPP 22,45 jt; Pendapatan 60 jt; Beban penyusutan 150 rb; Akum 450 rb; Modal 50 jt; Jaminan 0 |
| C1.3 | Jurnal seimbang, tanpa auto ganda | **Lulus** — 16 jurnal, Dr=Cr Rp 247,2 jt, semua id unik |
| C1.4 | Laporan UI (6 tab) | **Lulus** — By Event: Revenue 60 jt, HPP 22,45 jt, Gross 37,55 jt, Margin 62,6%; Aging: AR 0, Payables 9,85 jt; P&L: Net 37,4 jt (depresiasi 150 rb); Neraca: Aset 97,25 jt = Liabilitas 9,85 jt + Ekuitas 87,4 jt (balanced); Arus Kas: Operating 47,7 jt, Opening 50 jt, Ending 97,7 jt; Assets: Acquisition 6 jt, Accum 450 rb, BV 5,55 jt, target 0% |
| C1.5 | Dashboard (Events & Finance) | **Lulus** — Total Event 1, Contract 60 jt, Margin 62,6%, Gross 37,55 jt; Posisi Kas 97,7 jt, Recognized Revenue 60 jt, HPP 22,45 jt, Receivables 0, Payables 9,85 jt, Customer Deposits 0 |
| C1.6 | Finance Overview/Transactions/Receivables/Payables/Journals | **Lulus** — saldo per rekening QA Bank 97,7 jt; invoice INV-EV-QA-F 60 jt Paid; DP 18 jt Applied; 4 vendor bill (2 Paid, 2 Unpaid total 9,85 jt); jurnal 16; akrual 0; deposit vendor 1 jt Deducted |
| C1.7 | Purchasing Overview/Orders/Receipts/Rentals/Vendors | **Lulus** — PO 1 billed; receipt 1 billed; rental 1 returned (deposit Deducted); bill & deposit tampil benar; vendor detail memuat PO/rental/bill |
| C1.8 | Assets List/Depreciation/Cost Recovery/Detail | **Lulus** — BV 5,85 jt, penyusutan Des 150 rb, recovery 1/20 pakai, 0%, sisa 6 jt |
| C1.9 | Settings General/Users/Accounts/Master/Audit | **Lulus** — Users kosong (menunggu auth, sesuai keputusan); CoA 23; master data; audit mencatat 3 aktivitas event |
| C1.10 | Form UI: BETA-053 (Direct Cost inline), BETA-055 (Master Data), BETA-056 (loading laporan) | **Lulus** (lihat §Regresi BETA) |

### D. Edge case UI

| # | Skenario | Hasil |
|---|---|---|
| D1.1 | 31 halaman/tab utama dibuka ulang | **Lulus** — tanpa error runtime/hydration, tanpa 404, tanpa error console (hanya info HMR/React DevTools) |
| D1.2 | Buka detail lewat URL langsung: `/events/EV-QA-F`, `/events/EV-QA-F-v2`, `/assets/AST-QA01`, `/purchasing/orders/PO-QA-F1`, `/purchasing/rentals/RO-QA-F1`, `/purchasing/vendors/VND-QA01` | **Lulus** |
| D1.3 | Jurnal auto via nomor `J2026120001`, via id ter-encode `auto%3Aopening%3Acash-opening`, via raw `auto:opening:cash-opening` | **Lulus** (detail tampil) |
| D1.4 | ID tidak ada: event, jurnal, PO, rental, vendor | **Lulus** — halaman "not found" yang wajar |
| D1.5 | Loading SSR: event, jurnal, laporan (6 tab), placeholder "Memuat …", export disabled | **Lulus** |
| D1.6 | Export CSV 6 laporan | **Lulus** — file terunduh: `laporan-event-2026-12.csv`, `aging-2026-12.csv`, `laba-rugi-2026-12.csv`, `neraca-2026-12.csv`, `arus-kas-2026-12.csv`, `laporan-aset-2026-12.csv`; isi sesuai angka UI (mis. Neraca: Kas 97,7 jt; By Event HPP 22,45 jt, margin 62,6%) |
| D1.7 | Format angka | **Lulus** — `formatIDR` "Rp 97.700.000", minus "-Rp 450.000", margin "62,6%", tanggal "20 Des 2026" |
| D1.8 | Reload di tengah alur / halaman baru | **Lulus** — data tetap (dari Convex) |
| D1.9 | Isolasi dari localStorage: `renc:db:v1` di browser masih berisi data dummy lama WD001 (66 jurnal); di-overwrite kosong lalu hard reload | **Lulus** — dashboard tetap menampilkan data Convex (EV-QA-F, Rp 60 jt) |
| D1.10 | Form Close Period di UI: pilih 2026-12 → Lock Period | **Gagal → QA-058** — periode Closed, tetapi jurnal Des dihapus (0), laporan Neraca/P&L Rp 0, Arus Kas 97,7 jt; reload/reopen+sync memunculkan lagi 16 jurnal |
| D1.11 | Form Master Data: duplikat kode CC-QA01 | **Lulus** — pesan inline "Gagal menyimpan / Code kategori CC-QA01 sudah dipakai", dialog tetap terbuka |
| D1.12 | Form Close Period: Lock tanpa memilih periode | **Lulus** — alert "Pilih periode yang akan ditutup." (wajar, 1×) |

## Detail temuan QA

### QA-058 — Menutup periode menghapus semua jurnal auto periode tersebut (High)
- **Modul:** Finance → Periods (tombol Close Period); `convex/lib/derive.ts` (`add()` baris `if (isClosedPeriod(db, periodOfDate(draft.date))) return;`), `convex/lib/deriveSync.ts` (`syncJournals` menghapus jurnal auto Posted yang tidak ada di hasil derive).
- **Langkah reproduksi (data fresh):**
  1. Buat event 20 jt (DP 6 jt + pelunasan 14 jt tgl 20 Des, direct cost 5 jt), Complete Service 20 Des, `derive.sync`. Jurnal 5 entri; Neraca Kas 70 jt, Laba 15 jt.
  2. Finance → Periods → Close Period → pilih 2026-12 → Lock Period (form memanggil `accountingPeriods.close` lalu `syncDerived()`).
  3. Buka Reports → Balance Sheet / Profit & Loss / Cash Flow, dan Finance → Journals.
- **Hasil diharapkan:** Periode terkunci menolak posting baru; jurnal yang sudah ada tetap ada dan laporan tetap menampilkan angka Desember.
- **Hasil aktual:** `derive.sync` mengembalikan `{deleted: 5}`; tabel jurnal 0 entri; Neraca "Total Assets Rp 0 … balanced Rp 0 = Rp 0 + Rp 0"; P&L Revenue Rp 0, Net Rp 0; Arus Kas (dari cashTransactions) tetap Operating 20 jt, Ending 70 jt; By Event tetap Revenue 20 jt. Setelah reopen + sync, 5 jurnal muncul lagi (nomor bisa bergeser).
- **Dampak:** Laporan keuangan periode yang ditutup kosong dan tidak konsisten dengan Arus Kas/By Event; jejak audit hilang selama periode Closed.
- **Keparahan:** High.

### QA-059 — Cancel event Completed yang sudah dibayar: pendapatan hilang, DP bersisa Rp 20 jt, Neraca tetap "balanced" (High)
- **Modul:** Event → Cancel Event; `convex/lib/derive.ts` (blok cancel hanya menambah `cancel` & `cancel-wip`; blok pengakuan `if (event.recognizedRevenue > 0)` tidak lagi dijalankan sehingga jurnal pengakuan dihapus oleh sync).
- **Langkah reproduksi (data fresh):**
  1. Event 30 jt; DP 10 jt (5 Des); pelunasan 20 jt (15 Des, sebelum pengakuan); direct cost 5 jt (19 Des); Complete Service 20 Des → jurnal: DP Cr 2100 10 jt, pelunasan Cr 2100 20 jt, pengakuan Dr 1200 30 jt / Cr 4100 30 jt; Dr 2100 30 jt / Cr 1200 30 jt; Dr 5100 5 jt / Cr 1400 5 jt. Saldo 2100 = 0, 1200 = 0, 4100 = 30 jt, 5100 = 5 jt, Kas 80 jt.
  2. Event → Cancel Event (22 Des).
- **Hasil diharapkan:** Pendapatan 30 jt dibalik; DP hangus 10 jt (Cr 4200 10 jt, Dr 2100 10 jt); pelunasan 20 jt yang sudah diterima menjadi liabilitas/kewajiban kembali ke pelanggan (atau dikembalikan), bukan hilang; HPP/WIP hangus benar; Neraca mencerminkan itu.
- **Hasil aktual:** Jurnal pengakuan & HPP hilang (sync), hanya tersisa `cancel` Dr 2100 10 jt / Cr 4200 10 jt dan `cancel-wip` Dr 6500 5 jt / Cr 1400 5 jt. Saldo: 4100 Pendapatan Event 0 (turun 30 jt, bukan 10 jt), 4200 hanya 10 jt, **2100 DP +20 jt** (uang pelanggan 20 jt tidak tercatat sebagai pendapatan maupun pengembalian), 1200 0, 5100 0. Neraca: Aset Rp 80 jt = Liabilitas Rp 25 jt (2100 20 jt + 2200 5 jt) + Ekuitas Rp 55 jt, banner "balanced". P&L: Revenue 10 jt, HPP 0, Overhead 5 jt, Net 5 jt.
- **Dampak:** Angka Neraca/Laba Rugi salah tetapi tetap dinyatakan seimbang; DP hangus (10 jt) tercampur dengan pelunasan 20 jt.
- **Keparahan:** High.

### QA-060 — Pembayaran customer melebihi nilai kontrak diterima (High)
- **Modul:** `convex/financeOps.ts` → `recordCustomerPayment` (tidak ada pengecekan terhadap sisa kontrak/termin; hanya `assertPositive`).
- **Langkah reproduksi:**
  1. Event Completed 60 jt, DP 18 jt + pelunasan 42 jt → Paid. Catat pelunasan lagi Rp 1 jt (BCA, ref QA-OVERPAY).
  2. Event baru kontrak 10 jt, catat DP 15 jt.
- **Hasil diharapkan:** Ditolak seperti `payVendorBill` ("Pembayaran … melebihi sisa tagihan").
- **Hasil aktual:** Keduanya diterima. Kas +1 jt, saldo 1200 Piutang −1 jt, totalPaid 61 jt (status tetap Paid); event kedua dpReceived 15 jt, totalPaid 15 jt, paymentStatus Paid. Invoice auto tetap paidAmount 60 jt (dibatasi amount) sehingga kas 1 jt tidak punya pasangan piutang.
- **Keparahan:** High.

### QA-061 — Tagihan vendor / invoice customer yang sudah dibayar masih bisa dihapus (Medium)
- **Modul:** `convex/vendorBills.ts` (`remove`), `convex/customerInvoices.ts` (`remove`).
- **Langkah reproduksi:**
  1. Buat tagihan vendor manual VB-QA-VERIFY Rp 250 rb, bayar penuh via `payVendorBill`, `derive.sync`.
  2. `vendorBills.remove({id})`.
  3. Buat invoice manual INV-QA-VERIFY Rp 500 rb, alokasikan pembayaran Rp 200 rb via `allocateCustomerPayment`, `derive.sync`; lalu `customerInvoices.remove({id})`.
- **Hasil diharapkan:** Ditolak (dokumen sudah punya pembayaran; koreksi lewat reversal/void).
- **Hasil aktual:** Keduanya terhapus. Cash transaction pembayaran & alokasi tetap ada; bill auto (`auto:inventory:vendor-bill:…`) ikut hilang saat sync; invoice manual tidak kembali. Pada kasus lain (QA-068) saldo 2200 menjadi negatif setelah nominal diturunkan lalu bill dihapus.
- **Keparahan:** Medium.

### QA-062 — Kategori biaya & akun CoA yang masih dipakai bisa dihapus (Medium)
- **Modul:** `convex/costCategories.ts` (`remove` tanpa cek referensi), `convex/ledgerAccounts.ts` (`remove` tanpa cek referensi).
- **Langkah reproduksi:**
  1. Event dengan budget line `categoryId: cc-QA01`; panggil `costCategories.remove({id:"cc-QA01"})`.
  2. Panggil `ledgerAccounts.remove({id:"acckas"})` saat ada 22 jurnal memakai akun 1100.
- **Hasil diharapkan:** Ditolak ("masih dipakai …"), seperti `customers/vendors/locations/assets`.
- **Hasil aktual:** Keduanya terhapus. Budget line menunjuk kategori hilang (tidak ada validasi/blocker); CoA 1100 hilang sampai `derive.sync` memulihkan default (sebelum sync, `journalEntries.create` tetap menerima akun itu lewat fallback CoA default).
- **Keparahan:** Medium.

### QA-063 — Budget line yang masih dipakai direct cost bisa dihapus/diganti lewat `events.update` (Medium)
- **Modul:** `convex/events.ts` → `update` (`normalizeBudgetLines` menerima `budgetLines: []` atau daftar dengan ID berbeda; hanya `consumables`/`directCosts` yang dikirim yang divalidasi terhadap `effectiveLines`).
- **Langkah reproduksi:**
  1. Event dengan budget line `bl-QA-DEL1` dan direct cost `dc-QA-DEL1` Rp 200 rb menunjuk baris itu; Complete Service → HPP event 2 jt.
  2. `events.update({id, budgetLines: []})` lalu `derive.sync`.
- **Hasil diharapkan:** Ditolak; HPP & jurnal tetap konsisten.
- **Hasil aktual:** Diterima. `budgetLines` kosong, directCost tetap ada (yatim), `actualHpp` event turun 2 jt → 0, sementara jurnal `auto:inventory:direct:dc-QA-DEL1` tetap mencatat PDP 2 jt. Ganti ID baris juga diterima.
- **Keparahan:** Medium.

### QA-064 — Periode Closed tidak sepenuhnya mengunci input (Medium)
- **Modul:** `convex/accountingPeriods.ts` (`remove` tanpa cek status; `upsert` menerima status Closed), `convex/journalEntries.ts` (`remove` tanpa cek periode; `create` memakai arg `period` eksplisit untuk cek `isClosedPeriod` walau `date` di periode Closed), `cashTransactions.create` / `events.update` / `eventActions.stage` (tidak memeriksa periode).
- **Langkah reproduksi:**
  1. Tutup 2026-11. Buat jurnal manual Nov; `journalEntries.remove({id})` → terhapus. `accountingPeriods.remove({period:"2026-11"})` → terhapus; jurnal baru Nov kembali diterima.
  2. `accountingPeriods.upsert({period:"2027-01", status:"Closed"})` → periode terkunci dengan checklist kosong & closedAt undefined.
  3. Tutup 2026-12. `journalEntries.create({date:"2026-12-20", period:"2026-11", …})` → diterima, tersimpan dengan number J2026110001 & period 2026-11.
  4. Tutup 2026-12. Catat transaksi kas 23 Des → tersimpan, tanpa jurnal auto (saldo 1100 tidak turun). Tambah direct cost 700 rb tgl 23 Des → `actualHpp` event naik 700 rb, tanpa jurnal. Complete Service tgl 20 Des → event Completed & recognizedRevenue 5 jt, tanpa jurnal pengakuan (P&L Revenue 0 sampai reopen).
- **Hasil diharapkan:** Semua input ke periode Closed ditolak atau konsisten; kunci hanya bisa dilepas lewat reopen.
- **Hasil aktual:** Seperti di atas. Setelah reopen + sync, jurnal auto terbentuk.
- **Keparahan:** Medium (QA-058 High adalah dampak khusus saat menutup periode).

### QA-065 — `reviseContract` menerima nominal negatif & termin tidak cocok (Medium)
- **Modul:** `convex/eventActions.ts` → `reviseContract` (tidak memakai `assertNonNegative`/`assertPositive`).
- **Langkah reproduksi:** Panggil `eventActions.reviseContract` dengan `netValue: -1000000`; dengan `dpAmount: -500000`; dengan `originalValue: -100, discount: -50`; dengan total termin 20 jt untuk netValue 55 jt.
- **Hasil diharapkan:** Ditolak ("tidak boleh negatif"), termin harus menjumlah ke netValue (atau minimal diberi peringatan).
- **Hasil aktual:** Semua diterima. `contractValue` menjadi −1 jt, versi tercatat dengan netValue negatif, termin DP −500 rb, originalValue −100/diskon −50; total termin tidak dicek. (`events.update` normal hanya menerima paymentTerms positif, jadi jalur ini yang lolos.)
- **Keparahan:** Medium.

### QA-066 — Tanggal & kuantitas tidak divalidasi (Low)
- **Modul:** `cashTransactions.create`, `events.create`, `assetUsages.create`, `rentalOrders.returnRentalOrder`, `receipts.create`.
- **Langkah reproduksi & hasil:**
  1. `cashTransactions.create({date:"2026-13-45", …})` dan `date:"abc"` → diterima; tersimpan; jurnal auto tidak terbentuk (periode tidak valid) sampai diubah draft/hapus. Event `eventDate:"2026-02-30"` diterima.
  2. `assetUsages.create({startDate:"2026-12-25", endDate:"2026-12-18", outDate:"2026-12-25", returnDate:"2026-12-18"})` → diterima; allocatedCost 150 rb.
  3. Rental 18–21 Des, `returnRentalOrder({returnDate:"2026-12-10"})` → diterima.
  4. PO qty 2, receipt qty 5 → diterima (total receipt 500 rb > PO 200 rb), PO status `received`.
- **Dampak:** Data kotor; untuk transaksi kas tanggal invalid, jurnal tidak terbentuk sehingga kas buku besar selisih.
- **Keparahan:** Low–Medium.

### QA-067 — Riwayat versi kontrak tidak lengkap untuk event dari form (Low)
- **Modul:** `components/forms/forms.tsx` (`EventFormSheet` membuat `contractVersions: []`), `convex/eventActions.ts` (`reviseContract` menambah versi `length + 1`).
- **Langkah reproduksi:** Buat event lewat form/`events.create` tanpa `contractVersions`, lalu Revise Contract.
- **Hasil diharapkan:** v1 (nilai kontrak awal) tercatat, revisi menjadi v2.
- **Hasil aktual:** Setelah satu revisi, `contractVersions` hanya berisi v1 dengan nilai revisi (45 jt) — riwayat nilai awal 40 jt tidak ada. Jika v1 ada (data dengan contractVersions), revisi menambah v2 dengan benar.
- **Keparahan:** Low.

### QA-068 — Ubah nominal dokumen yang sudah dibayar membuat saldo negatif (Low)
- **Modul:** `convex/vendorBills.ts` / `convex/customerInvoices.ts` (`update` memotong `paidAmount` ke nominal baru tanpa menolak nominal < pembayaran).
- **Langkah reproduksi:** Bill 500 rb dibayar penuh; `vendorBills.update({amount: 200000})`; `derive.sync`. Invoice 800 rb dibayar penuh; `customerInvoices.update({amount: 300000})`.
- **Hasil aktual:** Bill amount 200 rb paid 200 rb status paid, tx 500 rb tetap → saldo 2200 Utang Vendor −300 rb. Invoice amount 300 rb paid 300 rb, alokasi 800 rb tetap → saldo 1200 Piutang −800 rb.
- **Keparahan:** Low.

## Regresi temuan BETA (verifikasi QA)

| Temuan BETA | Hasil QA | Bukti |
|---|---|---|
| BETA-052 (Neraca negatif saat pelunasan = tanggal pengakuan) | **Lulus** | Dataset padat: Neraca Aset 97,25 jt = Liabilitas 9,85 jt + Ekuitas 87,4 jt; 1200 & 2100 netto 0; pelunasan sebelum/sama/sesudah pengakuan benar (Dr 2100 = 30 jt / 10 jt / 10 jt) |
| BETA-053 (Direct Cost inline) | **Lulus** | Ketik deskripsi & blur saat nominal 0 → 0 alert, 0 console error, baris tetap lokal, tidak terkirim; isi Rp 1,5 jt → tersimpan; ubah nominal ke 0 → pesan inline "Nominal direct cost harus lebih dari 0.", DB tetap 12 jt; baris uji dihapus kembali |
| BETA-055 (kategori biaya) | **Lulus** | Type/Group combobox 7 enum; simpan CC-QA01 duplikat → pesan inline "Code kategori CC-QA01 sudah dipakai", dialog tetap terbuka |
| BETA-056 (loading laporan) | **Lulus** | SSR 6 tab: "Memuat …" + Export disabled "Memuat data..."; tidak ada "Total Assets"/angka Rp 0; setelah dimuat angka normal |
| BETA-057 (actualTotal) | **Lulus** | `budgetLines[].actualTotal` Bunga 2,85 jt / Katering 12 jt / Tenda 7 jt; input manual actualTotal diabaikan |
| BETA-054 (kapitalisasi aset) | Tetap terbuka | Neraca tanpa 1500 Aset Tetap, kas tidak berkurang Rp 6 jt — bukan temuan baru |

## Status data uji & catatan

- Seluruh data uji QA (master, event EV-QA-*, jurnal, kas, periode, dll.) sudah dibersihkan. Deployment `dapper-trout-345` saat ini **fresh**: 23 akun CoA default + 1 settings; 24 tabel lain 0 dokumen.
- Snapshot baseline sebelum uji disimpan di folder kerja QA (bukan repo): `work/baseline_fresh.zip`.
- Tidak ada kode aplikasi yang diubah; hanya file laporan ini yang ditambahkan (bagian ini) — belum di-commit (hanya PM yang commit/push).
- Perlu triase PM: QA-058/059/060 (High, BE), QA-061/062/063/064/065 (Medium, BE), QA-066/067/068 (Low; BE untuk validasi, FE untuk v1 kontrak di form event).


---

# BAGIAN 4 — VERIFIKASI ULANG QA (PERBAIKAN QA-058 s.d. QA-068)

- Tanggal: 31 Desember 2026 (WIB)
- Penguji: QA
- Repo: `C:\Proj\renc`, dev server `http://localhost:3000`, deployment Convex dev `dapper-trout-345` (mulai fresh: 23 CoA + 1 settings)
- Acuan: Bagian 3 laporan ini, ringkasan perbaikan BE (push `dev --once`), kode `convex/` terbaru
- Tidak ada kode aplikasi diubah; tidak ada commit/push. Semua uji memakai data sementara dan sudah dibersihkan (lihat §Status data uji).
- Metode: skrip HTTP mutation/query ke deployment dev (semua skenario API), browser untuk UI (ContractFormSheet, Close Period, laporan), inline query untuk dump tabel.

## Ringkasan status per temuan

| ID | Status | Catatan |
|---|---|---|
| QA-058 | **Lulus (server) / ada temuan lanjutan QA-070 di UI** | Jurnal auto periode Closed tidak lagi dihapus/diubah sync; sync 0 perubahan; reopen tidak menggeser nomor. Namun laporan Neraca & Laba Rugi di UI tetap Rp 0 saat periode Closed (QA-070). |
| QA-059 | **Lulus** | Semua variasi: DP+pelunasan, DP saja, pelunasan saja, pelunasan pasca-pengakuan, dengan HPP/aset/rental, undoCancel. Complete + cancel-reverse + cancel (+cancel-ar bila perlu), 4200 = DP hangus, dana pelunasan di 2100, angka & Neraca benar. |
| QA-060 | **Lulus sebagian / sisa celah QA-069** | DP > kontrak ditolak, pelunasan > sisa kapasitas ditolak, alokasi invoice > sisa ditolak. Namun pembayaran `kind:"dp"` setelah lunas masih lolos (QA-069). |
| QA-061 | **Lulus** | Bill dibayar penuh/sebagian & invoice dialokasikan ditolak dihapus; belum dibayar tetap bisa; bill yang pembayarannya sudah reversed boleh dihapus. |
| QA-062 | **Lulus** | Kategori dipakai budget line & akun CoA dipakai jurnal ditolak dihapus; yang tidak terpakai tetap bisa. |
| QA-063 | **Lulus** | budgetLines:[] / ganti ID / hapus baris yang dirujuk direct cost, consumable, rental ditolak; hapus bersamaan dengan mengosongkan referensi diterima; HPP/jurnal konsisten. |
| QA-064 | **Lulus (jalur jurnal & periode) / sisa observasi QA-071** | upsert/remove periode, jurnal create/reverse/remove, kas, vendor bill, receipt+markBilled, rental, aset usage, depresiasi, stage complete/cancel/undoComplete/undoCancel semuanya terkunci. Dokumen non-jurnal masih bisa bertanggal Closed (QA-071). |
| QA-065 | **Lulus** | Semua nominal negatif ditolak, netValue ditolak, termin ≠ netValue (termasuk selisih 0,01) ditolak, tanggal invalid ditolak; kombinasi valid diterima & tercatat v2. |
| QA-066 | **Lulus** | Semua tanggal invalid (2026-13-45, abc, 2026-02-30) ditolak di kas/event/jurnal/tagihan/receipt/stage/rental/usage/periode; urutan tanggal rental/usage/retur ditolak; qty receipt > sisa PO ditolak (single & lintas receipt); qty 0 ditolak. |
| QA-067 | **Lulus** | Event dari form/pembuatan tanpa contractVersions sekarang punya v1; event lama tanpa riwayat disintesis v1 saat revisi; event dengan v1 eksplisit tidak dobel. |
| QA-068 | **Lulus** | Update nominal < paid ditolak (bill & invoice); = paid diterima; > paid diterima status partial; tidak ada saldo negatif. |

**Temuan baru / sisa (lanjut nomor dari QA-068):**
- **QA-069 — Residual QA-060 (Medium): pembayaran `kind:"dp"` tidak menghitung pelunasan yang sudah masuk.** Setelah event lunas 10 jt (DP 6 jt + pelunasan 4 jt), panggil `recordCustomerPayment {kind:"dp", amount:100000}` → diterima. `dpReceived` 6,1 jt, `totalPaid` 10,1 jt, kas +100 rb, saldo 2100 DP +100 rb, status Paid. Penjaga DP hanya membandingkan `dpReceived + amount` dengan nilai kontrak, tidak dengan total pembayaran yang sudah masuk. Berlaku juga untuk pembayaran Nov (periode Open) dengan event yang sudah lunas. (Pelunasan `kind:"pelunasan"` sudah benar menolak.)
- **QA-070 — Residual QA-058 (High, UI): setelah periode ditutup, Neraca & Laba Rugi di UI menampilkan Rp 0 padahal jurnal tetap ada.** Data WD001 penuh (16 jurnal, neraca benar 97,25 jt = 9,85 jt + 87,4 jt), lalu tutup 2026-12 lewat tombol Close Period di Finance → Periods. Jurnal tetap 16, Dr=Cr 247,2 jt, saldo akun di Convex benar; tetapi `/reports?tabs=balance-sheet` menampilkan "Total Assets Rp 0 … balanced Rp 0 = Rp 0 + Rp 0", P&L Revenue 0/HPP 0/Net 0; Arus Kas tetap 47,7 jt (Opening 50 jt, Ending 97,7 jt) dan By Event tetap Revenue 60 jt/HPP 22,45 jt/margin 62,6%. Dashboard/Finance Overview juga menampilkan Recognized Revenue Rp 0. Setelah `accountingPeriods.reopen` via API + muat ulang, Neraca kembali 97,25 jt = 9,85 jt + 87,4 jt dan P&L 60 jt/22,45 jt/62,6%. Penyebab ada di mesin derive sisi klien: `lib/derive.ts` (`add()` melewati draft bila `isClosedPeriod`) masih menyaring jurnal auto periode Closed, padahal laporan UI (`components/reports/reports-sections.tsx` → `lib/dummy-data/reports.ts`) menghitung dari `prepareDb(db)` di klien, bukan dari jurnal tersimpan. Perbaikan BE baru di `convex/lib/derive.ts`/`deriveSync.ts` (sisi server).
- **QA-071 — Observasi QA-064 (Low): dokumen non-jurnal bertanggal periode Closed masih lolos.** Saat 2026-12 Closed: `customerInvoices.create/update/remove`, `purchaseOrders.create/update`, `assets.create/update`, `recoveryTargets.upsert`, `customerDeposits.create`, dan `events.update eventDate` ke 25 Des masih diterima. Tidak langsung membentuk jurnal (jurnal muncul nanti saat dokumen itu diproses, dan jalur prosesnya sudah dikunci), jadi buku besar tetap aman, tetapi belum "menyeluruh" seperti klaim perbaikan; setidaknya `events.update` yang memindahkan tanggal event perlu ditinjau.
- **QA-072 — Baru (Low, FE): ContractFormSheet tidak prefill nilai kontrak/termin dan tidak menghitung finalAmount otomatis.** Dengan aturan baru total termin = netValue, form yang dibuka dari "Revise Contract"/"Set Terms" kosong semua. Mengisi Contract Date, Original Value 45 jt, DP 10 jt dan membiarkan Final Payment kosong → ditolak server dengan pesan "Total termin harus sama dengan net value kontrak" lewat `window.alert` (bukan error inline di form; form tetap terbuka). Setelah Final Payment diisi 35 jt, simpan berhasil: v2 tercatat (Original 45 jt, DP 10 jt jatuh tempo 12 Des, Pelunasan 35 jt), halaman menampilkan "Versi kontrak terakhir: 2", nilai kontrak 45 jt. Jadi UI bisa mengirim kombinasi yang lolos, tetapi pengguna harus mengisi DP **dan** Final Payment secara manual; sebaiknya form prefill dari kontrak berjalan atau hitung sisa otomatis.
- **QA-073 — Observasi lama yang belum berubah (Low, FE):** deployment fresh tanpa baris `accountingPeriods` sehingga dropdown Close Period kosong (harus ada `accountingPeriods.upsert`/seed dulu), dan tombol/aksi reopen periode tidak tersedia di UI (hanya lewat API).

## Hasil per temuan (rincian)

### QA-058 — Tutup periode (server)
- Skenario: event 20 jt (DP 6 jt 5 Des, pelunasan 14 jt 20 Des, direct cost 5 jt, Complete 20 Des) → 5 jurnal. Tutup 2026-12 → `derive.sync`.
- Hasil: `sync {deleted:0, inserted:0, patched:0}`; snapshot jurnal identik (nomor, tanggal, baris); 3× sync berturut-turut 0 perubahan; saldo kas 70 jt, utang 5 jt, pendapatan 20 jt, HPP 5 jt, neraca 70 = 5 + 65 balanced; reopen + sync 0 perubahan, nomor tidak bergeser; tutup lagi + sync 0 perubahan. Transaksi baru Nov saat Des Closed: jurnal Nov baru `J2026110002`, 16 jurnal Des tetap nomor lama, 0 deleted.
- **Lulus di server.** Kegagalan UI dilaporkan sebagai QA-070.

### QA-059 — Cancel event Completed
| Kasus | Hasil |
|---|---|
| A. DP 10 jt + pelunasan 20 jt (sebelum pengakuan) + direct cost 5 jt; Complete 20 Des; Cancel 22 Des | **Lulus.** Jurnal: `complete` (tetap), `cancel-reverse` (pembalik baris lengkap), `cancel` Dr 2100 10 jt / Cr 4200 10 jt, `cancel-wip` Dr 6500 5 jt / Cr 1400 5 jt. Saldo: 4100 0, 4200 10 jt, 5100 0, 2100 = 20 jt (dana pelunasan yang harus dikembalikan), 1200 0, kas 80 jt, utang 5 jt, 6500 5 jt; Neraca: Aset 80 jt = Liabilitas 25 jt (2100 20 jt + 2200 5 jt) + Ekuitas 55 jt (modal 50 jt + laba 5 jt), balanced. |
| A. undoCancel | **Lulus.** Kembali Completed, pendapatan 30 jt, HPP 5 jt, DP 0, piutang 0, 4200 0, 6500 0, kas 80 jt, jurnal cancel hilang, balanced. |
| B. DP saja 10 jt + direct cost 5 jt | **Lulus.** Event: 4100 0, 4200 10 jt, 2100 0, 1200 0, 5100 0, 6500 5 jt; seimbang. |
| C. Pelunasan saja 30 jt (15 Des, sebelum pengakuan), DP kontrak 9 jt tidak dibayar | **Lulus.** Sebelum cancel: pendapatan 30 jt, piutang 0, DP 0. Setelah cancel: 4100 0, 4200 0 (tidak ada DP hangus, `cancelRev` 0), 2100 = 30 jt (dana pelanggan), 1200 0, balanced. |
| D. Pelunasan 20 jt SESUDAH pengakuan (22 Des), cancel 25 Des | **Lulus.** Sebelum cancel: pendapatan 30 jt, piutang 0, DP 0. Setelah cancel: 4100 0, 4200 10 jt, 2100 0, 1200 kredit −20 jt (dana pelanggan), event seimbang, Neraca global balanced. |
| E. Cancel event Completed dengan direct cost 6 jt + rental 4 jt + usage aset (1 qty, 150 rb) + pelunasan 28 jt | **Lulus.** Sebelum cancel HPP event 10,15 jt; setelah cancel 4100 0, 4200 12 jt, 5100 0, 6500 10,15 jt, 2100 28 jt, refund deposit rental 1 jt, usage returned, rental returned, balanced. undoCancel kembali Completed, pendapatan 40 jt, HPP 10,15 jt, DP 0, piutang 0, balanced. |
| Semua jurnal seimbang, tanpa id ganda | **Lulus.** 28 jurnal, Dr=Cr 683,3 jt, 28 id unik. |
| Cancel event Completed (pengakuan Des) dengan tanggal cancel Nov saat Des Closed | **Lulus.** `complete` Des tetap, `cancel-reverse` & `cancel` di Nov (J2026110001/2), 4100 0, 4200 3 jt, balanced; reopen + undoCancel kembali Completed rec 10 jt, piutang 7 jt. |

### QA-060 — Lebih bayar customer
- DP 15 jt di kontrak 10 jt → ditolak. DP 6 jt diterima; DP tambahan 5.000.001 (total 11 jt) ditolak. Pelunasan 4.000.001 saat sisa 4 jt ditolak; pas 4 jt diterima; tambahan Rp 1 setelah lunas ditolak; pelunasan 1 jt setelah Completed ditolak.
- Alokasi invoice manual 500 rb: 500.001 ditolak, pas diterima, tambahan 1 ditolak; deposit vendor/alokasi/pembayaran tgl Des saat Des Closed ditolak; tgl Nov (Open) diterima.
- **Sisa celah QA-069:** `kind:"dp"` 100 rb setelah event lunas 10 jt diterima → `dpReceived` 6,1 jt, `totalPaid` 10,1 jt, kas 60,1 jt, 2100 +100 rb, status Paid (lihat QA-069). Setelah Complete event 10 jt: pendapatan 10 jt, 2100 +100 rb, piutang 7 jt? (event 10 jt dengan DP tercatat 6,1 jt + pelunasan 4 jt → saldo 2100 100 rb, balanced).

### QA-061 / QA-062 / QA-063
- **QA-061:** bill 250 rb dibayar penuh → `vendorBills.remove` ditolak ("Tagihan sudah dibayar via transaksi kas"); bill 500 rb dibayar 200 rb → ditolak; bill belum dibayar → boleh dihapus; bill yang transaksi pembayarannya diubah `reversed` → boleh dihapus. Invoice 800 rb dialokasikan 200 rb → `customerInvoices.remove` ditolak; invoice belum dialokasikan → boleh. **Lulus.**
- **QA-062:** `costCategories.remove` kategori dipakai budget line → ditolak ("Kategori masih dipakai 2 budget line event"); kategori bebas → boleh. `ledgerAccounts.remove` akun dipakai jurnal manual (akun kustom 9999-RT) → ditolak ("Akun masih dipakai 1 baris jurnal"); `acckas` dipakai 4 baris → ditolak; akun bebas → boleh. **Lulus.**
- **QA-063:** `budgetLines: []` → ditolak; ganti ID bl2 → ditolak; hapus bl2+bl3 → ditolak; hapus baris dirujuk consumable → ditolak; baris dirujuk rentalOrder → ditolak; hapus bl2 bersamaan dengan mengosongkan directCosts → diterima; setelah Complete HPP 5 jt (1,5 jt + 0,5 jt + 3 jt) = akun 5100 5 jt, pendapatan 20 jt. **Lulus.**

### QA-064 — Kunci periode Closed
| Jalur | Hasil |
|---|---|
| `accountingPeriods.upsert status Closed` (periode ada/baru) | Ditolak "Gunakan close untuk menutup periode" |
| `accountingPeriods.upsert status Open` pada periode Closed | Ditolak "Periode Closed — gunakan reopen" |
| `accountingPeriods.remove` periode Closed | Ditolak |
| `journalEntries.create` tgl Des tanpa period / tgl Des + period Nov | Ditolak "Periode 2026-12 sudah ditutup" / "Tanggal jurnal tidak jatuh di periode 2026-11" |
| `journalEntries.create` tgl Nov period Nov | Diterima (open) |
| `journalEntries.remove` manual Posted di Closed & auto | Ditolak |
| `journalEntries.reverse` ke tgl Des (Closed) / ke tgl Nov | Ditolak / diterima |
| `cashTransactions.create/update/remove` di Closed | Ditolak; draft Nov → update ke Des ditolak |
| `vendorBills.create/update/remove` tgl Des | Ditolak |
| `customerInvoices.create/update/remove` tgl Des | **Diterima (QA-071)** |
| `purchaseOrders.create/update` tgl Des | **Diterima (QA-071)** |
| `receipts.create` & `markBilled` billedDate Des | Ditolak |
| `rentalOrders.create` / `returnRentalOrder` tgl Des | Ditolak |
| `assetUsages.create/remove` tgl Des | Ditolak |
| `depreciation.runDepreciation` / `remove` Des | Ditolak |
| `eventActions.stage` complete/cancel tgl Des | Ditolak; event tetap Confirmed |
| `eventActions.stage` complete tgl Nov (Open) | Diterima |
| `eventActions.stage` undoComplete saat pengakuan Des Closed | Ditolak "Jurnal pengakuan berada di periode 2026-12 yang sudah ditutup" |
| `eventActions.stage` undoCancel saat pembatalan Des Closed | Ditolak "Jurnal pembatalan berada di periode 2026-12…" |
| `assets.create/update`, `recoveryTargets.upsert`, `customerDeposits.create`, `events.update eventDate` tgl Des | **Diterima (QA-071)** |
| Reopen + sync | 16 jurnal utuh, nomor sama, 0 perubahan |

### QA-065, QA-066, QA-067, QA-068
- **QA-065:** netValue negatif → ditolak ("Original value tidak boleh negatif"); original/diskon negatif → ditolak; dpAmount negatif → ditolak ("DP tidak boleh negatif"); total termin 20 jt vs net 55 jt → ditolak ("Total termin harus sama dengan net value kontrak"); selisih 0,01 → ditolak; tanggal kontrak invalid & jatuh tempo 2026-02-30 → ditolak. Event tidak berubah setelah penolakan. Revisi valid (original 55 jt, diskon 5 jt, net 50 jt, DP 15 jt + pelunasan 35 jt) → diterima: contractValue 50 jt, v2, termin DP 15 jt/Pelunasan 35 jt, status derive Paid/Unpaid. DP 0 + pelunasan = net → diterima.
- **QA-066:** kas `2026-13-45`, `abc`, `2026-02-30` → ditolak; event `2026-02-30` → ditolak; usage mulai 25 Des > selesai 18 Des → ditolak; usage out 25 > return 21 → ditolak; rental mulai > selesai → ditolak; retur 10 Des < mulai 18 Des → ditolak; retur `2026-02-30` → ditolak; PO qty 2 receipt 5 → ditolak; receipt 2 = PO 2 diterima, receipt kedua 1 (total 3) ditolak; PO qty 4: receipt 2 + 2 diterima, ketiga 1 ditolak; receipt 3 lalu 2 (sisa 1) ditolak; qty 0 ditolak; jurnal/tagihan/receipt/stage/rental/usage/periode invalid → ditolak. **22/22 lulus.**
- **QA-067:** event form (tanpa contractVersions) → v1 `Versi awal` 40 jt (net = contractValue); event dengan `contractVersions: []` lalu revise → disintesis v1 20 jt + v2 25 jt; create dengan v1 eksplisit → tetap 1 versi. **Lulus.**
- **QA-068:** bill 500 rb dibayar penuh → update amount 200 rb ditolak ("Nominal tagihan tidak boleh lebih kecil dari yang sudah dibayar (500000)"); amount 500 rb diterima; 700 rb diterima status partial (paid 500 rb); invoice 800 rb dialokasikan penuh → update 300 rb ditolak; 900 rb diterima status partial (paid 800 rb); saldo 2200 sisa 200 rb, 1200 sisa 100 rb (tidak negatif). **Lulus.**

## Idempotensi derive & regresi WD001

- **Idempotensi:** pada data WD001 (16 jurnal `auto`), `derive.sync` 3× berturut-turut → `{inserted:0, patched:0, deleted:0}` setiap kali, snapshot nomor+baris identik. Tutup 2026-12 + sync → 0 perubahan; reopen + sync → 0 perubahan, nomor tetap J2026120001..0016; tutup–reopen kedua kali → tetap identik.
- **Transaksi backdate Nov saat Des Closed:** jurnal Nov baru `J2026110002`, 16 jurnal Des tetap nomor lama (tidak bergeser), 0 deleted, sync berikutnya 0 perubahan. Setelah reopen, jurnal opening berpindah ke Nov `J2026110001` sesuai aturan lama BETA-041 (opening = periode aktivitas paling awal), lalu stabil (sync berikutnya 0 perubahan, tanpa jurnal dobel); total 17 jurnal, Dr=Cr 247,7 jt, kas 97,2 jt, pendapatan 60 jt, HPP 22,45 jt, utang 9,85 jt, Neraca 96,75 jt = 9,85 jt + 86,9 jt balanced. Ini perilaku lama (bukan regresi), dicatat sebagai catatan.
- **WD001 ringkas (qa_c1): 12/12 LULUS** — recognizedRevenue 60 jt, totalPaid 60 jt Paid, HPP 22,45 jt (consumable 2,85 jt + direct 12 jt + rental 7 jt + potongan deposit 150 rb + usage 300 rb + receipt 150 rb), budgetLines actualTotal 2,85 jt / 12 jt / 7 jt; saldo kas 97,7 jt, piutang 0, DP 0, PDP 0, utang 9,85 jt, HPP 22,45 jt, pendapatan 60 jt, beban penyusutan 150 rb, akum −450 rb, modal 50 jt; 16 jurnal, Dr=Cr 247,2 jt, id unik.
- **UI sebelum tutup:** Neraca 97.250.000 = 9.850.000 + 87.400.000 (balanced); P&L Revenue 60 jt, HPP 22,45 jt, GP 37,55 jt, margin 62,6%, depresiasi 150 rb; Arus Kas Operating 47,7 jt, Opening 50 jt, Ending 97,7 jt; By Event Revenue 60 jt, COGS 22,45 jt, GP 37,55 jt, margin 62,6%.

## Status data uji

- Semua data uji QA (master, event EV-RT-*, EV-UI-65, EV-QA-F, jurnal, kas, periode, dll.) sudah dibersihkan: deployment `dapper-trout-345` kembali **23 akun CoA default + 1 settings**, 24 tabel lain 0 dokumen.
- Tidak ada data yang memerlukan reproduksi khusus; semua temuan dapat dibuat ulang dari langkah di atas dengan data fresh.
- Laporan ini ditambahkan ke `docs/test/TEST_LOG_7.md` (belum di-commit; hanya PM yang commit/push).


---

# BAGIAN 5 — VERIFIKASI ULANG QA PUTARAN 3 (QA-069 s.d. QA-073)

- Tanggal: 31 Desember 2026 (WIB)
- Penguji: QA
- Repo: `C:\Proj\renc`, dev server `http://localhost:3000`, deployment Convex dev `dapper-trout-345` (mulai fresh: 23 CoA + 1 settings)
- Acuan: Bagian 4 laporan ini, ringkasan perbaikan BE (QA-069/070/071) dan FE (QA-072/073)
- Tidak ada kode aplikasi diubah; tidak ada commit/push. Semua data uji sudah dibersihkan (lihat §Status data uji).
- Metode: skrip HTTP mutation/query ke deployment dev, bundle `lib/derive.ts` + `convex/lib/derive.ts` + `lib/dummy-data/reports.ts` dengan esbuild untuk paritas & angka laporan sisi klien, browser untuk UI (ContractFormSheet, Close Period/Reopen, laporan, Finance Overview, Dashboard).

## Ringkasan status

| ID | Status | Bukti singkat |
|---|---|---|
| QA-069 | **LULUS** | Event lunas 10 jt (DP 6 + pelunasan 4) lalu `dp` 100 rb → ditolak "Pembayaran 100000 melebihi sisa tagihan 0"; varian periode Open (tgl Nov) juga ditolak; batas DP pas, retry idempoten, alur normal & alur sah tetap jalan. |
| QA-070 | **LULUS** | Tutup 2026-12 lewat UI: jurnal Convex tetap 16 (Dr=Cr 247,2 jt), Neraca UI 97,25 jt = 9,85 jt + 87,4 jt, P&L 60/22,45/37,55 jt margin 62,6% net 37,4 jt, Finance Overview Recognized Revenue 60 jt / HPP 22,45 jt / GP 37,55 jt, Arus Kas 47,7 jt (ending 97,7 jt), By Event 60/22,45/62,6%; reopen → tetap benar. |
| QA-071 | **LULUS** | `events.update` pindah eventDate Nov (Open) → Des 25 (Closed) ditolak "Periode 2026-12 sudah ditutup"; echo tanggal sama & pindah ke Open boleh; dokumen yang sengaja dibiarkan (invoice manual, PO, aset, recovery target, deposit customer) tetap bisa & tidak membentuk jurnal di periode Closed; setelah reopen pindah ke Des boleh. |
| QA-072 | **LULUS** | Form Revise Contract terisi nilai lama (Original 45 jt, Diskon 0, Net 45 jt, DP 10 jt, Final 35 jt, tanggal & jatuh tempo); ubah DP → Final otomatis; ubah Original/Diskon → Net & Final otomatis; paksa total salah → banner inline "Total termin … Sisa yang harus diisi: Rp 8.000.000", tanpa `window.alert`, tanpa console error; isi benar → simpan v2 (Contract Value 50 jt, riwayat v1 45 jt + v2 50 jt, termin DP 12 jt/Pelunasan 38 jt). Error server (Record Payment melebihi sisa) tampil inline, bukan alert. |
| QA-073 | **LULUS** | Deployment fresh tanpa baris periode: dropdown Close Period berisi 12 bulan (Des 2026 s/d Jan 2026), default Desember 2026; Lock Period berhasil (Closed, checklist done, closedAt); kartu Desember menampilkan "Reopen Period"; buka Close Period lagi → "Desember 2026 (sudah ditutup)" disabled, default November; Reopen Period lewat dialog konfirmasi berhasil (kembali Open, tombol hilang); laporan tetap benar setelah close/reopen; Finance Overview menampilkan status periode efektif ("Desember 2026 Open — belum ada baris periode tersimpan") dan setelah reopen November status kartu November "Belum ditutup Open". |

**Temuan sisa / baru:** tidak ada temuan baru yang menghalangi. Satu catatan minor (bukan temuan baru, sudah diketahui dari QA-065): `reviseContract` masih menerima `netValue: 0` (Original 1 jt, Diskon 2 jt, Net 0) dan `netValue: 0` (Original 0) karena `assertNonNegative` mengizinkan 0; event dengan contractValue 0 tidak bisa menerima pembayaran (pesan "Event belum punya nilai kontrak — isi Contract Value dulu"). Selebihnya netValue negatif ditolak, dpAmount > netValue ditolak ("Pelunasan tidak boleh negatif").

**Regresi / idempotensi / paritas:**
- WD001 (qa_c1) 12/12 LULUS: recognized 60 jt, totalPaid 60 jt Paid, HPP 22,45 jt, budgetLines actualTotal 2,85/12/7 jt, kas 97,7 jt, piutang 0, DP 0, PDP 0, utang 9,85 jt, 16 jurnal Dr=Cr 247,2 jt, id unik; Neraca 97,25 jt = 9,85 jt + 87,4 jt; P&L 60/22,45/37,55 jt margin 62,6% net 37,4 jt; Arus Kas 47,7 jt opening 50 jt ending 97,7 jt; By Event 60/22,45/62,6%.
- Idempotensi derive (rt_idem): 3× sync WD001 → 0 perubahan snapshot identik; tutup Des + sync → 0 perubahan; reopen + sync → 0 perubahan nomor tetap J2026120001..0016; tutup–reopen kedua kali identik; backdate Nov saat Des Closed → jurnal Nov baru J2026110002, 16 jurnal Des nomor lama, 0 deleted; setelah reopen opening pindah ke Nov J2026110001 (aturan lama BETA-041) lalu stabil tanpa dobel (17 jurnal, Dr=Cr 247,7 jt, Neraca 96,75 jt = 9,85 jt + 86,9 jt).
- Paritas kedua engine (bundle `lib/derive.ts` vs `convex/lib/derive.ts` pada data Convex live): **identik** untuk kondisi Open (16 jurnal), Closed (16 jurnal; plus uji jurnal manual + reversal → 17 jurnal identik), setelah reopen (16 jurnal), dan kasus cancel setelah pengakuan (5 jurnal identik). Tidak ada perbedaan pada tabel mana pun (journalEntries, events, assetUsages, assets, cashAccounts, rentalOrders, vendorBills/vendorDeposits, customerInvoices/customerDeposits, recoveryTargets, ledgerAccounts).
- Angka laporan sisi klien (getBalanceSheet/getProfitLoss/getEventSummary/getCashFlow/getReceivableSummary/getPayableSummary) saat Open = saat Closed = setelah reopen: identik (Neraca 97,25 = 9,85 + 87,4 balanced; P&L 60/22,45/37,55/62,6%/net 37,4/dep 150 rb; Arus Kas 50/47,7/97,7 jt; By Event 60/22,45/62,6%).
- Regresi halaman utama (browser): dashboard, events, purchasing, finance, assets, reports (4 tab), settings — 11 halaman tanpa 404/error boundary; tidak ada console error (hanya info HMR/DevTools). Error server Convex yang ditangkap UI (mis. pembayaran melebihi sisa) tampil inline di form, tanpa `window.alert` dan tanpa console error yang terlihat pengguna.

## Status data uji

- Semua data uji QA putaran 3 (master, event EV-R3-*, EV-QA-F, jurnal, kas, periode, dll.) sudah dibersihkan: deployment `dapper-trout-345` kembali **23 akun CoA default + 1 settings**, 24 tabel lain 0 dokumen.
- Tidak ada data yang perlu dipertahankan untuk reproduksi; semua langkah ada di atas dan skrip QA tersimpan di folder kerja QA (bukan repo).
- File sementara bundle `__qa_parity_entry.ts`, `__qa_parity_bundle.cjs`, `__qa_rep_*` sudah dihapus dari repo.
- Laporan ini ditambahkan ke `docs/test/TEST_LOG_7.md` (belum di-commit; hanya PM yang commit/push).

# IMPROVE PLAN — Rencana Dekorasi

## Update 30 Des 2026 — hasil test 3

- **Status pekerjaan:** perbaikan BE dan FE sudah ada di working tree dan **belum di-commit/di-push**. Test 3 dijalankan BETA dari data kosong (Reset Data) dengan dataset baru setara WD004; data uji ditinggalkan utuh di localStorage dan tidak mengubah data owner.
- **20 temuan lama (BETA-001..BETA-020):** **5 sudah benar**, **12 sebagian** (BETA-010/017 dihitung satu kelompok seperti `TEST_LOG_3` §3; mencakup 13 ID), **2 ditunda owner**, **0 masih penuh**. Rincian per ID di bagian 8.1.
- **19 temuan baru (BETA-021..BETA-039):** **1 Critical** (BETA-024), **5 High** (BETA-021, BETA-022, BETA-023, BETA-025, BETA-026), **9 Medium** (BETA-027..BETA-035), **4 Low** (BETA-036..BETA-039). Rincian di bagian 8.2.
- **Angka utama laporan test 3 (Desember 2026):** Revenue **Rp 368.000.000** (Rp 360 jt event + Rp 8 jt pembatalan), HPP **Rp 167.261.667**, Gross Profit **Rp 200.738.333**, Net Profit **Rp 188.458.333**; Neraca 31 Des 2026 **seimbang Rp 360.945.833 = Liabilitas Rp 164.650.000 + Ekuitas Rp 196.295.833**; 81 jurnal debit = kredit **Rp 1.468.145.833,32**; Total Cash Position Rp 355.100.000 (masih terdistorsi BETA-024/025/038).
- **Catatan periode:** total angka Des 2026 di atas sudah benar, tetapi pengakuan Agustus–November masih jatuh ke Desember karena BETA-022. Status target owner: **BELUM TERCAPAI SEPENUHNYA, tetapi sudah jauh lebih baik** (`TEST_LOG_3` §7).
- **Keputusan owner:** BETA-014 (cetak dokumen Invoice/Kwitansi/PO/BAST) dan BETA-015 (CRM pelanggan) **ditunda atas keputusan owner (bukan blocker MVP saat ini)**.
- **Dokumen ini:** isi lama (riwayat test 1 & 2, prioritas, usulan teknis, U-01..U-19) dipertahankan sebagai riwayat; status terbaru ada di bagian 8 dan skenario retest baru U-20..U-38.

- Tanggal: 30 Desember 2026
- Disusun oleh: QA (berdasarkan `docs/TEST_LOG.md` dan `docs/TEST_LOG_2.md` pengujian beta 29 Des 2026, serta `docs/CATATAN_KERJA.md`)
- Cakupan: seluruh temuan uji pertama (BETA-001 s/d BETA-010) dan uji kedua (BETA-011 s/d BETA-020); ringkasan data, matriks fitur, dan status target owner uji kedua ada di bagian 7.
- Catatan: rencana ini tidak mengubah kode aplikasi, tidak mereset localStorage, dan tidak menguji ulang di browser (semua status uji di bawah masih "belum dijalankan ulang").

---

## 1. Ringkasan Eksekutif (riwayat test 1 & 2, 29 Des 2026)

> Status sesudah test 3 (30 Des 2026) ada di blok **Update** di atas dan bagian 8. Bagian ini dipertahankan sebagai catatan kondisi awal sebelum perbaikan.

Dua putaran uji beta pada 29 Des 2026 menghasilkan **20 temuan: 1 Critical, 9 High, 9 Medium, 1 Low**. Semua temuan uji pertama (BETA-001 s/d BETA-010) masih terbuka dan terkonfirmasi ulang di sesi kedua. Uji kedua menambah 10 temuan baru (BETA-011 s/d BETA-020: 6 High, 4 Medium) dari event besar WD004 (kontrak Rp 250 jt, 39 pemakaian aset, 7 rental Rp 79,5 jt, 10 direct cost Rp 28,45 jt).

**Status target owner "semua fitur lengkap dan Reports serta Finance punya nilai nyata": BELUM TERCAPAI.**

CRUD dasar dan alur event berjalan baik (customer, event, kontrak, budget line, direct cost, rental, impor CSV aset, perhitungan HPP per budget line, blokir hapus budget line, Reports → By Event dan saldo kas). Masalah utamanya ada di lapisan akuntansi/laporan, alur uang keluar, kualitas HPP aset, dan fitur pendukung (dokumen, CRM).

**Akar masalah utama:**
1. **Laporan keuangan tidak terhubung ke transaksi event (BETA-001, BETA-016, BETA-017).** `getProfitLoss`, `getBalanceSheet`, dan `getCashFlow` hanya membaca `journalEntries` (selalu 0), dan tidak ada alur uang keluar ke vendor. Laba Rugi, Neraca, Aging, Payables/Deposits, dan Journals semua Rp 0 / kosong walau WD004 Completed dengan Revenue Rp 250 jt dan HPP Rp 115,45 jt.
2. **Nilai turunan event disimpan sebagai snapshot sekali waktu, lalu basi (BETA-002, BETA-007).** `actualHpp`, `recognizedRevenue`, dan `paymentTerms[].status` dihitung sekali saat aksi lalu tidak pernah disinkronkan saat biaya/kontrak berubah.
3. **Siklus pembatalan, pembayaran, dan aset tidak menutup buku (BETA-003, BETA-005, BETA-006, BETA-013).** DP hangus tidak masuk laporan, reservasi aset/rental tidak dilepas, deposit vendor dan piutang tidak tercatat, aset event Completed tetap Reserved.
4. **HPP aset belum benar dan master aset impor tidak lengkap (BETA-011, BETA-012).** Biaya aset dihitung per baris tanpa memperhitungkan qty, 7 dari 39 baris WD004 berbiaya Rp 0, dan `durasiPakai` tidak ada di form Edit Asset.
5. **Default input yang berbahaya (BETA-004, BETA-008, BETA-009).** Tanggal "hari ini" untuk pemakaian aset membuat deteksi bentrok salah; baris placeholder langsung tersimpan permanen; customer duplikat diterima tanpa peringatan.
6. **Fitur bisnis yang belum ada (BETA-014, BETA-015, BETA-018, BETA-019, BETA-020).** Tidak ada cetak invoice/kwitansi/PO/BAST, tidak ada CRM/riwayat pelanggan, penyusutan & cost recovery kosong, baseline budget tidak sinkron, kategori vendor terbatas 5.

**Urutan kerja yang disarankan:** perbaiki fondasi jurnal/laporan dan rekalkulasi nilai turunan terlebih dahulu (P0), lalu alur uang keluar dan kualitas HPP aset (P1), karena perbaikan P1/P2 (pembatalan, deposit, piutang, dokumen) bergantung padanya agar langsung terlihat di laporan. Rincian ada di bagian 3.

---

## 2. Tabel Temuan (data temuan test 1 & 2)

> Tabel ini memuat data temuan asli dan file/komponen saat rencana disusun. Status terbaru setiap ID sesudah test 3, pemilik perbaikan, bukti, dan sisa yang belum ada di **bagian 8.1**.

Total 20 temuan. BETA-001 s/d BETA-010 dari `TEST_LOG.md`, BETA-011 s/d BETA-020 dari `TEST_LOG_2.md`. Kolom terakhir adalah file/komponen terkait hasil pengecekan kode (dilengkapi untuk temuan baru).

| ID | Modul | Keparahan | Dampak ke target owner | File/komponen terkait (hasil pengecekan kode) |
|---|---|---|---|---|
| BETA-001 | Reports / Finance / Dashboard | Critical | Pemilik bisnis mengambil keputusan dari laporan Laba Rugi/Neraca yang semuanya Rp 0; neraca mengklaim "balanced" palsu. Terkonfirmasi ulang di uji kedua (WD004 Completed tetap Rp 0). Target owner: BE/laporan (`lib/dummy-data/reports.ts`) + FE (`components/reports/reports-sections.tsx`, `components/finance/finance-sections.tsx`, `components/dashboard/dashboard-content.tsx`) + alur transaksi (`components/forms/forms.tsx`). | `lib/dummy-data/reports.ts` (`getProfitLoss`, `getBalanceSheet`, `getCashFlow`, `getDashboardSummary`); `lib/store/index.ts` (`journalEntries` selalu kosong); log transaksi di `components/forms/forms.tsx` (PaymentFormDialog, RentalFormSheet, dll.); CoA di `lib/coa.ts`. |
| BETA-002 | Event / Reports | High | HPP yang diakui dan margin di laporan resmi lebih tinggi dari kenyataan; tab Actuals dan Reports saling bertentangan. Target owner: BE (`lib/event-costing.ts`, `runStageAction`) + FE event-detail. | `components/forms/forms.tsx` (`runStageAction` key `complete`: `actualHpp: eventActual(...)` disimpan sekali); `lib/event-costing.ts` (`eventActual`, `budgetLineActual`, `eventAssetCost`); `components/events/event-detail.tsx` (`totalActual`, `assetCost` dihitung live). |
| BETA-003 | Event / Assets / Purchasing / Reports / Finance | High | Pendapatan pembatalan Rp 8.000.000 hilang dari laporan; DP masih tampil sebagai liabilitas; aset & rental tetap terkunci event batal; biaya WIP hangus tidak tercatat. Target owner: BE (`runStageAction` cancel/undoCancel) + FE event-detail + laporan. | `components/forms/forms.tsx` (`runStageAction` key `cancel` hanya set `cancellationRevenue`; key `undoCancel` tidak menyentuh `assetUsages`/`rentalOrders`); `getEventSummary` sudah menghitung `cancellationRevenue` tapi tidak ditampilkan di UI; `components/reports/reports-sections.tsx`. |
| BETA-004 | Assets / Event (inline) | High | Reservasi aset dan deteksi bentrok tidak bisa dipercaya; tanggal rencana tidak bisa dikoreksi; status tidak otomatis Returned saat tanggal kembali diisi. Target owner: BE (`markConflicts`, `AssetUsageFormSheet`, `EventAssetTable`) + FE. | `components/events/event-asset-table.tsx` (`createRow` set `startDate`/`endDate` = hari ini, tidak ada kolom tanggal rencana); `components/events/event-detail.tsx` (`saveUsages` tidak otomatis ubah status); `lib/event-costing.ts` (`usagePeriod`, `markConflicts`); `components/forms/forms.tsx` (`AssetUsageFormSheet`). |
| BETA-005 | Purchasing (Rental) / Finance | Medium | Nominal potongan deposit Rp 350.000 dan `returnDate` hilang; deposit vendor tidak tercatat sebagai aset jaminan; return sebagian per item/qty tidak didukung. Target owner: BE tipe & form rental + FE purchasing/finance. | `lib/dummy-data/types.ts` (`RentalOrder` tidak punya `returnDate`/`deduction`/`returnedLines`); `components/forms/forms.tsx` (`RentalReturnSheet` hanya set status/condition/notes, `values.returnDate` dan `values.deduction` tidak disimpan); `vendorDeposits` tidak pernah ditulis; `components/purchasing/purchasing-sections.tsx` (hanya tampil "Vendor Deposits Deducted"). |
| BETA-006 | Event (Payments) / Finance | Medium | Status jadwal pembayaran tetap Unpaid walau Paid; DP tidak masuk `customerDeposits`; piutang event Completed tidak dihitung (`customerInvoices` kosong). Target owner: BE alur pembayaran (`PaymentFormDialog`, `ContractFormSheet`) + FE event-detail. | `components/forms/forms.tsx` (`PaymentFormDialog` hanya update `cashTransactions` + `totalPaid`/`dpReceived`, tidak menulis `customerDeposits`, `customerInvoices`, atau `paymentTerms[].status`); `lib/dummy-data/reports.ts` (`getReceivableSummary` membaca koleksi yang kosong); `components/events/event-detail.tsx`. |
| BETA-007 | Event / Reports | Medium | Edit kontrak setelah Completed mengubah Contract Value tanpa mengubah Recognized Revenue; selisih tidak terlacak di version history. Target owner: BE (`EventFormSheet` edit + `runStageAction`) + FE. | `components/forms/forms.tsx` (`EventFormSheet`, `patchEvent(recordId, ...)` langsung mengubah `contractValue` tanpa cek status atau membuat `contractVersions`); `runStageAction` `complete` membaca `contractVersions.at(-1)?.netValue`. |
| BETA-008 | Event → Customers | Medium | Customer duplikat membuat laporan per customer terpecah dan total kontrak salah. Target owner: FE form customer + store. | `components/forms/create-customer-dialog.tsx` (`handleSubmit` langsung `addCustomer` tanpa cek nama/telepon); `components/events/customers-provider.tsx`. |
| BETA-009 | Event (tabel inline) | Medium | Baris placeholder tersimpan permanen dan masuk perhitungan (mis. "Barang baru" dengan budget line pertama); tanggal default hari ini menyesatkan untuk event Agustus. Target owner: FE tabel inline + BE default tanggal. | `components/common/editable-table.tsx` (`addRow` → langsung `commit([...items, createRow()])`); `components/events/event-budget-table.tsx` (`createRow` "New budget item"); `components/events/event-item-tables.tsx` (`createRow` "Barang baru", "Biaya baru", `date: new Date()`); `components/events/event-costing-table.tsx`. |
| BETA-010 | Reports / Finance | Low | Periode laporan terkunci Juli 2026; transaksi Agustus–Oktober tidak pernah masuk Laba Rugi/Arus Kas; tidak ada pemilih periode. Target owner: FE laporan + BE parameter periode. **Diperluas oleh BETA-017** (kini High dan mencakup semua laporan). | `components/reports/reports-sections.tsx` (`getProfitLoss(db, "2026-07")`, `getBalanceSheet(db, "2026-07-31")`, `getCashFlow(db, "2026-07")`); `components/finance/finance-sections.tsx` (`period === "2026-07"`, `getCashBalanceByAccount(db, "2026-07-31")`); `components/assets/assets-sections.tsx` (`formatPeriod("2026-07")`); default param di `lib/dummy-data/reports.ts`. |
| BETA-011 | Assets (Import CSV / Edit Asset) | High | 64 dari 81 aset hasil impor tidak punya lokasi, tanggal perolehan, umur ekonomis, nilai residu; `durasiPakai` tidak bisa diedit lewat UI (hanya di CSV) sehingga HPP aset dari form selalu Rp 0; Qty > 1 dipaksa tracking `lot`; kode aset melompati nomor (AST007–AST011 kosong). Target owner: FE form/impor aset + BE skema `AssetRecord`. | `components/forms/forms.tsx` (`AssetImportDialog` hanya set `locationId:""`, `acquisitionDate:""`, `usefulLifeMonths:0`, `residualValue:0`, `tracking: quantity > 1 ? "lot" : "unit"`; `assetFields` tidak punya field `durasiPakai`; `assetRecordFrom` tidak menyalin `durasiPakai`/`unitPrice` saat edit); `lib/dummy-data/types.ts` (`AssetRecord` punya `durasiPakai?`/`unitPrice?`); `nextNumber` di `forms.tsx` memakai `existing.length + 1`. |
| BETA-012 | Assets / Event (HPP aset) | High | HPP pemakaian aset dipotong per baris (1 baris = 1 kali pakai) tanpa memperhitungkan qty; 7 dari 39 baris WD004 berbiaya Rp 0; total HPP aset hanya Rp 7.500.694 dari aset bernilai Rp 279.710.000; tidak ada peringatan. Target owner: BE (`applyAssetUsageCosts` + `event-costing.ts`) + FE tab Actuals & Assets. | `lib/event-costing.ts` (`applyAssetUsageCosts`: menghitung `asset.acquisitionCost / durasi` per usage dan menghitung `usedCount` per baris, bukan per unit/qty; usage tanpa `outDate` atau `durasi <= 0` dapat 0); `components/events/event-costing-table.tsx`/`event-detail.tsx` (baris sintetis "Pemakaian Aset"); `components/assets/assets-sections.tsx` (laporan aset). |
| BETA-013 | Event / Assets (status pemakaian) | High | Event Completed dengan 39 pemakaian aset tetap `reserved` dan kondisi "Not inspected"; aset tidak kembali tersedia; tidak ada aksi massal tandai kembali/keluar; tanggal aktual tidak mengubah status. Target owner: BE (`runStageAction`, `markConflicts`) + FE `EventAssetTable`. | `components/forms/forms.tsx` (`runStageAction` `complete` tidak menyentuh `assetUsages`); `components/events/event-detail.tsx` (`saveUsages` hanya `markConflicts(applyAssetUsageCosts(...))`); `components/events/event-asset-table.tsx` (tidak ada aksi massal, `returnDate` tidak mengubah status); `lib/event-costing.ts` (`markConflicts` hanya memproses status `reserved`/`conflict`). |
| BETA-014 | Documents / Sertifikat | High | **Ditunda atas keputusan owner (bukan blocker MVP saat ini).** Tidak ada cetak/unduh dokumen bisnis: invoice pelanggan, kwitansi DP/pelunasan, tanda terima sewa, berita acara serah terima aset, faktur/PO vendor; tidak ada tombol cetak di tab Invoices & Payments maupun Purchasing. Target owner: FE (fitur baru) + BE data dokumen. | Tidak ada komponen cetak di `components/events/event-detail.tsx` tab Invoices & Payments; `app/(dashboard)/reports/page.tsx` punya tombol Export (`SectionAction` tanpa `onClick`); `app/(dashboard)/purchasing/page.tsx` tidak punya modul cetak; `lib/store/index.ts` belum punya koleksi dokumen. |
| BETA-015 | Event / Loyalty (CRM) | Medium | **Ditunda atas keputusan owner (bukan blocker MVP saat ini).** Tidak ada modul CRM pelanggan: riwayat event per client tidak dari satu tempat, tidak ada catatan kontak/lead/reminder, tidak ada field referral/sumber acara, tidak ada halaman profil pelanggan. Target owner: FE halaman Customers + BE tipe `Customer`. | `lib/dummy-data/types.ts` (`Customer` hanya id/name/phone/email/address/avatarUrl); daftar Customers membaca koleksi `customers` tanpa relasi riwayat/lead; tidak ada route detail customer. |
| BETA-016 | Finance / Rentals / Purchasing | High | Alur uang keluar tidak lengkap: 7 rental WD004 Rp 79,5 jt dan 10 direct cost Rp 28,45 jt tidak membuat transaksi kas, utang vendor, atau penerimaan barang; Purchasing Orders/Receipts 0; Finance Payables Rp 0; tidak ada pembayaran vendor dari aplikasi. Target owner: BE (form rental/direct cost/PO/bill) + FE purchasing/finance. | `components/forms/forms.tsx` (`RentalFormSheet` tidak menulis `vendorBills`/`vendorDeposits`/kas keluar; `DirectCostFormSheet` hanya `event.directCosts`; `PurchaseOrderFormSheet`, `ReceiptFormSheet`, `VendorBillFormSheet`, `PaymentAllocationSheet` ada tetapi tidak terhubung dari event/rental); `lib/dummy-data/reports.ts` (`getPayableSummary` membaca `vendorBills`/`vendorDeposits` kosong). |
| BETA-017 | Reports / Finance (periode) | High | Tidak bisa memilih rentang tanggal/periode; By Event & Cash Flow hanya total sepanjang masa; P&L & Balance Sheet hardcode Juli 2026; Finance Overview "July 2026 period"; proyeksi kas masih mencantumkan EN002 batal dan WD001 yang sudah dibayar. Target owner: FE laporan/finance + BE parameter periode. | `components/reports/reports-sections.tsx` (`getProfitLoss(db, "2026-07")`, `getBalanceSheet(db, "2026-07-31")`, `getCashFlow(db, "2026-07")`); `components/finance/finance-sections.tsx` (`getDashboardSummary(db)` default, `getReceivableSummary(db, "2026-08-31")`, `period === "2026-07"`); `lib/dummy-data/reports.ts` (`getCashProjection` tidak memfilter event berstatus Cancelled dan termin yang sudah Paid); `app/(dashboard)/reports/page.tsx` tanpa kontrol periode. |
| BETA-018 | Assets / Reports (depresiasi & recovery) | Medium | Tidak ada ekspor master/mutasi aset dan tidak ada impor selain aset; Depreciation Schedule & Cost Recovery kosong walau 81 aset punya harga perolehan; tidak ada jadwal penyusutan otomatis; tombol Export di Reports tidak punya aksi terverifikasi. Target owner: FE laporan aset + BE alur penyusutan. | `app/(dashboard)/reports/page.tsx` (`SectionAction` Export tanpa handler); `components/forms/forms.tsx` (`DepreciationDialog` manual per periode, `RecoveryTargetSheet`); `components/assets/assets-sections.tsx`; `lib/dummy-data/reports.ts` (`getAssetSummary`/`getDashboardSummary` membaca koleksi kosong). |
| BETA-019 | Event / Master (baseline & nomor dokumen) | Medium | Field "Baseline Budget" event (WD004 Rp 160 jt) tidak sinkron dengan total budget line (Rp 140 jt), tampil berbeda antar tab; tidak ada validasi saat simpan; budget line bisa melebihi baseline tanpa peringatan; tidak ada nomor invoice/penawaran/kontrak. Target owner: FE form/budget + BE skema event. | `components/forms/forms.tsx` (`EventFormSheet` punya field `budgetBaseline` bebas; tidak ada validasi terhadap total `budgetLines`); `components/events/event-detail.tsx` (`InfoStat Baseline Budget` vs `baselineTotal` dari baris); `components/events/event-budget-table.tsx`; `ContractFormSheet` hanya menyimpan versi tanpa nomor dokumen. |
| BETA-020 | Purchasing (Vendor) | Medium | Kategori vendor hanya 5 sehingga vendor spesialis (tenda, panggung, lighting, karpet, kain) terpaksa masuk rental/supplier; tidak ada pencegahan hapus vendor/aset yang dipakai; data vendor tanpa NPWP/bank/limit kredit/termin. Target owner: BE tipe & master vendor + FE purchasing. | `lib/dummy-data/types.ts` (`VendorCategory` = florist/rental/supplier/transport/crew; `Vendor` hanya contactName/phone/address/openingPayable); `components/forms/forms.tsx` (`VendorFormDialog` `labelOptions(["florist", "rental", "supplier", "transport", "crew"])`); `components/purchasing/purchasing-tables.tsx` (tidak ada aksi hapus/blokir). |

**Catatan dedupe / hubungan antartemuan:**
- **BETA-010 dan BETA-017** adalah masalah yang sama (periode hardcode). BETA-017 memperluas dan menaikkan keparahan menjadi High. Dalam pengerjaan, cukup satu item kerja "filter periode laporan" yang menutup keduanya.
- **BETA-004 dan BETA-013** bersebelahan tetapi tidak duplikat: BETA-004 soal tanggal rencana yang salah dan deteksi bentrok; BETA-013 soal siklus status aset yang tidak pernah kembali setelah event selesai serta tidak adanya aksi massal. Perbaikan sebaiknya dikerjakan bersama karena menyentuh `EventAssetTable`, `saveUsages`, dan `markConflicts` yang sama.
- **BETA-005 dan BETA-016** sama-sama menyentuh deposit vendor, tetapi cakupannya berbeda: BETA-005 settlement return rental; BETA-016 alur uang keluar/utang vendor secara umum. Usulan BETA-016 menjadi prasyarat data bagi BETA-005.
- **BETA-011 dan BETA-012** sama-sama soal HPP aset: BETA-011 kelengkapan data master/impor; BETA-012 rumus alokasi biaya. Keduanya perlu diperbaiki agar HPP aset bisa dipercaya.
- **BETA-001, BETA-016, BETA-017** adalah trio laporan/keuangan inti: jurnal otomatis, alur uang keluar, dan filter periode. Kerjakan berurutan sebagai satu paket P0.

**Jumlah per keparahan (gabungan 20 temuan):** Critical 1 (BETA-001) · High 9 (BETA-002, 003, 004, 011, 012, 013, 014, 016, 017) · Medium 9 (BETA-005, 006, 007, 008, 009, 015, 018, 019, 020) · Low 1 (BETA-010, tercakup BETA-017) · **Total 20**.

---

## 3. Prioritas Perbaikan (riwayat test 1 & 2)

> Urutan prioritas yang berlaku sesudah test 3 ada di **bagian 8.5**. Bagian ini dipertahankan sebagai riwayat perencanaan awal.

### P0 — Blocker (harus selesai sebelum fitur lain diuji ulang)

| ID | Temuan | Alasan P0 | Prasyarat / catatan |
|---|---|---|---|
| BETA-001 | Laporan keuangan Rp 0 dan neraca "balanced" palsu | Laporan utama adalah sumber keputusan pemilik; angka palsu lebih berbahaya daripada error. Semua temuan laporan lain ikut bergantung. | Butuh keputusan desain: auto-jurnal dari transaksi atau laporan langsung berbasis transaksi (lihat usulan bagian 4). |
| BETA-017 (+ BETA-010) | Tidak ada filter periode; P&L/Neraca hardcode Juli 2026, By Event/Cash Flow tanpa rentang | Tanpa kontrol periode, angka laporan yang sudah diperbaiki pun tidak bisa dilihat untuk Agustus–November; satu perbaikan menutup dua ID. | Bergantung pada BETA-001 (satu sumber angka); kerjakan dalam paket yang sama. |
| BETA-016 | Alur uang keluar tidak ada: rental & direct cost tidak menghasilkan utang/transaksi kas/deposit vendor | Setengah siklus keuangan hilang; HPP sudah diakui tanpa kas keluar/utang yang terlacak. Memblokir keakuratan Laba Rugi, Neraca, Payables, dan deposit vendor (BETA-005). | Butuh keputusan kebijakan akuntansi: kapan utang vendor diakui (saat rental/direct cost dibuat atau saat PO/bill) dan akun CoA yang dipakai (`accutangvendor` 2200, `accjaminan` 1300, `acckas` 1100). |

### P1 — High (kerjakan sebelum rilis / demo ke user)

| ID | Temuan | Alasan P1 | Catatan |
|---|---|---|---|
| BETA-002 | HPP basi setelah Complete Service | Margin dan laba kotor resmi salah; dua tab saling bertentangan. | — |
| BETA-003 | Pembatalan: DP hangus hilang, liabilitas salah, aset/rental terkunci | Skenario bisnis nyata; mengunci aset untuk event lain dan laporan salah. | — |
| BETA-004 | Tanggal rencana aset salah & tidak bisa diedit | Inti pengendalian bentrok aset; menghasilkan false conflict/missed conflict. | Kerjakan bersama BETA-013. |
| BETA-013 | Aset event Completed tidak pernah kembali; tidak ada aksi massal | Untuk event besar (39 baris), aset tidak pernah tersedia lagi dan bentrok masa depan salah. | Kerjakan bersama BETA-004. |
| BETA-012 | HPP aset per baris, bukan per qty; 7 baris Rp 0 | HPP event besar tidak realistis dan margin terlalu tinggi. | Perlu keputusan rumus alokasi (per unit atau per pemakaian). |
| BETA-011 | Impor CSV tidak mengisi lokasi/tanggal/umur/residu; `durasiPakai` tidak bisa diedit; kode melompat | 64 dari 81 aset tidak lengkap untuk penyusutan/audit dan HPP aset dari form selalu Rp 0. | Berpasangan dengan BETA-012. |
| BETA-014 | Tidak ada cetak/unduh invoice, kwitansi, PO, BAST | Dekorator tidak bisa menagih/memberi bukti formal; target "semua fitur lengkap" tidak terpenuhi. | Butuh keputusan desain template dokumen dan format PDF/cetak. Bisa bertahap: invoice + kwitansi dulu. |

### P2 — Medium/Low (iterasi berikutnya)

| ID | Temuan | Alasan P2 | Catatan |
|---|---|---|---|
| BETA-006 | Status jadwal pembayaran, customer deposit, piutang | Penting untuk penagihan, tapi tidak membuat angka HPP salah; perlu desain alur pembayaran yang rapi. | — |
| BETA-005 | Return rental & settlement deposit tidak lengkap | Fitur lengkap butuh perubahan skema tipe & form; bisa bertahap (simpan nominal + returnDate dulu, baru return sebagian). | Data deposit bergantung BETA-016. |
| BETA-007 | Edit kontrak setelah Completed | Perlu aturan bisnis: tolak edit, atau buat versi + rekalkulasi. | Butuh keputusan pemilik produk. |
| BETA-009 | Baris placeholder & tanggal default | Perbaikan UX kecil tapi mencegah data sampah. | Bisa digabung dengan BETA-004 (default tanggal event). |
| BETA-008 | Customer duplikat | Validasi ringan; berdampak pada laporan per customer. | Bisa masuk bersama BETA-015 (CRM). |
| BETA-015 | Tidak ada CRM pelanggan | Fitur baru; belum ada profil, riwayat, lead, referral. | Butuh keputusan ruang lingkup CRM. |
| BETA-018 | Tidak ada ekspor aset; penyusutan & cost recovery kosong | Fitur penyusutan ditunda menurut catatan kerja, tetapi target "fitur lengkap" menuntutnya. | Butuh keputusan apakah penyusutan masuk rilis atau ditunda eksplisit. |
| BETA-019 | Baseline Budget tidak sinkron dengan budget line; tidak ada nomor dokumen | Menimbulkan selisih tampilan Rp 20 jt di WD004; nomor dokumen dibutuhkan untuk invoice/PO. | Bisa dikerjakan bersama BETA-014. |
| BETA-020 | Kategori vendor hanya 5; tanpa NPWP/rekening; tidak ada blokir hapus | Kategori kurang spesifik dan data pembayaran vendor belum lengkap. | Bisa bertahap: tambah kategori + field, baru validasi hapus. |

**Rekomendasi urutan rilis:** (1) P0 BETA-001 + BETA-017 + BETA-016 sebagai satu paket fondasi keuangan; (2) P1 BETA-002/003/004/013 (rekalkulasi & siklus hidup) lalu BETA-011/012 (HPP aset), BETA-014 (dokumen dasar); (3) P2 sesuai kapasitas. Setiap paket selesai sebaiknya langsung menjalankan skenario uji ulang terkait di bagian 5.

---

## 4. Usulan Perbaikan Teknis per Temuan (riwayat test 1 & 2)

> Status pengerjaan terbaru per temuan ada di **bagian 8.1**; usulan di bagian ini dipertahankan sebagai konteks awal. Untuk BETA-014 dan BETA-015, keduanya **ditunda atas keputusan owner (bukan blocker MVP saat ini)**.
>
> Semua usulan bersifat saran untuk tim BE/FE. QA tidak mengubah kode. Path file dicek dari kode repo saat laporan disusun.

### BETA-001 — Hubungkan laporan ke transaksi (P0)

**Pilihan desain (perlu keputusan pemilik arsitektur):**
- **Opsi A (disarankan untuk jangka pendek):** buat fungsi jurnal otomatis di satu tempat, panggil dari setiap aksi transaksi.
  - Buat modul baru, misal `lib/journal.ts` dengan helper `postJournal({ date, period, sourceType, sourceId, eventId, lines, description })` yang menulis ke `journalEntries` dengan `status: "Posted"` dan nomor berurutan.
  - Panggil dari aksi yang sudah ada di `components/forms/forms.tsx`: `PaymentFormDialog` (DP/pelunasan), biaya consumable/direct cost/rental (ke PDP atau HPP), `runStageAction` `complete` (pindahkan PDP → HPP, akui pendapatan), `complete`/`cancel` untuk DP hangus, penyusutan bila nanti aktif.
  - Akun yang sudah tersedia di `lib/coa.ts`: `acckas` 1100, `accpdp` 1400, `accdp` 2100, `accpendapatan` 4100, `acchpp` 5100, `accpembatalan` 4200, `accprive`/`accmodal` 3100–3200. ID tetap `acchpp`, `accpenyusutan`, `accearnings` jangan diubah (dipakai laporan).
  - Migrasi: untuk data lama yang belum punya jurnal, sediakan pemetaan/backfill saat `restore()` atau tombol "Posting ulang" di Pengaturan agar data uji BETA tidak hilang.
- **Opsi B (alternatif):** ubah `getProfitLoss`/`getBalanceSheet` agar menghitung langsung dari `events` + `cashTransactions` (bukan `journalEntries`). Lebih cepat, tetapi jurnal manual dan jurnal otomatis jadi dua sumber angka yang rawan berbeda. Tidak disarankan kecuali jurnal memang dihapus dari ruang lingkup.

**Tambahan wajib:**
- Neraca: jangan tampilkan banner "balanced" bila `isBalanced` dihitung dari data kosong; tampilkan juga status jumlah jurnal/posted atau peringatan "belum ada jurnal" sampai Opsi A selesai.
- `getEventSummary` di `lib/dummy-data/reports.ts` sudah menghitung `cancellationRevenue`; teruskan ke kartu ringkasan/dashboard dan laporan.
- Tambahkan ringkasan "By Event" sebagai sumber pembanding di Finance Overview agar selisih cepat terlihat.

**Definition of Done:** setelah skenario SK-01, Laba Rugi menampilkan Revenue Rp 85.000.000 / HPP Rp 22.875.000 / Laba kotor Rp 62.125.000; Neraca menampilkan Total Assets = Liabilitas + Ekuitas dan saldo kas sesuai transaksi (Bank BCA Rp 183.500.000 + Kas Rp 10.000.000 = Rp 193.500.000).

### BETA-002 — Jangan biarkan HPP basi (P1)

- Jangan hanya menyimpan `actualHpp` saat `complete`. Pilih salah satu:
  1. **Hitung live di laporan:** `getEventSummary`/Reports → By Event memakai `eventActual(event, db.assetUsages, db.rentalOrders)` untuk event Completed, dan `actualHpp` hanya sebagai cadangan/snapshot.
  2. **Sinkronkan otomatis:** setiap `patchEvent` yang mengubah biaya (`consumables`, `directCosts`, `budgetLines`, `rentalOrders`, `assetUsages`) memanggil fungsi `refreshEventHpp(event)` bila `operationalStatus === "Completed"`.
- Tampilkan penanda kecil di tab Actuals & COGS bila `actualHpp !== totalActual` (mis. "HPP tercatat Rp 21.625.000, aktual Rp 22.875.000 — perlu disinkronkan").
- Pastikan `actualHpp` dipakai konsisten di `components/events/event-detail.tsx`, `components/dashboard/`, dan `components/reports/reports-sections.tsx`.

### BETA-003 — Pembatalan event ditutup benar (P1)

- Di `runStageAction` key `cancel` (`components/forms/forms.tsx`):
  - Set `cancellationRevenue: event.dpReceived` (sudah), lalu **lepas** semua `assetUsages` milik event (status `returned`/tetap simpan riwayat dengan flag, atau hapus dari reservasi aktif) dan ubah `rentalOrders` milik event dari `reserved`/`active` menjadi `cancelled`/`returned` (butuh penambahan status di `RentalOrder`).
  - Ubah `paymentTerms` yang sudah dibayar/DP menjadi status `forfeited` (atau status baru), jangan dibiarkan `Unpaid`; tab Invoices & Payments tidak boleh lagi menampilkan "DP Received (Liability)".
  - Catat beban WIP hangus: biaya yang sudah dikeluarkan untuk event batal (consumable + directCost + rental + aset) sebagai `forfeitedWip` terpisah di record event, dan tampilkan di laporan sebagai beban/kerugian pembatalan (bukan HPP event).
- Di `runStageAction` key `undoCancel`: pulihkan status sebelumnya dan **jangan** klaim "Reservations are released" bila belum dilepas; implementasikan pelepasan/pemulihan eksplisit agar undo benar-benar mengembalikan reservasi.
- Di laporan: tambahkan kolom/baris `cancellationRevenue` dan `forfeitedWip` di Reports → By Event dan Laba Rugi (mengikuti jurnal `accpembatalan` 4200 dan beban terkait).
- Aturan: pembatalan tidak boleh mengubah `recognizedRevenue` (tetap 0) dan HPP event (tetap 0) — ini sudah sesuai aturan dan harus dipertahankan di uji ulang.

### BETA-004 — Tanggal rencana aset dan deteksi bentrok (P1)

- `components/events/event-asset-table.tsx`:
  - Saat `createRow` di event, default `startDate`/`endDate` diambil dari tanggal event (`event.eventDate`, atau `setupDate`/`teardownDate` bila relevan), bukan `new Date()`. Perlu prop `event` atau `defaultStart`/`defaultEnd` dari `event-detail.tsx`.
  - Tambahkan kolom tanggal rencana (atau minimal bisa diedit) agar pengguna bisa mengoreksi.
  - Saat `returnDate` diisi, otomatis set `status: "returned"` (kecuali bentrok); saat `outDate` diisi tanpa returnDate, set `out`.
- `components/events/event-detail.tsx` (`saveUsages`): jalankan normalisasi status sebelum `markConflicts` — bila `returnDate` ada → `returned`, bila `outDate` ada → `out`, selain itu `reserved`; baru hitung bentrok.
- `lib/event-costing.ts` (`usagePeriod`): bila rencana kosong, pakai aktual sebagai fallback (sudah ada), tetapi setelah form mengisi rencana dari tanggal event, fallback tidak lagi menutupi kesalahan. Pertimbangkan `markConflicts` hanya menandai bentrok pada status aktif (`reserved`/`out`), bukan `returned` (saat ini `counts` sudah mengecualikan `returned`, pastikan konsisten).
- Form `AssetUsageFormSheet` (`components/forms/forms.tsx`): tambahkan mode edit (terima `usageId`) atau minimal penjelasan bahwa rencana bisa diubah di tabel event.

### BETA-005 — Return rental & deposit settlement (P2)

- `lib/dummy-data/types.ts` (`RentalOrder`): tambahkan `returnDate?: string`, `depositDeduction?: number`, `depositRefunded?: number`, `returnedLines?: Array<{ lineId: string; qty: number; condition: "good" | "damaged" }>`, dan status `"partially_returned"` bila perlu.
- `components/forms/forms.tsx` (`RentalReturnSheet`): simpan `returnDate` dan `deduction` ke record; hitung `depositRefunded = deposit - deduction`; buat entri `vendorDeposits` (`status: "held"` saat rental dibuat, `"deducted"`/`"returned"` saat return) dan transaksi kas/`vendorBills` untuk pengembalian deposit.
- Dukungan return sebagian: form per baris/qty (minimal per `RentalOrder.lines`), status order `partially_returned` sampai semua qty kembali; biaya HPP tetap sesuai periode sewa, tetapi kerugian kerusakan dari `depositDeduction` dicatat terpisah (beban perawatan/kerugian, bukan HPP event).
- Purchasing & Finance: tampilkan angka potongan dan sisa deposit di halaman rental (`components/purchasing/purchasing-sections.tsx`) dan di "Open Vendor Deposits" (`components/finance/finance-sections.tsx`).
- Laporan arus kas: deposit keluar/masuk sebagai arus investasi/operasi sesuai kebijakan yang diputuskan; minimal jangan mengklaim deposit sebagai beban.

### BETA-006 — Pembayaran, DP, dan piutang (P2)

- `PaymentFormDialog` (`components/forms/forms.tsx`):
  - Saat DP: buat `CustomerDeposit` (`status: "open"`, `amount`, `appliedAmount: 0`) selain transaksi kas; saat pelunasan: alokasikan ke deposit/ invoice.
  - Perbarui `paymentTerms[].status` berdasarkan akumulasi pembayaran (DP → DP term menjadi `Paid` bila lunas; Pelunasan → `Paid`).
  - Saat `runStageAction` `complete`: bila event Completed dan `totalPaid < contractValue`, buat `CustomerInvoice` untuk sisa (`amount = recognizedRevenue - totalPaid`) agar `getReceivableSummary` menampilkan piutang.
- `ContractFormSheet`: jangan reset status `paymentTerms` menjadi `Unpaid` setiap revisi kontrak; pertahankan status pembayaran yang sudah ada dan tambahkan label "revised".
- Event detail: `depositReceived` dan `outstandingInvoice` dihitung dari koleksi yang kini terisi; untuk event Cancelled jangan tampilkan DP sebagai liabilitas (lihat BETA-003).

### BETA-007 — Edit kontrak setelah Completed (P2)

- Di `EventFormSheet` edit (`components/forms/forms.tsx`): bila `operationalStatus === "Completed"`, blokir perubahan `contractValue` (atau arahkan ke "Revise Contract" yang membuat versi baru).
- Di `ContractFormSheet`/versi baru: bila event Completed, putuskan aturan bisnis — opsi paling bersih: tolak revisi setelah pengakuan, atau buat versi baru lalu sesuaikan `recognizedRevenue` + jurnal penyesuaian dan beri peringatan eksplisit. Minimal, tampilkan peringatan dan simpan selisih (`contractValue - recognizedRevenue`) sebagai catatan.
- Pastikan `recognizedRevenue` selalu diambil dari versi kontrak terakhir yang diakui, bukan dari field yang diedit langsung.

### BETA-008 — Customer duplikat (P2)

- Di `components/forms/create-customer-dialog.tsx` (`handleSubmit`): normalisasi nama (trim, lowercase, hapus spasi ganda) dan telepon (hanya digit), lalu cek terhadap `customers`; bila cocok, tampilkan peringatan + opsi "Gunakan customer yang sudah ada" / "Tetap simpan sebagai baru".
- Opsional: cegah penyimpanan jika nama dan telepon sama persis tanpa konfirmasi.
- Pertimbangkan validasi serupa di `customers-provider.tsx` agar semua jalur tambah customer ikut terlindungi.

### BETA-009 — Baris placeholder dan tanggal default (P2)

- `components/common/editable-table.tsx` (`addRow`): jangan langsung `commit` baris kosong. Pilihan:
  1. Tambah "draft row" lokal yang hanya di-commit setelah ada isian minimal (mis. `description`/`name` terisi dan `amount > 0`), atau
  2. Tetap commit tetapi tandai `_draft: true` dan filter dari perhitungan sampai lengkap, serta sediakan validasi sebelum pindah tab.
- `createRow` di `event-item-tables.tsx`, `event-costing-table.tsx`, `event-budget-table.tsx`: default `date` = tanggal event (`event.eventDate`), bukan hari ini. Perlu meneruskan tanggal event lewat prop dari `event-detail.tsx`.
- `description: ""` dan `name: ""` untuk baris baru, bukan teks "Barang baru"/"Biaya baru"/"New budget item"; biarkan placeholder di input.
- Jangan default `budgetLineId` ke `budgetLines[0]` tanpa pilihan sadar pengguna (atau tampilkan peringatan bila kosong).

### BETA-010 — Periode laporan (P2, diperluas oleh BETA-017 menjadi P0)

- Tambahkan state periode (mis. dari URL `?period=YYYY-MM` atau pemilih bulan) di halaman Reports/Finance; teruskan ke `getProfitLoss`, `getBalanceSheet`, `getCashFlow`, `getCashBalanceByAccount`, `getDashboardSummary`.
- Hapus hardcode `"2026-07"`/`"2026-07-31"` di `components/reports/reports-sections.tsx`, `components/finance/finance-sections.tsx`, `components/assets/assets-sections.tsx`; ganti dengan periode aktif.
- Default periode: bulan dari transaksi terbaru atau bulan berjalan (bukan Juli 2026), dan tampilkan label periode yang dipakai.
- Pastikan `getProfitLoss`/`getBalanceSheet` memfilter berdasarkan tanggal transaksi/jurnal, bukan hanya `journal.period`, agar konsisten dengan `getCashFlow`.

### BETA-011 — Lengkapi impor dan edit master aset (P1)

- `components/forms/forms.tsx` (`AssetImportDialog`):
  - Tambahkan kolom opsional di CSV (lokasi, tanggal perolehan, umur ekonomis bulan, nilai residu) atau form pemetaan/default setelah impor; minimal isi `locationId` dari lokasi default pertama atau minta pengguna memilih lokasi tujuan impor.
  - Jangan paksa `tracking: quantity > 1 ? "lot" : "unit"`; tambahkan kolom/pilihan tracking di CSV atau dialog (default `lot` untuk qty > 1 tetap boleh, tetapi bisa diubah).
  - Hitung `monthlyDepreciation` bila `usefulLifeMonths` diisi, dan validasi `durasiPakai > 0`.
- `assetFields`/`assetRecordFrom` (`components/forms/forms.tsx`): tambahkan field `durasiPakai` dan `unitPrice` (opsional, numerik) ke form Add/Edit Asset, salin dari `initialValues` di `components/assets/assets-sections.tsx` (saat ini `initialValues` tidak menyertakan keduanya), dan pertahankan nilainya di `assetRecordFrom` saat edit.
- `nextNumber` (`components/forms/forms.tsx`): saat ini memakai `existing.length + 1` lalu `while` mencari yang belum terpakai; jika kode terhapus atau format berbeda, nomor bisa melompat. Untuk aset impor, hitung dari angka tertinggi + 1 atau pakai `max + 1` agar AST007–AST011 tidak kosong.
- Data lama: aset hasil impor yang sudah ada perlu bisa dilengkapi lewat Edit Asset (setelah field durasi ditambahkan) atau tombol "Lengkapi data aset" massal; beri penanda di daftar aset untuk yang belum lengkap.

### BETA-012 — Rumus HPP pemakaian aset per unit/qty (P1)

- `lib/event-costing.ts` (`applyAssetUsageCosts`):
  - Sepakati rumus dengan pemilik produk. Dua opsi:
    1. **Per unit:** biaya = `(acquisitionCost / durasiPakai) * qty` selama total unit yang sudah dipakai < `durasiPakai`; sisa unit di atas durasi mendapat biaya 0 atau proporsional.
    2. **Per pemakaian (baris) dengan penyesuaian qty:** minimal kalikan biaya per pemakaian dengan rasio `qty / asset.quantity` bila qty mewakili sebagian unit, atau dokumentasikan bahwa 1 baris = 1 unit pemakaian dan validasi qty.
  - Saat ini `usedCount` dihitung per baris usage tanpa qty. Perbaiki agar `usedCount`/kuota memperhitungkan `qty` atau setidaknya jangan memberi 0 secara diam-diam pada baris yang masih punya qty.
  - Tampilkan peringatan/diagnostik di tab Actuals & COGS untuk usage berbiaya 0 yang masih aktif (durasi habis, `durasiPakai` 0, atau `outDate` kosong) agar pengguna tahu kenapa HPP 0.
- Dampak ke WD004: setelah rumus disepakati, hitung ulang 39 baris dan bandingkan total terhadap ekspektasi pemilik; jangan mengubah angka historis tanpa persetujuan, cukup tandai "perlu hitung ulang".

### BETA-013 — Siklus hidup status pemakaian aset (P1, bersama BETA-004)

- `components/forms/forms.tsx` (`runStageAction` `complete`): saat Complete Service, ubah semua `assetUsages` event yang masih `reserved`/`out` menjadi `returned` (atau tampilkan dialog konfirmasi "Tandai semua aset kembali?" dengan default ya).
- `components/events/event-detail.tsx` (`saveUsages`) dan `lib/event-costing.ts` (`markConflicts`): normalisasi status berdasarkan tanggal aktual seperti di BETA-004, lalu hitung ulang konflik; pastikan usage `returned` tidak dihitung sebagai kapasitas terpakai.
- `components/events/event-asset-table.tsx`: tambahkan aksi massal di header tabel (mis. "Tandai Semua Kembali" dan "Tandai Semua Keluar") yang menerapkan tanggal aktual ke semua baris; sediakan kolom kondisi yang bisa diisi massal (default `good`) dan tombol simpan.
- Saat `runStageAction` `undoComplete`: putuskan apakah status aset dikembalikan ke sebelum selesai; minimal catat aktivitas dan jangan mengubah usage tanpa aksi eksplisit.

### BETA-014 — Dokumen bisnis cetak/unduh (P1)

**Status sesudah test 3:** Ditunda atas keputusan owner (bukan blocker MVP saat ini).

- Modul baru, mis. `lib/documents.ts` + komponen `components/documents/doc-sheet.tsx` (atau route cetak khusus), dengan template HTML/CSS yang bisa dicetak lewat `window.print()` dan/atau diunduh PDF.
- Dokumen minimal tahap 1: Invoice pelanggan (dari `contractVersions` + `paymentTerms` + DP/pelunasan), Kwitansi pembayaran (dari `cashTransactions`/`PaymentFormDialog`), dan Rekap event.
- Tahap 2: PO vendor, tanda terima sewa rental, Berita Acara Serah Terima aset (dari `assetUsages` + kondisi).
- Tombol cetak ditempatkan di `components/events/event-detail.tsx` tab Invoices & Payments (per invoice/kwitansi), `components/purchasing/purchasing-sections.tsx` halaman rental/PO, dan `app/(dashboard)/finance/page.tsx`.
- Butuh data pendukung dari BETA-006/BETA-016/BETA-019 agar dokumen punya nomor dan nilai yang benar; nomor dokumen sebaiknya dibuat dari helper berurutan (mis. `INV/WD004/001`, `KWT/...`).
- QA tidak dapat memverifikasi tombol Export yang ada sampai handler-nya diimplementasikan; tandai sebagai bagian dari temuan ini.

### BETA-015 — Modul CRM pelanggan (P2)

**Status sesudah test 3:** Ditunda atas keputusan owner (bukan blocker MVP saat ini).

- Perluas `Customer` di `lib/dummy-data/types.ts` (opsional tidak breaking): `source` (referral/instagram/website), `tags`, `notes`, `nextFollowUpDate`.
- Tambahkan halaman/profil pelanggan (`app/(dashboard)/customers/[id]` atau drawer) dengan riwayat event (`events.filter(e => e.customerId === id)`), total kontrak, pembayaran, dan catatan tindak lanjut.
- Tambahkan form catatan/lead dan pengingat sederhana (tampilkan daftar `nextFollowUpDate` yang jatuh tempo di dashboard).
- Gabungkan validasi duplikat BETA-008 saat menambah customer.

### BETA-016 — Alur uang keluar ke vendor (P0)

- Tentukan titik pencatatan: saat `RentalFormSheet` dibuat (status `reserved`), buat `VendorBill` (utang) atau minimal komitmen; saat barang diterima/`Receipt` atau saat return, sesuaikan; saat dibayar, buat `CashTransaction` keluar (`type: "payment"`, `vendorId`, `eventId`) dan perbarui `VendorBill.paidAmount/status`.
- Untuk `DirectCostFormSheet`: tambahkan opsi apakah biaya langsung sudah dibayar tunai/kas (buat transaksi kas keluar) atau masih utang (buat `VendorBill`), atau sediakan tombol "Catat Pembayaran Vendor" di halaman vendor/event.
- Deposit rental: saat `RentalFormSheet` dengan deposit > 0, buat `VendorDeposit` (`status: "held"`) dan transaksi kas keluar untuk deposit (atau tandai sebagai jaminan); saat return, selesaikan sesuai BETA-005.
- Hubungkan form yang sudah ada (`PurchaseOrderFormSheet`, `ReceiptFormSheet`, `VendorBillFormSheet`, `PaymentAllocationSheet` di `components/forms/forms.tsx`) agar bisa dipanggil dari event/rental, bukan hanya halaman Purchasing/Finance.
- `lib/dummy-data/reports.ts` (`getPayableSummary`, `getCashFlow`, `getDashboardSummary`): setelah koleksi terisi, verifikasi Payables/Deposits dan saldo kas ikut berubah.
- Butuh keputusan kebijakan: apakah utang vendor dicatat langsung saat rental/direct cost (akrual) atau saat PO/bill dibuat (kas basis).

### BETA-017 — Filter periode dan rentang tanggal laporan (P0)

- Gabungkan dengan BETA-010: satu kontrol periode global (bulan/kuartal/tahun/rentang tanggal) di header halaman Reports dan Finance, disimpan di URL (`nuqs`) agar bisa dibagikan/di-reload.
- Teruskan parameter `period`/`from`/`to` ke `getProfitLoss`, `getBalanceSheet`, `getCashFlow`, `getCashBalanceByAccount`, `getDashboardSummary`, `getEventSummary` (atau buat varian `getEventSummaryForPeriod(db, from, to)`).
- `lib/dummy-data/reports.ts` (`getCashProjection`): filter `event.operationalStatus !== "Cancelled"` dan hanya termin yang belum dibayar (`totalPaid`/status term), agar EN002 batal dan WD001 yang sudah dibayar tidak muncul lagi di proyeksi 10 Sep 2026.
- `ReportEventsSection` dan `ReportCashFlowSection`: tambahkan filter periode (minimal rentang tanggal) atau label jelas "All time" bila memang total sepanjang masa.
- Hapus banner "Depreciation Reconciliation: July depreciation of Rp1,000,000..." yang hardcode di `components/reports/reports-sections.tsx`; ganti dengan data nyata atau hilangkan.
- Label tanggal di `components/finance/finance-sections.tsx` ("Balance as of Jul 31, 2026", "July 2026 period") harus mengikuti periode aktif.

### BETA-018 — Ekspor data, jadwal penyusutan, dan cost recovery (P2)

- Ekspor: buat helper `lib/export.ts` (`downloadCsv(filename, rows)`) dan pasang handler pada tombol Export di `app/(dashboard)/reports/page.tsx` (saat ini `SectionAction` tanpa `onClick`), ditambah tombol ekspor di Assets (master & mutasi), Vendors, Customers.
- Penyusutan: `DepreciationDialog` (`components/forms/forms.tsx`) sudah ada untuk posting manual per periode; putuskan apakah perlu penjadwalan otomatis (mis. tombol "Jalankan penyusutan bulan ini" yang membuat `DepreciationEntry` untuk semua aset dengan `usefulLifeMonths > 0`) dan tampilkan di Reports → Assets & Recovery. Ingat catatan kerja: penyusutan bulanan ditunda dan belum diputuskan ulang, jadi ini butuh keputusan pemilik produk.
- Cost recovery: `RecoveryTargetSheet` sudah ada; buat target bisa dibuat per aset/event dan bandingkan dengan biaya pemakaian aktual; minimal tampilkan data yang ada.
- Perbaiki aset impor yang `usefulLifeMonths: 0` (lihat BETA-011) agar jadwal penyusutan tidak kosong.

### BETA-019 — Sinkronisasi baseline dan nomor dokumen (P2)

- `EventFormSheet` (`components/forms/forms.tsx`): field `budgetBaseline` bisa tetap ada sebagai target, tetapi tampilkan selisih terhadap total `budgetLines` di tab Budget dan Actuals & COGS; atau hitung otomatis `budgetBaseline = sum(baselineAmount)` dan buat read-only setelah ada budget line.
- Tambahkan validasi saat simpan budget line: bila total baseline melebihi `budgetBaseline`, tampilkan peringatan (bukan blokir, kecuali pemilik produk meminta).
- Tambahkan field nomor kontrak/penawaran/invoice pada `EventRecord`/`ContractVersion` (mis. `contractNumber`, `quotationNumber`) dan tampilkan di tab Contract & Terms; pakai juga di dokumen BETA-014.
- Konsistenkan tampilan "Baseline Budget": di `components/events/event-detail.tsx` satu tempat memakai `event.budgetBaseline` (InfoStat), tempat lain memakai `baselineTotal` dari baris; pilih satu sumber kebenaran.

### BETA-020 — Master vendor dan perlindungan hapus (P2)

- Perluas `VendorCategory` di `lib/dummy-data/types.ts` (mis. tambah `tenda`, `panggung`, `lighting`, `karpet_kain`, `catering`) dan sesuaikan `VendorFormDialog` di `components/forms/forms.tsx` agar memakai daftar yang sama; pertahankan kategori lama agar data lama tetap valid.
- Tambahkan field vendor opsional: `taxId` (NPWP), `bankAccount`, `paymentTermDays`, `creditLimit`; tampilkan di halaman detail vendor (`components/purchasing/purchasing-sections.tsx`).
- Perlindungan hapus: sebelum menghapus vendor/aset, cek referensi di `rentalOrders`, `vendorBills`, `purchaseOrders`, `assetUsages`, `events`; tampilkan dialog "Tidak bisa dihapus karena masih dipakai" dan daftar referensinya. Saat ini belum ada aksi hapus vendor/aset sama sekali di UI; bila ditambahkan, ikuti pola `deleteBlockedBy` di `EditableTable`.
- Data lama: vendor dengan kategori `rental`/`supplier` bisa diklasifikasikan ulang lewat Edit Vendor setelah kategori baru tersedia.

---

## 5. Skenario Uji Ulang (U-01 s/d U-19)

> **Status terbaru:** skenario U-01 s/d U-19 sudah dijalankan BETA pada test 3 (30 Des 2026). Hasil ringkas ada di tabel 5.1; langkah lama di bawah dipertahankan sebagai acuan. Skenario baru untuk temuan BETA-021..BETA-039 ada di **bagian 8.4 (U-20..U-38)**.

### 5.1 Status retest U-01 s/d U-19 sesudah test 3

Sumber: `docs/TEST_LOG_3.md` §3.1.

| Skenario | Hasil test 3 | Catatan |
|---|---|---|
| U-01 Laporan keuangan terhubung | Sebagian | P&L, Neraca seimbang, Cash Flow, Journal bernilai & debit=kredit; pengakuan masuk Desember (BETA-022), seed akun kas kosong (BETA-032). |
| U-02 HPP setelah biaya tambahan | **Lulus** | EN004 8,6 jt → 9,85 jt setelah direct cost 1,25 jt pasca-Complete; Actuals, By Event, `actualHpp` sama. |
| U-03 Pembatalan event dengan DP | Sebagian | DP hangus Rp 8 jt di 4200, WIP hangus Rp 12,28 jt di 6500, DP liability ditutup, usage/rental dilepas, Undo/Cancel konsisten. Sisa: deposit RO202612009 tetap Held (BETA-034), tanggal cancel Des (BETA-022), totalPaid dobel (BETA-023). |
| U-04 Tanggal rencana aset & bentrok | **Lulus** | Default 20–22 Nov; returnDate → Returned; outDate → Out; conflict q3+q2=5 > 4; q3+q1=4 → reserved; EN003 batal tidak menimbulkan conflict. |
| U-05 Return rental & deposit | Sebagian | returnDate & potongan tersimpan; sisa deposit dihitung ulang & refund kas; vendorDeposits sinkron; return sebagian per baris/qty belum ada; retur ulang refund dobel (BETA-024). |
| U-06 Pembayaran, DP, piutang | Sebagian | customerDeposits/invoices/termin terbentuk; totalPaid dobel (BETA-023); dueDate invoice mendahului tanggal invoice (BETA-028). |
| U-07 Edit kontrak setelah Completed | Sebagian | Contract Value terkunci; Revise Contract beri peringatan & catat selisih; recognized tetap 250 jt. Laporan belum menandai selisih 280 vs 250 (BETA-035). |
| U-08 Customer duplikat | **Lulus** | Duplikat nama/telepon (variasi spasi/tanda hubung) ditolak dengan alert. |
| U-09 Baris placeholder & tanggal default | Sebagian | Placeholder tidak tersimpan; default tanggal = tanggal event. Budget line masih otomatis memilih baris pertama (sisa BETA-009). |
| U-10 Regresi lintas modul | Sebagian | Angka kunci WD001/WD002/EN004, aset, kas, HPP aset, jurnal sesuai rumus; sisa temuan baru BETA-021..039. |
| U-11 Impor & edit master aset | Sebagian | Form/edit durasi & unitPrice/lokasi/tanggal/umur bekerja; impor masih tanpa lokasi/tanggal/umur/residu; tracking lot; kode berurutan AST001–AST085. |
| U-12 HPP pemakaian aset per unit | **Lulus** | 14 baris WD001 sesuai rumus; tidak ada baris aktif Rp 0; total Rp 6.661.666,67. |
| U-13 Siklus hidup aset setelah Complete | Sebagian | Semua usage jadi returned; aset kembali tersedia & conflict hilang; tombol massal bekerja; kondisi "Not inspected" & tanggal massal hari ini (BETA-036). |
| U-14 Dokumen cetak/unduh | **Gagal (ditunda owner)** | Tidak ada fitur/tombol cetak invoice, kwitansi, PO, BAST. BETA-014 ditunda atas keputusan owner (bukan blocker MVP saat ini). |
| U-15 Uang keluar & utang vendor | Sebagian | Bill/deposit/kas/jurnal/pembayaran vendor berjalan; sisa hapus rental orphan (BETA-025) & pembayaran akun bersaldo kurang (BETA-038). |
| U-16 Filter periode & proyeksi kas | Sebagian | P&L/BS/CF/Overview ikut periode; proyeksi kas bersih dari Cancelled & termin Paid; Export inert, list Finance tidak ikut filter (BETA-039), kartu By Event beda dari tabel (BETA-027), tanggal pengakuan (BETA-022). |
| U-17 CRM pelanggan & master vendor | Sebagian | Kategori vendor baru bekerja & tampil; CRM pelanggan belum ada (BETA-015 ditunda owner), field NPWP/rekening/termin belum ada, belum ada hapus. |
| U-18 Baseline, dokumen bernomor, penyusutan | Sebagian | Baseline ikut total baris (target tertimpa, BETA-037); nomor kontrak ada; depreciation berjalan (bisa dobel, BETA-026); recovery target berjalan; ekspor aset belum ada. |
| U-19 Regresi data besar WD004 | Sebagian | Dataset setara dibuat (85 aset impor + 87 record, WD001 14 usage + 7 rental + 9 direct cost + consumable); Revenue Rp 250 jt, HPP live Rp 117.961.667, Neraca seimbang. Selisih angka terhadap test 2 berasal dari tarif/durasi aset baru, tambahan biaya uji & temuan baru. |

Semua langkah skenario lama di bawah dipertahankan sebagai acuan; jangan reset localStorage sebelum mencatat bukti; gunakan data uji, bukan data keuangan nyata. Jalankan berurutan setelah tim menyatakan siap; jangan reset localStorage sebelum mencatat bukti; gunakan data uji, bukan data keuangan nyata.

### U-01 — Laporan keuangan terhubung (BETA-001, BETA-010)
1. Reset Data; buat event WD001, kontrak Rp 85.000.000, DP Rp 25.500.000 (14 Jul 2026), pelunasan Rp 59.500.000 (20 Agu 2026), biaya seperti SK-01, Complete Service.
2. Buka Reports → Profit & Loss periode Juli 2026: Revenue = Rp 25.500.000 (DP belum diakui) atau sesuai kebijakan; setelah Complete, periode Agustus: Revenue Rp 85.000.000, HPP Rp 22.875.000.
3. Buka Balance Sheet as of 31 Agu 2026: Total Assets = Liabilitas + Ekuitas; Kas = Rp 193.500.000; tidak ada banner "balanced 0 = 0 + 0".
4. Finance Overview menampilkan Recognized Revenue dan HPP sama dengan Reports → By Event.
5. Ganti periode ke Agustus/Oktober: angka ikut berubah; transaksi Agustus–Oktober muncul di periode yang benar.

### U-02 — HPP setelah biaya tambahan (BETA-002)
1. WD001 Completed; catat HPP di tab Actuals & COGS dan Reports → By Event (harus sama).
2. Tambah consumable Rp 1.250.000 dan direct cost setelah Complete.
3. Tanpa Undo Complete: tab Actuals, Reports → By Event, field `actualHpp`, dan Dashboard harus menampilkan angka yang sama (HPP Rp 22.875.000 / Rp 2.500.000 untuk EN003). Bila sistem memilih HPP beku, harus ada peringatan dan tombol sinkronisasi yang hasilnya terverifikasi.

### U-03 — Pembatalan event dengan DP (BETA-003)
1. EN002: kontrak Rp 40.000.000, DP Rp 8.000.000, biaya WIP Rp 13.200.000, rental + 2 usage aset; Cancel Event.
2. Verifikasi: `cancellationRevenue` Rp 8.000.000 muncul di Reports → By Event dan Laba Rugi (akun 4200); liabilitas DP Rp 8.000.000 hilang dari Invoices & Payments; Payment Schedule tidak lagi "Unpaid" untuk DP; usage aset EN002 tidak lagi mengunci kapasitas (status returned/dilepas); rental RO202612002 tidak dihitung "Active Rentals"; beban WIP hangus Rp 13.200.000 tercatat terpisah.
3. Klik Undo Cancel: status kembali seperti sebelum batal; reservasi kembali sesuai; `cancellationRevenue` terhapus. Cancel lagi: hasil konsisten.

### U-04 — Tanggal rencana aset & bentrok (BETA-004)
1. Di WD001 (event 21–23 Agu 2026), Add Asset: pastikan tanggal rencana default 21–23 Agu, bukan hari ini.
2. Isi Keluar 21 Agu dan Kembali 23 Agu: status otomatis Returned tanpa pilih manual.
3. Tambah usage kedua AST001 qty 2 (rencana 21–23 Agu): total 1 + 2 + usage EN002 relevan dibanding kapasitas 4 → status Conflict hanya pada yang benar-benar melebihi; usage pertama ikut dihitung.
4. Edit tanggal rencana usage pertama ke 21–23 Agu; status bentrok dihitung ulang. Setelah EN002 dibatalkan, usage EN002 tidak lagi menimbulkan conflict.

### U-05 — Return rental & deposit (BETA-005)
1. RO202612001: Record Return dengan Return Date 23 Agu, kondisi damaged/good, potongan Rp 350.000, catatan.
2. Verifikasi `returnDate` dan `depositDeduction` tersimpan; sisa deposit Rp 1.650.000 tercatat dikembalikan; `vendorDeposits` berisi deposit yang dipegang/dikembalikan; Finance "Open Vendor Deposits" dan halaman vendor menampilkan angka.
3. Uji return sebagian: kembalikan sebagian qty dari satu line; status order partially returned; sisa line masih bisa dikembalikan kemudian.
4. Nilai potongan tercatat sebagai kerugian/perawatan terpisah dan tidak mengubah HPP event.

### U-06 — Pembayaran, DP, piutang (BETA-006)
1. WD001 DP + pelunasan: Payment Schedule DP dan Pelunasan berstatus Paid; `customerDeposits` berisi DP Rp 25.500.000 dengan status sesuai; setelah Complete, deposit diakui dan tidak lagi menjadi liabilitas terbuka.
2. EN003 Complete tanpa pembayaran: muncul `customerInvoices` Rp 25.000.000 (atau sesuai kontrak yang diakui) dan "Accounts Receivable" Rp 25.000.000, bukan Rp 0.
3. EN002 batal: DP hangus tidak tampil sebagai liability.
4. Revisi kontrak tidak mereset status pembayaran yang sudah Paid.

### U-07 — Edit kontrak setelah Completed (BETA-007)
1. EN003 Completed dengan Recognized Revenue Rp 20.000.000; Edit Event ubah kontrak jadi Rp 25.000.000.
2. Verifikasi: edit ditolak, atau dibuat versi kontrak baru dan Recognized Revenue ikut menyesuaikan/muncul peringatan eksplisit; tidak boleh ada baris laporan yang menampilkan Contract 25.000.000 dan Recognized 20.000.000 tanpa penjelasan.

### U-08 — Customer duplikat (BETA-008)
1. Tambah "Ratna & Dimas", telepon 0812-3344-5566; tambah lagi dengan nama/telepon sama (termasuk variasi spasi/simbol telepon).
2. Verifikasi: muncul peringatan duplikat + opsi gunakan yang ada atau tetap buat baru; bila tetap dibuat, kedua record tidak menggabungkan total kontrak secara salah.

### U-09 — Baris placeholder & tanggal default (BETA-009)
1. Di tab Budget klik Add Item lalu pindah tab tanpa mengisi: baris tidak tersimpan permanen atau tidak memengaruhi total.
2. Add Consumable dan Add Direct Cost tanpa diisi: tidak ada "Barang baru"/"Biaya baru" permanen di localStorage.
3. Isi baris baru: tanggal default mengikuti tanggal event (21 Agu untuk WD001), bukan hari ini; budget line tidak otomatis memilih line pertama tanpa persetujuan.

### U-10 — Regresi lintas modul (wajib setelah P0/P1)
- Jalankan ulang SK-01 (happy path), SK-02 (batal DP), SK-03 (bentrok aset & return sebagian) dan bandingkan dengan angka acuan di `docs/TEST_LOG.md`.
- Cek Total kas 193.500.000, Total perolehan aset 39.900.000, HPP WD001 22.875.000 (sebelum tambahan: 21.625.000), EN003 2.500.000 setelah tambahan.
- Cek tipe: `node node_modules/typescript/bin/tsc --noEmit -p .` (tanpa build/lint sesuai catatan kerja).

### U-11 — Impor & edit master aset (BETA-011)
1. Impor CSV 64 aset dengan kolom lama (nama, kategori, qty, unit price, durasi pakai, nilai beli): verifikasi lokasi/tanggal/umur/residu terisi sesuai default atau form pemetaan; tracking bisa dipilih; kode aset berurutan tanpa nomor kosong.
2. Buka Edit Asset salah satu aset hasil impor: field Durasi Pakai dan Unit Price tampil, bisa diubah, dan tersimpan.
3. Ubah durasi lalu simpan: `monthlyDepreciation`/HPP aset terkait terhitung ulang atau ditandai perlu hitung ulang.
4. Tambah aset baru lewat form dengan durasi 10: pastikan `durasiPakai` tersimpan dan biaya pemakaiannya bukan Rp 0.

### U-12 — HPP pemakaian aset per unit (BETA-012)
1. Buat usage untuk aset dengan qty besar (mis. AST043 Kursi Tiffany Silver qty 60) dan aset yang barisnya melebihi durasi (AST020, AST021, AST022, AST014, AST015, AST017, AST006).
2. Verifikasi biaya yang muncul proporsional terhadap qty sesuai rumus yang disepakati, bukan `acquisitionCost / durasiPakai` per baris.
3. Verifikasi baris yang melebihi durasi/`durasiPakai` 0 memberi pesan peringatan yang terlihat, bukan Rp 0 diam-diam.
4. Bandingkan total HPP aset WD004 (acuan lama Rp 7.500.694) terhadap hasil rumus baru; catat selisih dan persetujuan pemilik sebelum mengubah data historis.

### U-13 — Siklus hidup aset setelah Complete Service (BETA-013)
1. WD004 (39 usage) dengan tanggal keluar/kembali terisi; klik Complete Service: verifikasi semua usage berubah `returned` atau muncul dialog konfirmasi yang hasilnya dapat diverifikasi; kondisi tidak lagi "Not inspected".
2. Cek Assets → Reservation & Usage: aset kembali tersedia; `markConflicts` tidak lagi menghitung qty WD004 untuk booking tanggal 18–23 Nov 2026.
3. Uji aksi massal "Tandai Semua Kembali" dan "Tandai Semua Keluar": semua baris berubah status dan tanggal sesuai aksi, bisa di-undo bila disediakan.
4. Undo Complete Service: pastikan perilaku status usage sesuai keputusan (tidak berubah diam-diam).

### U-14 — Dokumen cetak/unduh (BETA-014)
1. Di WD004 yang Paid, buka tab Invoices & Payments: pastikan ada tombol cetak/unduh Invoice dan Kwitansi; hasil cetak memuat nama customer, nomor dokumen, kontrak, termin, DP Rp 75.000.000, pelunasan Rp 175.000.000, total Rp 250.000.000, dan tanggal.
2. Cetak PO/rental dari Purchasing: memuat vendor, nomor rental, item, total, deposit, periode.
3. Cetak BAST aset dari event: memuat daftar aset, qty, tanggal keluar/kembali, kondisi.
4. Unduh PDF (atau cetak via dialog print browser): file terbuka dan angkanya sama dengan data di aplikasi; tidak ada tombol yang tidak bereaksi.

### U-15 — Uang keluar & utang vendor (BETA-016, BETA-005)
1. Buat 7 rental WD004 dengan total Rp 79.500.000, deposit Rp 6.800.000, dan 10 direct cost Rp 28.450.000.
2. Verifikasi: muncul `vendorBills`/komitmen dan `vendorDeposits` (held) sesuai kebijakan yang dipilih; Finance Payables & Deposits menampilkan angka; Purchasing Overview tidak 0; kas keluar tercatat saat pembayaran vendor dilakukan.
3. Catat pembayaran sebagian dan penuh ke vendor: `paidAmount`/status bill berubah, saldo kas berkurang sesuai, jurnal terkait terposting (bila BETA-001 selesai).
4. Return rental: deposit yang ditahan diselesaikan (dikembalikan/dipotong) sesuai BETA-005.

### U-16 — Filter periode & proyeksi kas (BETA-017, BETA-010, BETA-018)
1. Di Reports pilih periode November 2026: P&L menampilkan WD004 Revenue Rp 250.000.000 dan HPP Rp 115.450.694 (dengan angka HPP yang sudah diperbaiki BETA-012); Balance Sheet as of 30 Nov 2026 seimbang; Finance Overview menampilkan label/pendapatan periode yang sama.
2. Ganti ke Agustus 2026: P&L memuat WD001 Revenue Rp 85.000.000 dan HPP Rp 22.875.000; transaksi Oktober (EN003) tidak ikut.
3. Cek Cash Flow untuk rentang tanggal: opening/closing sesuai transaksi periode.
4. Cek Cash Funding Projection: EN002 (Cancelled) dan termin WD001 yang sudah Paid tidak muncul lagi; proyeksi hanya memuat termin belum dibayar (EN003 Rp 25.000.000 atau sesuai kontrak) dan tagihan vendor terbuka.
5. Klik semua tombol Export di Reports: file CSV/PDF benar-benar terunduh dan isinya sesuai tabel di layar; tidak ada banner "July depreciation Rp1,000,000" yang hardcode.

### U-17 — CRM pelanggan & master vendor (BETA-015, BETA-020)
1. Buka profil pelanggan Ayu & Reza: riwayat WD004, total kontrak Rp 250.000.000, pembayaran, catatan, dan sumber acara tampil; tambah catatan/tindak lanjut dan verifikasi tersimpan.
2. Tambah vendor dengan kategori baru (tenda/panggung/lighting/karpet/kain/catering): tersimpan dan tampil di daftar; vendor lama tetap valid.
3. Isi NPWP/rekening/termin vendor: tersimpan dan tampil di detail vendor.
4. Coba hapus vendor yang masih punya rental dan aset yang masih punya usage: harus ditolak dengan pesan yang menyebut referensinya; vendor/aset tanpa referensi bisa dihapus.

### U-18 — Baseline budget, dokumen bernomor, dan penyusutan (BETA-019, BETA-018)
1. Buat/Edit event dengan Baseline Budget Rp 160.000.000 lalu tambah budget line total Rp 140.000.000: selisih Rp 20.000.000 ditampilkan konsisten (atau baseline otomatis mengikuti total baris); peringatan muncul bila total baseline melebihi baseline.
2. Pastikan nomor kontrak/penawaran/invoice tersedia di form/tab Contract & Terms dan dipakai di dokumen BETA-014.
3. Untuk aset dengan `usefulLifeMonths > 0` (55 aset dari form): jalankan penyusutan bulanan (jika fitur diaktifkan) dan verifikasi `depreciationEntries`, Accumulated Depreciation, Book Value di Reports → Assets & Recovery berubah sesuai; bila masih ditunda, pastikan tidak ada klaim "fitur lengkap" untuk bagian ini.
4. Buat target cost recovery untuk satu aset dan verifikasi target/nilai tercapai tampil; ekspor master/mutasi aset menghasilkan file yang berisi 81 aset.

### U-19 — Regresi data besar WD004 (wajib setelah P0/P1)
1. Menggunakan data uji WD004 (81 aset, 39 usage, 7 rental, 10 direct cost), jalankan ulang verifikasi: By Event Revenue Rp 250.000.000, HPP total = 8 budget line (Rp 107.950.000) + HPP aset sesuai rumus baru; tab Actuals & COGS = Reports = Dashboard = field `actualHpp`.
2. Cek Total Cash Position Rp 193.500.000 (sebelum ada pembayaran vendor), lalu setelah pembayaran vendor tercatat, saldo berkurang sesuai nominal yang dibayar.
3. Cek Balance Sheet = Liabilitas + Ekuitas (termasuk utang vendor dan deposit pelanggan) dan tidak ada "balanced 0 = 0 + 0".
4. Cek tidak ada perubahan data pada koleksi yang belum diperbaiki tanpa persetujuan; catat semua selisih angka terhadap `docs/TEST_LOG_2.md`.

---

## 6. Catatan untuk PM

- **Estimasi kasar:** P0 (BETA-001 + BETA-017 + BETA-016) adalah paket terbesar karena menyentuh skema jurnal, alur uang keluar, dan semua halaman laporan; P1 (BETA-002/003/004/013 lalu BETA-011/012 lalu BETA-014) sebagian besar rekalkulasi, aturan transisi, dan fitur dokumen; P2 bisa dipecah per form.
- **Perlu keputusan pemilik produk sebelum implementasi:**
  1. BETA-001: auto-jurnal vs laporan langsung dari transaksi (QA menyarankan auto-jurnal agar satu sumber angka).
  2. BETA-002: HPP live vs sinkronisasi otomatis vs HPP beku dengan peringatan.
  3. BETA-007: tolak edit kontrak setelah Completed atau izinkan via versi baru.
  4. BETA-005: kebijakan akuntansi deposit vendor (aset jaminan) dan kerugian kerusakan.
  5. BETA-012: rumus HPP aset per unit vs per pemakaian (baris) dan perlakuan qty besar; perlu angka acuan pemilik untuk WD004.
  6. BETA-014: daftar dokumen prioritas (invoice/kwitansi dulu atau PO/BAST juga) dan format (PDF unduhan vs cetak browser).
  7. BETA-016: saat pengakuan utang vendor (akrual saat rental/direct cost vs saat bill) dan cara mencatat direct cost tunai vs utang.
  8. BETA-018: apakah penyusutan bulanan & cost recovery masuk rilis ini atau tetap ditunda seperti catatan kerja.
  9. BETA-015/BETA-020: ruang lingkup CRM (profil, lead, referral, reminder) dan kategori/field vendor yang wajib.
- File `docs/DOKUMENTASI_FITUR.md` dan `docs/ALUR_EVENT_DARI_CUSTOMER_SAMPAI_CLOSING.md` masih memuat alur lama (inventory/mutasi stok); jangan jadikan acuan saat memperbaiki laporan tanpa menyesuaikannya dulu.
- **Cakupan uji kedua yang belum diverifikasi BETA:** isi unduhan tombol Export, Record Return 7 rental WD004, Consumable WD004, Settings selain Reset Data, Purchasing Orders/Receipts, Bank Statement import, Rekonsiliasi, Period Close, Maintenance aset, Manajemen User. Sertakan dalam putaran verifikasi berikutnya.

---

## 7. Temuan Test Kedua

Sumber: `docs/TEST_LOG_2.md` (sesi 29 Des 2026, localStorage `renc:db:v1` yang sama dengan test pertama, tanpa Reset Data).

### 7.1 Capaian data

| Komponen | Hasil uji kedua |
|---|---|
| Master aset | **81 aset** dalam 14 kategori (30 bunga artificial, 11 lighting, 8 struktur, 5 karpet, 4 kursi, 4 meja, 3 tenda, 3 panggung, 3 pedestal, 3 kain, 2 arch, 2 backdrop, 2 standing flower, 1 dekorasi); total perolehan **Rp 279.710.000**. 5 dari test pertama + 12 via form + 64 via Import CSV. |
| Event besar | **WD004 "Ayu & Reza"**, Wedding 21 Nov 2026, The Trans Luxury Hotel Grand Ballroom; kontrak **Rp 250.000.000**, 8 budget line (baseline Rp 140 jt), **39 baris pemakaian aset** dari 81 aset, **7 rental** dari 7 vendor (total **Rp 79.500.000**, deposit **Rp 6.800.000**), **10 direct cost** (**Rp 28.450.000**), 0 consumable. |
| Pembayaran WD004 | DP **Rp 75.000.000** (20 Sep 2026, ref TRF-BCA-0920-WD004) + Pelunasan **Rp 175.000.000** (12 Nov 2026, ref TRF-BCA-1112-WD004); status Paid. |
| Complete Service WD004 | Recognized Revenue **Rp 250.000.000**, `actualHpp` **Rp 115.450.694** (8 budget line Rp 107.950.000 + biaya aset Rp 7.500.694), laba kotor **Rp 134.549.306**, margin **53,8%**. |
| Keadaan localStorage | 5 customer, 10 vendor, 4 event (WD001 Completed, EN002 Cancelled, EN003 Completed, WD004 Completed), 81 aset, 46 asset usage, 9 rental, 5 transaksi kas. Koleksi kosong: `journalEntries`, `customerDeposits`, `customerInvoices`, `vendorDeposits`, `vendorBills`, `purchaseOrders`, `receipts`, `accountingPeriods`, `maintenanceJobs`, `depreciationEntries`, `recoveryTargets`. |

**Angka laporan akhir (diverifikasi ulang di layar):**
- **Reports → By Event:** Contract Value Rp 400.000.000 (4 event), Recognized Revenue Rp 355.000.000, Recognized COGS Rp 140.025.694, Gross Profit Rp 214.974.306, Margin 60,6%. Rincian: WD001 85.000.000 / 22.875.000 (73,1%); EN002 0 / 0 (—); EN003 Recognized 20.000.000 (Contract 25.000.000) / HPP 1.700.000 (91,5%); WD004 250.000.000 / 115.450.694 (53,8%).
- **Reports → Profit & Loss:** Revenue Rp 0 · HPP Rp 0 · Gross Profit Rp 0 · Net Profit Rp 0. **Balance Sheet:** Aset/Liabilitas/Ekuitas Rp 0 dengan "balanced Rp 0 = Rp 0 + Rp 0". **Cash Flow:** Operating/Net Increase Rp 33.500.000, Opening Rp 160.000.000, Ending Rp 193.500.000 (Bank BCA Rp 183.500.000 + Kas Rp 10.000.000); proyeksi kas masih memuat EN002 batal Rp 32.000.000 dan WD001 yang sudah dibayar Rp 59.500.000.
- **Reports → Aging:** Open Receivables 0, Open Customer Deposits 0, Payables 0, Vendor Deposits 0 padahal DP masuk Rp 108.500.000 dan 7 rental deposit Rp 6.800.000. **Assets & Recovery:** Acquisition Cost Rp 279.710.000, Accumulated Depreciation 0, Book Value Rp 279.710.000, target/depreciation/recovery kosong.
- **Finance → Overview:** Total Cash Rp 193.500.000, Recognized Revenue/HPP/Gross Profit Rp 0 dengan label "July 2026 period"; Payables & Deposits 0; Journals "No results.".

### 7.2 Tabel temuan baru (BETA-011 s/d BETA-020)

| ID | Modul | Keparahan | Dampak ke target owner | Prioritas (bagian 3) |
|---|---|---|---|---|
| BETA-011 | Assets (Import CSV) | High | 64 aset impor tanpa lokasi/tanggal/umur/residu; `durasiPakai` tak bisa diedit; tracking dipaksa lot; kode melompat | P1 |
| BETA-012 | Assets / Event | High | HPP aset per baris bukan per qty; 7 dari 39 baris WD004 berbiaya Rp 0; total aset Rp 7.500.694 dari aset Rp 279.710.000 | P1 |
| BETA-013 | Event / Assets | High | 39 usage WD004 tetap `reserved`/"Not inspected" setelah Complete; aset tidak kembali tersedia; tidak ada aksi massal | P1 |
| BETA-014 | Documents / Sertifikat | High | Tidak ada cetak/unduh invoice, kwitansi, PO, BAST; tidak ada tombol cetak di Event/Purchasing/Finance | P1 |
| BETA-015 | Event / Loyalty | Medium | Tidak ada modul CRM: riwayat event per client, lead, referral, reminder, profil pelanggan | P2 |
| BETA-016 | Finance / Rentals | High | Rental Rp 79,5 jt & direct cost Rp 28,45 jt tidak membuat kas keluar/utang vendor/deposit; Purchasing & Payables 0; tidak ada bayar vendor | P0 |
| BETA-017 | Reports / Finance | High | Tidak ada filter periode/rentang tanggal; hardcode Juli 2026 di P&L/Neraca/Overview; proyeksi kas memuat event batal & termin lunas | P0 (mencakup BETA-010) |
| BETA-018 | Assets | Medium | Tidak ada ekspor master/mutasi aset; Depreciation Schedule & Cost Recovery kosong; tombol Export tak terverifikasi | P2 |
| BETA-019 | Event / Master | Medium | Baseline Budget event (160 jt) tidak sinkron dengan total budget line (140 jt); budget line bisa melebihi baseline tanpa peringatan; tanpa nomor invoice/penawaran/kontrak | P2 |
| BETA-020 | Purchasing (Vendor) | Medium | Kategori vendor hanya 5; tanpa NPWP/rekening/termin; tidak ada blokir hapus vendor/aset yang dipakai | P2 |

**Jumlah temuan baru:** Critical 0 · High 6 · Medium 4 · Total 10. **Status test pertama:** semua 10 temuan (BETA-001 s/d BETA-010) masih terbuka dan terkonfirmasi ulang. **Total gabungan: 20 temuan (Critical 1 · High 9 · Medium 9 · Low 1).**

Detail lengkap langkah reproduksi, bukti, dan screenshot ada di `docs/TEST_LOG_2.md` bagian 5; screenshot: `docs/screenshots/BETA2_by_event_wd004.png`, `docs/screenshots/BETA2_profit_loss_nol.png`.

### 7.3 Matriks kelengkapan fitur (ringkas)

Ringkasan dari matriks lengkap di `docs/TEST_LOG_2.md` bagian 6. Status: **Bekerja** = fungsi utama berjalan dan benar; **Sebagian** = ada tapi belum lengkap/bermasalah; **Tidak Ada** = belum tersedia.

| Fitur | Status | Bukti / temuan terkait |
|---|---|---|
| Reset Data & seed master (CoA, kategori, satuan, lokasi) | Bekerja | `renc:db:v1` terhapus dan seed pulih |
| Master Customer | Sebagian | 5 customer; duplikat diterima (BETA-008); tanpa profil/riwayat (BETA-015) |
| Master Aset via form | Sebagian | Aset tersimpan; tidak ada field Durasi Pakai (BETA-011) |
| Master Aset via Import CSV | Sebagian | 64 aset terimpor; tanpa lokasi/tanggal/umur/residu, tracking lot (BETA-011) |
| Kategori/props 81 aset | Bekerja | 14 kategori; total perolehan Rp 279.710.000 |
| Master Vendor | Sebagian | 10 vendor; kategori hanya 5 (BETA-020) |
| Event: Create/Edit, kontrak & termin, Confirm Contract | Bekerja | WD004 lengkap sampai Completed |
| Event: Budget line banyak | Bekerja | 8 budget line WD004 |
| Event: Consumable, Direct Cost, Rental | Sebagian | 10 direct cost & 7 rental tercatat di event; tidak mengalir ke Purchasing/Finance (BETA-016) |
| Pemakaian aset di event (reservasi & qty besar) | Sebagian | 39 baris WD004; tanggal rencana default hari ini, status tak kembali, tanpa aksi massal (BETA-004, BETA-013) |
| Deteksi bentrok jadwal aset | Sebagian | Matematis benar; sumber tanggal rencana salah (BETA-004) |
| Biaya pemakaian aset (HPP aset) | Sebagian | Rp 7.500.694 dari 39 baris; 7 baris Rp 0; per baris bukan per unit (BETA-012) |
| Pembayaran pelanggan (DP, Pelunasan) | Sebagian | Kas & status Paid benar; termin tetap Unpaid, tanpa `customerDeposits`/`customerInvoices` (BETA-006) |
| Complete Service & pengakuan pendapatan | Bekerja | WD004 Recognized Revenue Rp 250 jt, `actualHpp` Rp 115.450.694 |
| Pengakuan HPP otomatis setelah biaya berubah | Sebagian | `actualHpp` hanya dihitung saat Complete (BETA-002) |
| Reports → By Event | Bekerja | 4 event; angka konsisten dengan tab Actuals & COGS WD004 |
| Reports → Profit & Loss | Tidak Ada (nilai) | Semua Rp 0 (BETA-001) |
| Reports → Balance Sheet | Tidak Ada (nilai) | Semua Rp 0, "balanced 0 = 0 + 0" (BETA-001) |
| Reports → Cash Flow | Sebagian | Saldo kas benar; proyeksi memuat event batal & termin lunas; tanpa filter tanggal (BETA-017) |
| Reports → Aging | Tidak Ada (nilai) | Receivables/Deposits/Payables 0 (BETA-006, BETA-016) |
| Reports → Assets & Recovery | Tidak Ada (nilai) | Accumulated Depreciation 0; schedule & cost recovery kosong (BETA-018) |
| Finance → Overview | Sebagian | Total Cash benar; Revenue/HPP 0; label Juli 2026 (BETA-001, BETA-017) |
| Finance → Transactions | Sebagian | 5 penerimaan Posted; tanpa transaksi pengeluaran (BETA-016) |
| Finance → Journals | Tidak Ada | 0 jurnal (BETA-001) |
| Finance → Payables & Deposits | Tidak Ada (nilai) | Vendor Payables/Deposits 0 (BETA-016, BETA-005) |
| Finance → Receivables & DP | Tidak Ada (nilai) | `customerDeposits`/invoices 0 (BETA-006) |
| Purchasing → Orders/Receipts/PO | Tidak Ada (alur) | 0 PO, 0 receipt; tanpa PO dari event/rental (BETA-016) |
| Purchasing → Rentals | Sebagian | 9 rental tercatat; return belum menyimpan potongan/deposit (BETA-005); 7 rental WD004 belum return |
| Cetak/unduh dokumen (invoice, kwitansi, PO, BAST) | Tidak Ada | Tidak ada tombol cetak (BETA-014) |
| CRM pelanggan | Tidak Ada | Hanya daftar Customer statis (BETA-015) |
| Filter periode/rentang tanggal laporan | Tidak Ada | Hardcode Juli 2026 (BETA-017, BETA-010) |
| Ekspor data master/laporan | Sebagian | Tombol Export ada tanpa output terverifikasi; tanpa ekspor aset/vendor/customer (BETA-018) |
| Impor selain aset | Tidak Ada | Hanya aset & bank statement |
| Manajemen pengguna & hak akses | Tidak Ada (tidak diuji) | `users: []`, tanpa menu User |
| Settings selain Reset Data | Tidak diuji | Perlu uji terpisah |

### 7.4 Status target owner

**Target owner "semua fitur lengkap dan Reports serta Finance punya nilai nyata dari event yang sudah dijalankan": BELUM TERCAPAI.**

Alasan utama:
1. Reports & Finance belum punya nilai nyata untuk Laba Rugi, Neraca, Aging, Payables/Deposits, dan Journals (BETA-001, BETA-016, BETA-017, BETA-018). Nilai nyata hanya di Reports → By Event dan sebagian Cash Flow/Overview (kas).
2. Rantai biaya tidak mengalir ke pembelian & pembayaran vendor: 7 rental Rp 79.500.000 dan 10 direct cost Rp 28.450.000 tidak menghasilkan PO, utang vendor, penerimaan barang, kas keluar, atau deposit vendor (BETA-016).
3. HPP aset belum benar: 39 baris hanya Rp 7.500.694, 7 baris Rp 0, perhitungan per baris bukan per unit/qty (BETA-012); status aset tidak pernah kembali (BETA-013).
4. Dokumen bisnis dan CRM belum ada (BETA-014, BETA-015).

Yang sudah tercapai: master 81 aset lengkap 14 kategori; event WD004 dengan 8 budget line, 39 usage, 7 rental, 10 direct cost, kontrak + DP + pelunasan + Complete Service; Reports → By Event menampilkan angka nyata & konsisten untuk WD004; kas & penerimaan pelanggan benar (saldo Rp 193.500.000).

### 7.5 Catatan keputusan tambahan dari test kedua

- **BETA-012:** pemilik produk perlu menetapkan rumus HPP aset per unit/qty dan angka acuan HPP aset WD004 sebelum data historis dihitung ulang.
- **BETA-016:** perlu kebijakan kapan utang vendor diakui dan bagaimana direct cost tunai vs utang dicatat.
- **BETA-014:** perlu prioritas dokumen (invoice & kwitansi dulu) dan format keluaran (PDF unduhan atau cetak browser).
- **BETA-018:** perlu keputusan apakah penyusutan bulanan & cost recovery masuk rilis ini atau tetap ditunda.
- **BETA-015/BETA-020:** perlu ruang lingkup CRM dan daftar kategori/field vendor yang wajib.

---

## 8. Hasil Test 3 (30 Des 2026) dan Tindak Lanjut

Sumber utama: `docs/TEST_LOG_3.md` (543 baris), `docs/HANDOFF_P0.md`, `docs/HANDOFF_FE.md`. Test 3 dijalankan BETA dari data kosong (Reset Data) dengan dataset baru setara WD004; kode aplikasi tidak diubah dan **perbaikan BE+FE belum di-commit**. Bagian ini adalah status terbaru; bagian 1–7 dipertahankan sebagai riwayat test 1 & 2.

### 8.1 Status temuan lama BETA-001..BETA-020 sesudah test 3

Ringkasan: **5 sudah benar** (BETA-001, 002, 004, 008, 012), **12 sebagian** (BETA-003, 005, 006, 007, 009, 010+017, 011, 013, 016, 018, 019, 020; mencakup 13 ID), **2 ditunda owner** (BETA-014, 015), **0 masih penuh**. Pembagian pemilik: BE = data/logika/jurnal/laporan; FE = UI/form/validasi/tampilan.

| ID | Status sesudah test 3 | Pemilik perbaikan | Bukti test 3 | Sisa yang belum (rujukan temuan baru) |
|---|---|---|---|---|
| BETA-001 | **Sudah benar** | BE (`lib/journal.ts`, `lib/dummy-data/reports.ts`) + FE (pemasangan laporan) | Auto-jurnal jalan: 81 jurnal, debit=kredit Rp 1.468.145.833,32; Laba Rugi Des 2026 Revenue Rp 368 jt, HPP Rp 167.261.667, Gross Rp 200.738.333, Net Rp 188.458.333; Neraca 31 Des 2026 seimbang Rp 360.945.833 = Rp 164.650.000 + Rp 196.295.833 (`TEST_LOG_3` §3, §4.1). | Tanggal pengakuan salah periode → **BETA-022**; seed akun kas kosong → **BETA-032**. |
| BETA-002 | **Sudah benar** | BE (`liveEventHpp`, `prepareDb`, `syncEventHpp`) + FE (penanda selisih & tombol Sinkronkan HPP) | EN004 HPP live Rp 8.600.000 → tambah direct cost Rp 1.250.000 pasca-Complete → HPP menjadi Rp 9.850.000 di tab Actuals, Reports → By Event (Oktober 2026: HPP Rp 9.850.000, margin 60,6%), dan field `actualHpp` = Rp 9.850.000; tidak ada HPP basi (`TEST_LOG_3` §3). | Tidak ada. |
| BETA-003 | **Sebagian** | BE (`runStageAction` cancel/undoCancel, `postEventCancellation`, normalisasi status) + FE (tampilan laporan) | DP hangus EN003 Rp 8.000.000 masuk jurnal 2100 D / 4200 C dan Laba Rugi Des (Pendapatan Rp 368 jt = 360 jt + 8 jt); WIP hangus Rp 12.280.000 dijurnal 6500/1400 dan tampil sebagai Overhead Operasional; DP liability 0; usage EN003 `returned` + `statusBeforeRelease`; rental RO202612009 `returned`; Undo Cancel mengembalikan `Confirmed` dan Cancel lagi konsisten (`TEST_LOG_3` §3). | Deposit rental RO202612009 Rp 500.000 tetap Held → **BETA-034**; tanggal cancel jatuh 29 Des → **BETA-022**; `totalPaid` EN003 Rp 16 jt → **BETA-023**. |
| BETA-004 | **Sudah benar** | BE (default tanggal, normalisasi status, `markConflicts`) + FE (kolom rencana editable) | Add Asset di WD001: Rencana mulai/selesai default 20–22 Nov 2026 (tanggal setup–teardown event), bukan hari ini. Isi Tanggal Kembali 23 Nov → status otomatis `Returned`; isi Tanggal Keluar 18 Nov (belum kembali) → `out`. Bentrok: WD005 AST001 q3 + EN006 q2 = 5 > kapasitas 4 → keduanya `conflict`; EN006 diubah q1 → total 4 → keduanya kembali `reserved`; usage EN003 batal tidak lagi menimbulkan bentrok (`TEST_LOG_3` §3). | Tidak ada. |
| BETA-005 | **Sebagian** | BE (`RentalOrder` returnDate/depositDeduction/depositStatus, `RentalReturnSheet`, `deriveVendorDeposits`, jurnal) + FE (form/halaman rental) | `returnDate`, `depositDeduction`, `depositStatus` tersimpan; RO202612001 retur 23 Nov potongan Rp 350.000 → refund kas Rp 2.650.000 + jurnal 1100/1300; deposit vendor tersinkron `held → deducted/returned`; daftar Vendor Deposits & Transaksi Kas Keluar menampilkan angka (`TEST_LOG_3` §3). | Return sebagian per baris/qty belum ada; retur kedua pada order yang sudah returned menimbulkan refund dobel → **BETA-024** (Critical). |
| BETA-006 | **Sebagian** | BE (`withPaymentState`, `deriveCustomerInvoices`, `deriveCustomerDeposits`) + FE (`PaymentFormDialog`) | CustomerDeposits terbentuk (WD001 75 jt applied, WD002 25,5 jt applied, EN003 8 jt forfeited, EN004 5 jt applied, EN006 1 jt open); invoices terbentuk (INV-WD001 Paid, INV-WD002 Paid, INV-EN004 Partial outstanding Rp 20 jt); `paymentTerms[].status` & `paymentStatus` dihitung ulang (`TEST_LOG_3` §3). | `totalPaid` dobel → **BETA-023** (WD001 Rp 425 jt vs kas Rp 250 jt); tanggal invoice jatuh setelah due date → **BETA-028**. |
| BETA-007 | **Sebagian** | BE (`EventFormSheet` edit, `ContractFormSheet`, versi & aktivitas) + FE (peringatan UI) | Edit Event saat Completed: deskripsi memperingatkan "Contract Value terkunci", nilai tetap Rp 250 jt walau diketik 280 jt; Revise Contract menampilkan PERINGATAN, versi v2 CTR-WD001-02 Rp 280 jt tersimpan, `recognizedRevenue` tetap Rp 250 jt, selisih Rp 30 jt tercatat di aktivitas "Kontrak direvisi setelah Completed" (`TEST_LOG_3` §3). | Laporan By Event menampilkan Contract Rp 280 jt vs Recognized Rp 250 jt tanpa penanda selisih → **BETA-035**; Payment Schedule langsung Paid dari `totalPaid` dobel → **BETA-023**. |
| BETA-008 | **Sudah benar** | FE (`create-customer-dialog.tsx`, provider) | Tambah "  ratna & dimas " / telepon "0812 3344 5566" → alert "Customer duplikat: nama dan telepon sudah terdaftar sebagai Ratna & Dimas", tidak tersimpan; total customer tetap 4 (`TEST_LOG_3` §3). | Tidak ada. |
| BETA-009 | **Sebagian** | FE (`editable-table.tsx`, `createRow`, default tanggal) + BE (prop tanggal event) | Add Item di Budget lalu pindah tab tidak menyimpan baris; Add Consumable tanpa isian lalu pindah tab tidak menyimpan baris; Add Direct Cost baru tidak tersimpan sampai ada perubahan; tanggal default baris baru = tanggal event (20/21 Nov 2026) (`TEST_LOG_3` §3). | Dropdown Budget line pada baris Direct Cost/Consumable baru masih otomatis memilih budget line pertama ("Bahan Consumables — ...") tanpa persetujuan pengguna. |
| BETA-010 / BETA-017 | **Sebagian** (satu kelompok; mencakup 2 ID) | BE (`lib/period.ts`, filter periode `reports.ts`, proyeksi kas) + FE (`PeriodSelect`, hapus hardcode) | Pemilih Periode ada di Reports, Finance, Assets, Dashboard; URL `?period=2026-08`; P&L/Neraca/Cash Flow/Overview/Assets ikut berubah; hardcode "July 2026" dan banner "July depreciation Rp1.000.000" hilang; proyeksi kas tidak lagi memuat event Cancelled & termin Paid (EN003 batal & WD001/WD002 Paid tidak muncul) (`TEST_LOG_3` §3). | Daftar Finance → Transactions & Journals tidak ikut terfilter periode → **BETA-039**; kartu ringkasan By Event bertentangan dengan tabel → **BETA-027**; tanggal pengakuan salah periode → **BETA-022**; tombol Export tidak berfungsi → **BETA-018**. |
| BETA-011 | **Sebagian** | FE (field Durasi Pakai & Harga per Unit Pakai di form Add/Edit) + BE (`AssetImportDialog`, `nextNumber`) | Form Add/Edit Asset punya field Durasi Pakai (jumlah pemakaian) dan Harga per Unit Pakai; Edit Asset AST002 menyimpan lokasi, tanggal perolehan 10 Jan 2025, Useful Life 24, `monthlyDepreciation` Rp 1.833.333,33; kode hasil impor berurutan AST001–AST085 tanpa lompat (`TEST_LOG_3` §3). | Import CSV masih 6 kolom tetap → 85 aset tanpa lokasi/tanggal/umur/residu; tracking Qty > 1 dipaksa `lot`; tidak ada pemetaan kolom/default lokasi saat impor. |
| BETA-012 | **Sudah benar** | BE (`applyAssetUsageCosts` rumus per unit×qty) + FE (tampilan total HPP aset) | Rumus per unit×qty terverifikasi 14 baris WD001: AST001 (1,5 jt/10 ×2) = Rp 300.000; AST002 (22 jt/36 ×2) = Rp 1.222.222,22; AST009 (75 rb/20 ×100) = Rp 375.000; AST017 (400 rb/25 ×20) = Rp 320.000; total HPP aset WD001 **Rp 6.661.666,67**; kapasitas & plafon biaya perolehan dihormati; tidak ada baris aktif yang Rp 0 (WD007 reserved belum dipakai wajar Rp 0) (`TEST_LOG_3` §3, §4.8). | Tidak ada. |
| BETA-013 | **Sebagian** | BE (normalisasi status, release/restore saat Complete/Cancel/Undo) + FE (tombol massal) | Complete Service: semua usage event menjadi `returned` + `statusBeforeRelease`; Undo/Cancel melepas & memulihkan status; tombol "Tandai semua kembali" tersedia dan mengubah seluruh baris; aset kembali tersedia (Available) (`TEST_LOG_3` §3). | Kondisi tetap "Not inspected" (tidak otomatis Good); tombol massal mengisi tanggal kembali = hari ini (29 Des 2026), bukan tanggal aktual pilihan pengguna → **BETA-036**. |
| BETA-014 | **Ditunda atas keputusan owner (bukan blocker MVP saat ini)** | FE (fitur cetak/unduh) + BE (data dokumen) | Tidak ada tombol cetak/unduh Invoice, Kwitansi, PO, BAST di Event → Invoices & Payments, Purchasing, Finance, maupun Reports; tab Invoices & Payments hanya Record Payment + tabel Customer Deposits/Event Payments (`TEST_LOG_3` §3, U-14 gagal). | Ditunda; tidak dijadwalkan sampai owner membuka kembali prioritasnya. |
| BETA-015 | **Ditunda atas keputusan owner (bukan blocker MVP saat ini)** | FE (halaman/profil pelanggan) + BE (tipe `Customer`) | Halaman Event → Customers hanya daftar statis (Name, Phone, Address, Total Contract Value, Add Customer); tidak ada profil, riwayat event, lead, catatan, referral, atau pengingat tindak lanjut (`TEST_LOG_3` §3, U-17). | Ditunda; tidak dijadwalkan sampai owner membuka kembali prioritasnya. |
| BETA-016 | **Sebagian** (sebagian besar sudah benar) | BE (`RentalFormSheet`, `DirectCostFormSheet`, `VendorPaymentDialog`, `postEventCostAccrual`, jurnal) + FE (tombol di Finance/Purchasing) | Rental membuat `vendorBills` (VB-RO…), `vendorDeposits`, kas keluar (jurnal 1300/1100), jurnal PDP/utang (1400/2200); direct cost & consumable membuat bill TAG-… + jurnal PDP/utang; Vendor Payment mengubah `paidAmount`/status + kas keluar + jurnal 2200/1100; PO & Receipt accrued berjalan (RC202611001 → 6100/2300); Purchasing Overview: Active Rentals 10, Open Vendor Deposits 2 Held Rp 800.000; Finance Payables Rp 162.800.000 (31 open bills) + Accrued Rp 850.000; Aging Payables detail lengkap (`TEST_LOG_3` §3, §4.7). | Hapus rental meninggalkan kas/deposit/jurnal yatim → **BETA-025**; kolom Vendor "-" pada TAG-* bila vendor tidak dipilih (field opsional; perilaku wajar); pembayaran vendor dari akun tanpa saldo diizinkan → **BETA-038**. |
| BETA-018 | **Sebagian** | BE (`DepreciationDialog` posting jurnal, `deriveRecoveryTargets`) + FE (dialog UI; Export belum) | DepreciationDialog berjalan: Nov 2026 1× → 2 entri (AST002 Rp 1.833.333,33; AST086 Rp 270.833,33), jurnal 5200 D / 1510 C Rp 2.104.166,66; Reports Assets & Recovery menampilkan Accumulated Depreciation Rp 2.104.167 & Depreciation Schedule Nov; Cost Recovery target berjalan (AST002 3%, akumulasi Rp 1.200.000, sisa Rp 42.800.000) (`TEST_LOG_3` §3). | Run 2× periode sama menimbulkan beban/akumulasi dobel → **BETA-026**; semua tombol Export (By Event, Aging, P&L, Balance Sheet, Cash Flow, Asset Report) tidak bereaksi (0 blob/0 unduhan); ekspor CSV master/mutasi aset belum ada; target per event belum ada. |
| BETA-019 | **Sebagian** | BE (`prepareDb` budgetBaseline & `actualHpp`, `ContractVersion.number`) + FE (field nomor kontrak) | `budgetBaseline` event = total `baselineAmount` baris (WD001 Rp 140 jt konsisten di InfoStat/tab Budget; WD002 57 jt; EN003 24 jt; EN004 14 jt); nomor kontrak/penawaran tersimpan & tampil di riwayat versi (CTR-WD001-01, CTR-WD001-02, CTR-WD002-01, dst) (`TEST_LOG_3` §3). | Target Baseline Budget yang diketik di Create Event ditimpa total baris tanpa pemberitahuan (WD001 160 jt → 140 jt) dan tidak ada peringatan bila baris melebihi baseline awal → **BETA-037**; laporan tidak menjelaskan selisih kontrak vs recognized setelah revisi → **BETA-035**. |
| BETA-020 | **Sebagian** | BE (`VendorCategory` 12 kategori) + FE (`VendorFormDialog`, daftar vendor) | Kategori vendor diperluas & dipakai (12 pilihan: Florist, Tenda, Stage/Panggung, Lighting, Karpet, Kain, Catering, Dekorasi/Props, Transport, Crew, Supplier, Rental); VND001–VND010 tersimpan dengan kategori baru dan tampil di daftar (`TEST_LOG_3` §3, §4.7). | Field NPWP (`taxId`), rekening bank, termin pembayaran, limit kredit belum ada di form/detail vendor; belum ada aksi hapus vendor/aset sehingga proteksi hapus belum dapat diuji. |

### 8.2 Temuan baru test 3: BETA-021..BETA-039

**Jumlah temuan baru: Critical 1 · High 5 · Medium 9 · Low 4 = 19 temuan** (`TEST_LOG_3` §5). Prioritas mengikuti aturan: P0 untuk Critical/High yang merusak angka uang; P1 untuk Medium; P2 untuk Low, dengan penyesuaian urutan di bagian 8.5 (BETA-021 High masuk P1, BETA-033 Medium masuk P2, BETA-039 Low masuk P1). Semua usulan di bawah adalah saran QA untuk BE/FE; detail yang tidak tercatat di `TEST_LOG_3`/HANDOFF ditandai "perlu dicek".

#### 8.2.1 Ringkasan temuan baru

| ID | Modul | Keparahan | Ringkasan | Prioritas | Pemilik disarankan |
|---|---|---|---|---|---|
| BETA-021 | Store / Settings | High | Reset Data ditimpa kembali data lama bila ada tab lain aplikasi yang masih terbuka | P1 | BE (`lib/store/index.ts`) |
| BETA-022 | Event / Reports | High | Tanggal pengakuan & pembatalan memakai tanggal sistem (UTC), bukan tanggal event/selesai pilihan pengguna; semua P&L masuk Desember | P0 | BE (aksi Complete/Cancel + jurnal) & FE (field tanggal di dialog) |
| BETA-023 | Event Payments / Finance | High | `totalPaid` dihitung dobel saat catat pembayaran (Rp 425 jt vs kas Rp 250 jt); status/termin bisa Paid tanpa kas cukup | P0 | BE (`PaymentFormDialog`, `withPaymentState`) + FE (tampilan) |
| BETA-024 | Purchasing / Finance | **Critical** | Record Return ulang pada rental yang sudah returned melakukan refund deposit lagi → kas lebih Rp 2,65 jt, Uang Jaminan Vendor negatif | P0 | BE (`RentalReturnSheet`, refund/jurnal) + FE (tombol Record Return) |
| BETA-025 | Event Items / Purchasing | High | Hapus rental tidak menghapus/membalik transaksi kas deposit, vendorDeposit, dan jurnal → deposit yatim & dobel Rp 750 rb | P0 | BE (`deleteRental` + reversal) + FE (dialog konfirmasi) |
| BETA-026 | Assets / Reports | High | Run Depreciation dua kali untuk periode yang sama menimbulkan beban & akumulasi penyusutan dobel | P0 | BE (`DepreciationDialog` idempoten) + FE (dialog) |
| BETA-027 | Reports By Event | Medium | Kartu ringkasan By Event per periode bertentangan dengan tabel di bawahnya | P1 | BE (`getEventSummary`/laporan) + FE (kartu) |
| BETA-028 | Finance / Reports Aging | Medium | Tanggal invoice = recognizedDate (29 Des) setelah dueDate termin (mis. due 18 Agu); aging per periode tidak akurat | P1 | BE (`deriveCustomerInvoices`, aging) + FE (label) |
| BETA-029 | Event Actuals & COGS | Medium | Nominal direct cost negatif (`-500000`) diam-diam tersimpan positif `500000`; tidak ada validasi | P1 | FE (`EditableCurrencyCell`, form) + BE (validasi nominal) |
| BETA-030 | Assets | Medium | Kode aset duplikat diterima (2 record AST001) | P1 | FE (`AssetFormSheet` validasi) + BE (validasi unik) |
| BETA-031 | Event Consumables | Medium | Baris consumable duplikat diterima tanpa peringatan → HPP dobel Rp 2.850.000 | P1 | FE (`ConsumableFormSheet`/inline) + BE (opsional cek simpan) |
| BETA-032 | Store / Settings | Medium | Seed Reset Data tanpa akun kas/bank (`cashAccounts: []`) → tidak bisa catat pembayaran sampai Add Account manual | P1 | BE (`seed` memakai `defaultCashAccounts`) |
| BETA-033 | Global tanggal | Medium | `today()` memakai UTC meski timezone Asia/Jakarta → aksi 30 Des 02:20 WIB tercatat 29 Des 2026 | P2 | BE (helper tanggal tunggal) + FE (default tanggal UI) |
| BETA-034 | Event Cancelled / Rentals | Medium | Pembatalan event tidak menyelesaikan deposit rental RO202612009 (Rp 500.000 tetap Held) | P1 | BE (`prepareDb`/normalisasi cancel) + FE (tampilan) |
| BETA-035 | Event Contract / Reports | Medium | Revisi kontrak setelah Completed tidak diberi penanda selisih di laporan (Contract Rp 280 jt vs Recognized Rp 250 jt) | P1 | FE (Reports By Event) + BE (data selisih) |
| BETA-036 | Event Assets | Low | "Tandai semua kembali" mengisi tanggal kembali = hari ini dan kondisi tetap "Not inspected" | P2 | FE (dialog aksi massal) + BE (opsional default kondisi) |
| BETA-037 | Event Budget | Low | Baseline Budget target ditimpa total baris tanpa pemberitahuan; tidak ada peringatan over-baseline | P2 | BE (`prepareDb`/simpan target) + FE (form & tampilan) |
| BETA-038 | Finance Payables | Low | Pembayaran vendor dari rekening tanpa saldo diizinkan → Kas Kecil -Rp 10.000.000 tanpa peringatan | P2 | BE (validasi saldo) + FE (peringatan & pilih rekening) |
| BETA-039 | Finance periode | Low | Filter Periode global tidak memfilter daftar Transactions & Journals (hanya kartu ringkasan) | P1 | FE (daftar Finance) + BE (parameter period) |

#### 8.2.2 Deskripsi, akar masalah, langkah perbaikan, kriteria, dan retest per temuan

##### BETA-021 — Reset Data ditimpa kembali oleh data lama saat ada tab lain aplikasi yang masih terbuka
- **Modul:** Settings → Reset Data; `lib/store/index.ts`. **Prioritas:** P1. **Pemilik:** BE.
- **Ringkasan & bukti:** Setelah Reset Data dikonfirmasi di `/settings`, `renc:db:v1` langsung terisi kembali **120.603 byte** (events 4, assets 81, customers 5, vendors 10, journalEntries 75, vendorBills 27, vendorDeposits 7, customerInvoices 3, customerDeposits 3) dalam < 100 ms. Event `storage` berasal dari halaman `/events` dan `/finance?period=2026-11&tabs=journals` yang menulis ulang seluruh DB dari cache tab masing-masing. Reset berhasil setelah tab lain ditutup (`TEST_LOG_3` §5 BETA-021).
- **Akar masalah:** `resetStore()` hanya `removeItem` + `cache = null` di tab sendiri; tab lain tidak membuang cache sebelum menulis; `updateCollection` menulis seluruh snapshot `cache` (last-write-wins).
- **Langkah perbaikan:** (1) Dengarkan event `storage` untuk key `renc:db:v1`: buang cache lokal lalu hydrate ulang dari localStorage (atau seed bila key hilang). (2) Saat reset, tulis penanda/tombstone (mis. timestamp reset atau revisi) dan sebelum menulis cek apakah cache tab masih versi terbaru; jangan menulis snapshot basi. (3) `updateCollection` membaca ulang state terbaru dari localStorage lalu menerapkan perubahan, bukan menimpa snapshot penuh. (4) Semua tab menyegarkan UI ke kondisi awal/seed setelah reset.
- **Kriteria penerimaan:** Reset Data dilakukan saat 2 tab terbuka (`/events` dan `/finance?tabs=journals`) → `renc:db:v1` kosong/seed dan kedua tab menampilkan kondisi awal; tab lama tidak menulis ulang data; perubahan di tab A terlihat di tab B; tidak ada data yang kembali tanpa aksi pengguna.
- **Retest:** U-20.

##### BETA-022 — Tanggal pengakuan pendapatan/pembatalan memakai tanggal sistem, bukan tanggal event/selesai pilihan pengguna
- **Modul:** Event → Complete Service / Cancel Event; Reports P&L; Journals. **Prioritas:** P0. **Pemilik:** BE (logika tanggal & jurnal) + FE (field tanggal di dialog).
- **Ringkasan & bukti:** `runStageAction` mengisi `recognizedDate: today()` dan `cancelledDate: today()` (tanggal sistem UTC = 29 Des 2026); Complete Service/Cancel hanya punya field Notes tanpa pilihan tanggal. Jurnal Service bertanggal 29 Des 2026 (J2026120001, 0003, 0005, 0009, 0010). P&L Agustus 2026: Revenue 0, HPP 0, Net 0; September semua 0; Oktober Revenue 0/HPP 0/Depreciation Rp 4.208.333/Net -Rp 4.208.333; November Revenue 0/HPP 0/Net -Rp 2.954.167; Desember Revenue **Rp 368.000.000**, HPP **Rp 167.261.667**, Gross Rp 200.738.333, Net Rp 188.458.333. By Event September EN003 "DP Hangus —" dan Oktober EN004 Recognized Rp 25 jt padahal kartu periode 0 (`TEST_LOG_3` §5 BETA-022, §4.1, §4.4).
- **Akar masalah:** Pengakuan/pembatalan memakai `today()` (UTC, lihat BETA-033), bukan tanggal selesai/batal yang dapat diisi pengguna.
- **Langkah perbaikan:** BE — Complete/Cancel menerima parameter tanggal; default tanggal event/selesai (mis. `eventDate`/teardown) bukan hari ini; jurnal Service/Cancel memakai tanggal itu; validasi format tanggal & periode; bila perlu tolak tanggal sebelum tanggal event. FE — tambah field tanggal pengakuan/pembatalan (default tanggal event/selesai, bisa diedit) di dialog Complete Service dan Cancel Event; tampilkan tanggal tersebut di tab ringkasan/laporan.
- **Kriteria penerimaan:** Setelah perbaikan, WD002 (Agu) → P&L Agustus Revenue Rp 85 jt / HPP Rp 39,45 jt; EN004 (Okt) → Revenue Rp 25 jt / HPP Rp 9,85 jt; EN003 (Sep) → DP hangus Rp 8 jt + WIP hangus Rp 12,28 jt di September; WD001 (Nov) → Revenue Rp 250 jt / HPP Rp 117.961.667; P&L Desember tidak lagi memuat transaksi Agustus–November; By Event per periode cocok dengan P&L.
- **Retest:** U-21.

##### BETA-023 — `totalPaid` dihitung ganda saat mencatat pembayaran pelanggan
- **Modul:** Event → Invoices & Payments → Record Payment; `components/forms/forms.tsx` (`PaymentFormDialog`), `lib/derive.ts` (`withPaymentState`). **Prioritas:** P0. **Pemilik:** BE + FE (tampilan).
- **Ringkasan & bukti:** Setelah DP Rp 75 jt, `withPaymentState` sudah mengisi `totalPaid` = Rp 75 jt dari kas; `PaymentFormDialog` menambahkan `amount` lagi ke `row.totalPaid + amount` → Rp 150 jt setelah DP; setelah Pelunasan Rp 175 jt → `totalPaid` **Rp 425.000.000** sedangkan kas pelanggan (non-refund) hanya Rp 250.000.000. WD002 `totalPaid` Rp 144.500.000 vs kas Rp 85.000.000; EN003 Rp 16.000.000 vs kas Rp 8.000.000; EN004 Rp 10.000.000 vs kas Rp 5.000.000. `withPaymentState` memakai `Math.max(event.totalPaid, fromCash)` sehingga angka dobel tertahan permanen (`TEST_LOG_3` §5 BETA-023).
- **Akar masalah:** Nilai turunan `totalPaid` ditulis ulang secara manual dengan menambah `amount` di atas nilai hasil derive, lalu `Math.max` mengunci nilai dobel.
- **Langkah perbaikan:** BE — `PaymentFormDialog` cukup menulis transaksi kas (dan alokasi termin), jangan menambah `totalPaid`/`dpReceived`; `withPaymentState` menghitung murni dari kas (hapus `Math.max`); `paidAmount` invoice dan status termin konsisten dari kas; pertimbangkan idempotensi sumber pembayaran. FE — tampilkan `totalPaid` hasil derive (bukan nilai tambahan form).
- **Kriteria penerimaan:** WD001 setelah DP Rp 75 jt: `totalPaid` = Rp 75 jt; setelah pelunasan Rp 175 jt: `totalPaid` = Rp 250 jt = total kas pelanggan; WD002 Rp 85 jt; EN003 Rp 8 jt; EN004 Rp 5 jt; status Paid hanya bila kas ≥ kontrak; termin DP/Pelunasan sesuai kas.
- **Retest:** U-22.

##### BETA-024 — Record Return ulang me-refund deposit lagi (refund melebihi deposit; akun jaminan negatif)
- **Modul:** Purchasing → Rentals → Record Return & Deposit Settlement. **Prioritas:** P0. **Pemilik:** BE (`RentalReturnSheet`, refund/jurnal) + FE (tombol/konfirmasi).
- **Ringkasan & bukti:** RO202612001 deposit Rp 3.000.000 dibayar 18 Nov 2026; Record Return pertama: Return Date 23 Nov 2026, Deduction Rp 350.000 → refund Rp 2.650.000. Record Return kedua (tombol masih aktif walau status Returned), deduction 0 → menimpa `depositDeduction` menjadi 0 dan mencatat refund baru Rp 3.000.000 ("Pengembalian deposit rental RO202612001", 23 Nov 2026). Total refund untuk deposit Rp 3.000.000 menjadi **Rp 5.650.000** (Rp 2.650.000 + Rp 3.000.000), kelebihan kas keluar-aktual Rp 2.650.000. Akun 1300 Uang Jaminan Vendor di Neraca menjadi **-Rp 1.100.000**; Total Cash Position naik Rp 2.650.000 dari seharusnya Rp 352.450.000 menjadi Rp 355.100.000 (`TEST_LOG_3` §5 BETA-024).
- **Akar masalah:** `RentalReturnSheet` selalu menghitung `deposit - deduction` dari nol tanpa cek status returned/refund sebelumnya; tombol Record Return tetap tampil pada rental returned.
- **Langkah perbaikan:** BE — tolak return bila rental sudah `returned` atau refund sudah final; bila perlu koreksi, sediakan aksi koreksi eksplisit dengan selisih refund kumulatif (deposit - total refund - potongan); simpan riwayat refund; jurnal refund hanya sekali; data uji/owner yang terdampak dikoreksi lewat jurnal reversal/manual atas persetujuan owner (jangan ubah langsung). FE — nonaktifkan/sembunyikan tombol Record Return saat status returned; tampilkan konfirmasi berisi sisa deposit & refund sebelumnya.
- **Kriteria penerimaan:** Return RO202612001 (deposit 3 jt, potongan 350 rb) → refund Rp 2.650.000 sekali; percobaan return kedua ditolak atau Rp 0 tanpa kas keluar/jurnal baru; total refund ≤ deposit - potongan; akun 1300 tidak negatif; Neraca tetap seimbang.
- **Retest:** U-23.

##### BETA-025 — Hapus rental meninggalkan transaksi kas deposit, vendorDeposit, dan jurnal (deposit dobel Rp 750.000)
- **Modul:** Event → Items & Rentals → Vendor Rentals → Hapus rental. **Prioritas:** P0. **Pemilik:** BE (`deleteRental` + reversal) + FE (`components/events/event-detail.tsx` dialog).
- **Ringkasan & bukti:** WD002 rental RO202612008 deposit Rp 750.000 → otomatis membuat kas keluar, vendorDeposit, dan jurnal. Setelah Hapus rental, data rental hilang tetapi kas/deposit/jurnal tidak ikut terhapus; membuat rental pengganti (nomor sama karena `nextNumber` memakai jumlah baris) deposit Rp 750.000 → kas keluar & vendorDeposit kedua. Hasil: **2 transaksi kas** @ Rp 750.000 (18/20 Agu 2026; ID `cashmy91u1vcgey3` dan `cashmy91un0kj5oe`), **2 baris vendorDeposits** `auto-vd:cash:…` untuk `rentalOrderId` sama, 2 jurnal 1300/1100. Cash Flow Agustus: Operating Rp 58.750.000 (seharusnya Rp 59.500.000; selisih Rp 750.000), Ending Rp 107.250.000 (seharusnya Rp 108.000.000) (`TEST_LOG_3` §5 BETA-025).
- **Akar masalah:** `deleteRental` hanya menghapus baris `rentalOrders`; tidak ada pembalikan kas/deposit/jurnal; `nextNumber` rental memakai jumlah baris.
- **Langkah perbaikan:** BE — saat hapus rental: blokir bila sudah ada pembayaran/deposit/retur (pesan jelas), atau jalankan reversal jurnal terkait, balik/hapus transaksi kas deposit & `vendorDeposit`, dan lepas tautan; `nextNumber` rental memakai angka tertinggi + 1. FE — dialog konfirmasi menyebut dampak; tombol hapus nonaktif bila rental sudah punya pembayaran/deposit (atau arahkan ke "Batalkan rental" yang memicu reversal).
- **Kriteria penerimaan:** Buat rental deposit Rp 750.000 → hapus → tidak ada kas keluar/vendorDeposit/jurnal tersisa untuk order tersebut (atau hapus diblokir dengan pesan); buat rental pengganti → nomor baru; Cash Flow Agustus kembali Rp 59.500.000 (sebelum koreksi data uji); deposit Finance tidak menampilkan baris ganda.
- **Retest:** U-24.

##### BETA-026 — Run Depreciation dua kali untuk periode yang sama menimbulkan beban & akumulasi penyusutan dobel
- **Modul:** Assets → Depreciation → Run Depreciation. **Prioritas:** P0. **Pemilik:** BE (idempotensi posting) + FE (dialog).
- **Ringkasan & bukti:** 2 aset ber-`monthlyDepreciation` (AST002 Rp 1.833.333,33; AST086 Rp 270.833,33). Run pertama Oktober 2026 → 2 entri; run kedua Oktober 2026 → 2 entri lagi (total 4 entri Oktober) dan menggandakan jurnal `dep:2026-10` (5200 D / 1510 C Rp 4.208.333,32). Beban penyusutan Oktober di P&L menjadi **Rp 4.208.333** (seharusnya Rp 2.104.167); `accumulatedDepreciation` AST002 **Rp 5.499.999,99** (seharusnya Rp 3.666.666,66 untuk Okt+Nov); AST086 Rp 812.499,99 (seharusnya Rp 541.666,66). Dialog tidak menyimpan `notes` dan tidak memvalidasi format periode (`TEST_LOG_3` §5 BETA-026).
- **Akar masalah:** `DepreciationDialog` tidak mengecek entri/jurnal yang sudah ada untuk kombinasi periode + aset; tombol Run tetap aktif.
- **Langkah perbaikan:** BE — jadikan run idempoten per `(period, assetId)`: lewati aset yang sudah punya `DepreciationEntry`/jurnal periode itu; tolak atau peringatkan periode yang sudah diposting (atau sediakan "hitung ulang" yang membalik entri lama secara eksplisit); validasi format periode `YYYY-MM`; simpan `notes`; data uji yang sudah dobel dikoreksi lewat jurnal reversal atas persetujuan owner. FE — dialog menampilkan status periode (sudah diposting/belum) dan konfirmasi; tombol Run nonaktif atau beri peringatan.
- **Kriteria penerimaan:** Run Oktober dua kali → entri tetap 2, hanya 1 pasang jurnal Rp 2.104.166,66, beban Oktober Rp 2.104.167, accumulated AST002 Rp 3.666.666,66 dan AST086 Rp 541.666,66 (Okt+Nov); `notes` tersimpan; format periode tidak valid ditolak.
- **Retest:** U-25.

##### BETA-027 — Kartu ringkasan By Event per periode bertentangan dengan tabel By Event di bawahnya
- **Modul:** Reports → By Event (filter periode). **Prioritas:** P1. **Pemilik:** BE (sumber angka) + FE (kartu).
- **Ringkasan & bukti:** Kartu memakai jurnal per periode (tanggal pengakuan = Des) sedangkan tabel memfilter `event.eventDate` bulan terpilih. Desember 2026: kartu Recognized Revenue Rp 360.000.000, COGS Rp 167.261.667, Pembatalan Rp 8.000.000; tabel "Tidak ada event di Desember 2026" (0 event). Oktober: kartu semua Rp 0; tabel EN004 Recognized Rp 25.000.000, HPP Rp 9.850.000, margin 60,6%. November: kartu Revenue Rp 0/COGS Rp 0; tabel WD001 Recognized Rp 250.000.000, HPP Rp 117.961.667, margin 52,8%. Agustus: kartu Rp 0; tabel WD002 Recognized Rp 85.000.000, HPP Rp 39.450.000, margin 53,6% (`TEST_LOG_3` §5 BETA-027, §4.4).
- **Akar masalah:** Dua sumber tanggal berbeda (jurnal per periode vs `event.eventDate`) dipakai di satu halaman.
- **Langkah perbaikan:** BE — samakan definisi periode: kartu = penjumlahan baris tabel periode itu (atau keduanya memakai tanggal pengakuan/jurnal yang sama setelah BETA-022), termasuk `cancellationRevenue`; FE — hitung kartu dari data tabel/derive yang sama, jangan sumber terpisah.
- **Kriteria penerimaan:** Untuk setiap periode Agustus–Desember, kartu Contract Value/Recognized Revenue/Recognized COGS/Gross Profit/Pembatalan = jumlah baris tabel di periode itu; periode tanpa event menampilkan kartu 0 dan tabel kosong secara konsisten.
- **Retest:** U-26.

##### BETA-028 — Tanggal invoice setelah jatuh tempo; Aging per periode tidak akurat
- **Modul:** Reports → Aging; Finance → Receivables & DP; `deriveCustomerInvoices`. **Prioritas:** P1. **Pemilik:** BE + FE (label).
- **Ringkasan & bukti:** `deriveCustomerInvoices` mengisi `date` = `recognizedDate` (29 Des 2026) tetapi `dueDate` = dueDate termin terakhir: INV-WD001 date 29 Des 2026 due **15 Des 2026** (revisi kontrak); INV-WD002 date 29 Des 2026 due **18 Agu 2026**; INV-EN004 date 29 Des 2026 due **8 Okt 2026**. Aging per 31 Agustus 2026: Open Receivables Rp 0 walau WD002 sudah selesai Agustus; Outstanding EN004 Rp 20.000.000 tampil di Aging Des 2026 (umur negatif bila dihitung dari due date) (`TEST_LOG_3` §5 BETA-028, §4.5).
- **Akar masalah:** Tanggal invoice memakai `recognizedDate` yang salah (BETA-022) dan `dueDate` diambil dari termin lampau tanpa penyesuaian; aging memakai tanggal pengakuan, bukan tanggal invoice/due.
- **Langkah perbaikan:** BE — setelah BETA-022, `date` invoice = tanggal pengakuan yang benar (atau tanggal invoice wajar); pastikan `dueDate ≥ date` (bila dueDate termin sudah lewat, tampilkan overdue berdasarkan dueDate asli tanpa umur negatif, atau pakai termin standar dari tanggal invoice); hitung aging per `asOf`: piutang muncul bila `date ≤ asOf` dan belum lunas, umur dari `dueDate`/`date`. FE — tampilkan tanggal invoice, due date, dan umur dengan label jelas.
- **Kriteria penerimaan:** INV-WD002 bertanggal Agustus dan `dueDate ≥ date`; Aging 31 Agustus memuat piutang WD002 bila belum lunas (nol bila sudah lunas); tidak ada umur negatif; EN004 Rp 20 jt muncul di Aging Oktober/Desember sesuai tanggal invoice.
- **Retest:** U-27.

##### BETA-029 — Nominal direct cost negatif diam-diam tersimpan positif
- **Modul:** Event → Actuals & COGS → Add Direct Cost (`EditableCurrencyCell`). **Prioritas:** P1. **Pemilik:** FE (validasi input) + BE (validasi nominal).
- **Ringkasan & bukti:** Input `-500000` pada sel Nominal: `EditableCurrencyCell` menjalankan `event.target.value.replace(/\D/g, "")` sehingga "-" dibuang dan tersimpan "Uji nominal negatif" **+Rp 500.000**; HPP WD001 naik dari Rp 117.461.667 menjadi Rp 117.961.667; jurnal PDP D / Utang Vendor C Rp 500.000; bill TAG-WD001-D11 Rp 500.000. Direct cost lain bernominal kosong tersimpan Rp 0 tanpa error dan tanpa bill (`TEST_LOG_3` §5 BETA-029).
- **Akar masalah:** Sanitasi input membuang karakter non-digit tanpa validasi tanda negatif/minimum.
- **Langkah perbaikan:** FE — pada `EditableCurrencyCell`/form biaya: tolak atau tampilkan pesan untuk input negatif, jangan membalik menjadi positif; nominal 0/kosong tidak disimpan atau diberi pesan validasi; BE — validasi `amount > 0` saat menyimpan direct cost/consumable (tolak/abaikan dengan pesan).
- **Kriteria penerimaan:** Ketik `-500000` → ditolak dengan pesan, tidak ada biaya/bill Rp 500.000 yang tersimpan; nominal 0/kosong tidak membuat biaya/bill; nominal positif tersimpan sama persis.
- **Retest:** U-28.

##### BETA-030 — Kode aset duplikat diterima
- **Modul:** Assets → Add Asset. **Prioritas:** P1. **Pemilik:** FE (`AssetFormSheet`) + BE (validasi unik).
- **Ringkasan & bukti:** Add Asset dengan Asset Code `AST001`, nama "Duplikat Rangka Tenda 6x6 (uji kode ganda)", kategori Tenda, harga beli Rp 18.000.000, Durasi 10, Qty 4, Unit → tersimpan sebagai record kedua berkode **AST001** (`astmy93csklb74e`); kini ada 2 aset AST001 di daftar, laporan aset, dan dropdown pemakaian aset; total perolehan bertambah Rp 18.000.000 (`TEST_LOG_3` §5 BETA-030).
- **Akar masalah:** `AssetFormSheet` tidak memvalidasi duplikat `code`.
- **Langkah perbaikan:** FE — validasi kode unik (trim, case-insensitive) terhadap aset lain, kecuali record yang sedang diedit; tampilkan pesan "kode aset sudah dipakai"; sediakan/pertahankan auto-generate kode; BE — validasi unik juga di store/`prepareDb` sebagai lapisan kedua.
- **Kriteria penerimaan:** Add Asset dengan kode AST001 yang sudah ada → ditolak dengan pesan; edit AST001 milik sendiri tetap boleh; daftar kode aset unik; total perolehan tidak bertambah dari duplikat.
- **Retest:** U-29.

##### BETA-031 — Baris consumable duplikat diterima tanpa peringatan
- **Modul:** Event → Items & Rentals → Add Consumable (dan tabel inline). **Prioritas:** P1. **Pemilik:** FE + BE (opsional cek saat simpan).
- **Ringkasan & bukti:** WD001 sudah punya consumable "Kain Shifon, Kawat, Lem & Lakban" qty 3 Rp 2.850.000 (20 Nov 2026). Menambah baris dengan nama sama, qty 2, kategori Oasis, satuan buah, nominal Rp 2.850.000 → tersimpan tanpa peringatan; total consumable WD001 menjadi **2 × Rp 2.850.000 = Rp 5.700.000**; HPP WD001 bertambah Rp 2.850.000 menjadi Rp 117.961.667; `vendorBills` membuat TAG-WD001-C01 dan TAG-WD001-C02 masing-masing Rp 2.850.000 (`TEST_LOG_3` §5 BETA-031).
- **Akar masalah:** `ConsumableFormSheet`/tabel inline tidak mendeteksi duplikat nama/tanggal/nominal pada event yang sama.
- **Langkah perbaikan:** FE — sebelum simpan, cek baris consumable lain di event yang sama dengan nama (trim/lowercase) + tanggal + nominal sama; tampilkan peringatan duplikat dengan opsi "Batal" atau "Tetap simpan"; BE — opsional validasi serupa di lapisan simpan.
- **Kriteria penerimaan:** Menambah consumable identik → peringatan muncul sebelum tersimpan; pilih Batal = tidak ada baris/bill baru; "Tetap simpan" hanya atas konfirmasi sadar.
- **Retest:** U-30.

##### BETA-032 — Seed Reset Data kosong akun kas/bank; pembayaran tidak bisa dicatat tanpa Add Account manual
- **Modul:** Settings → Reset Data; Settings → Accounts & Ledger; Event → Record Payment; `lib/store/index.ts`. **Prioritas:** P1. **Pemilik:** BE.
- **Ringkasan & bukti:** `seed.cashAccounts` di `lib/store/index.ts` adalah `[]` dan `defaultCashAccounts` di `lib/dummy-data/master.ts` tidak diimpor/dipakai store. Setelah reset bersih, Settings → Accounts & Ledger menampilkan "Cash / Bank Accounts — No data yet."; dropdown Destination Account pada Record Payment kosong sehingga pembayaran pelanggan, deposit rental, dan pembayaran vendor tidak bisa disimpan. Penguji membuat manual 2 akun (BCA Operasional opening Rp 15.000.000; Kas Kecil opening Rp 0) sehingga id akun baru (`accmy91k…`) bukan `cashbca` default yang dirujuk beberapa laporan/kode (`TEST_LOG_3` §5 BETA-032).
- **Akar masalah:** Seed tidak memuat akun kas/bank default.
- **Langkah perbaikan:** BE — impor dan pakai `defaultCashAccounts` (BCA Operasional, Mandiri Bisnis, Kas Kecil) di seed store; pastikan ID default (`cashbca`, dst) sesuai yang dirujuk laporan/kode; verifikasi tidak ada kode yang meng-hardcode id akun lain.
- **Kriteria penerimaan:** Reset Data bersih → Settings → Accounts & Ledger menampilkan akun kas/bank default; Record Payment langsung dapat memilih akun; pembayaran pelanggan, deposit rental, dan pembayaran vendor bisa disimpan tanpa Add Account manual.
- **Retest:** U-31.

##### BETA-033 — Tanggal aksi memakai UTC meski timezone bisnis Asia/Jakarta
- **Modul:** Global (`today()` di `components/forms/forms.tsx`, `todayIso()` di `lib/derive.ts`, `yyyymm()`). **Prioritas:** P2 (Medium; dijadwalkan bersama P2 sesuai urutan bagian 8.5). **Pemilik:** BE + FE (default tanggal UI).
- **Ringkasan & bukti:** Pada 30 Des 2026 pukul 02:20 WIB (masih 29 Des 2026 UTC), semua `today()` memakai `new Date().toISOString().slice(0, 10)` sehingga tercatat **2026-12-29**; jurnal Service/Depreciation & pengakuan event memakai tanggal 29 Des; di batas bulan/tahun (1 Jan 00:00–06:59 WIB) transaksi akan jatuh ke 31 Des tahun sebelumnya dan periode akuntansi salah. Policy Settings menampilkan timezone Asia/Jakarta (`TEST_LOG_3` §5 BETA-033).
- **Akar masalah:** Helper tanggal memakai UTC (`toISOString()`), bukan zona waktu bisnis.
- **Langkah perbaikan:** BE — buat satu helper tanggal yang memformat tanggal di timezone `Asia/Jakarta` (mis. `Intl.DateTimeFormat` dengan `timeZone: "Asia/Jakarta"`), lalu ganti semua `today()`/`todayIso()`/`yyyymm()`; FE — semua default tanggal (form, baris baru, aksi massal) memakai helper yang sama.
- **Kriteria penerimaan:** Pada 30 Des 2026 02:20 WIB, Complete/Cancel/jurnal/default tanggal tercatat **30 Des 2026** (bukan 29 Des); uji batas bulan 1 Jan 00:30 WIB tercatat 1 Jan; tidak ada pemakaian `toISOString().slice(0,10)` untuk tanggal bisnis tersisa (perlu dicek via grep).
- **Retest:** U-32.

##### BETA-034 — Pembatalan event tidak menyelesaikan deposit rental (RO202612009 tetap Held Rp 500.000)
- **Modul:** Event EN003 → Cancel Event; Purchasing → Rentals RO202612009; Finance → Payables & Deposits. **Prioritas:** P1. **Pemilik:** BE + FE (tampilan).
- **Ringkasan & bukti:** EN003 membuat rental RO202612009 Rp 8.000.000 dengan deposit Rp 500.000 (dibayar 10 Sep 2026 → kas keluar & vendorDeposit Held). Setelah Cancel Event, `prepareDb` hanya menormalkan status rental menjadi `returned`, tetapi `depositStatus` tetap `held` dan tidak ada refund/potongan/nilai `returnDate`. RO202612009 tampil Returned + Held Rp 500.000 di Finance → Payables & Deposits untuk EN003 Cancelled; kas keluar Rp 500.000 tetap di akun 1300 tanpa kas masuk pengembalian (`TEST_LOG_3` §5 BETA-034).
- **Akar masalah:** Normalisasi cancel di `prepareDb` tidak menyentuh `depositStatus`/settlement deposit rental.
- **Langkah perbaikan:** BE — saat event Cancelled, selesaikan deposit rental milik event: refund ke kas (kas masuk + jurnal 1100/1300) atau tandai `deducted`/klaim sesuai kebijakan; minimal jangan `held`; simpan `returnDate`/alasan; tetap dapat dipulihkan saat `undoCancel`; FE — tampilkan status deposit event batal dan aksi lanjut bila perlu.
- **Kriteria penerimaan:** Cancel EN003 → RO202612009 `returned`, deposit tidak Held (returned/deducted) dengan jurnal/kas sesuai kebijakan; Payables & Deposits tidak menampilkan Held untuk event batal; Undo Cancel memulihkan status semula dengan konsisten.
- **Retest:** U-33.

##### BETA-035 — Revisi kontrak setelah Completed tidak diberi penanda selisih di laporan
- **Modul:** Event → Revise Contract; Reports → By Event / Profit & Loss. **Prioritas:** P1. **Pemilik:** FE (tampilan laporan) + BE (data selisih).
- **Ringkasan & bukti:** WD001 Completed Contract Rp 250.000.000 dan Recognized Rp 250.000.000; Revise Contract ke Net Value Rp 280.000.000 tersimpan dengan peringatan di dialog. `contractValue` Rp 280.000.000, `recognizedRevenue` tetap Rp 250.000.000, `activities` mencatat "Contract Value baru Rp 280.000.000; recognized revenue tetap Rp 250.000.000; selisih Rp 30.000.000". Namun laporan By Event (dan Customers "Total Contract Value" Ayu & Reza Rp 280.000.000) hanya menampilkan Contract Rp 280 jt vs Recognized Rp 250 jt tanpa penanda selisih; P&L tetap Revenue Rp 250 jt; invoice tetap Rp 250 jt; penjelasan hanya di tab History (`TEST_LOG_3` §5 BETA-035).
- **Akar masalah:** UI laporan tidak menampilkan informasi revisi/selisih yang sudah dicatat di aktivitas.
- **Langkah perbaikan:** FE — di Reports → By Event, tampilkan badge/penanda "Direvisi setelah Completed" + selisih Rp 30.000.000 (contractValue - recognizedRevenue) dan tautan/ringkasan aktivitas revisi; pertimbangkan catatan serupa di total kontrak Customers; BE — sediakan field turunan `contractRevisionDelta`/data revisi di ringkasan event.
- **Kriteria penerimaan:** By Event November WD001 menampilkan Contract Rp 280 jt, Recognized Rp 250 jt, dan penanda selisih Rp 30 jt/revisi; tidak ada baris laporan yang menampilkan selisih tanpa penjelasan.
- **Retest:** U-34.

##### BETA-036 — "Tandai semua kembali" memakai tanggal hari ini dan kondisi tetap "Not inspected"
- **Modul:** Event → Items & Rentals → Asset Reservation & Usage. **Prioritas:** P2. **Pemilik:** FE (dialog aksi massal) + BE (opsional default kondisi).
- **Ringkasan & bukti:** Di WD001 (event 21 Nov 2026, aset kembali 23 Nov 2026) atau EN006, klik "Tandai semua kembali" mengisi `returnDate` = tanggal sistem hari ini (29 Des 2026) untuk semua baris, bukan 23 Nov 2026; `conditionOnReturn` tetap kosong sehingga kolom Kondisi "Not inspected" di semua 18 baris. Tidak ada dialog konfirmasi/tanggal/kondisi pada tombol tersebut (`TEST_LOG_3` §5 BETA-036).
- **Akar masalah:** Aksi massal tidak meminta tanggal/kondisi dan memakai `today()`.
- **Langkah perbaikan:** FE — tombol membuka dialog berisi tanggal kembali (default tanggal event/teardown, bisa diedit) dan pilihan kondisi massal (Good/Damaged, default Good) sebelum menerapkan; BE — simpan `conditionOnReturn` dari aksi massal dan gunakan tanggal pilihan pengguna (bukan `today()`).
- **Kriteria penerimaan:** WD001 "Tandai semua kembali" dengan tanggal 23 Nov & kondisi Good → semua baris `returnDate` 23 Nov 2026 dan kondisi Good (bukan "Not inspected"); tanggal/kondisi bisa diubah sebelum simpan; perilaku sama untuk event lain.
- **Retest:** U-35.

##### BETA-037 — Baseline Budget target ditimpa total baris tanpa pemberitahuan; tidak ada peringatan over-baseline
- **Modul:** Event → Create/Edit Event; Event → Budget. **Prioritas:** P2. **Pemilik:** BE (simpan target terpisah) + FE (form & peringatan).
- **Ringkasan & bukti:** `prepareDb` menimpa `event.budgetBaseline` = Σ `baselineAmount` begitu ada ≥1 baris: WD001 160 jt → 140 jt; WD002 65 jt → 57 jt; EN003 28 jt → 24 jt; EN004 18 jt → 14 jt. Nilai target awal yang diketik di Create Event hilang tanpa pemberitahuan; tidak ada peringatan bila total baris melebihi target awal (karena target sudah tertimpa); EN006 yang belum punya baris tetap Rp 8 jt (`TEST_LOG_3` §5 BETA-037).
- **Akar masalah:** `prepareDb` menyamakan `budgetBaseline` dengan total baris dan menimpa input pengguna.
- **Langkah perbaikan:** BE — simpan target anggaran di field terpisah (mis. `baselineTarget`) atau jangan timpa target saat baris ditambahkan; hitung selisih target vs total baris; FE — tampilkan target, total baris, dan selisih (mis. WD001 target 160 jt vs baris 140 jt = 20 jt); beri peringatan bila total baris melebihi target; pastikan Create/Edit Event menampilkan target yang tersimpan.
- **Kriteria penerimaan:** WD001 menampilkan target Rp 160 jt, total baris Rp 140 jt, selisih Rp 20 jt secara konsisten; bila baris > target muncul peringatan; target tidak hilang diam-diam.
- **Retest:** U-36.

##### BETA-038 — Pembayaran vendor dari rekening tanpa saldo diizinkan (Kas Kecil -Rp 10.000.000)
- **Modul:** Finance → Payables & Deposits → Record Vendor Payment. **Prioritas:** P2. **Pemilik:** BE (validasi saldo) + FE (peringatan & pilih rekening).
- **Ringkasan & bukti:** Akun Kas Kecil Rp 0; Record Vendor Payment untuk VB-RO202612001 (sisa Rp 24.000.000), nominal Rp 10.000.000, Rekening Sumber Kas Kecil, tanggal 25 Nov 2026 → tersimpan; kas keluar Rp 10.000.000 dari Kas Kecil sehingga saldo **-Rp 10.000.000**. Tidak ada validasi saldo minimum akun; `bill.paidAmount` Rp 10 jt, status Partial, jurnal 2200/1100 Rp 10 jt sesuai; rekening sumber juga bisa tidak dipilih (fallback akun pertama) (`TEST_LOG_3` §5 BETA-038).
- **Akar masalah:** Form pembayaran vendor tidak memeriksa saldo akun sumber dan tidak mewajibkan pemilihan rekening.
- **Langkah perbaikan:** BE — validasi saldo akun sebelum menyimpan pembayaran (tolak atau minta konfirmasi eksplisit bila saldo kurang); wajibkan `cashAccountId` tanpa fallback diam-diam; FE — tampilkan saldo berjalan akun di form dan peringatan bila pembayaran melebihi saldo.
- **Kriteria penerimaan:** Bayar Rp 10 jt dari Kas Kecil Rp 0 → ditolak dengan pesan saldo tidak cukup (atau butuh konfirmasi eksplisit); tanpa persetujuan saldo tidak negatif; rekening wajib dipilih.
- **Retest:** U-37.

##### BETA-039 — Filter Periode di Finance tidak memfilter daftar Transactions dan Journals
- **Modul:** Finance → Transactions; Finance → Journals; header Periode. **Prioritas:** P1. **Pemilik:** FE (daftar Finance) + BE (parameter period).
- **Ringkasan & bukti:** `finance?tabs=transactions&period=2026-08`: header "Periode Agustus 2026", tetapi Finance → Transactions tetap menampilkan semua transaksi lintas periode (20 Sep DP WD001, 12 Nov Pelunasan WD001, 20 Jul DP WD002, 18 Agu, 24 Jul, 18 Nov deposit rental, dst). Finance → Journals pada `period=2026-11` tetap menampilkan **80 entri** dengan total debit/kredit seluruh periode Rp 1.463.937.500 dan baris teratas J2026120010/J2026120009 (Desember); hanya dropdown terpisah "Filter Periods" yang bisa memfilter; total header jurnal tidak ikut periode (`TEST_LOG_3` §5 BETA-039).
- **Akar masalah:** Daftar Transactions/Journals tidak menerima periode aktif dari header; hanya kartu ringkasan yang terfilter.
- **Langkah perbaikan:** FE — teruskan `period` aktif ke tabel Transactions & Journals (saring baris dan hitung total hanya periode aktif); pertahankan dropdown "Filter Periods" sebagai filter tambahan yang selaras dengan header; BE — sediakan parameter `period` di fungsi/query transaksi & jurnal yang dipakai halaman.
- **Kriteria penerimaan:** `period=2026-08` hanya menampilkan transaksi Agustus dengan total Agustus; `period=2026-11` hanya menampilkan jurnal November dengan total November; baris Desember tidak muncul di November; label header sesuai isi daftar.
- **Retest:** U-38.

### 8.3 Keputusan owner dan cakupan

- **Ditunda atas keputusan owner (bukan blocker MVP saat ini):** BETA-014 (cetak/unduh Invoice, Kwitansi, PO, BAST) dan BETA-015 (modul CRM pelanggan). Keduanya tetap dipertahankan di dokumen agar jejak keputusan jelas, tetapi tidak masuk urutan perbaikan sampai owner membuka kembali prioritasnya.
- **Perbaikan belum di-commit:** semua perubahan BE dan FE ada di working tree (lihat `docs/HANDOFF_P0.md`, `docs/HANDOFF_FE.md`); tidak ada commit/push. `docs/TEST_LOG.md`, `docs/TEST_LOG_2.md`, dan `docs/TEST_LOG_3.md` tidak diubah.
- **Data uji test 3 ditinggalkan utuh** di localStorage `renc:db:v1` (tidak di-reset) agar owner dapat melihat temuan; artefak edge case sengaja ada (2 AST001, consumable dobel, direct cost negatif, deposit RO202612008 ganda, refund RO202612001 ganda, depresiasi Oktober ganda, totalPaid WD001 Rp 425 jt, Kas Kecil -Rp 10 jt).

### 8.4 Skenario retest baru U-20 s/d U-39

Semua skenario di bawah **belum dijalankan** terhadap perbaikan BETA-021..BETA-039. Jalankan berurutan setelah tim menyatakan siap; jangan reset localStorage sebelum mencatat bukti; gunakan data uji, bukan data keuangan nyata. Penomoran lanjut dari U-01..U-19 di bagian 5.

- **U-20 — Reset Data aman multi-tab (BETA-021):** (1) Buka `/events` dan `/finance?tabs=journals` di 2 tab. (2) Di `/settings` klik Reset Data → Reset. (3) Verifikasi `renc:db:v1` kosong/seed dan kedua tab menampilkan kondisi awal; tunggu beberapa detik, cek key tidak terisi kembali. (4) Ubah data di tab A, verifikasi tab B ikut tersinkron.
- **U-21 — Tanggal pengakuan & pembatalan benar per periode (BETA-022, BETA-033):** (1) Buat event Agustus (atau pakai WD002), selesaikan dengan tanggal pengakuan yang dapat diisi; lakukan untuk event September (Cancel dengan DP hangus), Oktober, November. (2) Verifikasi P&L Agustus memuat WD002 Rp 85 jt/HPP Rp 39,45 jt; September DP hangus Rp 8 jt + WIP hangus Rp 12,28 jt; Oktober EN004 Rp 25 jt/HPP Rp 9,85 jt; November WD001 Rp 250 jt/HPP Rp 117.961.667. (3) Cek jurnal Service bertanggal sesuai periode (bukan 29 Des). (4) Uji default tanggal di dialog Complete/Cancel = tanggal event/selesai, bukan hari ini.
- **U-22 — `totalPaid` dari kas (BETA-023):** (1) Buat event kontrak Rp 250 jt dengan termin DP Rp 75 jt + Pelunasan Rp 175 jt. (2) Catat DP lewat Record Payment: `totalPaid` harus Rp 75 jt (bukan Rp 150 jt). (3) Catat Pelunasan: `totalPaid` harus Rp 250 jt = total kas pelanggan, status Paid. (4) Ulangi singkat untuk event lain; `totalPaid` tidak boleh melebihi kas pelanggan.
- **U-23 — Return rental & refund deposit (BETA-024):** (1) Buat rental dengan deposit Rp 3 jt dan bayar depositnya. (2) Record Return: tanggal 23 Nov, deduction Rp 350.000 → refund Rp 2.650.000. (3) Buka lagi rental yang sama: tombol Record Return tidak aktif/tidak ada, atau percobaan return ulang ditolak tanpa kas keluar/jurnal baru. (4) Verifikasi total refund ≤ deposit - potongan; akun 1300 Uang Jaminan Vendor tidak negatif; Neraca seimbang.
- **U-24 — Hapus rental & deposit (BETA-025):** (1) Buat rental dengan deposit Rp 750.000 → kas keluar, vendorDeposit, jurnal terbentuk. (2) Hapus rental: verifikasi hapus diblokir dengan pesan ATAU kas/deposit/jurnal ikut dibalik/dihapus. (3) Bila dihapus, buat rental pengganti: nomor rental baru (bukan nomor lama); hanya ada 1 deposit Rp 750.000 untuk 1 rental. (4) Cek Cash Flow Agustus kembali Rp 59,5 jt (sebelum koreksi data uji).
- **U-25 — Run Depreciation idempoten (BETA-026):** (1) Dengan 2 aset ber-`monthlyDepreciation`, Run Depreciation Oktober 2026. (2) Run lagi untuk Oktober 2026: entri & jurnal tidak bertambah (atau muncul peringatan "periode sudah diposting"). (3) Verifikasi beban Oktober Rp 2.104.167 (bukan Rp 4.208.333), accumulated AST002 Rp 3.666.666,66 & AST086 Rp 541.666,66 untuk Okt+Nov, `notes` tersimpan, format periode tidak valid ditolak.
- **U-26 — Kartu vs tabel By Event (BETA-027):** (1) Buka Reports → By Event untuk Agustus–Desember 2026. (2) Bandingkan kartu Contract Value/Recognized Revenue/Recognized COGS/Gross Profit/Pembatalan dengan jumlah baris tabel periode itu. (3) Verifikasi Desember: kartu = isi tabel (0 bila tidak ada event Des); Agustus: kartu = Rp 85 jt/39,45 jt sesuai baris WD002 (setelah U-21).
- **U-27 — Tanggal invoice & aging (BETA-028):** (1) Gunakan event dengan termin due date lampau (WD002: due 18 Agu; EN004: due 8 Okt). (2) Cek invoice: `date` = tanggal pengakuan yang benar, `dueDate ≥ date` atau penanda overdue yang jelas; tidak ada umur negatif. (3) Buka Aging per 31 Agustus 2026: WD002 tercatat bila belum lunas; EN004 Rp 20 jt muncul di Aging Oktober/Desember. (4) Cek Finance → Receivables & DP konsisten dengan Aging.
- **U-28 — Validasi nominal negatif/nol (BETA-029):** (1) Add Direct Cost, ketik `-500000` pada sel Nominal → ditolak dengan pesan, tidak tersimpan Rp 500.000. (2) Isi nominal kosong/0 → tidak membuat biaya/bill. (3) Isi nominal valid Rp 500.000 → tersimpan Rp 500.000 dan bill terkait benar.
- **U-29 — Kode aset unik (BETA-030):** (1) Add Asset dengan kode AST001 yang sudah ada → ditolak dengan pesan "kode aset sudah dipakai". (2) Edit aset AST001 milik sendiri tanpa mengubah kode → tersimpan. (3) Verifikasi hanya ada 1 record AST001; total perolehan tidak bertambah dari duplikat.
- **U-30 — Consumable duplikat (BETA-031):** (1) Di event yang sudah punya consumable "Kain Shifon, Kawat, Lem & Lakban" Rp 2.850.000, tambah baris dengan nama, tanggal, dan nominal sama. (2) Verifikasi peringatan duplikat muncul sebelum simpan; pilih Batal → tidak ada baris/bill baru. (3) Pilih tetap simpan → baris kedua tercatat atas konfirmasi sadar.
- **U-31 — Seed akun kas/bank (BETA-032):** (1) Reset Data bersih (setelah U-20 aman). (2) Buka Settings → Accounts & Ledger: akun default BCA Operasional/Mandiri Bisnis/Kas Kecil tersedia. (3) Record Payment: dropdown Destination Account terisi; catat DP tanpa Add Account manual. (4) Verifikasi id akun sesuai default yang dirujuk laporan.
- **U-32 — Tanggal timezone Asia/Jakarta (BETA-033):** (1) Simulasikan/ambil bukti pada 00:00–06:59 WIB (atau ubah jam sistem di lingkungan uji): Complete/Cancel/tandai kembali. (2) Verifikasi tanggal tercatat sesuai tanggal lokal (bukan UTC-1 hari). (3) Uji batas bulan (1 Jan 00:30 WIB) → periode Januari, bukan Desember.
- **U-33 — Deposit rental event batal (BETA-034):** (1) EN003 dengan rental RO202612009 Rp 8 jt deposit Rp 500.000 (dibayar). (2) Cancel Event → verifikasi RO202612009 `returned`, deposit tidak `held` (refund/deducted dengan jurnal/kas sesuai kebijakan), Finance Payables & Deposits tidak menampilkan Held untuk event batal. (3) Undo Cancel → status semula pulih konsisten; Cancel lagi konsisten.
- **U-34 — Penanda revisi kontrak (BETA-035):** (1) WD001 Completed Rp 250 jt; Revise Contract ke Rp 280 jt. (2) Buka Reports → By Event November: tampil Contract Rp 280 jt, Recognized Rp 250 jt, penanda revisi/selisih Rp 30 jt. (3) Verifikasi P&L tetap Revenue Rp 250 jt dan invoice tetap Rp 250 jt.
- **U-35 — Aksi massal aset (BETA-036):** (1) Di WD001/EN006 klik "Tandai semua kembali". (2) Dialog meminta tanggal kembali (default tanggal event/teardown, bisa diedit) dan kondisi massal (Good/Damaged). (3) Isi 23 Nov 2026 & Good → semua baris `returnDate` 23 Nov 2026, kondisi Good (bukan "Not inspected"). (4) Ulangi dengan tanggal/kondisi berbeda untuk memastikan input dipakai.
- **U-36 — Baseline target vs baris (BETA-037):** (1) Buat/Edit event dengan Baseline Budget Rp 160 jt lalu tambah baris total Rp 140 jt. (2) Verifikasi target Rp 160 jt tidak hilang dan selisih Rp 20 jt tampil konsisten di InfoStat/tab Budget. (3) Tambah baris hingga total > target → peringatan over-baseline muncul.
- **U-37 — Validasi saldo pembayaran vendor (BETA-038):** (1) Buat akun Kas Kecil saldo Rp 0. (2) Record Vendor Payment Rp 10 jt dari Kas Kecil → ditolak dengan pesan saldo tidak cukup atau butuh konfirmasi eksplisit. (3) Tanpa konfirmasi, saldo Kas Kecil tidak negatif; rekening wajib dipilih (tanpa fallback akun pertama). (4) Bayar dari akun bersaldo cukup → berhasil, jurnal 2200/1100 benar.
- **U-38 — Filter periode Transactions & Journals (BETA-039):** (1) Buka `finance?tabs=transactions&period=2026-08`: hanya transaksi Agustus dan total Agustus. (2) Buka `finance?tabs=journals&period=2026-11`: hanya jurnal November dan total November; baris Desember tidak muncul. (3) Ganti ke Desember: hanya jurnal Desember (81 entri/angka sesuai data uji). (4) Dropdown Filter Periods tetap selaras dengan header.
- **U-39 — Regresi lintas modul pasca-P0 test 3 (wajib setelah perbaikan P0):** (1) Jalankan ulang alur happy path WD001/WD002/EN004 dan bandingkan angka: Revenue Des (sesuai periode setelah U-21), HPP total, Net Profit, Neraca seimbang, jurnal debit=kredit. (2) Sebelum koreksi data uji, acuan test 3: Revenue Des Rp 368 jt, HPP Rp 167.261.667, Net Rp 188.458.333, Neraca Rp 360.945.833, jurnal debit=kredit Rp 1.468.145.833,32, Total Cash Rp 355.100.000. (3) Setelah perbaikan BETA-024/025/026/038, angka cacat (refund Rp 5,65 jt, deposit ganda Rp 750 rb, depresiasi Okt ganda Rp 2,104 jt, Kas Kecil -Rp 10 jt) harus sudah terkoreksi/dicegah dan selisihnya dijelaskan. (4) Cek tipe: `node node_modules/typescript/bin/tsc --noEmit -p .` (tanpa build/lint).

### 8.5 Prioritas sesudah test 3

Urutan yang disarankan (mengikuti aturan prioritas dan keputusan owner; sisa temuan lama ikut di kelompok sesuai jenis perbaikan):

| Prioritas | Item | Alasan / catatan |
|---|---|---|
| **P0 — integritas uang & periode** | BETA-024, BETA-023, BETA-025, BETA-026, BETA-022 | BETA-024 (Critical): refund dobel membuat kas lebih Rp 2,65 jt & jaminan negatif — kerjakan pertama, nonaktifkan tombol Record Return pada rental returned. BETA-023: `totalPaid` dobel membuat status bayar/termin palsu. BETA-025: hapus rental meninggalkan deposit/kas/jurnal yatim. BETA-026: depresiasi dobel. BETA-022: semua P&L Agustus–November masuk Desember sehingga laporan per periode belum bisa dipakai. |
| **P1 — perbaikan penting** | BETA-021, BETA-027, BETA-028, BETA-029, BETA-030, BETA-031, BETA-032, BETA-034, BETA-035, BETA-039; sisa BETA-003, BETA-005, BETA-006, BETA-007, BETA-009, BETA-010/017, BETA-011, BETA-013, BETA-016, BETA-018, BETA-019, BETA-020 | BETA-021 & BETA-032: keandalan Reset Data & seed akun kas (cepat, penting sebelum uji bersih berikutnya). BETA-027/028/039: konsistensi laporan & filter periode. BETA-029/030/031: validasi input yang mencegah angka dobel/salah. BETA-034/035: sisa pembatalan & revisi kontrak. Sisa temuan lama: lihat bagian 8.1 kolom "Sisa yang belum". |
| **P2 — iterasi berikutnya** | BETA-033, BETA-036, BETA-037, BETA-038 | BETA-033 (Medium) dijadwalkan bersama P2 karena dampak tanggal UTC terbatas pada transaksi dini hari (tetap harus benar sebelum batas bulan/tahun). BETA-036/037/038: kenyamanan & validasi (tanggal/kondisi aksi massal, baseline target, saldo akun). |
| **Ditunda owner** | BETA-014, BETA-015 | Ditunda atas keputusan owner (bukan blocker MVP saat ini). |

**Rekomendasi urutan pengerjaan:** (1) P0 berurutan: BETA-024 → BETA-023 → BETA-025 → BETA-026 → BETA-022, lalu U-39 untuk memastikan kas/jurnal/laporan kembali bersih. (2) P1 cepat: BETA-021 + BETA-032, lalu BETA-027/028/039/034/035, lalu validasi BETA-029/030/031, lalu sisa BETA-003/005/006/007/009/010/011/013/016/017/018/019/020. (3) P2: BETA-033/036/037/038. Setiap paket selesai langsung jalankan skenario retest terkait (U-20..U-38) dan U-39.

### 8.6 Verifikasi dokumen dan catatan

- **Kelengkapan ID:** seluruh `BETA-001` s/d `BETA-039` ada di dokumen ini (20 temuan lama di bagian 2 & 8.1; 19 temuan baru di bagian 8.2).
- **Sumber status:** `docs/TEST_LOG_3.md` §3 (retest BETA-001..020), §3.1 (U-01..U-19), §4 (angka laporan), §5 (BETA-021..039), §7 (status target owner); `docs/HANDOFF_P0.md` dan `docs/HANDOFF_FE.md` untuk pembagian BE/FE dan batasan yang tersisa. Tidak ada ID temuan yang hilang dan tidak ada status yang saling bertentangan antar bagian; bagian 1–7 diberi penanda riwayat.
- **Yang belum diverifikasi:** U-20..U-39 belum dijalankan; perbaikan BETA-021..BETA-039 belum diimplementasikan (rencana ini hanya usulan QA). Untuk beberapa detail yang tidak tercatat eksplisit di `TEST_LOG_3`/HANDOFF, langkah ditandai "perlu dicek" (mis. implementasi internal `deleteRental`, validasi unik di store, cakupan target cost recovery per event).
- **Yang sengaja tidak diubah:** `docs/TEST_LOG.md`, `docs/TEST_LOG_2.md`, `docs/TEST_LOG_3.md`, kode aplikasi, localStorage owner; tidak ada commit/push.

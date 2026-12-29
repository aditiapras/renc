# IMPROVE PLAN — Rencana Dekorasi

- Tanggal: 30 Desember 2026
- Disusun oleh: QA (berdasarkan `docs/TEST_LOG.md` dan `docs/TEST_LOG_2.md` pengujian beta 29 Des 2026, serta `docs/CATATAN_KERJA.md`)
- Cakupan: seluruh temuan uji pertama (BETA-001 s/d BETA-010) dan uji kedua (BETA-011 s/d BETA-020); ringkasan data, matriks fitur, dan status target owner uji kedua ada di bagian 7.
- Catatan: rencana ini tidak mengubah kode aplikasi, tidak mereset localStorage, dan tidak menguji ulang di browser (semua status uji di bawah masih "belum dijalankan ulang").

---

## 1. Ringkasan Eksekutif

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

## 2. Tabel Temuan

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
| BETA-014 | Documents / Sertifikat | High | Tidak ada cetak/unduh dokumen bisnis: invoice pelanggan, kwitansi DP/pelunasan, tanda terima sewa, berita acara serah terima aset, faktur/PO vendor; tidak ada tombol cetak di tab Invoices & Payments maupun Purchasing. Target owner: FE (fitur baru) + BE data dokumen. | Tidak ada komponen cetak di `components/events/event-detail.tsx` tab Invoices & Payments; `app/(dashboard)/reports/page.tsx` punya tombol Export (`SectionAction` tanpa `onClick`); `app/(dashboard)/purchasing/page.tsx` tidak punya modul cetak; `lib/store/index.ts` belum punya koleksi dokumen. |
| BETA-015 | Event / Loyalty (CRM) | Medium | Tidak ada modul CRM pelanggan: riwayat event per client tidak dari satu tempat, tidak ada catatan kontak/lead/reminder, tidak ada field referral/sumber acara, tidak ada halaman profil pelanggan. Target owner: FE halaman Customers + BE tipe `Customer`. | `lib/dummy-data/types.ts` (`Customer` hanya id/name/phone/email/address/avatarUrl); daftar Customers membaca koleksi `customers` tanpa relasi riwayat/lead; tidak ada route detail customer. |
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

## 3. Prioritas Perbaikan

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

## 4. Usulan Perbaikan Teknis per Temuan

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

- Modul baru, mis. `lib/documents.ts` + komponen `components/documents/doc-sheet.tsx` (atau route cetak khusus), dengan template HTML/CSS yang bisa dicetak lewat `window.print()` dan/atau diunduh PDF.
- Dokumen minimal tahap 1: Invoice pelanggan (dari `contractVersions` + `paymentTerms` + DP/pelunasan), Kwitansi pembayaran (dari `cashTransactions`/`PaymentFormDialog`), dan Rekap event.
- Tahap 2: PO vendor, tanda terima sewa rental, Berita Acara Serah Terima aset (dari `assetUsages` + kondisi).
- Tombol cetak ditempatkan di `components/events/event-detail.tsx` tab Invoices & Payments (per invoice/kwitansi), `components/purchasing/purchasing-sections.tsx` halaman rental/PO, dan `app/(dashboard)/finance/page.tsx`.
- Butuh data pendukung dari BETA-006/BETA-016/BETA-019 agar dokumen punya nomor dan nilai yang benar; nomor dokumen sebaiknya dibuat dari helper berurutan (mis. `INV/WD004/001`, `KWT/...`).
- QA tidak dapat memverifikasi tombol Export yang ada sampai handler-nya diimplementasikan; tandai sebagai bagian dari temuan ini.

### BETA-015 — Modul CRM pelanggan (P2)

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

## 5. Skenario Uji Ulang

Semua skenario di bawah **belum dijalankan ulang** terhadap perbaikan. Jalankan berurutan setelah tim menyatakan siap; jangan reset localStorage sebelum mencatat bukti; gunakan data uji, bukan data keuangan nyata.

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

# TEST LOG — Rencana Dekorasi (Pengujian Beta End-to-End)

- Tanggal sesi: 29 Desember 2026
- Penguji: BETA (End-to-End Beta Tester)
- Aplikasi: Rencana Dekorasi, http://localhost:3000 (dev server user)
- Browser: OpenBot private browser (Chromium), data tersimpan di localStorage key `renc:db:v1`
- Acuan aturan bisnis: `docs/CATATAN_KERJA.md` (versi 28 Des 2026)
- Kode aplikasi tidak diubah sama sekali. Satu-satunya file yang ditulis: `docs/TEST_LOG.md` dan folder `docs/screenshots/`.

## Ringkasan Temuan

| ID | Modul | Keparahan | Ringkasan |
|---|---|---|---|
| BETA-001 | Reports / Finance | Critical | Laporan Laba Rugi, Neraca, dan ringkasan Finance tidak terhubung ke transaksi event: semua Rp 0 dan neraca menyatakan "balanced 0 = 0 + 0" |
| BETA-002 | Event / Reports | High | HPP yang diakui (`actualHpp`) basi bila biaya ditambah setelah Complete Service; Reports memakai angka lama, tab Actuals memakai angka live |
| BETA-003 | Event / Laporan | High | Pembatalan dengan DP: DP hangus tidak muncul di laporan mana pun, tetap tampil sebagai liabilitas, dan reservasi aset/rental tidak dilepas |
| BETA-004 | Assets | High | Rencana tanggal aset default hari ini, tersembunyi, dan tidak bisa diedit; deteksi bentrok memakai tanggal rencana sehingga hasilnya salah; isi tanggal kembali tidak mengubah status |
| BETA-005 | Purchasing (Rental) | Medium | Return & deposit settlement: potongan deposit Rp 350.000 tidak tersimpan nominalnya, tanggal kembali tidak tersimpan, deposit vendor tidak tercatat di Finance; tidak ada dukungan return sebagian |
| BETA-006 | Event (Payments) | Medium | Jadwal pembayaran (DP/Pelunasan) tetap "Unpaid" walau event sudah Paid; DP tidak membuat customer deposit; piutang tidak dihitung |
| BETA-007 | Event / Reports | Medium | Edit kontrak setelah Completed mengubah Contract Value tetapi Recognized Revenue tidak ikut berubah |
| BETA-008 | Event (Customers) | Medium | Customer duplikat (nama & telepon sama) diterima tanpa peringatan |
| BETA-009 | Event (Tabel inline) | Medium | Baris placeholder langsung tersimpan permanen ("New budget item", "Barang baru", "Biaya baru") dan tanggal transaksi default hari ini, bukan tanggal event |
| BETA-010 | Reports | Low | Periode laporan di-hardcode Juli 2026 (`2026-07`, as of `2026-07-31`), tidak ada pemilih periode; event Agustus–Oktober tidak punya periode laporan |

**Jumlah per keparahan:** Critical 1 · High 3 · Medium 5 · Low 1 · **Total 10 temuan**

---

## Detail Temuan

### BETA-001 — Laporan Laba Rugi, Neraca, dan Finance Overview tidak mencerminkan transaksi event
- **Tanggal:** 29 Des 2026
- **Modul:** Reports (Profit & Loss, Balance Sheet), Finance (Overview, Journals), Dashboard
- **Langkah reproduksi:**
  1. Reset Data di Pengaturan.
  2. Buat event WD001, catat kontrak, DP Rp 25.500.000, pelunasan Rp 59.500.000, biaya (consumable, rental, direct cost, aset), lalu Complete Service.
  3. Buka Reports → Profit & Loss, Balance Sheet; Finance → Overview, Journals.
- **Hasil diharapkan:** Laba Rugi menampilkan pendapatan Rp 85.000.000, HPP Rp 22.875.000, laba kotor Rp 62.125.000; Neraca menampilkan kas Rp 185.500.000 (dan berubah menjadi Rp 193.500.000 setelah DP EN002), liabilitas/ekuitas yang seimbang dengan angka nyata; Finance Overview menampilkan Recognized Revenue dan HPP yang sama dengan laporan By Event.
- **Hasil aktual:** Profit & Loss: Revenue Rp 0, HPP Rp 0, Gross Profit Rp 0, Net Profit Rp 0. Balance Sheet: Total Assets Rp 0, Total Liabilitas Rp 0, Total Ekuitas Rp 0, dengan banner "Assets = Liabilities + Equity (balanced) Rp 0 = Rp 0 + Rp 0" padahal saldo kas nyata Rp 193.500.000. Finance Overview: Recognized Revenue Rp 0, HPP Rp 0, Gross Profit Rp 0, Margin —, padahal Reports → By Event menampilkan Recognized Revenue Rp 85.000.000 dan HPP Rp 22.875.000. Journals kosong (0 entri) karena transaksi tidak membuat jurnal otomatis, dan `getProfitLoss`/`getBalanceSheet` hanya membaca `journalEntries`.
- **Keparahan:** Critical — laporan keuangan utama menyesatkan dan neraca memberi klaim "balanced" yang palsu.
- **Screenshot:** `docs/screenshots/BETA-001_laporan_laba_rugi_nol.png`

### BETA-002 — HPP yang diakui tidak diperbarui saat biaya ditambah setelah Complete Service
- **Tanggal:** 29 Des 2026
- **Modul:** Event (Actuals & COGS, Complete Service), Reports (By Event)
- **Langkah reproduksi:**
  1. WD001 sudah Completed dengan HPP Rp 21.625.000.
  2. Tambah consumable "Calla Lily Putih (beli mendadak)" Rp 1.250.000 di tab Items & Rentals.
  3. Buka tab Actuals & COGS lalu Reports → By Event.
  4. Ulangi pola di EN003: Complete Service (HPP Rp 1.700.000), lalu tambah Direct Cost "Biaya tambahan setelah HPP diakui" Rp 800.000 di tab Actuals & COGS.
- **Hasil diharapkan:** HPP yang diakui (field `actualHpp` dan Reports) otomatis mengikuti biaya aktual terbaru, atau ada peringatan/penanda bahwa HPP beku dan perlu dihitung ulang.
- **Hasil aktual:** Setelah consumable ditambah, tab Actuals WD001 menampilkan Actual COGS Rp 22.875.000 (margin 73,1%), tetapi field `actualHpp` dan Reports → By Event masih Rp 21.625.000. Setelah Undo Complete + Complete ulang, Reports baru ikut menjadi Rp 22.875.000. Pada EN003, setelah Direct Cost Rp 800.000 ditambahkan, tab Actuals menampilkan Rp 2.500.000 (margin 87,5%) sementara `actualHpp` dan Reports tetap Rp 1.700.000 (margin 91,5%). Total Recognized COGS di Reports Rp 24.575.000, sedangkan jumlah HPP aktual ketiga event Rp 25.375.000.
- **Keparahan:** High — laba kotor dan margin di laporan resmi lebih tinggi dari kenyataan; dua layar dalam aplikasi saling bertentangan.
- **Screenshot:** `docs/screenshots/BETA-002_laporan_by_event.png`

### BETA-003 — Pembatalan event dengan DP: DP hangus tidak dilaporkan, tetap jadi liabilitas, reservasi tidak dilepas
- **Tanggal:** 29 Des 2026
- **Modul:** Event (Cancel Event, Invoices & Payments, Items & Rentals), Purchasing (Rentals), Assets, Reports, Finance
- **Langkah reproduksi:**
  1. Buat EN002 (Engagement, kontrak Rp 40.000.000), Confirm Contract, catat DP Rp 8.000.000 (24 Jul 2026, Bank BCA).
  2. Tambah budget line, consumable Rp 3.000.000, direct cost Rp 4.200.000, rental vendor RO202612002 Rp 6.000.000 (deposit Rp 1.000.000), dan reservasi aset (2 usage).
  3. Klik Cancel Event (DP Forfeited) → Confirm.
  4. Cek tab Invoices & Payments, Items & Rentals, Assets → Reservation & Usage, Purchasing → Rentals/Overview, Reports → By Event & Profit & Loss, Finance → Overview.
  5. Klik Undo Cancel Event, cek apakah reservasi berubah, lalu Cancel lagi.
- **Hasil diharapkan:** DP hangus Rp 8.000.000 tercatat sebagai pendapatan pembatalan di laporan (bukan pendapatan event dan bukan HPP); liabilitas DP Rp 8.000.000 dihapus karena sudah menjadi hak bisnis; biaya WIP yang hangus dibebankan terpisah dan terlihat; reservasi aset dan rental dilepas sehingga aset tersedia untuk event lain; rental tidak lagi dihitung aktif.
- **Hasil aktual:** `cancellationRevenue` Rp 8.000.000 tersimpan di record event, tetapi tidak tampil di Reports → By Event (kolom hanya Contract, Recognized Revenue, HPP, Margin; EN002 tampil Rp 0 / Rp 0 / —), tidak ada di Profit & Loss (Revenue Rp 0), dan tidak ada di Finance Overview. Tab Invoices & Payments EN002 masih menampilkan "DP Received (Liability) Rp 8.000.000", Payment Status masih "Partial", dan Payment Schedule masih "Unpaid". Reservasi aset EN002 tetap `conflict` (qty 4) dan `reserved` (qty 3) di Assets, rental RO202612002 tetap `reserved`, Purchasing Overview masih menghitung "Active Rentals 2 rental" dengan 0 in progress. Setelah Undo Cancel, status aset/rental tidak berubah sama sekali (deskripsi aksi menyebut "Reservations are released"). Biaya EN002 (consumable, direct cost, rental) tidak masuk HPP (sesuai), tetapi juga tidak ada catatan beban WIP hangus di laporan mana pun.
- **Keparahan:** High — pendapatan pembatalan hilang dari laporan, liabilitas salah saji, dan aset tetap terkunci oleh event yang sudah batal.
- **Screenshot:** `docs/screenshots/BETA-007_aset_bentrok_jadwal.png` (menunjukkan usage EN002 masih Conflict/Reserved setelah event dibatalkan)

### BETA-004 — Tanggal rencana aset default hari ini, tersembunyi, tidak bisa diedit; deteksi bentrok memakai tanggal rencana sehingga salah
- **Tanggal:** 29 Des 2026
- **Modul:** Assets (Reservation & Usage), Event (Items & Rentals → Asset Reservation & Usage)
- **Langkah reproduksi:**
  1. Di WD001 → Items & Rentals, klik Add Asset. Baris baru otomatis memakai AST001 qty 1, status Reserved, tanpa field tanggal rencana.
  2. Isi kolom "Keluar (aktual)" 21 Agu 2026 dan "Kembali (aktual)" 23 Agu 2026 lewat sel tanggal inline.
  3. Buka Assets → Reservation & Usage untuk melihat kolom Rencana.
  4. Tambah usage kedua AST001 untuk WD001 dengan rencana 21–23 Agu 2026 lewat form Add Asset Usage (qty 2).
  5. Bandingkan status bentrok yang dihasilkan.
- **Hasil diharapkan:** Tanggal rencana mengikuti tanggal event (21–23 Agu 2026) atau bisa diisi/diedit; status otomatis menjadi Returned saat tanggal kembali diisi; deteksi bentrok memakai periode pemakaian yang benar.
- **Hasil aktual:** Usage yang dibuat lewat tombol Add Asset di event tersimpan dengan `startDate`/`endDate` = 29 Des 2026 (hari ini) walaupun aktual keluar/kembali 21–23 Agu 2026. Kolom Rencana di Assets menampilkan "29 Des 2026 – 29 Des 2026", dan tanggal rencana tidak bisa diedit dari event maupun dari form (form hanya untuk membuat usage baru). Setelah tanggal kembali diisi, status tetap "Reserved" (baru berubah setelah status dipilih manual ke Returned). Ketika usage kedua WD001 (rencana 21–23 Agu, qty 2) dibuat, sistem menandai usage itu dan usage EN002 (qty 4) sebagai "Conflict" terhadap kapasitas 4 unit, tetapi usage WD001 pertama (qty 1, aktual 21–23 Agu) tidak dihitung karena rencananya 29 Des. Usage EN002 juga masih tercatat `reserved` qty 3 untuk 29 Des walau eventnya sudah dibatalkan.
- **Keparahan:** High — pengendalian bentrok aset (inti bisnis rental/dekorasi) tidak dapat dipercaya dan tanggal rencana tidak bisa dikoreksi pengguna.
- **Screenshot:** `docs/screenshots/BETA-007_aset_bentrok_jadwal.png`

### BETA-005 — Return rental & settlement deposit tidak lengkap; tidak ada return sebagian
- **Tanggal:** 29 Des 2026
- **Modul:** Purchasing → Rentals (Record Return & Deposit Settlement), Finance
- **Langkah reproduksi:**
  1. Buka RO202612001 (WD001, total Rp 9.500.000, deposit Rp 2.000.000, item "Tenda Roder 6x6 + 100 kursi Tiffany + panggung 6x4", qty 1).
  2. Klik Record Return. Isi Return Date 23 Agu 2026, Item Condition Good, Deposit Deduction Rp 350.000, Notes "1 tiang bengkok sehingga dipotong dari deposit". Simpan.
  3. Cek halaman rental, daftar Purchasing → Rentals, Finance → Overview / Payables & Deposits, dan localStorage (`rentalOrders`, `vendorDeposits`, `vendorBills`, `cashTransactions`).
- **Hasil diharapkan:** Nominal potongan deposit Rp 350.000 tersimpan, sisa deposit Rp 1.650.000 tercatat dikembalikan, tanggal kembali tersimpan, kerugian/penyusutan akibat kerusakan tercatat, deposit vendor (Rp 2.000.000 untuk WD001 dan Rp 1.000.000 untuk EN002) muncul sebagai aset "Uang Jaminan Vendor" dan "Open Vendor Deposits" di Finance. Untuk pengembalian sebagian (misal 100 kursi kembali dulu, tenda menyusul) harus bisa dicatat per item/qty.
- **Hasil aktual:** Order tersimpan dengan `status: returned`, `depositStatus: deducted`, `returnCondition: good`, `returnNotes` terisi, tetapi tidak ada field nominal potongan (`deduction` tidak tersimpan di mana pun) dan tidak ada field `returnDate`. `vendorDeposits`, `vendorBills`, dan transaksi kas untuk deposit semuanya kosong. Finance Overview menampilkan "Open Vendor Deposits Rp 0 held"; halaman vendor VND001 menampilkan "Open Payables Rp 0 · 0 vendor deposits". Halaman rental hanya menampilkan "Vendor Deposits Rp 2.000.000 Deducted" tanpa angka potongan. Form hanya punya satu status untuk seluruh order (tidak bisa return sebagian per item/qty), dan kondisi "Good" tidak dikaitkan dengan catatan tiang bengkok.
- **Keparahan:** Medium — informasi keuangan deposit hilang dan return sebagian (skenario SK-03) tidak dapat dicatat.
- **Screenshot:** —

### BETA-006 — Status jadwal pembayaran tidak diperbarui; DP bukan customer deposit; piutang tidak dihitung
- **Tanggal:** 29 Des 2026
- **Modul:** Event (Invoices & Payments, Contract & Terms), Finance
- **Langkah reproduksi:**
  1. WD001: catat DP Rp 25.500.000 (14 Jul 2026) lalu pelunasan Rp 59.500.000 (20 Agu 2026).
  2. Buka tab Contract & Terms dan Invoices & Payments.
  3. EN002: catat DP Rp 8.000.000, lalu batalkan event.
  4. EN003: Complete Service dengan kontrak Rp 25.000.000 tanpa pembayaran; buka tab Invoices & Payments.
- **Hasil diharapkan:** Term DP dan Pelunasan berubah menjadi Paid sesuai pembayaran; DP tercatat di `customerDeposits` sampai diakui; event Completed yang belum dibayar menampilkan piutang Rp 25.000.000; event batal tidak lagi menampilkan DP sebagai liabilitas.
- **Hasil aktual:** WD001 Payment Status "Paid", totalPaid Rp 85.000.000, tetapi kedua term di Payment Schedule tetap "Unpaid". EN002 DP Rp 8.000.000 tercatat di kas, namun `customerDeposits` kosong (0 baris), dan setelah pembatalan tab Invoices & Payments masih menampilkan "DP Received (Liability) Rp 8.000.000". EN003 Completed dengan totalPaid Rp 0 menampilkan "Accounts Receivable Rp 0" dan `customerInvoices` kosong, padahal kontrak Rp 25.000.000 belum dibayar.
- **Keparahan:** Medium — status pembayaran, deposit, dan piutang tidak dapat dipakai untuk penagihan.
- **Screenshot:** —

### BETA-007 — Edit kontrak setelah Completed mengubah Contract Value tanpa memperbarui Recognized Revenue
- **Tanggal:** 29 Des 2026
- **Modul:** Event (Edit Event), Reports (By Event)
- **Langkah reproduksi:**
  1. EN003 sudah Completed dengan Contract Value Rp 20.000.000 (Recognized Revenue Rp 20.000.000).
  2. Klik Edit Event, ubah Contract Value menjadi Rp 25.000.000, simpan.
  3. Buka tab Contract & Terms dan Reports → By Event.
- **Hasil diharapkan:** Perubahan kontrak setelah pengakuan pendapatan ditolak, atau membuat versi kontrak baru dan menghitung ulang pendapatan yang diakui, atau minimal memberi peringatan.
- **Hasil aktual:** `contractValue` berubah menjadi Rp 25.000.000, `recognizedRevenue` tetap Rp 20.000.000, `actualHpp` tetap. Reports menampilkan Contract Value Rp 25.000.000 dan Recognized Revenue Rp 20.000.000 pada baris yang sama tanpa penjelasan; `paymentStatus` dihitung ulang dari kontrak baru. Edit Event tidak membuat `contractVersions` baru.
- **Keparahan:** Medium — selisih kontrak vs pendapatan diakui tidak terlacak.
- **Screenshot:** `docs/screenshots/BETA-002_laporan_by_event.png` (baris EN003)

### BETA-008 — Customer duplikat diterima
- **Tanggal:** 29 Des 2026
- **Modul:** Event → Customers
- **Langkah reproduksi:**
  1. Tambah customer "Ratna & Dimas", telepon 0812-3344-5566.
  2. Tambah lagi customer dengan nama dan telepon yang sama persis.
- **Hasil diharapkan:** Ditolak atau muncul peringatan duplikat dan opsi memakai data yang sudah ada.
- **Hasil aktual:** Tersimpan dua record terpisah (`cust1798556318801` dan `cust1798557360045`), masing-masing dengan Total Contract Value berbeda (Rp 85.000.000 dan Rp 0), sehingga laporan per customer berpotensi terpecah.
- **Keparahan:** Medium
- **Screenshot:** —

### BETA-009 — Baris placeholder langsung tersimpan permanen; tanggal default hari ini
- **Tanggal:** 29 Des 2026
- **Modul:** Event (Budget, Items & Rentals, Actuals & COGS)
- **Langkah reproduksi:**
  1. Di tab Budget klik Add Item lalu tinggalkan tanpa diisi (atau langsung pindah tab).
  2. Di tab Items & Rentals klik Add Consumable; di tab Actuals & COGS klik Add Direct Cost.
  3. Lihat isi localStorage.
- **Hasil diharapkan:** Baris baru hanya tersimpan setelah diisi/dikonfirmasi, atau minimal tidak masuk perhitungan sebelum lengkap; tanggal default mengikuti tanggal event.
- **Hasil aktual:** Baris "New budget item" (kategori Bahan Consumables, baseline 0), "Barang baru" (kategori & satuan kosong, budget line pertama), dan "Biaya baru" langsung tersimpan permanen di `events[].budgetLines/consumables/directCosts` sejak detik tombol diklik. Semua tanggal default = 29 Des 2026 (hari ini), bukan tanggal event (21–23 Agu 2026 untuk WD001, 11–13 Sep 2026 untuk EN002, 1–3 Okt 2026 untuk EN003), sehingga transaksi biaya event Agustus tercatat bertanggal Desember.
- **Keparahan:** Medium
- **Screenshot:** —

### BETA-010 — Periode laporan di-hardcode Juli 2026
- **Tanggal:** 29 Des 2026
- **Modul:** Reports (Profit & Loss, Balance Sheet, Cash Flow), Finance Overview
- **Langkah reproduksi:**
  1. Buat transaksi event bertanggal Agustus–Oktober 2026.
  2. Buka Reports → Profit & Loss, Balance Sheet, Cash Flow; Finance → Overview.
- **Hasil diharapkan:** Ada pilihan periode/bulan, atau laporan memakai periode berjalan yang sesuai tanggal transaksi.
- **Hasil aktual:** Profit & Loss selalu memanggil `getProfitLoss(db, "2026-07")`, Balance Sheet `getBalanceSheet(db, "2026-07-31")`, dan label "Balance as of Jul 31, 2026"/"July 2026 period" tetap muncul; tidak ada kontrol periode di UI. Penerimaan pelunasan 20 Agu 2026 dan transaksi Agustus–Oktober tidak akan pernah masuk Laba Rugi periode mana pun.
- **Keparahan:** Low (terkait erat dengan BETA-001)
- **Screenshot:** `docs/screenshots/BETA-001_laporan_laba_rugi_nol.png`

---

## Ringkasan Skenario

### SK-01 — Happy path wedding lengkap (WD001, Ratna & Dimas) — **Berjalan, dengan temuan BETA-002/006**
| Komponen | Nilai |
|---|---|
| Kontrak (versi 1, 10 Jul 2026) | Rp 85.000.000 (DP Rp 25.500.000 jatuh tempo 15 Jul, Pelunasan Rp 59.500.000 jatuh tempo 20 Agu) |
| Budget line (5) | Jasa Florist 25.000.000; Bahan Consumables 18.000.000; Rental Barang 12.000.000; Upah Kru 6.000.000; Transportasi 3.000.000 (total baseline & revisi Rp 64.000.000; catatan: field "Baseline Budget" event diisi 55.000.000 sehingga tidak sama dengan total budget line) |
| Consumable | Rose Avalanche 60cm 15 ikat Rp 3.750.000; Calla Lily Putih 5 ikat Rp 1.250.000 (ditambah setelah complete) |
| Rental vendor (Tenda Jaya Abadi, RO202612001) | Rp 9.500.000, deposit Rp 2.000.000, 21–23 Agu 2026, sudah Returned (potongan Rp 350.000 tidak tersimpan) |
| Direct cost | Upah 4 kru + loader Rp 4.500.000; Sewa pick-up Rp 1.200.000 |
| Aset dipakai | AST001 qty 1 → Rp 1.800.000; AST002 qty 100 → Rp 375.000; AST003 qty 10 → Rp 500.000 (total aset Rp 2.675.000) |
| DP & pelunasan | Rp 25.500.000 (14 Jul 2026, Bank BCA) + Rp 59.500.000 (20 Agu 2026) = Rp 85.000.000, status Paid |
| Complete Service | Recognized Revenue Rp 85.000.000; HPP awal Rp 21.625.000 (margin 74,6%) |
| Setelah biaya tambahan | HPP aktual tab Rp 22.875.000 (margin 73,1%); Reports baru benar setelah Undo + Complete ulang |
| Verifikasi laporan | Reports → By Event benar; Profit & Loss, Balance Sheet, Finance Overview salah (BETA-001) |

### SK-02 — Event batal setelah DP (EN002, Nadia & Fajar) — **Sebagian sesuai, temuan BETA-003**
- Kontrak Rp 40.000.000; DP Rp 8.000.000 (24 Jul 2026) → `dpReceived` 8.000.000, `totalPaid` 8.000.000, Payment Status Partial.
- Biaya tercatat sebelum batal: consumable Rp 3.000.000, direct cost Rp 4.200.000, rental Rp 6.000.000 (deposit Rp 1.000.000) → total PDP Rp 13.200.000.
- Setelah Cancel Event: `operationalStatus` Cancelled, `recognizedRevenue` 0, `actualHpp` 0, `cancellationRevenue` 8.000.000.
- **Sesuai aturan:** DP hangus tidak dicatat sebagai pendapatan event (Recognized Revenue Rp 0) dan biaya EN002 tidak masuk HPP (Reports HPP Rp 0).
- **Temuan:** cancellationRevenue tidak muncul di laporan mana pun; DP masih tampil sebagai liabilitas di tab Invoices & Payments; reservasi aset (2 usage) dan rental RO202612002 tidak dilepas; status pembayaran tetap Partial; biaya WIP hangus tidak tercatat sebagai beban terpisah.

### SK-03 — Aset bentrok jadwal dan rental dikembalikan sebagian — **Temuan BETA-004/005**
- Aset yang diimpor (CSV): AST001 Rangka Tenda 6x6 qty 4 Rp 18.000.000 (durasi 10); AST002 Kursi Tiffany Gold qty 100 Rp 7.500.000 (durasi 20); AST003 Standing Flower Putih qty 10 Rp 4.000.000 (durasi 8); AST004 Panggung Kayu 6x4 qty 1 Rp 8.000.000 (durasi 15); AST005 Karpet Merah 6x4 qty 12 Rp 2.400.000 (durasi 12). Total perolehan Rp 39.900.000 (sesuai laporan Aset).
- Biaya per pemakaian: AST001 Rp 1.800.000; AST002 Rp 375.000; AST003 Rp 500.000; AST005 Rp 200.000.
- **Bentrok:** usage WD001 kedua (AST001 qty 2, rencana 21–23 Agu) dan usage EN002 (AST001 qty 4, rencana 21–23 Agu) ditandai Conflict (total 6 > kapasitas 4). Namun usage WD001 pertama (aktual 21–23 Agu) tidak ikut dihitung karena rencananya tersimpan 29 Des 2026. Setelah usage WD001 pertama ditandai Returned, usage EN002 qty 4 dan usage WD001 kedua tetap Conflict (6 > 4), dan usage EN002 qty 3 (rencana 29 Des) tetap Reserved walau event sudah dibatalkan. Halaman Assets menampilkan banner "Reservation Schedule Conflict Warning" berisi catatan kedua booking.
- **Rental kembali sebagian:** form Record Return hanya mendukung status seluruh order (Returned), tidak ada qty/line yang dikembalikan; potongan deposit Rp 350.000 tidak tersimpan nominalnya; `returnDate` tidak tersimpan; deposit vendor tidak tercatat di Finance.

---

## Hal yang Berjalan Baik (Terverifikasi)
- Reset Data di Pengaturan benar-benar mengosongkan localStorage (`renc:db:v1` hilang) dan mengembalikan seed CoA, kategori biaya, kategori barang, satuan, dan lokasi.
- CRUD Customer, Event, Vendor, dan import aset CSV berjalan; kode aset otomatis AST001–AST005; kode event WD001/EN002/EN003.
- Perhitungan HPP per budget line di tab Budget dan Actuals & COGS konsisten dengan rumus `budgetLineActual` + `eventAssetCost` (mis. WD001 Rp 22.875.000 = 5.000.000 + 9.500.000 + 4.500.000 + 1.200.000 + 2.675.000).
- Baris "Pemakaian Aset" sintetis muncul di tab Actuals & COGS; catatan biaya aset muncul di tab Budget.
- Hapus budget line diblokir saat masih dipakai consumable/direct cost/rental (tombol nonaktif pada baris Bahan Consumables dan Rental Barang).
- Complete Service mengisi Recognized Revenue dari versi kontrak terakhir dan membekukan `actualHpp`; Undo Complete Service mengosongkan keduanya.
- Deteksi bentrok `markConflicts` berfungsi secara matematis terhadap qty dan rentang tanggal rencana (total 4+2 > kapasitas 4 → Conflict), hanya sumber tanggal rencananya yang bermasalah (BETA-004).
- Laporan By Event menampilkan Contract Value, Recognized Revenue, HPP, dan Margin dengan benar untuk event Completed (WD001 73,1%; EN003 91,5% memakai HPP beku).
- Export tombol tersedia di tiap tab laporan (tidak diuji isi unduhannya).

---

## Data Sesi Ditinggalkan untuk Review User

Data di localStorage (`renc:db:v1`) **tidak di-reset** di akhir sesi, sesuai instruksi, agar user dapat memeriksa hasilnya di browser yang sama. Isi ringkas:

- **Customer (4):** Ratna & Dimas (asli, Rp 85.000.000), Nadia & Fajar, Ratna & Dimas (duplikat sengaja, BETA-008), Bima & Sinta (uji edge).
- **Event (3):**
  - `WD001` Ratna & Dimas — Wedding, 22 Agu 2026, **Completed**, Paid. Kontrak Rp 85.000.000, DP Rp 25.500.000, pelunasan Rp 59.500.000, `actualHpp` Rp 22.875.000, 5 budget line, 2 consumable, 2 direct cost, 3 asset usage Returned + 1 usage Conflict (qty 2, booking kedua), rental RO202612001 Returned/Deducted.
  - `EN002` Nadia & Fajar — Engagement, 12 Sep 2026, **Cancelled**, Partial. Kontrak Rp 40.000.000, DP Rp 8.000.000 hangus (`cancellationRevenue` 8.000.000), `actualHpp` 0, 3 budget line, 1 consumable (3.000.000), 1 direct cost (4.200.000), rental RO202612002 masih Reserved, 2 asset usage (Conflict qty 4, Reserved qty 3).
  - `EN003` Bima & Sinta (uji edge) — Engagement, 3 Okt 2026, **Completed**, Unpaid. Kontrak diedit menjadi Rp 25.000.000, Recognized Revenue Rp 20.000.000, `actualHpp` Rp 1.700.000 (HPP aktual Rp 2.500.000), 1 budget line baseline Rp 0, 1 consumable (1.500.000), 1 direct cost (800.000), 1 asset usage AST005 Karpet (Rp 200.000).
- **Aset (5):** AST001–AST005 hasil impor CSV `assets.csv` (lihat berkas di workspace agen).
- **Asset usage (7):** 3 returned (WD001), 2 conflict + 1 reserved (EN002), 1 reserved/conflict booking kedua (WD001), 1 reserved (EN003).
- **Rental (2):** RO202612001 (Returned, deposit Deducted), RO202612002 (Reserved, milik event batal).
- **Vendor (2):** VND001 Tenda Jaya Abadi (rental), VND002 Pasar Bunga Lembang (florist).
- **Kas (3 transaksi):** DP WD001 Rp 25.500.000, Pelunasan WD001 Rp 59.500.000, DP EN002 Rp 8.000.000; akun Bank BCA (saldo awal 150.000.000) dan Kas Operasional (saldo awal 10.000.000).
- **Kosong:** `journalEntries`, `customerDeposits`, `customerInvoices`, `vendorDeposits`, `vendorBills`, `purchaseOrders`, `receipts`, `accountingPeriods`, `maintenanceJobs`, `depreciationEntries`, `recoveryTargets`.
- **Total kas bersih menurut transaksi:** Rp 160.000.000 + Rp 33.500.000 = Rp 193.500.000 (Bank BCA Rp 183.500.000, Kas Rp 10.000.000).

File pendukung:
- `docs/screenshots/BETA-001_laporan_laba_rugi_nol.png`
- `docs/screenshots/BETA-002_laporan_by_event.png`
- `docs/screenshots/BETA-006_item_dan_rental.png`
- `docs/screenshots/BETA-007_aset_bentrok_jadwal.png`
- CSV impor aset: `C:\Users\aditi\OpenBot\Agents\agent-427750d8-49b7-4ce7-b3e2-38a69d7ad890\beta\assets.csv`

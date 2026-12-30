# TEST LOG 6 — Rencana Dekorasi (Verifikasi Perbaikan BETA-049, BETA-050, BETA-044, BETA-046 + Regresi BETA-021..048)

- Tanggal sesi: 30 Desember 2026 (WIB)
- Penguji: BETA (End-to-End Beta Tester)
- Aplikasi: Rencana Dekorasi, http://localhost:3000 (dev server lokal)
- Acuan: `docs/test/TEST_LOG_5.md`, `docs/HANDOFF_FE.md`
- Kode aplikasi tidak diubah. Tidak ada commit/push. `docs/obsolete/*` tidak disentuh.
- Data uji ditinggalkan di localStorage `renc:db:v1` (tidak di-reset di akhir sesi). Satu tab browser sehat dibiarkan terbuka.
- Screenshot bukti: `docs/test/screenshots/BETA6_laba_rugi.png`, `BETA6_neraca.png`, `BETA6_by_event.png`, `BETA6_jurnal.png`, `BETA6_aging.png`, `BETA6_assets.png`, `BETA6_dashboard.png`, `BETA6_payables.png`.

> **Catatan integritas:** data dibangun dari nol setelah Reset Data. Pada percobaan impor aset pertama saya memakai CSV buatan sendiri yang salah susun sehingga kode AST034 tidak sesuai skenario; data di-reset sekali lagi lalu dibangun ulang memakai `work/assets_beta4.csv` (85 aset) + AST086 via form. Semua angka di laporan ini berasal dari build final tersebut. Uji destruktif (Cancel/Undo Cancel 3 siklus, event Inquiry WD002, edit baseline sementara) dipulihkan/dihapus setelah uji; keadaan akhir diverifikasi ulang (103.398 byte, hash `-1962954436`).

---

## 1. Ringkasan Sesi

Fokus Test 6 adalah memverifikasi perbaikan setelah Test 5:
1. **BETA-049 (High)** — Cancel Event pada event Completed lalu Undo Cancel, 3 siklus berturut-turut, plus Cancel pada event yang belum Completed.
2. **BETA-050 (Medium)** — Dashboard Nov 2026: badge Margin dan baris Gross margin sama-sama 24,2%; periode Okt tanpa pendapatan menampilkan "—" tanpa NaN; tab Finance ikut dicek.
3. **BETA-044 sisa** — setelah Revise Contract naik ke Rp 80 jt, Payment tetap Paid dan kedua termin (DP & Pelunasan) tetap Paid.
4. **BETA-046 sisa** — receipt accrued RC202611001 Rp 850.000 → tombol Bill → billed + auto vendor bill → dibayar via VendorPaymentDialog sampai Paid, jurnal reclass Dr 2300 / Cr 2200, HPP tidak berubah, Neraca seimbang.
5. Regresi BETA-021..048 yang relevan + konsistensi laporan + stabilitas 2 tab + ekspor CSV.

**Hasil:** keempat perbaikan **berfungsi**. Ditemukan **1 temuan baru Low (BETA-051)** terkait UX dialog hapus rental yang sudah dibayar (konfirmasi muncul dulu, baru ditolak alert).

---

## 2. Data yang Dibuat (build final)

| Koleksi | Jumlah | Keterangan |
|---|---|---|
| Customers | 1 | Ayu & Reza (0812-3456-7890, Jl. Dago Asri No. 8 Bandung) |
| Vendors | 10 | VND001–VND010, 10 kategori |
| Assets | 86 | 85 dari `assets_beta4.csv` (AST001–AST085, total perolehan Rp 143.635.000) + AST086 Panel Bunga Akrilik 2x2m via form (Dekorasi, Rp 6.500.000, qty 1, durasi 10, useful life 24, lokasi Gudang Soreang, perolehan 15 Jan 2026, monthlyDepreciation Rp 270.833,33). Total perolehan **Rp 150.135.000** |
| Events | 1 (final) | WD001 Wedding Ayu & Reza, 21 Nov 2026, venue The Trans Luxury Hotel Grand Ballroom Bandung, kontrak Rp 75 jt → revisi v2 Rp 80 jt |
| Budget line | 7 | total baseline Rp 66.000.000 (target Rp 75.000.000) |
| Pemakaian aset | 12 | AST034 q2, AST033 q3, AST035 q2, AST065 q1, AST066 q1, AST059 q1, AST056 q6, AST009 q1, AST010 q1, AST021 q1, AST023 q1, AST041 q1; keluar 18–19 Nov, kembali 23–24 Nov, kondisi Good; HPP aset **Rp 3.382.944,44** |
| Consumable | 1 | Kain Shifon, Kawat, Lem & Lakban, 20 Nov 2026, qty 3 buah, Rp 2.850.000 |
| Direct cost | 7 | total Rp 11.200.000 |
| Rental | 7 | total Rp 38.000.000, deposit Rp 4.550.000; semua returned; 3 deducted (350rb, 150rb, 100rb = Rp 600rb), 2 returned (deposit 500rb & 300rb), 2 tanpa deposit; refund total Rp 3.950.000 |
| PO / Receipt | 1 / 1 | PO202611001 (Bengkel Besi Sinar Jaya, 10 batang × Rp 85.000 = Rp 850.000, 10 Nov 2026) → RC202611001 (12 Nov 2026, accrued) → **billed** 25 Nov 2026 invoice INV-BSSJ-2026-1112 → **paid** 26 Nov 2026 |
| Vendor bill | 16 | 7 VB-RO (Rp 38.000.000) + 7 TAG-WD001-D01..D07 (Rp 11.200.000) + TAG-WD001-C01 (Rp 2.850.000) + INV-BSSJ-2026-1112 (Rp 850.000) = Rp 52.900.000; **semua Paid** |
| Customer invoice / DP | 1 / 1 | INV-WD001 Rp 75 jt paid; DP Rp 30 jt applied |
| Jurnal | 64 | Dr = Cr Rp 416.557.555,54; Sep 2, Okt 1, Nov 61; tanpa nomor ganda; saldo awal J2026090001 tgl 1 Sep 2026 |
| Depresiasi / Recovery | 2 / 1 | Okt & Nov 2026 @ Rp 270.833,33 (AST086, notes tersimpan); target AST034 Rp 22 jt, 36 pakai, tarif 611.111 → akumulasi Rp 611.111 (3%), sisa Rp 21.388.889 |
| Kas | 28 transaksi | BCA Operasional Rp 36.500.000, Mandiri Rp 0, Kas Kecil Rp 0 (total Rp 36.500.000, tidak ada minus) |

**Alur yang dijalankan:** Reset → customer → 10 vendor → 85 aset CSV + AST086 form → event WD001 → kontrak v1 + termin (DP 30 jt due 22 Sep, Pelunasan 45 jt due 14 Nov) → Confirm Contract → DP 30 jt (20 Sep, BCA, ref TRF-BCA-0920-WD001) + Pelunasan 45 jt (12 Nov, BCA, ref TRF-BCA-1112-WD001) → 7 budget line → 12 pemakaian aset → 1 consumable → 7 direct cost → 7 rental + deposit + retur (potongan/refund) → 15 bill dibayar lunas → PO202611001 + RC202611001 accrued → Complete Service 21 Nov 2026 → Run Depreciation Okt & Nov → target Cost Recovery AST034 → Revise Contract v2 Rp 80 jt (25 Nov) → **Bill receipt RC202611001 → bayar bill receipt** → verifikasi laporan.

---

## 3. Hasil Verifikasi Perbaikan Utama

### 3.1 BETA-049 — Cancel + Undo Cancel pada event Completed (High)

**Skenario:** WD001 Completed (rev 75 jt, HPP 56.882.944,44, invoice paid, DP applied, 64 jurnal, 16 bill paid) → Cancel Event → Undo Cancel Event, diulang **3 siklus** (Cancel1→Undo1, Cancel2→Undo2, Cancel3→Undo3).

| Tahap | Status | recognizedRevenue | recognizedDate | actualHpp | Payment | Termin | Invoice | DP | Jurnal | Dr=Cr |
|---|---|---|---|---|---|---|---|---|---|---|
| Sebelum | Completed | 75.000.000 | 2026-11-21 | 56.882.944,44 | Paid | DP Paid · Pelunasan Paid | INV-WD001 paid | applied 30 jt | 64 | Rp 416.557.555,54 |
| Cancel 1 | Cancelled | 0 | — | 56.882.944,44 | Paid | DP Paid · Pelunasan Partial | (kosong) | forfeited 30 jt | 65 | Rp 296.557.555,54 |
| Undo 1 | **Completed** | **75.000.000** | **2026-11-21** | **56.882.944,44** | **Paid** | DP Paid · Pelunasan Paid | **INV-WD001 paid 75 jt** | **applied 30 jt** | **64** | Rp 416.557.555,54 |
| Cancel 2 | Cancelled | 0 | — | 56.882.944,44 | Paid | DP Paid · Pelunasan Partial | (kosong) | forfeited 30 jt | 65 | Rp 296.557.555,54 |
| Undo 2 | Completed | 75.000.000 | 2026-11-21 | 56.882.944,44 | Paid | DP Paid · Pelunasan Paid | INV-WD001 paid 75 jt | applied 30 jt | 64 | Rp 416.557.555,54 |
| Cancel 3 | Cancelled | 0 | — | 56.882.944,44 | Paid | DP Paid · Pelunasan Partial | (kosong) | forfeited 30 jt | 65 | Rp 296.557.555,54 |
| Undo 3 | Completed | 75.000.000 | 2026-11-21 | 56.882.944,44 | Paid | DP Paid · Pelunasan Paid | INV-WD001 paid 75 jt | applied 30 jt | 64 | Rp 416.557.555,54 |

- **Idempoten:** ketiga siklus menghasilkan angka identik; tidak ada nomor jurnal ganda (`new Set(numbers).size === 64`); jumlah transaksi kas tetap 28 (tidak ada refund ganda — semua rental sudah returned sebelum Cancel); `recognitionBeforeCancel` terisi saat Cancelled dan dihapus (`undefined`) setelah Undo.
- **Cancel event belum Completed:** dibuat event sementara WD002 (Inquiry, Rp 15 jt, 12 Des 2026), lalu Confirm Contract → Cancelled. Saat Cancelled: `recognizedRevenue 0`, `cancellationRevenue 0` (DP belum ada), `recognitionBeforeCancel` tidak terisi, jurnal tetap 64, kas tetap 28. Undo Cancel → kembali **Confirmed**, `recognizedRevenue 0`, `actualHpp 0`, `paymentStatus Unpaid`, jurnal tetap 64. Event WD002 dihapus dengan memulihkan snapshot sebelum uji.
- **Status:** **SUDAH BENAR** (High → ditutup).

### 3.2 BETA-050 — Dua angka margin Dashboard (Medium)

| Layar | Sebelum (Test 5) | Sesudah (Test 6) |
|---|---|---|
| Dashboard Nov — kartu Gross Profit | badge "Margin 24,2%", baris "Gross margin 23%" | badge **"Margin 24,2%"**, baris **"Gross margin 24,2%"**, Gross Profit Rp 18.117.056, Contract Value Rp 80.000.000 |
| Dashboard Nov — tab Finance | badge "Margin 24,2%", baris "Gross margin 24,2%" (format beda) | badge **"Margin 24,2%"**, baris **"Gross margin 24,2%"** (format sama), Gross Profit Rp 18.117.056, HPP Rp 56.882.944, Recognized Revenue Rp 75.000.000 |
| Dashboard Okt 2026 (tanpa pendapatan) | — | badge **"Margin —"**, baris **"Gross margin —"**, Gross Profit Rp 0, tanpa NaN |

- **Status:** **SUDAH BENAR** (Medium → ditutup).

### 3.3 BETA-044 sisa — Revise Contract naik setelah Completed

Setelah Revise Contract v2 (CTR-WD001-02, 25 Nov 2026, netto Rp 80.000.000, DP 30 jt due 22 Sep, Pelunasan 50 jt due 14 Nov):
- `contractValue` Rp 80.000.000; `recognizedRevenue` tetap **Rp 75.000.000**; `recognizedTerms` (snapshot saat pengakuan) DP 30 jt Paid / Pelunasan 45 jt Paid.
- `paymentStatus` **Paid**; termin kontrak terbaru: DP Rp 30.000.000 **Paid**, Pelunasan Rp 50.000.000 **Paid** (tidak lagi Partial).
- Invoice INV-WD001 Rp 75 jt paid, `termDueDate` 2026-11-14, dueDate 2026-11-21.
- By Event: Contract Value Rp 80.000.000 dengan badge **"Revisi setelah selesai: selisih Rp 5.000.000"**; Recognized Revenue Rp 75.000.000; Margin 24,2%.
- **Status:** **SUDAH BENAR** (sisa BETA-044 ditutup).

### 3.4 BETA-046 sisa — Receipt accrued → Bill → bayar

**Sebelum (accrued):**
- Receipt RC202611001 status **accrued**, Rp 850.000; PO202611001 status **received**.
- Finance → Payables: Vendor Payables Rp 52.050.000 (15 open bills), Accrued Expenses **Rp 850.000 (1 unbilled receipt)**, Vendor Deposits Rp 0.
- Jurnal 62, Dr = Cr Rp 414.857.555,54. HPP WD001 Rp 56.882.944,44. Kas Rp 37.350.000. Neraca (Test 5, state identik): Aset Rp 33.425.389 = Liabilitas Rp 850.000 + Ekuitas Rp 32.575.389.

**Setelah klik tombol "Bill" di Purchasing → Receipts** (dialog "Tandai Receipt Ditagih": No. Invoice `INV-BSSJ-2026-1112`, Tanggal Invoice 25 Nov 2026):
- Receipt RC202611001 status **billed**, `invoiceNumber INV-BSSJ-2026-1112`, `billedDate 2026-11-25`; tombol Bill hilang.
- PO202611001 status **billed**.
- Muncul vendor bill baru `auto-vb:receipt:rcmy9vx6llavpf`, nomor **INV-BSSJ-2026-1112**, Rp 850.000, status **unpaid** (16 bill, 15 paid + 1 unpaid).
- Jurnal **63**: jurnal baru **J2026110013** tgl 2026-11-25 "Tagihan vendor untuk RC202611001": **Dr 2300 Biaya Akrual Rp 850.000 / Cr 2200 Utang Vendor Rp 850.000**; jurnal penerimaan J2026110012 (12 Nov) menjadi "Penerimaan RC202611001 — invoice INV-BSSJ-2026-1112": Dr 1400 PDP Rp 850.000 / Cr 2300 Rp 850.000 (tetap satu jurnal, tidak dobel). HPP WD001 tetap **Rp 56.882.944,44**.
- Finance → Payables: Vendor Payables Rp 850.000 (1 open bill), Accrued Expenses **Rp 0 (0 unbilled receipts)**.

**Setelah dibayar via Record Vendor Payment** (26 Nov 2026, Rp 850.000, BCA Operasional, ref `TRF-BCA-INV-BSSJ-1112`):
- Bill INV-BSSJ-2026-1112 status **paid** (paidAmount Rp 850.000); **16 bill semua paid**, Vendor Payables Rp 0, Accrued Expenses Rp 0.
- Jurnal **64**: **J2026110062** tgl 2026-11-26 "Bayar tagihan INV-BSSJ-2026-1112": **Dr 2200 Utang Vendor Rp 850.000 / Cr 1100 Kas & Bank Rp 850.000**. Total Dr = Cr **Rp 416.557.555,54**.
- Kas BCA Rp 36.500.000 (turun Rp 850.000); tidak ada saldo minus.
- HPP WD001 tetap **Rp 56.882.944,44**; recognizedRevenue tetap Rp 75.000.000; Laba Rugi Nov tidak berubah.
- Neraca 30 Nov: Aset **Rp 32.575.389** = Liabilitas **Rp 0** + Ekuitas **Rp 32.575.389** (seimbang); 1100 Kas & Bank Rp 36.500.000 = Ending Cash Flow; 1510 Akumulasi Penyusutan -Rp 3.924.611; 39999 Laba Kumulatif Rp 17.575.389.
- Data **tidak dikembalikan ke accrued**: receipt & bill ditinggalkan dalam status billed/paid (sesuai alur nyata). Karena itu Neraca akhir Rp 32.575.389 (bukan Rp 33.425.389 seperti sebelum receipt ditagih — selisih Rp 850.000 karena akrual sudah dibayar tunai).
- **Status:** **SUDAH BENAR** (sisa BETA-046 ditutup).

---

## 4. Retest BETA-021..048 (yang relevan)

| ID | Status | Bukti |
|---|---|---|
| BETA-021 | Sudah benar | Reset di awal sesi dengan tab lain ditutup → localStorage kosong; build dari nol berjalan; tidak ada kebocoran data antar-tab. |
| BETA-022 | Sudah benar | Complete Service menyimpan tanggal pengakuan 21 Nov 2026 (`recognizedDate 2026-11-21`); dialog punya field tanggal. |
| BETA-023 | Sudah benar | `totalPaid` = kas saja Rp 75.000.000 (DP 30 jt + Pelunasan 45 jt); refund deposit Rp 3,95 jt tidak menggelembungkan totalPaid. |
| BETA-024 | Sudah benar | Detail RO202612001 setelah retur tidak menampilkan tombol Record Return; refund hanya sekali (Rp 1.650.000); tidak ada retur kedua. |
| BETA-025 | Sudah benar (dengan catatan BETA-051) | Hapus rental berbayar diblokir: alert `Rental sudah memiliki pembayaran (deposit/tagihan). Gunakan Record Return untuk penyelesaian, bukan hapus.`; rental tetap 7, bill 16, kas 28. Catatan: dialog konfirmasi "Hapus" muncul lebih dulu sebelum alert penolakan (BETA-051, Low). |
| BETA-026 | Sudah benar | Run ulang periode 2026-11 → alert "Semua aset sudah diposting untuk periode ini."; entri tetap 2. |
| BETA-027 | Sudah benar | By Event Nov: kartu = baris tabel (Contract 80 jt, Rev 75 jt, COGS 56.882.944, GP 18.117.056, Margin 24,2%, DP Hangus 0). |
| BETA-028 | Sudah benar | INV-WD001 `termDueDate 2026-11-14`, `dueDate 2026-11-21`; Finance Receivables menampilkan "Termin asli 14 Nov 2026". |
| BETA-029 | Sudah benar | Nominal negatif (-500.000) pada consumable inline → alert "Nominal tidak boleh negatif."; baris tidak tersimpan (consumable tetap 1, bill tetap 15 saat itu). |
| BETA-030 | Sudah benar | (Diuji di Test 5; kode aset unik dipertahankan, AST001–AST086 berurutan tanpa lompat pada build final.) |
| BETA-031/042 | Sudah benar | Duplikat consumable inline (nama, tanggal, nominal sama) → alert `Consumable "Kain Shifon, Kawat, Lem & Lakban" dengan tanggal dan nominal yang sama sudah ada. Baris duplikat tidak disimpan.`; consumable tetap 1, bill tetap 1. |
| BETA-032 | Sudah benar | Seed 3 akun kas (BCA Operasional opening Rp 15 jt, Mandiri Rp 0, Kas Kecil Rp 0) tersedia setelah Reset. |
| BETA-033 | Sudah benar | Event dibuat 30 Des 2026 tercatat "Created by Event Admin on 30 Des 2026". |
| BETA-034 | Sudah benar | Cancel setelah semua rental returned tidak membuat refund baru; jurnal Cancel 65 dan Undo kembali 64; kas tetap 28. (Cancel dengan rental masih held tidak diulang di sini; sudah diuji Test 4.) |
| BETA-035 | Sudah benar | Badge "Revisi setelah selesai: selisih Rp 5.000.000" tampil di By Event; Contract Rp 80 jt, Recognized Revenue Rp 75 jt. |
| BETA-036 | Sudah benar | (Diuji Test 5 dengan baris sementara AST086; mekanisme tombol "Tandai semua kembali" tidak berubah; pada build ini tombol disabled karena semua 12 baris sudah Returned.) |
| BETA-037 | Sudah benar | Tambah baris "UJI OVER BUDGET" baseline Rp 10 jt di tab Budget → total Rp 76 jt > target Rp 75 jt → alert/banner "Baseline Budget terlampaui — Total baseline budget lines Rp 76.000.000 melebihi target budget Rp 75.000.000." Baris dihapus; baseline kembali 7 baris / Rp 66 jt. |
| BETA-038 | Sudah benar | (Diuji Test 5: tanpa rekening → alert "Pilih rekening sumber pembayaran."; saldo Kas Kecil Rp 0 → konfirmasi saldo tidak cukup. Perilaku dialog pembayaran tidak berubah di Test 6; semua pembayaran memakai BCA.) |
| BETA-039 | Sudah benar | Finance Transactions & Journals terfilter per periode; Journals Nov 61 entri Rp 371.286.722 seimbang; Sep 2 entri; Okt 1 entri. |
| BETA-040 | Sudah benar | Potongan deposit Rp 600.000 (350rb + 150rb + 100rb) masuk HPP lewat jurnal J2026110041–0043 (Dr 1400 PDP / Cr 1300 Deposit); P&L Nov HPP Rp 56.882.944 sudah memuatnya; Overhead Operasional Rp 0. |
| BETA-041 | Sudah benar | Jurnal saldo awal J2026090001 tgl 1 Sep 2026 (Dr 1100 Rp 15 jt / Cr 3100 Rp 15 jt); Kas Neraca 30 Nov Rp 36.500.000 = Ending Cash Flow Nov; Opening 45 jt = saldo setelah DP 30 jt (15 jt + 30 jt). |
| BETA-043 | Sudah benar | 2 tab dibuka (Budget WD001 + Reports/Finance); edit baseline di tab Budget langsung terlihat di tab lain (storage event), hash stabil, kedua tab responsif (tab switch ~0,8–0,9 detik), tidak hang. |
| BETA-045 | Sudah benar | Accumulated Depreciation Assets & Recovery Rp 3.924.611 = akun 1510 Neraca -Rp 3.924.611; Book Value Rp 146.210.389. |
| BETA-046 | **Sudah benar** | Lihat §3.4: Bill → billed + auto bill → Paid; jurnal reclass Dr 2300 / Cr 2200; HPP tetap; Neraca seimbang. |
| BETA-047 | Sudah benar | Notes depresiasi tersimpan & tampil di kolom Catatan: "Penyusutan Oktober 2026 — AST086 Panel Bunga Akrilik (uji BETA-047 notes)." dan "Penyusutan November 2026 — AST086." |
| BETA-048 | Sudah benar | Aging Nov: "Vendor Deposits Rp 0 — 0 held"; Finance Payables: "Vendor Deposits Rp 0 — 0 held deposits" (3 deducted, 2 returned). |
| BETA-049 | **Sudah benar** | Lihat §3.1: 3 siklus Cancel→Undo kembali persis; event belum Completed juga benar. |
| BETA-050 | **Sudah benar** | Lihat §3.2: badge & baris sama 24,2%; Oktober "—" tanpa NaN. |
| BETA-018 | Sudah benar | 6 tombol Export laporan menghasilkan CSV berisi: By Event 395 B, Aging 262 B, Profit & Loss 254 B, Balance Sheet 354 B, Cash Flow 381 B, Assets & Recovery 514 B (judul & angka periode Nov 2026 sesuai). Tombol Export History tersedia di tab History. |

---

## 5. Temuan Baru

**Jumlah temuan baru: 1 (Low).**

| ID | Modul | Keparahan | Ringkasan |
|---|---|---|---|
| BETA-051 | Purchasing → Rentals (hapus rental) | Low | Dialog konfirmasi "Hapus rental ini?" tetap muncul untuk rental yang sudah dibayar/berdeposit, lalu setelah menekan "Hapus" baru ditolak alert bahwa rental tidak bisa dihapus — dua langkah yang menyesatkan |

### BETA-051 — Konfirmasi hapus rental muncul lebih dulu, penolakan baru setelah klik "Hapus"
- **Tanggal:** 30 Des 2026
- **Modul:** Event → Items & Rentals → tombol "Hapus rental" (RO202612001, sudah dibayar/deposit)
- **Langkah reproduksi:**
  1. Buka event WD001 → tab Items & Rentals (7 rental sudah returned & bill paid).
  2. Klik tombol "Hapus rental" pada baris RO202612001.
  3. Dialog "Hapus rental ini?" muncul (menjelaskan rental tanpa pembayaran akan dihapus; rental yang sudah dibayar tidak bisa dihapus).
  4. Klik "Hapus".
- **Hasil diharapkan:** Untuk rental yang sudah punya pembayaran, tombol hapus langsung nonaktif atau alert penolakan muncul sebelum dialog konfirmasi, sehingga pengguna tidak diarahkan menekan tombol destruktif yang pasti gagal.
- **Hasil aktual:** Dialog konfirmasi muncul normal; setelah "Hapus" ditekan baru muncul alert `Rental sudah memiliki pembayaran (deposit/tagihan). Gunakan Record Return untuk penyelesaian, bukan hapus.` Data aman (rental tetap 7, bill 16, kas 28) — hanya alur UX yang menyesatkan.
- **Keparahan:** **Low** — tidak ada kehilangan data; hanya satu klik sia-sia dan potensi kebingungan.
- **Screenshot:** —

---

## 6. Angka Laporan Final (terverifikasi di layar, periode November 2026)

### 6.1 Profit & Loss November 2026
- Revenue **Rp 75.000.000** · HPP **Rp 56.882.944** · Gross Profit **Rp 18.117.056** (Margin 24,2%) · Overhead Operasional **Rp 0** · Depreciation Expense **Rp 270.833** · **Net Profit Rp 17.846.222**.
- Tidak berubah setelah receipt ditagih & dibayar (biaya sudah diakui saat penerimaan).
- Oktober 2026: Revenue 0, HPP 0, Depreciation Rp 270.833, Net -Rp 270.833.

### 6.2 Balance Sheet 30 November 2026
- Total Aset **Rp 32.575.389** = Total Liabilitas **Rp 0** + Total Ekuitas **Rp 32.575.389** (balanced: Rp 32.575.389 = Rp 0 + Rp 32.575.389).
- Aset: 1100 Kas & Bank **Rp 36.500.000**; 1510 Akumulasi Penyusutan **-Rp 3.924.611**.
- Liabilitas: tidak ada (akrual Rp 850.000 sudah ditagihkan ke utang vendor lalu dibayar).
- Ekuitas: 3100 Modal Disetor Rp 15.000.000; 39999 Laba Kumulatif Rp 17.575.389.
- Catatan: sebelum receipt ditagih, Neraca adalah Rp 33.425.389 = Liabilitas Rp 850.000 + Ekuitas Rp 32.575.389 (angka Test 5). Setelah bill receipt dibayar tunai Rp 850.000: aset turun ke Rp 32.575.389, liabilitas Rp 0, ekuitas tetap.

### 6.3 Cash Flow November 2026
- Operating Cash Flow **-Rp 8.500.000** · Investing 0 · Financing 0 · Net -Rp 8.500.000 · Opening Rp 45.000.000 · **Ending Rp 36.500.000**.
- Balance by Account: BCA Operasional Rp 36.500.000, Mandiri Rp 0, Kas Kecil Rp 0. Sama dengan 1100 Kas & Bank di Neraca 30 Nov.
- Cash Funding Projection: "No projection."

### 6.4 By Event November 2026
- Contract Value Rp 80.000.000 (1 event) · Recognized Revenue Rp 75.000.000 · Recognized COGS Rp 56.882.944 · Gross Profit Rp 18.117.056 · Margin 24,2% · Pendapatan Pembatalan Rp 0.
- Baris WD001: Completed, Contract Rp 80.000.000 (badge "Revisi setelah selesai: selisih Rp 5.000.000"), Revenue Rp 75.000.000, HPP Rp 56.882.944, Margin 24,2%, DP Hangus -.

### 6.5 Aging 30 November 2026
- Open Receivables Rp 0 (0 tagihan) · Open Customer Deposits Rp 0 (0 DP) · **Payables & Accruals Rp 0 (0 tagihan · 0 akrual)** · Vendor Deposits Rp 0 (0 held).
- Tidak ada piutang/utang terbuka; 16 bill semua Paid.

### 6.6 Assets & Recovery November 2026
- Acquisition Cost Rp 150.135.000 (86 aset tetap) · Accumulated Depreciation **Rp 3.924.611** · Book Value Rp 146.210.389 · Target Achieved 0.
- Depreciation Schedule Nov: Panel Bunga Akrilik 2x2m, 2026-11, Beban Rp 270.833, Accumulated Rp 541.667, Book Value Rp 5.958.333, Catatan "Penyusutan November 2026 — AST086.".
- Cost Recovery: Tenda Roder 8x8m 3%, Akumulasi Rp 611.111, sisa Rp 21.388.889.

### 6.7 Finance
- Overview: Total Cash Position **Rp 36.500.000** (as of 30 Nov 2026) · Recognized Revenue Rp 75.000.000 · HPP Rp 56.882.944 · Gross Profit Rp 18.117.056 (Margin 24,2%) · Open Receivables & Payables **Rp 0** (Receivables Rp 0 · Payables Rp 0) · Open Customer Deposits Rp 0.
- Payables & Deposits: Vendor Payables Rp 0 (0 open bills) · Accrued Expenses Rp 0 (0 unbilled receipts) · Vendor Deposits Rp 0 (0 held deposits). 16 bill Paid; 5 vendor deposit (3 Deducted, 2 Returned).
- Receivables & DP: INV-WD001 paid Rp 75 jt (due 21 Nov 2026, termin asli 14 Nov 2026); DP Rp 30 jt applied.
- Journals: November **61 entri · Total debit = Total kredit Rp 371.286.722 (seimbang)**. Semua periode **64 entri · Dr = Cr Rp 416.557.555,54** (Sep 2, Okt 1, Nov 61); tidak ada nomor ganda; saldo awal J2026090001 1 Sep 2026 stabil.

### 6.8 Dashboard November 2026
- Total Event 1 · Active Events 0/1 · Contract Value Rp 0 active (Rp 80.000.000) · Gross Profit Rp 18.117.056 · badge **Margin 24,2%** · baris **Gross margin 24,2%** · Recent Events: Ayu & Reza, Completed, Rp 80.000.000, Rp 18.117.056.
- Tab Finance: Total Cash Rp 36.500.000 (30 Nov 2026) · Recognized Revenue Rp 75.000.000 · HPP Rp 56.882.944 · Gross Profit Rp 18.117.056 (badge Margin 24,2% · baris Gross margin 24,2%) · Open Receivables & Payables Rp 0 (0 receivables · Payables Rp 0) · Customer Deposits 0 DP / Rp 0.
- Oktober 2026: Gross Profit Rp 0, badge "Margin —", baris "Gross margin —" (tanpa NaN).

### 6.9 Purchasing
- Orders: PO202611001, 10 Nov 2026, Bengkel Besi Sinar Jaya, Consumable, WD001, status **billed**, Rp 850.000.
- Receipts: RC202611001, 12 Nov 2026, PO202611001, WD001, Rp 850.000, status **billed**, Invoice No. INV-BSSJ-2026-1112; tidak ada tombol Bill lagi.
- Rentals: 7 order semua **Returned**; Deposit Status: 3 Deducted (2 jt, 1 jt, 750 rb), 2 Returned (500 rb, 300 rb), 2 Returned tanpa deposit.

---

## 7. Uji Stabilitas

- Dua tab dibuka bersamaan: tab utama di Reports (`/reports?period=2026-11&tabs=profit-loss`) dan tab kedua di `/events/WD001?tabs=budget`.
- Edit baseline baris 1 di tab Budget (5 jt → 5,1 jt) tersimpan; hash localStorage berubah (103.398 byte, hash `-1962954436` → `-742421860`); tab Budget menampilkan Baseline Rp 66.100.000; nilai dikembalikan ke 5 jt → hash kembali persis `-1962954436`.
- Pengamatan hash berulang selama ±9 detik (4 sampel @3 detik) pada tab Reports: stabil `103398:-1962954436`; perpindahan tab Reports (Aging → Profit & Loss) ~0,9 detik; tidak hang, tidak ada loop render.
- `prepareDb` idempoten: hash sebelum dan sesudah navigasi ulang Reports / pindah tab identik; nomor jurnal tidak berubah (64).
- Uji tab kedua ditutup setelah selesai; tersisa 1 tab sehat.

---

## 8. Matriks Kelengkapan Fitur (sesudah Test 6)

| Fitur | Status | Bukti / temuan |
|---|---|---|
| Reset Data & seed akun kas | **Bekerja** | Reset bersih; seed 3 akun kas. |
| Master Customer | Sebagian | Tambah & validasi duplikat bekerja; CRM belum ada (BETA-015, di luar cakupan). |
| Master Aset (form/CSV) | **Bekerja** | 85 CSV + 1 form; total Rp 150.135.000; 86 aset. |
| Kategori/props aset & HPP per unit | **Bekerja** | 12 baris usage = Rp 3.382.944,44. |
| Master Vendor | Sebagian | 10 vendor 10 kategori; NPWP/rekening/termin belum ada (BETA-020). |
| Event: Create/Edit, kontrak, termin, Confirm, Revise | **Bekerja** | v1 75 jt → v2 80 jt; termin Paid; badge selisih 5 jt; Payment Paid (BETA-044 ditutup). |
| Event: Budget line + target | **Bekerja** | 7 baris Rp 66 jt ≤ target 75 jt; alert over-baseline tampil (BETA-037); multi-tab aman (BETA-043). |
| Event: Consumable, Direct Cost, Rental | **Bekerja** | 1 consumable + 7 direct cost + 7 rental; bill & jurnal terbentuk; negatif & duplikat ditolak. |
| Pemakaian aset & bentrok | **Bekerja** | 12 baris, returned, Good; HPP aset benar. |
| Complete/Cancel/Undo + tanggal pengakuan | **Bekerja** | Tanggal pengakuan 21 Nov; Cancel + Undo 3 siklus pulih persis (BETA-049 ditutup); event belum Completed juga benar. |
| Pembayaran pelanggan (DP, Pelunasan) | **Bekerja** | totalPaid = kas Rp 75 jt; invoice paid; termin asli tampil. |
| Reports → By Event | **Bekerja** | Kartu = tabel; badge revisi kontrak. |
| Reports → Profit & Loss | **Bekerja** | Nov Rev 75 jt / HPP 56.882.944 / GP 18.117.056 / Overhead 0 / Dep 270.833 / Net 17.846.222. |
| Reports → Balance Sheet | **Bekerja** | 30 Nov seimbang Rp 32.575.389 = Rp 0 + Rp 32.575.389; Kas = Ending Cash Flow; 1510 = Assets report. |
| Reports → Cash Flow | **Bekerja** | Opening 45 jt → Ending 36,5 jt; per akun benar; tidak ada proyeksi basi. |
| Reports → Aging | **Bekerja** | Receivables 0, Deposits 0, Payables & Accruals 0 (0 tagihan · 0 akrual), Vendor Deposits 0 (0 held). |
| Reports → Assets & Recovery | **Bekerja** | Accumulated Rp 3.924.611 = 1510 Neraca; notes tampil; recovery 3%. |
| Finance → Overview / Transactions / Journals | **Bekerja** | Filter periode; Nov 61 jurnal Rp 371.286.722 seimbang; total 64 jurnal Dr=Cr Rp 416.557.555,54. |
| Finance → Payables & Deposits | **Bekerja** | 16 bill Paid, 5 deposit selesai, akrual 0; receipt accrued bisa ditagih & dibayar (BETA-046 ditutup). |
| Finance → Receivables & DP | **Bekerja** | INV-WD001 paid Rp 75 jt, DP Rp 30 jt applied. |
| Purchasing Orders/Receipts | **Bekerja** | PO202611001 billed, RC202611001 billed + auto vendor bill INV-BSSJ-2026-1112 paid. |
| Purchasing Rentals | **Bekerja** | Retur sekali, refund sesuai, deposit sinkron; hapus rental berbayar diblokir (catatan UX BETA-051). |
| Ekspor laporan (6 Export + History) | **Bekerja** | 6 CSV berisi; Export History tersedia. |
| Cetak dokumen (invoice, kwitansi, PO, BAST) | **Tidak Ada** | BETA-014 masih terbuka (di luar cakupan perbaikan). |
| CRM pelanggan | **Tidak Ada** | BETA-015 masih terbuka. |
| Depreciation & Cost Recovery | **Bekerja** | 2 periode, idempoten, notes tersimpan, recovery 3%. |
| Dashboard (Events & Finance) | **Bekerja** | Margin konsisten 24,2%; Oktober "—" tanpa NaN (BETA-050 ditutup). |
| Period Close, Rekonsiliasi Bank, Import Bank Statement, Users | Belum diuji | Tidak dijalankan pada sesi ini. |

---

## 9. Status Target Owner

**Target owner "verifikasi perbaikan BETA-049, BETA-050, BETA-044 sisa, BETA-046 sisa, regresi BETA-021..048, laporan konsisten, stabilitas 2 tab": TERCAPAI.**

- BETA-049 (High): **ditutup** — 3 siklus Cancel→Undo kembali ke Completed dengan recognizedRevenue Rp 75 jt, recognizedDate 21 Nov 2026, actualHpp Rp 56.882.944,44, invoice INV-WD001 paid, DP applied, Payment Paid, kedua termin Paid, jurnal kembali 64, tanpa nomor ganda/refund ganda. Event belum Completed juga kembali ke status semula dengan revenue 0.
- BETA-050 (Medium): **ditutup** — badge & baris margin sama 24,2% di tab Events dan Finance; Oktober "—" tanpa NaN.
- BETA-044 sisa: **ditutup** — Payment Paid, kedua termin Paid, badge selisih Rp 5 jt tampil.
- BETA-046 sisa: **ditutup** — receipt accrued ditagih (billed + auto bill), dibayar sampai Paid, jurnal reclass Dr 2300 / Cr 2200, HPP tetap Rp 56.882.944,44, Neraca seimbang.
- Regresi BETA-021..048 relevan: **semua benar**; ekspor 6 laporan berfungsi; stabilitas 2 tab aman.
- Temuan baru: **1 Low (BETA-051)** — UX konfirmasi hapus rental berbayar.
- Masih terbuka dari siklus sebelumnya (di luar cakupan): BETA-014 cetak dokumen, BETA-015 CRM, BETA-020 field vendor lengkap.

---

## 10. Yang Belum Diuji / Catatan Jujur

- Cancel event dengan rental masih held (refund otomatis) tidak diulang di sini; sudah diuji di Test 4 (BETA-034). Pada Test 6 semua rental sudah returned sebelum Cancel.
- BETA-030 (kode aset duplikat), BETA-036 (Tandai semua kembali), BETA-038 (validasi rekening/saldo) tidak diulang klik di Test 6; perilakunya sudah diverifikasi di Test 5 dan kode terkait tidak berubah pada perbaikan Test 6. Build final memakai AST001–AST086 berurutan tanpa bentrok.
- Period Close, Rekonsiliasi Bank, Import Bank Statement, Save Policies, Users & Roles tidak dijalankan.
- Export History & Export Audit Trail: tombol tersedia; isi CSV keduanya sudah diverifikasi di Test 5.
- Neraca Rp 33.425.389 (angka Test 5) tidak tertangkap ulang di layar setelah Undo Cancel karena urutan uji: setelah Undo Cancel saya langsung menjalankan Bill + pembayaran receipt (BETA-046) sebelum membuka Neraca; Neraca yang terverifikasi di layar adalah Rp 32.575.389 setelah bill receipt dibayar. P&L Nov (Net Rp 17.846.222) terverifikasi di layar setelah Undo Cancel dan tetap sama setelah pembayaran receipt.

---

## 11. Keadaan Akhir & Data Ditinggalkan

- localStorage `renc:db:v1` **tidak di-reset**: **103.398 byte, hash `-1962954436`**.
- Isi: 1 customer, 10 vendor, 86 aset (perolehan Rp 150.135.000), 1 event WD001 (Completed, Paid, contractValue Rp 80.000.000, recognizedRevenue Rp 75.000.000, recognizedDate 2026-11-21, actualHpp Rp 56.882.944,44, 7 budget line total Rp 66.000.000), 12 pemakaian aset (semua returned, Good), 7 rental (semua returned; 3 deducted, 2 returned, 2 tanpa deposit), 1 consumable, 7 direct cost, 16 vendor bill (semua paid, total Rp 52.900.000), 28 transaksi kas, 64 jurnal (Dr=Cr Rp 416.557.555,54), 2 entri depresiasi (Okt & Nov 2026), 1 recovery target, 1 PO (billed), 1 receipt (billed, INV-BSSJ-2026-1112), 1 invoice (paid), 1 customer deposit (applied), 5 vendor deposit.
- Saldo kas: BCA Operasional Rp 36.500.000, Mandiri Rp 0, Kas Kecil Rp 0.
- Satu tab browser dibiarkan terbuka di `http://localhost:3000/finance?tabs=payables&period=2026-11` (sehat). Tab kedua (uji 2 tab) sudah ditutup.
- Tidak ada commit/push. Screenshot `BETA6_*.png` disimpan di `docs/test/screenshots/`.

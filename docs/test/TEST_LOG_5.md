# TEST LOG 5 — Rencana Dekorasi (Pengujian Beta Kelima, retest BETA-040..048 + regresi BETA-021..039)

- Tanggal sesi: 30 Desember 2026 (WIB; jam sistem UTC masih 29 Des 2026)
- Penguji: BETA (End-to-End Beta Tester)
- Aplikasi: Rencana Dekorasi, http://localhost:3000 (dev server lokal)
- Acuan: `docs/test/TEST_LOG_4.md`, `docs/HANDOFF_FE.md`, `docs/CATATAN_KERJA.md`
- Kode aplikasi tidak diubah. Tidak ada commit/push. `docs/obsolete/*` tidak diubah.
- Data uji ditinggalkan di localStorage `renc:db:v1` (tidak di-reset di akhir sesi). Satu tab browser sehat dibiarkan terbuka.
- Screenshot bukti (tidak kosong): `docs/test/screenshots/BETA5_laba_rugi.png`, `BETA5_neraca.png`, `BETA5_jurnal.png`, `BETA5_by_event.png`, `BETA5_aging.png`, `BETA5_assets.png`, `BETA5_budget.png`, `BETA5_payables.png`.

> **Catatan integritas data:** seluruh data dibangun dari nol setelah Reset Data di awal sesi. Beberapa uji destruktif (uji Cancel + Undo Cancel, edit baseline sementara, tambah/hapus baris aset sementara) dilakukan lalu **data dipulihkan** ke snapshot sebelum uji tersebut; data akhir diverifikasi ulang di layar dan localStorage (hash `194811855`, 101.656 byte). Tidak ada reset di akhir sesi.

---

## 1. Ringkasan Sesi

Test 5 dijalankan dengan kondisi baru dari owner: **hanya 1 event Wedding**, nilai kontrak Rp 75.000.000, semua vendor dibayar lunas, biaya masuk akal terhadap kontrak, dan data dibangun dari nol (Reset Data di awal).

1. Reset Data sekali di `/settings` setelah tab lain ditutup. Diverifikasi `renc:db:v1` kosong; seed bersih 3 akun kas/bank (BCA Operasional opening Rp 15.000.000, Mandiri Bisnis Rp 0, Kas Kecil Rp 0).
2. 1 customer (Ayu & Reza), 10 vendor (10 kategori), 86 aset (85 via Import CSV + AST086 via form), 1 event WD001 Wedding 21 Nov 2026.
3. Alur lengkap: kontrak v1 + termin (DP Rp 30 jt, Pelunasan Rp 45 jt) → Confirm Contract → DP Rp 30 jt (20 Sep) + Pelunasan Rp 45 jt (12 Nov) → 7 budget line baseline Rp 66.000.000 (target Rp 75.000.000) → 12 baris pemakaian aset (HPP aset Rp 3.382.944,44) → 1 consumable Rp 2.850.000 → 7 direct cost Rp 11.200.000 → 7 rental Rp 38.000.000 deposit Rp 4.550.000 → retur 7 rental dengan potongan deposit Rp 600.000 & refund → 15 vendor bill semua Paid → PO202611001 + RC202611001 accrued Rp 850.000 → Complete Service 21 Nov 2026 → Run Depreciation Okt & Nov 2026 (notes tersimpan) → Cost Recovery target AST034 → Revise Contract setelah Completed (v2 80 jt, v3 80 jt dengan jatuh tempo termin).
4. Retest BETA-040..048 + regresi BETA-021..039 yang relevan + uji stabilitas 2 tab + ekspor 6 laporan + Export History + Export Audit Trail.

**Ringkasan hasil retest BETA-040..048:** 7 temuan sudah benar (BETA-040, 041, 042, 043, 045, 047, 048) dan 2 sebagian (BETA-044: Payment Status benar tetapi termin Pelunasan tetap Partial setelah kontrak direvisi naik; BETA-046: receipt accrued sudah masuk HPP tetapi liabilitas akrual belum bisa ditutup menjadi vendor bill). Dari regresi BETA-021..039: 14 sudah benar, 3 sebagian (BETA-021 tidak diuji multi-tab reset, BETA-028 klaim termin tampil sebagai "termin asli", BETA-034 Undo Cancel), 1 belum diuji klik, ditambah 1 regresi baru (BETA-049). Ditemukan **2 temuan baru: 1 High, 1 Medium**.

---

## 2. Data yang Dibuat

### 2.1 Master

| Koleksi | Jumlah | Keterangan |
|---|---|---|
| Customers | 1 | Ayu & Reza (0812-3456-7890, Jl. Dago Asri No. 8 Bandung) |
| Vendors | 10 | VND001–VND010, 10 kategori: Tenda, Florist, Stage, Lighting, Karpet, Kain, Catering, Supplier, Transport, Dekorasi |
| Assets | 86 | 85 aset dari `assets_beta4.csv` (AST001–AST085 berurutan; total perolehan impor Rp 143.635.000) + AST086 Panel Bunga Akrilik 2x2m (Dekorasi, Rp 6.500.000, Qty 1, Durasi Pakai 10, Useful Life 24 bln, lokasi Gudang Soreang, tanggal perolehan 15 Jan 2026, `monthlyDepreciation` Rp 270.833,33). Total perolehan **Rp 150.135.000** |
| Cash Accounts | 3 | BCA Operasional (opening Rp 15.000.000), Mandiri Bisnis Rp 0, Kas Kecil Rp 0 |

Uji validasi master:
- Add Asset kode `AST001` ditolak: alert `Kode aset "AST001" sudah dipakai.`; jumlah aset tetap 86 (BETA-030 benar).
- Import CSV 85 baris berurutan AST001–AST085 tanpa lompat; total perolehan Rp 143.635.000.

### 2.2 Event WD001

| Komponen | Nilai |
|---|---|
| Customer / Tipe / Tanggal | Ayu & Reza / Wedding / 21 Nov 2026 (setup 19 Nov, teardown 23 Nov) |
| Venue | The Trans Luxury Hotel Grand Ballroom, Bandung |
| Kontrak | v1 Rp 75.000.000 (CTR-WD001-01, 15 Sep 2026) → v2 Rp 80.000.000 (25 Nov 2026) → v3 Rp 80.000.000 (26 Nov 2026) |
| Termin | DP Rp 30.000.000 (due 22 Sep 2026), Pelunasan Rp 45.000.000 (due 14 Nov 2026) |
| Status akhir | **Completed**, Payment: **Paid**, recognizedDate 21 Nov 2026 |
| Revenue / HPP / Laba | Rp 75.000.000 / Rp 56.882.944 / Rp 18.117.056 (margin 24,2%) |
| Budget line | 7 baris, total baseline Rp 66.000.000; target budget Rp 75.000.000 |
| Pemakaian aset | 12 baris, total HPP aset **Rp 3.382.944,44** (semua returned, kondisi Good) |
| Consumable | 1 baris: Kain Shifon, Kawat, Lem & Lakban, 20 Nov 2026, Rp 2.850.000 |
| Direct cost | 7 baris, total Rp 11.200.000 |
| Rental | 7 order, total Rp 38.000.000, deposit Rp 4.550.000, semua returned |
| PO / Receipt | PO202611001 Rp 850.000 (received) + RC202611001 accrued Rp 850.000 |
| Depresiasi | 2 entri: Okt 2026 Rp 270.833,33 & Nov 2026 Rp 270.833,33 (AST086), notes tersimpan |
| Cost recovery | 1 target: AST034 Tenda Roder 8x8m, target Rp 22.000.000, 36 pakai, tarif Rp 611.111 → akumulasi Rp 611.111 (3%), sisa Rp 21.388.889 |

**7 budget line WD001:**

| Kategori | Deskripsi | Baseline | Actual |
|---|---|---|---|
| Bahan Consumables | Bahan Consumables — Kain, Kawat, Lem & Lakban | 5.000.000 | 3.700.000 |
| Bahan Consumables | Bunga Fresh & Artificial — Mawar, Lily, Hydrangea | 7.000.000 | 1.200.000 |
| Jasa Florist | Jasa Florist & Tim Rangkai | 8.000.000 | 7.600.000 |
| Upah Kru | Upah Kru Setup & Bongkar (16 orang) | 8.000.000 | 5.500.000 |
| Konsumsi Kru | Konsumsi Kru & Vendor Selama Produksi | 3.000.000 | 2.000.000 |
| Transportasi | Transportasi Logistik & Sewa Truk | 3.000.000 | 2.050.000 |
| Rental Barang | Rental Tenda, Panggung, Lighting, Karpet & Kain | 32.000.000 | 30.000.000 |
| Pemakaian Aset (sintetis) | Biaya pemakaian aset sendiri | - | 3.382.944 |
| Potongan deposit rental (BETA-040) | Masuk HPP, bukan overhead | - | 600.000 |
| **Total** | | **66.000.000** | **56.882.944** |

**7 direct cost (total Rp 11.200.000):** Lakban/kawat/lem/ATK Rp 850.000 (15 Nov); bunga fresh tambahan Rp 1.200.000 (17 Nov); jasa tim rangkai Rp 1.600.000 (17 Nov); upah kru 16 orang Rp 4.800.000 (20 Nov); uang makan & lembur kru Rp 700.000 (22 Nov); sewa truk Rp 1.800.000 (19 Nov); parkir & tol Rp 250.000 (22 Nov).

**7 rental (total Rp 38.000.000, deposit Rp 4.550.000):**

| No | Vendor | Budget line | Total | Deposit | Retur | Potongan | Refund |
|---|---|---|---|---|---|---|---|
| RO202612001 | Cahaya Tenda & Roder Abadi | Rental Barang | 14.000.000 | 2.000.000 | 23 Nov | 350.000 | 1.650.000 |
| RO202612002 | Panggung Kreasi Mandiri | Rental Barang | 6.500.000 | 1.000.000 | 23 Nov | 150.000 | 850.000 |
| RO202612003 | Terang Lighting Jaya | Rental Barang | 4.500.000 | 750.000 | 23 Nov | 100.000 | 650.000 |
| RO202612004 | Karpet & Kain Sumber Makmur | Rental Barang | 2.500.000 | 500.000 | 23 Nov | 0 | 500.000 |
| RO202612005 | Toko Kain Satin Bandung | Rental Barang | 2.500.000 | 300.000 | 23 Nov | 0 | 300.000 |
| RO202612006 | Pasar Bunga Lembang | Jasa Florist | 6.000.000 | 0 | 20 Nov | 0 | 0 |
| RO202612007 | Catering Dapur Sunda | Konsumsi Kru | 2.000.000 | 0 | 21 Nov | 0 | 0 |

Total potongan deposit Rp 600.000 (RO202612001 350.000 + RO202612002 150.000 + RO202612003 100.000); total refund Rp 3.950.000.

**12 pemakaian aset (HPP aset Rp 3.382.944,44):** AST034 Tenda Roder 8x8m q2 Rp 1.222.222,22; AST033 Rangka Tenda 6x6 q3 Rp 450.000; AST035 Tenda Sarnafil q2 Rp 541.666,67; AST065 Panggung Kayu 8x4 q1 Rp 333.333,33; AST066 Panggung Akrilik q1 Rp 316.666,67; AST059 Gazebo Akad q1 Rp 160.000; AST056 Standing Flower q6 Rp 212.500; AST009 q1 Rp 15.000; AST010 q1 Rp 16.000; AST021 q1 Rp 14.583,33; AST023 q1 Rp 97.222,22; AST041 q1 Rp 3.750. Keluar 18–19 Nov, kembali 23–24 Nov, kondisi Good.

### 2.3 Kas, bank, vendor bill, PO

- **27 transaksi kas**: DP WD001 Rp 30.000.000 (20 Sep), Pelunasan Rp 45.000.000 (12 Nov), 5 deposit rental Rp 4.550.000, 5 refund deposit Rp 3.950.000, 15 pembayaran vendor Rp 52.050.000 (VB-RO202612001 14 jt tgl 24 Nov; 6 VB-RO lainnya + 7 TAG-D + TAG-C01 total Rp 38.050.000 tgl 25 Nov).
- Saldo kas akhir: BCA Operasional **Rp 37.350.000**, Mandiri Rp 0, Kas Kecil Rp 0. Total Rp 37.350.000 (tidak ada saldo minus).
- **15 vendor bill semua Paid, outstanding Rp 0**: 7 VB-RO (Rp 38.000.000) + 7 TAG-WD001-D01..D07 (Rp 11.200.000) + 1 TAG-WD001-C01 (Rp 2.850.000) = Rp 52.050.000.
- PO202611001 (Bengkel Besi Sinar Jaya, 10 batang × Rp 85.000 = Rp 850.000, 10 Nov 2026) → RC202611001 (12 Nov 2026, accrued, tanpa invoice).
- **Customer invoice** INV-WD001: Rp 75.000.000, paid Rp 75.000.000, status paid, due 21 Nov 2026, termin asli 14 Nov 2026. **Customer deposit** WD001 Rp 30.000.000 applied.

### 2.4 Keadaan localStorage akhir

| Koleksi | Jumlah |
|---|---|
| customers / vendors / assets | 1 / 10 / 86 |
| events | 1 (WD001 Completed, Paid) |
| assetUsages / rentalOrders | 12 / 7 |
| cashTransactions | 27 |
| vendorBills / vendorDeposits | 15 (semua paid) / 5 (3 deducted, 2 returned, 0 held) |
| customerInvoices / customerDeposits | 1 (paid) / 1 (applied) |
| journalEntries | **62** (Dr = Cr Rp 414.857.555,54; periode Sep 2, Okt 1, Nov 59; tidak ada nomor ganda; saldo awal J2026090001 tgl 1 Sep 2026) |
| depreciationEntries / recoveryTargets | 2 / 1 |
| purchaseOrders / receipts | 1 / 1 (accrued) |
| accountingPeriods | 0 |

---

## 3. Retest Temuan Lama (BETA-040 s/d BETA-048 + regresi BETA-021..039)

### 3.1 BETA-040..048

| ID | Status | Bukti |
|---|---|---|
| BETA-040 | **Sudah benar** | Potongan deposit Rp 600.000 (RO202612001 350 rb + RO202612002 150 rb + RO202612003 100 rb) masuk ke HPP WD001, bukan Overhead. Jurnal `Potongan deposit rental RO…` mendebit 1400 PDP (event), dan saat Complete Service PDP tersapu ke HPP. P&L Nov: HPP Rp 56.882.944 (sudah termasuk Rp 600 rb), Overhead Operasional **Rp 0**. |
| BETA-041 | **Sudah benar** | Jurnal saldo awal `J2026090001` bertanggal **1 Sep 2026** (periode aktivitas paling awal, DP WD001 20 Sep). Neraca 30 Nov: Kas & Bank Rp 37.350.000, Modal Disetor Rp 15.000.000. Cash Flow Nov: Opening Rp 45.000.000, Net -Rp 7.650.000, Ending **Rp 37.350.000** = Kas Neraca. Neraca 31 Okt juga seimbang: Aset Rp 44.729.167 = Liabilitas DP Rp 30.000.000 + Ekuitas Rp 14.729.167; Kas Rp 45.000.000 = Ending Cash Flow Okt. Cash Flow Agu/Sep juga benar (Opening Rp 15 jt). |
| BETA-042 | **Sudah benar** | Add Consumable duplikat inline (nama sama, tanggal 20 Nov 2026, nominal Rp 2.850.000) memunculkan alert inline: `Consumable "Kain Shifon, Kawat, Lem & Lakban" dengan tanggal dan nominal yang sama sudah ada. Baris duplikat tidak disimpan.` Consumable tetap 1, bill tetap 15. |
| BETA-043 | **Sudah benar** | Dua tab dibuka: `/events/WD001?tabs=budget` (tab 2) dan `/assets?tabs=list` (tab 1). Edit Baseline Konsumsi di tab 2 (3 jt → 3,5 jt) tersimpan; hash localStorage tetap stabil selama 5 detik; kedua tab responsif (~170 ms) setelah tab 1 pindah ke `/reports?tabs=events`. Tab 2 tidak hang. Nilai lalu dikembalikan ke 3 jt. |
| BETA-044 | **Sebagian** | Setelah Revise Contract Completed (75 → 80 jt), `paymentStatus` tetap **Paid** (tidak lagi Partial), `totalPaid` Rp 75 jt, invoice INV-WD001 Rp 75 jt paid, recognizedRevenue tetap Rp 75 jt, badge selisih Rp 5 jt muncul di By Event. **Sisa:** termin "Pelunasan" berubah menjadi **Partial** (Rp 50 jt vs dibayar Rp 45 jt) karena termin baru mengikuti kontrak revisi Rp 80 jt; tampilan termin dan badge Payment jadi tidak sinkron. |
| BETA-045 | **Sudah benar** | Assets & Recovery Nov: Accumulated Depreciation **Rp 3.924.611**, Book Value Rp 146.210.389. Neraca 30 Nov akun 1510 Akumulasi Penyusutan **-Rp 3.924.611** (sama). Rincian: biaya pemakaian aset Rp 3.382.944 + depresiasi Okt Rp 270.833 + Nov Rp 270.833 = Rp 3.924.611. |
| BETA-046 | **Sebagian** | Receipt accrued RC202611001 Rp 850.000 (PO202611001) kini **masuk HPP WD001**: HPP Rp 56.882.944 memuat Rp 850.000; jurnal penerimaan tanpa invoice mendebit 1400 PDP lalu tersapu ke HPP saat Complete. **Sisa:** liabilitas 2300 Biaya Akrual Rp 850.000 tetap menggantung di Neraca 30 Nov dan Aging "Payables & Accruals Rp 850.000 (0 tagihan · 1 akrual)" karena belum ada mekanisme menagihkan/menutup receipt accrued menjadi vendor bill (PO detail tetap "Not billed yet"). |
| BETA-047 | **Sudah benar** | Run Depreciation `2026-10` dengan Notes "Penyusutan Oktober 2026 — AST086 Panel Bunga Akrilik (uji BETA-047 notes)." tersimpan di `depreciationEntries.notes` dan tampil di kolom Catatan Assets & Recovery. Run `2026-11` dengan Notes "Penyusutan November 2026 — AST086." juga tersimpan dan tampil. |
| BETA-048 | **Sudah benar** | Aging Nov: Vendor Deposits Rp 0 dengan label "0 held" (tidak lagi "0 unmatched bank transactions"). Saat ada held di test 4 label sudah "1 held". |

### 3.2 Regresi BETA-021..039 (yang relevan)

| ID | Status | Bukti |
|---|---|---|
| BETA-021 | **Sudah benar** (sebagian) | Reset Data di awal sesi dengan tab lain ditutup menghasilkan localStorage kosong; tidak ada multi-tab Reset diulang. Catatan: uji 2 tab Budget di BETA-043 tidak hang. |
| BETA-022 | **Sudah benar** | Complete Service menampilkan field tanggal (default 21 Nov 2026) dan `recognizedDate: "2026-11-21"` tersimpan. |
| BETA-023 | **Sudah benar** | `totalPaid` = kas saja: DP Rp 30 jt + Pelunasan Rp 45 jt = Rp 75 jt (tidak dobel); refund deposit vendor Rp 3,95 jt tidak menggelembungkan totalPaid. |
| BETA-024 | **Sudah benar** | Setelah retur, halaman detail RO202612001 tidak lagi menampilkan tombol Record Return; tidak ada refund kedua (refund Rp 1.650.000 sekali). |
| BETA-025 | **Sudah benar** | Hapus rental berbayar diblokir: alert `Rental sudah memiliki pembayaran (deposit/tagihan). Gunakan Record Return untuk penyelesaian, bukan hapus.`; rental tetap 7, bill 15, kas 27. |
| BETA-026 | **Sudah benar** | Run ulang `2026-11` ditolak alert `Semua aset sudah diposting untuk periode ini.`; entri tetap 2, akumulasi AST086 Rp 541.666,66 (tidak dobel). |
| BETA-027 | **Sudah benar** | By Event Nov: kartu = baris tabel (Contract Rp 75 jt, Rev Rp 75 jt, COGS Rp 56.882.944, GP Rp 18.117.056, margin 24,2%, DP Hangus 0). |
| BETA-028 | **Sudah benar** (dengan catatan) | INV-WD001 date 21 Nov 2026, due 21 Nov 2026, `termDueDate` 14 Nov 2026 (lebih awal) → tampil "Termin asli 14 Nov 2026" di Finance Receivables & DP. Relasi date ≤ dueDate aman. |
| BETA-029 | **Sudah benar** | Input `-500000` pada sel nominal inline memunculkan alert `Nominal tidak boleh negatif.`; nominal tetap 0, tidak ada bill baru (consumable tetap 1, bill 15). |
| BETA-030 | **Sudah benar** | Add Asset AST001 ditolak alert `Kode aset "AST001" sudah dipakai.`; aset tetap 86. |
| BETA-031/042 | **Sudah benar** | Duplikat consumable inline ditolak dengan alert (lihat BETA-042). |
| BETA-032 | **Sudah benar** | Setelah Reset, seed 3 akun kas tersedia (BCA Operasional Rp 15 jt, Mandiri Rp 0, Kas Kecil Rp 0); dropdown akun terisi. |
| BETA-033 | **Sudah benar** | Event dibuat 30 Des 2026 tercatat "Created by Event Admin on 30 Des 2026". |
| BETA-034 | **Sebagian (regresi baru BETA-049)** | Cancel event setelah semua rental returned & bill paid: status Cancelled, `recognizedRevenue` 0, `cancellationRevenue` Rp 30 jt, 63 jurnal; tidak ada refund baru (sudah returned). **Undo Cancel mengembalikan status ke Completed tetapi `recognizedRevenue` tetap 0** dan invoice/DP hilang (lihat BETA-049). |
| BETA-035 | **Sudah benar** | Badge revisi di By Event: "Revisi setelah selesai: selisih Rp 5.000.000" (Contract Rp 80 jt, Recognized Rp 75 jt). |
| BETA-036 | **Sudah benar** | "Tandai semua kembali" diuji klik dengan baris sementara AST086 (status reserved): dialog default tanggal kembali 23 Nov 2026 (teardown), isi tanggal 23 Nov + kondisi Good → baris menjadi returned, `returnDate: 2026-11-23`, `conditionOnReturn: good`, biaya Rp 650.000. Baris sementara dihapus setelah uji; HPP aset kembali Rp 3.382.944,44. |
| BETA-037 | **Sudah benar** | Tambah baris Transportasi Baseline Rp 10 jt → total Rp 76 jt > target Rp 75 jt → alert "Baseline Budget terlampaui — Total baseline budget lines Rp 76.000.000 melebihi target budget Rp 75.000.000" tampil di tab Budget. Baris uji dihapus; baseline kembali Rp 66 jt. |
| BETA-038 | **Sudah benar** | Simpan vendor payment tanpa rekening ditolak alert `Pilih rekening sumber pembayaran.`; nominal Rp 14 jt dari Kas Kecil saldo Rp 0 memunculkan konfirmasi `Saldo Kas Kecil per 2026-11-24 hanya Rp 0. Tetap simpan pembayaran Rp 14.000.000?`; jawab batal (confirm false) → tidak tersimpan; pindah ke BCA → tersimpan, bill Paid. |
| BETA-039 | **Sudah benar** | Finance Transactions `period=2026-11`: 3 halaman, hanya transaksi Nov (12, 18, 23, 24, 25 Nov), tidak ada 20 Sep. Journals `period=2026-11`: 59 entri, debit = kredit Rp 369.586.722; `period=2026-10`: 1 entri; `period=2026-09`: 2 entri. |
| BETA-018 | **Sudah benar** | 6 tombol Export laporan mengunduh CSV: `laporan-event-2026-11.csv`, `aging-2026-11.csv`, `laba-rugi-2026-11.csv`, `neraca-2026-11.csv`, `arus-kas-2026-11.csv`, `laporan-aset-2026-11.csv` (semua ada isi, header & angka sesuai periode Nov 2026). Tambahan: `riwayat-WD001.csv` dan `audit-trail.csv` juga mengunduh. |
| BETA-014/015/020 | **Masih terbuka (di luar cakupan perbaikan)** | Cetak dokumen (invoice/kwitansi/PO/BAST), CRM pelanggan, field vendor lengkap belum ada. |

---

## 4. Temuan Baru (BETA-049 dst.)

**Jumlah temuan baru: High 1 · Medium 1 = 2 temuan.**

| ID | Modul | Keparahan | Ringkasan |
|---|---|---|---|
| BETA-049 | Event / Store (Cancel + Undo Cancel) | **High** | Undo Cancel setelah event Completed tidak memulihkan pengakuan pendapatan: event kembali berstatus Completed tetapi `recognizedRevenue` 0, jurnal pengakuan pendapatan & HPP terhapus (63 → 61 jurnal), invoice & DP hilang, Payment menjadi Partial; event Completed lenyap dari P&L/By Event sampai di-Complete ulang |
| BETA-050 | Dashboard | Medium | Kartu "Gross Profit" menampilkan badge Margin 24,2% (dari revenue) tetapi baris "Gross margin" di kartu yang sama menghitung 23% (dibagi Contract Value Rp 80 jt setelah revisi kontrak) — dua angka margin berbeda di satu kartu |

### BETA-049 — Undo Cancel setelah Completed menghapus pendapatan yang sudah diakui
- **Tanggal:** 30 Des 2026
- **Modul:** Event → Cancel Event / Undo Cancel Event; Store `prepareDb`
- **Langkah reproduksi:**
  1. Event WD001 Completed dengan recognizedRevenue Rp 75.000.000, HPP Rp 56.882.944, invoice INV-WD001 paid, DP applied, seluruh rental returned & bill paid.
  2. Klik Cancel Event (DP Forfeited), isi catatan, Confirm. (Status Cancelled, cancellationRevenue Rp 30 jt, jurnal 63.)
  3. Klik Undo Cancel Event, isi catatan, Confirm.
  4. Buka Reports → By Event / P&L Nov, tab Invoices & Payments, dan Finance → Receivables & DP.
- **Hasil diharapkan:** Undo Cancel mengembalikan event ke status sebelumnya **beserta pengakuan pendapatannya** (Completed dengan recognizedRevenue Rp 75 jt, HPP Rp 56,88 jt, invoice paid, DP applied, Payment Paid, 62 jurnal) — sama seperti sebelum dibatalkan.
- **Hasil aktual:** `operationalStatus` kembali **Completed**, tetapi `recognizedRevenue` tetap **0**, `actualHpp` Rp 56.882.944, `paymentStatus` **Partial** (totalPaid Rp 75 jt), `customerInvoices` kosong, `customerDeposits` applied 0, dan jurnal turun dari 63 menjadi **61** — jurnal `Pengakuan pendapatan & HPP WD001` (J2026110043) beserta jurnal pembatalannya hilang. Karena laporan berbasis jurnal, event Completed ini tidak lagi menghasilkan Revenue maupun HPP di P&L/By Event (keduanya 0) dan Neraca kehilangan pendapatan yang sudah diakui; event harus di-Complete Service ulang untuk memulihkan. Aktivitas mencatat "Pembatalan event dibatalkan" tetapi pendapatan tidak dipulihkan.
- **Keparahan:** **High** — kehilangan pengakuan pendapatan satu event penuh karena satu klik Undo; laporan keuangan dan status pembayaran langsung salah sampai event di-Complete ulang.
- **Screenshot:** —

### BETA-050 — Dua angka margin berbeda di kartu Gross Profit Dashboard
- **Tanggal:** 30 Des 2026
- **Modul:** Dashboard → kartu Gross Profit
- **Langkah reproduksi:**
  1. Selesaikan WD001 dengan kontrak Rp 75 jt; lalu Revise Contract setelah Completed menjadi Rp 80 jt (recognized revenue tetap Rp 75 jt).
  2. Buka Dashboard periode November 2026.
  3. Lihat kartu "Gross Profit": badge "Margin 24,2%", nilai Rp 18.117.056, lalu baris "Gross margin 23%".
- **Hasil diharapkan:** Satu angka margin yang konsisten (24,2% = laba kotor Rp 18.117.056 / pendapatan diakui Rp 75.000.000), atau label yang jelas bila memang dihitung terhadap nilai kontrak.
- **Hasil aktual:** Badge memakai `summary.events.margin` (laba/revenue = 24,2%), sedangkan baris "Gross margin" memakai `grossProfit / totalContractValue` (18.117.056 / 80.000.000 = 22,6% → dibulatkan 23%). Setelah revisi kontrak, dua angka di kartu yang sama berbeda. Sebelum revisi (kontrak = revenue) keduanya sama.
- **Keparahan:** Medium — angka margin yang bertentangan di layar utama; membingungkan owner saat membaca kinerja.
- **Screenshot:** —

---

## 5. Angka Laporan Final (terverifikasi ulang di layar, periode November 2026)

### 5.1 Profit & Loss November 2026
- Revenue **Rp 75.000.000** · HPP **Rp 56.882.944** · Gross Profit **Rp 18.117.056** (margin 24,2%) · Overhead Operasional **Rp 0** · Depreciation Expense **Rp 270.833** · **Net Profit Rp 17.846.222**.
- Depreciation Reconciliation: "Depreciation of Rp 270.833 in November 2026 is recorded as a business period expense..." (sesuai kebijakan).
- Oktober 2026: Revenue 0, HPP 0, Depreciation Rp 270.833, Net -Rp 270.833.

### 5.2 Balance Sheet 30 Nov 2026
- Total Aset **Rp 33.425.389** = Total Liabilitas **Rp 850.000** + Total Ekuitas **Rp 32.575.389** (balanced).
- Aset: 1100 Kas & Bank Rp 37.350.000; 1510 Akumulasi Penyusutan -Rp 3.924.611.
- Liabilitas: 2300 Biaya Akrual Rp 850.000.
- Ekuitas: 3100 Modal Disetor Rp 15.000.000; 39999 Laba Kumulatif Rp 17.575.389.
- 31 Okt 2026: Aset Rp 44.729.167 = Liabilitas DP Rp 30.000.000 + Ekuitas Rp 14.729.167 (Kas Rp 45 jt, Akumulasi Penyusutan -Rp 270.833).

### 5.3 Cash Flow November 2026
- Operating Cash Flow -Rp 7.650.000 · Investing 0 · Financing 0 · Net -Rp 7.650.000 · Opening Rp 45.000.000 · **Ending Rp 37.350.000** (BCA Rp 37.350.000, Mandiri 0, Kas Kecil 0). Sama dengan Kas & Bank di Neraca 30 Nov.
- Cash Funding Projection: "No projection." (tidak ada lagi tagihan batal/terbayar).

### 5.4 By Event November 2026
- Contract Value Rp 75.000.000 (1 event) · Recognized Revenue Rp 75.000.000 · Recognized COGS Rp 56.882.944 · Gross Profit Rp 18.117.056 · Margin 24,2% · Pendapatan Pembatalan Rp 0.
- Baris WD001: Completed, Contract Rp 75.000.000, Revenue Rp 75.000.000, HPP Rp 56.882.944, Margin 24,2%, DP Hangus -.
- Catatan: setelah revisi kontrak v2/v3 (Rp 80 jt), kartu Contract Value menampilkan Rp 80.000.000 dengan badge "Revisi setelah selesai: selisih Rp 5.000.000"; baris tabel Contract Rp 80.000.000, Recognized Revenue tetap Rp 75.000.000, Margin 24,2%.

### 5.5 Aging 30 Nov 2026
- Open Receivables Rp 0 (0 tagihan) · Open Customer Deposits Rp 0 (0 DP) · Payables & Accruals Rp 850.000 (0 tagihan · 1 akrual) · Vendor Deposits Rp 0 (0 held).
- Tidak ada vendor payable terbuka (semua 15 bill Paid).

### 5.6 Assets & Recovery November 2026
- Acquisition Cost Rp 150.135.000 (86 aset tetap) · Accumulated Depreciation **Rp 3.924.611** · Book Value Rp 146.210.389 · Target Achieved 0.
- Depreciation Schedule Nov: Panel Bunga Akrilik 2x2m, Rp 270.833, Accumulated Rp 541.667, Book Value Rp 5.958.333, Catatan "Penyusutan November 2026 — AST086.".
- Cost Recovery: Tenda Roder 8x8m 3%, akumulasi Rp 611.111, sisa Rp 21.388.889.

### 5.7 Finance
- Overview: Total Cash Position Rp 37.350.000 (as of 30 Nov 2026) · Recognized Revenue Rp 75.000.000 · HPP Rp 56.882.944 · Gross Profit Rp 18.117.056 (Margin 24,2%) · Open Receivables & Payables Rp 850.000 (Receivables 0 · Payables Rp 850.000) · Open Customer Deposits Rp 0.
- Transactions: 27 transaksi, 3 halaman; hanya periode Nov (12, 18, 23, 24, 25 Nov).
- Receivables & DP: INV-WD001 Rp 75 jt paid (due 21 Nov, termin asli 14 Nov), DP Rp 30 jt applied.
- Payables & Deposits: Vendor Payables Rp 0 (0 open bills) · Accrued Expenses Rp 850.000 (1 unbilled receipt) · Vendor Deposits Rp 0 (0 held). 15 bill Paid; 5 deposit (3 Deducted, 2 Returned).
- Journals: 59 entri November, debit = kredit **Rp 369.586.722** (seimbang). Total semua periode 62 entri, Dr = Cr Rp 414.857.555,54; tidak ada nomor ganda.

### 5.8 Dashboard November 2026
- Total Event 1 · Active Events 0/1 · Contract Value Rp 0 active (Rp 80.000.000) · Gross Profit Rp 18.117.056 · badge Margin 24,2% · baris Gross margin **23%** (lihat BETA-050) · Recent Events: Ayu & Reza, Completed, Rp 80.000.000, Rp 18.117.056.

---

## 6. Uji Stabilitas
- Dua tab dibuka bersamaan (`/assets?tabs=list` dan `/events/WD001?tabs=budget`), edit baseline di tab 2 → hash localStorage stabil (101.656 byte, hash `194811855`) selama 5 detik pengamatan, kedua tab responsif (~170 ms) setelah tab lain berpindah halaman. Tidak ada loop render.
- Muat ulang halaman Reports tidak mengubah hash localStorage (prepareDb idempoten; nomor jurnal tetap).
- `prepareDb` idempoten: hash sebelum dan sesudah navigasi ulang sama persis.

---

## 7. Matriks Kelengkapan Fitur (sesudah Test 5)

Status: **Bekerja** = fungsi utama benar; **Sebagian** = ada tapi belum lengkap/bermasalah; **Tidak Ada** = belum tersedia.

| Fitur | Status | Bukti / temuan |
|---|---|---|
| Reset Data & seed akun kas | **Bekerja** | Reset bersih, seed 3 akun kas; BETA-032 benar. |
| Master Customer | Sebagian | Tambah & validasi duplikat bekerja; CRM belum ada (BETA-015). |
| Master Aset (form/CSV) | **Bekerja** | 85 CSV + 1 form; kode unik (BETA-030); impor CSV 6 kolom (BETA-011 sisa). |
| Kategori/props aset & HPP per unit | **Bekerja** | 12 baris usage Rp 3.382.944,44 sesuai rumus unitPrice/durasi × qty; 86 aset Rp 150.135.000. |
| Master Vendor | Sebagian | 10 vendor 10 kategori; NPWP/rekening/termin/limit belum ada (BETA-020 sisa). |
| Event: Create/Edit, kontrak, termin, Confirm, Revise | **Bekerja** | 1 event, revisi v2/v3 tersimpan, badge selisih Rp 5 jt; Payment Status tetap Paid (BETA-044), tetapi termin Pelunasan jadi Partial (sisa BETA-044). |
| Event: Budget line + target | **Bekerja** | 7 baris baseline Rp 66 jt ≤ target Rp 75 jt; alert over-baseline tampil (BETA-037); multi-tab aman (BETA-043). |
| Event: Consumable, Direct Cost, Rental | **Bekerja** | 1 consumable + 7 direct cost + 7 rental; bill & jurnal terbentuk; negatif ditolak; duplikat consumable ditolak (BETA-042). |
| Pemakaian aset & bentrok | **Bekerja** | 12 baris; default tanggal rencana mengikuti setup/teardown event (19–23 Nov), bukan hari ini; status otomatis returned saat tanggal kembali diisi. |
| Complete/Cancel/Undo + tanggal pengakuan | **Sebagian** | Tanggal pengakuan tersimpan (21 Nov); Cancel benar; **Undo Cancel tidak memulihkan recognizedRevenue (BETA-049)**. |
| Pembayaran pelanggan (DP, Pelunasan) | **Bekerja** | totalPaid = kas Rp 75 jt; invoice paid; termin asli tampil. |
| Reports → By Event | **Bekerja** | Kartu = tabel; badge revisi kontrak; 1 event. |
| Reports → Profit & Loss | **Bekerja** | Nov Rev 75 jt / HPP 56.882.944 / GP 18.117.056 / Overhead 0 / Dep 270.833 / Net 17.846.222; Okt Net -270.833. |
| Reports → Balance Sheet | **Bekerja** | 30 Nov seimbang Rp 33.425.389 = Rp 850.000 + Rp 32.575.389; Kas = Ending Cash Flow; 1510 = Assets report (BETA-041, 045). |
| Reports → Cash Flow | **Bekerja** | Opening 45 jt → Ending 37,35 jt; per akun benar; tidak ada proyeksi basi. |
| Reports → Aging | **Bekerja** | Receivables 0, Deposits 0, Payables & Accruals Rp 850 rb (1 akrual), Vendor Deposits 0 (0 held, BETA-048). |
| Reports → Assets & Recovery | **Bekerja** | Depreciation schedule & recovery tampil; Accumulated = 1510 Neraca (BETA-045); notes tampil (BETA-047). |
| Finance → Overview / Transactions / Journals | **Bekerja** | Filter periode jalan; Nov 59 jurnal Rp 369.586.722 seimbang; total 62 jurnal Dr=Cr Rp 414.857.555,54; saldo awal 1 Sep 2026. |
| Finance → Payables & Deposits | **Sebagian** | 15 bill Paid, 5 deposit terselesaikan, akrual Rp 850 rb; belum ada cara menagihkan receipt accrued menjadi bill (BETA-046 sisa). |
| Finance → Receivables & DP | **Bekerja** | INV-WD001 paid Rp 75 jt, DP Rp 30 jt applied; termin asli tampil. |
| Purchasing Orders/Receipts | **Sebagian** | PO202611001 received, RC202611001 accrued masuk HPP; status billing PO tetap "Not billed yet" (BETA-046 sisa). |
| Purchasing Rentals | **Bekerja** | Retur sekali, refund sesuai, deposit sinkron; hapus rental berbayar diblokir (BETA-025). |
| Ekspor laporan (6 Export + History + Audit) | **Bekerja** | 8 tombol Export mengunduh CSV berisi (BETA-018). |
| Cetak dokumen (invoice, kwitansi, PO, BAST) | **Tidak Ada** | BETA-014 masih terjadi. |
| CRM pelanggan | **Tidak Ada** | BETA-015 masih terjadi. |
| Depreciation & Cost Recovery | **Bekerja** | 2 periode, idempoten (BETA-026), notes tersimpan (BETA-047), recovery 3%. |
| Dashboard | **Sebagian** | Angka utama benar; dua angka margin berbeda di kartu Gross Profit setelah revisi kontrak (BETA-050). |
| Period Close, Rekonsiliasi Bank, Import Bank Statement, Users | Belum diuji | Tidak dijalankan pada sesi ini. |

---

## 8. Status Target Owner

**Target owner "1 event Wedding Rp 75 jt, semua fitur lengkap, Reports & Finance bernilai nyata, semua vendor lunas, biaya di bawah kontrak, saldo kas positif": TERCAPAI dengan 1 catatan High (BETA-049) dan sisa kecil BETA-046/BETA-044.**

Tercapai dan terverifikasi:
- 1 event WD001 Wedding Rp 75 jt (setelah revisi kontrak menjadi 80 jt; pendapatan diakui tetap 75 jt), Completed 21 Nov 2026, Payment Paid.
- 86 aset (85 CSV + 1 form), 12 baris pemakaian aset dengan HPP aset Rp 3.382.944,44.
- 10 vendor 10 kategori; 7 rental Rp 38 jt dengan deposit, retur, potongan Rp 600 rb, refund Rp 3,95 jt; 15 vendor bill semua Paid (outstanding 0).
- 7 direct cost Rp 11,2 jt + 1 consumable Rp 2,85 jt + PO/receipt accrued Rp 850 rb masuk HPP.
- Total HPP Rp 56.882.944 < kontrak Rp 75 jt → Gross Profit Rp 18.117.056 (24,2%), Net Profit Rp 17.846.222 setelah depresiasi Rp 270.833.
- Neraca 30 Nov seimbang Rp 33.425.389 = Rp 850.000 + Rp 32.575.389; Kas Rp 37.350.000 = Ending Cash Flow; 1510 = Assets & Recovery Rp 3.924.611.
- Aging: Receivables 0, Payables (tagihan) 0, Deposits 0; kas akhir positif Rp 37.350.000 (tidak ada saldo minus).
- 62 jurnal Dr = Cr Rp 414.857.555,54; 6 ekspor laporan + riwayat + audit berfungsi; multi-tab stabil.

Belum tercapai / perlu perbaikan:
1. **BETA-049 (High):** Undo Cancel setelah Completed menghapus pengakuan pendapatan (recognizedRevenue 0, jurnal pengakuan & HPP hilang, invoice & DP hilang) walau status kembali Completed.
2. **BETA-046 sisa (Medium):** receipt accrued Rp 850 rb sudah masuk HPP, tetapi liabilitas akrual Rp 850 rb belum bisa ditutup menjadi vendor bill (PO tetap "Not billed yet").
3. **BETA-044 sisa (Medium):** termin Pelunasan menjadi Partial setelah revisi kontrak naik, walau badge Payment Paid dan invoice paid.
4. **BETA-050 (Medium):** dua angka margin berbeda (24,2% vs 23%) di kartu Gross Profit Dashboard.
5. **Belum ada:** cetak dokumen (BETA-014), CRM (BETA-015), field vendor lengkap (BETA-020).

---

## 9. Yang Belum Diuji / Catatan Jujur

- **Uji Cancel + Undo Cancel** dilakukan dengan semua rental sudah returned; skenario cancel dengan rental masih held (refund otomatis) sudah diuji di test 4 (BETA-034) dan tidak diulang di sini. Data setelah uji Undo dipulihkan ke snapshot sebelum cancel.
- **Period Close, Rekonsiliasi Bank, Import Bank Statement, Save Policies, Master Data Settings, Users & Roles** tidak dijalankan.
- **Retur sebagian per qty** belum ada di UI (BETA-005 sisa).
- **Pembayaran vendor manual tanpa bill** (nominal manual di dialog) tidak diuji; semua pembayaran memakai bill.
- **Edit baseline sementara** (Konsumsi 3 jt → 3,5 jt lalu dikembalikan) dan baris aset/budget sementara untuk uji BETA-036/037 dihapus setelah uji; data akhir sudah diverifikasi sama dengan sebelum uji.
- **Uji 2 tab**: tab kedua ditutup setelah uji; tersisa 1 tab sehat (`/dashboard?period=2026-11`).

---

## 10. Keadaan Akhir & Data Ditinggalkan

- localStorage `renc:db:v1` **tidak di-reset**: 101.656 byte, hash `194811855`; 1 customer, 10 vendor, 86 aset, 1 event (WD001 Completed/Paid), 12 pemakaian aset, 7 rental (semua returned), 27 transaksi kas, 15 vendor bill (semua paid), 5 vendor deposit (3 deducted, 2 returned, 0 held), 1 invoice (paid), 1 customer deposit (applied), 62 jurnal (Dr=Cr Rp 414.857.555,54), 2 entri penyusutan, 1 recovery target, 1 PO, 1 receipt accrued.
- Saldo kas: BCA Operasional Rp 37.350.000, Mandiri Rp 0, Kas Kecil Rp 0.
- Satu tab browser dibiarkan terbuka: `http://localhost:3000/dashboard?period=2026-11`.
- Tidak ada commit/push. Screenshot `BETA5_*.png` disimpan di `docs/test/screenshots/`.

# TEST LOG 4 — Rencana Dekorasi (Pengujian Beta Keempat, retest BETA-021..039 + skenario U-20..U-39)

- Tanggal sesi: 30 Desember 2026 (WIB dini hari; jam sistem UTC masih 29 Des 2026 — `todayLocal()` sudah benar memakai Asia/Jakarta)
- Penguji: BETA (End-to-End Beta Tester)
- Aplikasi: Rencana Dekorasi, http://localhost:3000 (dev server lokal)
- Acuan: `docs/CATATAN_KERJA.md` §8, `docs/obsolete/IMPROVE_PLAN.md` §8.4, `docs/obsolete/TEST_LOG_3.md`
- Kode aplikasi tidak diubah. Tidak ada commit/push. `docs/obsolete/*` tidak diubah.
- Data uji ditinggalkan di localStorage `renc:db:v1` (tidak di-reset di akhir sesi). Dua tab browser dibiarkan terbuka.
- Screenshot bukti (tidak kosong): `docs/test/screenshots/BETA4_laba_rugi.png`, `BETA4_neraca.png`, `BETA4_jurnal.png`, `BETA4_by_event.png`, `BETA4_aset_per_unit.png`, `BETA4_payables.png`, `BETA4_kategori_vendor.png`.

> **Catatan integritas data:** pada uji Reset multi-tab (BETA-021) di akhir sesi, Reset Data berhasil mengosongkan localStorage. Sempat terjadi kesalahan pengujian: snapshot cadangan yang disimpan di variabel halaman ikut hilang, dan satu tab sempat menulis string `"undefined"` ke key. Data test 4 kemudian **dipulihkan** dari catatan nilai snapshot sebelum reset (4 event, 86 aset, 10 vendor, 4 customer, 14 usage, 8 rental, 25 transaksi kas, 18 bill, 8 deposit vendor, 4 DP customer, 3 invoice, 69 jurnal, 2 entri penyusutan, 1 target recovery, 1 PO, 1 receipt) dan seluruh angka laporan diverifikasi ulang identik: P&L Nov Revenue Rp 250.000.000 / HPP Rp 80.682.944 / Net Rp 168.346.222, Neraca 30 Nov Rp 323.921.639 = Rp 75.450.000 + Rp 248.471.639, jurnal 69 entri debit = kredit Rp 1.364.765.055,54. Data final adalah data hasil pemulihan ini, bukan byte asli sesi.

---

## 1. Ringkasan Sesi

Test 4 dimulai dari data kosong (Reset Data di `/settings`, diverifikasi `renc:db:v1` tidak ada), lalu membangun ulang skenario bisnis skala test 2/3 dari nol:

1. Reset Data bersih pada 30 Des 2026 ±09:30 WIB; seed langsung berisi 3 akun kas/bank default.
2. 4 customer, 10 vendor (10 kategori), 86 aset (85 via Import CSV + AST086 via form), 4 event (Wedding selesai, Wedding selesai, Engagement dibatalkan dengan DP hangus, Engagement selesai dengan piutang).
3. Alur lengkap: kontrak + termin, DP & pelunasan, budget line, consumable (termasuk uji duplikat), direct cost (termasuk uji nominal negatif), 8 rental + deposit + retur dengan potongan + refund, pembayaran vendor (parsial, saldo kurang, ganti rekening), pemakaian aset 14 baris + bentrok + retur, Complete Service (tanggal pengakuan dapat diedit), Cancel Event + Undo Cancel + Cancel ulang, Revise Contract setelah Completed, 2 periode depresiasi (Okt & Nov, masing-masing 1×), PO + receipt accrued, Cost Recovery target, dan seluruh laporan (P&L 6 periode, Neraca Nov & Des, Cash Flow, By Event 3 periode, Aging, Assets & Recovery, Finance Overview/Transactions/Journals/Payables/Receivables per periode).
4. Retest semua temuan BETA-021..039 yang relevan + skenario U-20..U-39 + edge case (retur kedua, depresiasi dobel, hapus rental berdeposit, reset multi-tab, negatif, kode aset duplikat, consumable duplikat, bayar vendor saldo kurang, cancel dengan deposit held, tombol Export).

**Ringkasan hasil retest BETA-021..039:** 14 temuan sudah benar (BETA-021, 022, 023, 024, 025, 026, 027, 029, 030, 032, 033, 035, 038, 039), 4 sebagian (BETA-028, 031, 034, 037), 1 belum diuji klik (BETA-036). Dari temuan lama di luar rentang itu: BETA-014, BETA-015, dan tombol Export BETA-018 masih terjadi; BETA-005/006/007/011/013/016/019/020 juga belum tuntas (sisa yang sama seperti test 3, tidak diuji ulang khusus). Ditemukan **9 temuan baru: 1 High, 6 Medium, 2 Low**. Retest U-01..U-19 tidak dijalankan ulang sebagai rangkaian terpisah; alur setara sudah tercakup di U-20..U-39 dan pencatatan laporan di atas.

---

## 2. Data yang Dibuat

### 2.1 Master

| Koleksi | Jumlah | Keterangan |
|---|---|---|
| Customers | 4 | Ratna & Dimas, Nadia & Fajar, Bima & Sinta, Ayu & Reza (semua dengan telepon, email, alamat). |
| Vendors | 10 | VND001–VND010, 10 kategori: Tenda, Florist, Stage, Lighting, Karpet, Kain, Catering, Supplier, Transport, Dekorasi. |
| Assets | 86 | 85 aset dari `assets_beta4.csv` (kolom: nama, kategori, Qty, Unit Price, Durasi Pakai, Nilai Beli; kode AST001–AST085 berurutan; 14 kategori; total perolehan impor Rp 143.635.000) + AST086 Panel Bunga Akrilik 2x2m (Dekorasi, Rp 6.500.000, Qty 1, Durasi Pakai 10, Useful Life 24 bln, lokasi Gudang Soreang, tanggal perolehan 15 Jan 2026, `monthlyDepreciation` Rp 270.833,33). Total perolehan **Rp 150.135.000**. |
| Cash Accounts | 3 | Otomatis dari seed: BCA Operasional (11100, opening Rp 15.000.000), Mandiri Bisnis (11200, Rp 0), Kas Kecil (11300, Rp 0). Tidak ada Add Account manual. |
| Cost/Item Categories | default | 8 cost category, 11 item category, 8 unit, 2 lokasi. |

Uji validasi master:
- Add Asset kode `AST001` ditolak: alert `Kode aset "AST001" sudah dipakai.`; record tetap 86.
- Import CSV menolak baris duplikat identik dari file yang sama; kode berurutan tanpa lompat.

### 2.2 Event

| Event | Customer | Tipe | Tanggal | Kontrak | Status akhir | Ringkasan |
|---|---|---|---|---|---|---|
| **WD001** | Ayu & Reza | Wedding | 21 Nov 2026 | Rp 250.000.000 → direvisi v2 (CTR-WD001-02) Rp 280.000.000 | **Completed**, Payment: Partial (lihat BETA-044) | 7 budget line baseline Rp 128.000.000 (target Rp 160.000.000), 12 baris usage aset Rp 3.382.944,44, 1 consumable Rp 2.850.000, 4 direct cost Rp 20.750.000, 5 rental total Rp 53.700.000 deposit Rp 6.500.000, DP Rp 75 jt (20 Sep) + Pelunasan Rp 175 jt (12 Nov). |
| **WD002** | Ratna & Dimas | Wedding | 21 Agu 2026 | Rp 85.000.000 (CTR-WD002-01) | **Completed**, Paid | 6 budget line Rp 57.000.000 (target Rp 65.000.000), 1 consumable Rp 3.250.000, 1 rental Rp 8.500.000 deposit Rp 750.000, DP Rp 25,5 jt + Pelunasan Rp 59,5 jt. |
| **EN003** | Nadia & Fajar | Engagement | 12 Sep 2026 | Rp 40.000.000 (CTR-EN003-01) | **Cancelled** 12 Sep (DP hangus) | 4 budget line Rp 24.000.000 (target Rp 28.000.000), 2 direct cost Rp 7.700.000, 1 rental Rp 8.000.000 deposit Rp 500.000, DP Rp 8.000.000 (24 Jul). WIP hangus Rp 15.700.000. |
| **EN004** | Bima & Sinta | Engagement | 10 Okt 2026 | Rp 25.000.000 (CTR-EN004-01) | **Completed**, Payment: Partial | 4 budget line Rp 18.000.000, 2 direct cost Rp 3.850.000 (1 ditambahkan setelah Complete), 2 baris usage Rp 303.750, 1 rental RO202612008 Rp 6.000.000 deposit Rp 300.000 masih Reserved/Held, DP Rp 5.000.000 (10 Sep), piutang Rp 20.000.000. |

Urutan tahap yang diuji: Inquiry → Confirm Contract → DP/Pelunasan → Complete Service (tanggal default event, dapat diedit) / Cancel Event (tanggal default event) → Undo Cancel → Cancel ulang → Undo Complete tidak dipakai; Revise Contract setelah Completed; Edit Event mengunci Contract Value.

### 2.3 Rental & deposit

| Rental | Vendor | Event | Total | Deposit | Status akhir | Catatan |
|---|---|---|---|---|---|---|
| RO202612001 | Cahaya Tenda | EN003 | Rp 8.000.000 | Rp 500.000 | returned/returned | Refund otomatis Rp 500.000 tgl 12 Sep saat Cancel (tanpa retur manual); Cancel ulang idempoten, tidak dobel. |
| RO202612002 | Cahaya Tenda | WD001 | Rp 18.000.000 | Rp 3.000.000 | returned/deducted | Retur 23 Nov, potongan Rp 350.000, refund Rp 2.650.000. Dibayar cicilan: Rp 10 jt Kas Kecil (24 Nov) + Rp 8 jt BCA (26 Nov), bill Paid. |
| RO202612003 | Panggung Kreasi | WD001 | Rp 12.500.000 | Rp 1.500.000 | returned/returned | Refund Rp 1.500.000; bill Rp 12,5 jt Paid. |
| RO202612004 | Terang Lighting | WD001 | Rp 9.500.000 | Rp 1.000.000 | returned/deducted | Potongan Rp 150.000, refund Rp 850.000; bill Rp 9,5 jt Paid. |
| RO202612005 | Karpet & Kain | WD001 | Rp 6.500.000 | Rp 500.000 | returned/returned | Refund Rp 500.000; bill Unpaid. |
| RO202612006 | Pasar Bunga | WD001 | Rp 7.200.000 | Rp 500.000 | returned/deducted | Potongan Rp 200.000, refund Rp 300.000; bill Unpaid. |
| RO202612007 | Cahaya Tenda | WD002 | Rp 8.500.000 | Rp 750.000 | returned/returned | Refund Rp 750.000 tgl 23 Agu; retur normal. |
| RO202612008 | Cahaya Tenda | EN004 | Rp 6.000.000 | Rp 300.000 | reserved/held | Belum retur; bill Unpaid. Uji "Hapus rental" ditolak karena sudah ada deposit. |
| RO202612009 (dihapus) | Kreasi Bunga & Props | EN004 | Rp 1.500.000 | Rp 0 | dihapus | Uji hapus rental tanpa pembayaran: berhasil, bill VB-RO202612009 dan jurnalnya ikut hilang. |

Bukti BETA-024: setelah RO202612002 returned, halaman detail rental tidak lagi menampilkan tombol **Record Return**. Total refund RO202612002 = Rp 2.650.000 (deposit Rp 3.000.000 − potongan Rp 350.000), tidak ada refund kedua.

### 2.4 Pemakaian aset (14 baris)

- WD001: 12 baris (AST034 q2, AST033 q3, AST035 q2, AST065 q1, AST066 q1, AST059 q1, AST056 q6, AST009 q1, AST010 q1, AST021 q1, AST023 q1, AST041 q1) — keluar 18–19 Nov, kembali 23–24 Nov, kondisi Good (AST034 "Not inspected" karena diimpor dari baris awal sebelum mass-return). Total HPP aset **Rp 3.382.944,44**.
- EN004: 2 baris (AST033 q2 keluar 8 Okt kembali 12 Okt, Rp 300.000; AST041 q1 keluar 9 Okt kembali 12 Okt, Rp 3.750). Total **Rp 303.750**.
- Total seluruh usage: **Rp 3.686.694,44**.
- Catatan operasional: tabel aset event (EditableTable) **menggabungkan baris tersimpan dan baris placeholder setiap kali ada update** (baris placeholder ikut ter-commit); hal ini menyebabkan beberapa kali baris baru tersimpan ganda/placeholder harus dihapus manual. Tidak dijadikan temuan terpisah karena tidak menimbulkan angka salah setelah dibersihkan, tetapi dicatat sebagai catatan UX.

### 2.5 Kas, bank, vendor bill, PO

- 25 transaksi kas: 8 DP/pelunasan customer (WD001 75 jt + 175 jt; WD002 25,5 jt + 59,5 jt; EN003 8 jt; EN004 5 jt) = Rp 348.000.000; 7 deposit rental keluar Rp 7.800.000; 6 refund deposit masuk Rp 5.800.000; 4 pembayaran vendor Rp 40.000.000 (VB-RO202612002 Rp 18 jt, VB-RO202612003 Rp 12,5 jt, VB-RO202612004 Rp 9,5 jt).
- Saldo kas akhir: BCA Operasional Rp 332.000.000, Mandiri Rp 0, Kas Kecil **-Rp 10.000.000** (disengaja dari uji BETA-038: konfirmasi saldo kurang dijawab "OK"), total Rp 322.000.000.
- PO202611001 (Bengkel Besi Sinar Jaya, 10 batang × Rp 85.000 = Rp 850.000, 10 Nov 2026) → RC202611001 (12 Nov 2026, accrued Rp 850.000) → jurnal 1400 D / 2300 C Rp 850.000, PO status received.
- Vendor bill: 18 baris (8 VB-RO, 5 TAG-WD001, 1 TAG-WD002, 2 TAG-EN003, 2 TAG-EN004); 3 Paid (VB-RO202612002/003/004), 15 open, outstanding Rp 74.600.000.
- Vendor deposits: 8 baris (7 returned/deducted/returned, 1 held RO202612008 Rp 300.000).
- Customer invoices: INV-WD001 (21 Nov, due 15 Des, Rp 250 jt, paid), INV-WD002 (21 Agu, due 21 Agu, Rp 85 jt, paid), INV-EN004 (10 Okt, due 10 Okt, Rp 25 jt, paid Rp 5 jt, Partial, outstanding Rp 20 jt).
- Customer deposits: WD001 applied, WD002 applied, EN003 forfeited, EN004 applied.

### 2.6 Depresiasi & Cost Recovery

- Run Depreciation `2026-10`: 1 entri AST086 Rp 270.833,33. Run ulang `2026-10` ditolak dengan alert `Semua aset sudah diposting untuk periode ini.`; tidak ada entri/jurnal tambahan.
- Run Depreciation `2026-11`: 1 entri AST086 Rp 270.833,33. Accumulated AST086 Rp 541.666,66; book value Rp 5.958.333,34.
- Format periode tidak valid `2026-13` ditolak alert `Format periode tidak valid (YYYY-MM).` dan dialog tetap terbuka.
- Kolom Notes pada dialog Depreciation tidak tersimpan (lihat BETA-047).
- Recovery target AST034 (Tenda Roder 8x8m): target Rp 44.000.000, 72 pakai, tarif Rp 1.200.000 → 1 pakai, akumulasi Rp 1.200.000, sisa Rp 42.800.000, 3%, In Progress.

### 2.7 Keadaan localStorage akhir (dipulihkan, terverifikasi)

| Koleksi | Jumlah |
|---|---|
| customers / vendors / assets | 4 / 10 / 86 |
| events | 4 (WD001, WD002, EN004 Completed; EN003 Cancelled) |
| assetUsages / rentalOrders | 14 / 8 |
| cashAccounts / cashTransactions | 3 / 25 |
| vendorBills / vendorDeposits | 18 / 8 |
| customerInvoices / customerDeposits | 3 / 4 |
| journalEntries | 69 (total debit = total kredit Rp 1.364.765.055,54) |
| depreciationEntries / recoveryTargets | 2 / 1 |
| purchaseOrders / receipts | 1 / 1 |
| accountingPeriods | 0 |

Periode jurnal: Jul 2, Agu 6, Sep 9, Okt 8, Nov 43, Des 1.

---

## 3. Retest Temuan Lama (BETA-021 s/d BETA-039)

| ID | Status | Bukti |
|---|---|---|
| BETA-021 | **Sudah benar** (multi-tab Reset aman) | Dua tab dibuka (`/finance?tabs=journals` dan `/settings`), Reset Data → localStorage kosong dan tetap kosong setelah 2 detik; tab kedua tidak menulis ulang data lama. **Temuan baru terkait:** membuka dua tab di halaman Budget event yang sama lalu mengedit dari satu tab membuat tab lain hang (BETA-043). |
| BETA-022 | **Sudah benar** | Dialog Complete Service/Cancel menampilkan field tanggal (default = eventDate: 21 Nov / 21 Agu / 12 Sep / 10 Okt). `recognizedDate`/`cancelledDate` tersimpan sesuai pilihan. P&L per periode: Agu Rev 85 jt / HPP 11,75 jt; Sep Rev 8 jt (DP hangus) + Overhead 15,7 jt (WIP hangus); Okt Rev 25 jt / HPP 10.153.750; Nov Rev 250 jt / HPP 80.682.944. Jurnal service bertanggal periode masing-masing. |
| BETA-023 | **Sudah benar** | `totalPaid` = kas saja: WD001 Rp 250 jt (bukan Rp 425 jt), WD002 Rp 85 jt, EN003 Rp 8 jt, EN004 Rp 5 jt. PaymentFormDialog hanya menambah `dpReceived`. Refund deposit vendor tidak lagi menggelembungkan `totalPaid`/invoice. Sisa: status Payment berubah Partial setelah revisi kontrak (BETA-044). |
| BETA-024 | **Sudah benar** | Tombol Record Return hilang pada rental returned; retur kedua tidak mungkin dari UI. Refund RO202612002 Rp 2.650.000 sekali saja; akun 1300 Uang Jaminan Vendor = Rp 300.000 (debit, tidak negatif). |
| BETA-025 | **Sudah benar** | Hapus RO202612008 (berdeposit Rp 300.000) diblokir: alert `Rental sudah memiliki pembayaran (deposit/tagihan). Gunakan Record Return untuk penyelesaian, bukan hapus.` Hapus RO202612009 tanpa deposit berhasil dan bill VB-RO202612009 + jurnalnya ikut hilang; tidak ada nomor rental ganda. |
| BETA-026 | **Sudah benar** | Run ulang periode 2026-10 ditolak (`Semua aset sudah diposting untuk periode ini.`), entri tetap 1 per aset/period, akumulasi tidak dobel; format `2026-13` ditolak. |
| BETA-027 | **Sudah benar** | Kartu By Event = baris tabel: Agu Contract 85 jt / Rev 85 jt / COGS 11,75 jt; Sep Contract 40 jt / Rev 0 / COGS 0 / Pembatalan 8 jt; Nov Contract 280 jt / Rev 250 jt / COGS 80.682.944 / GP 169.317.056 / Pembatalan 0; Des 0. |
| BETA-028 | **Sebagian** | Invoice WD001 tgl 21 Nov due 15 Des; WD002 tgl 21 Agu due 21 Agu; EN004 tgl 10 Okt due 10 Okt (dueDate termin 8 Okt di-clamp ke tanggal invoice). Tidak ada dueDate < invoice; Aging 30 Nov & 31 Des menampilkan INV-EN004 Rp 20 jt. Catatan: klaim termin (due 8 Okt) jadi hilang karena di-clamp. |
| BETA-029 | **Sudah benar** | Input `-500000` pada sel nominal inline memicu alert `Nominal tidak boleh negatif.` dan nominal tetap 0 (tidak tersimpan +500.000); baris dengan nominal 0 tersimpan sebagai baris kosong tanpa bill (minor, dihapus manual). Form Consumable/Direct Cost menolak ≤ 0 (cek kode `amount <= 0`). |
| BETA-030 | **Sudah benar** | Add Asset AST001 ditolak dengan alert; hanya 1 record AST001; total perolehan tetap Rp 150.135.000. |
| BETA-031 | **Sebagian** (masih terjadi di jalur UI sebenarnya) | Peringatan duplikat hanya ada di `ConsumableFormSheet` yang tidak dipakai UI; baris **Add Consumable** di tabel inline menerima consumable identik kedua (nama, tanggal 20 Nov, Rp 2.850.000) tanpa peringatan → bill TAG-WD001-C02 muncul dan HPP naik Rp 2.850.000 sampai dihapus manual. Lihat BETA-042. |
| BETA-032 | **Sudah benar** | Setelah Reset, Settings → Accounts & Ledger langsung menampilkan BCA Operasional (Rp 15 jt), Mandiri Bisnis (Rp 0), Kas Kecil (Rp 0); dropdown Destination Account terisi; id `cashbca`/`cashmandiri`/`cashkaskecil` sesuai default. |
| BETA-033 | **Sudah benar** | Event dibuat 30 Des 2026 pukul 02:30 WIB tercatat "Created by Event Admin on 30 Des 2026", bukan 29 Des. `todayLocal()` memakai `Asia/Jakarta`. |
| BETA-034 | **Sebagian** | Cancel EN003 otomatis: RO202612001 returned/returned, refund Rp 500.000 tanggal 12 Sep, vendor deposit Returned, idempoten saat Cancel ulang. Catatan: Undo Cancel tidak membalik refund/status rental (masih returned/returned); setelah Cancel ulang konsisten. |
| BETA-035 | **Sudah benar** | By Event Nov menampilkan badge `Revisi setelah selesai: selisih Rp 30.000.000` pada WD001 (Contract Rp 280 jt, Recognized Rp 250 jt); P&L tetap Rev 250 jt; invoice tetap Rp 250 jt. |
| BETA-036 | **Sudah diverifikasi dari kode, belum diuji klik langsung** | `SchemaFormDialog` "Tandai semua aset kembali" punya field Tanggal Kembali (default teardown/eventDate) dan Kondisi opsional; pada sesi ini semua baris WD001 sudah returned sehingga tombol nonaktif dan tidak dapat diklik untuk menguji hasilnya. |
| BETA-037 | **Sebagian** | `budgetTarget` tersimpan (WD001 160 jt vs baseline baris 128 jt; WD002 65 jt vs 57 jt; EN003 28 jt vs 24 jt; EN004 18 jt vs 18 jt) dan tidak tertimpa total baris. Alert over-baseline ada di kode (`baselineTotal > budgetTarget`) tetapi tidak diuji dengan menambah baris melewati target. |
| BETA-038 | **Sudah benar** | Simpan vendor payment tanpa rekening ditolak alert `Pilih rekening sumber pembayaran.`; nominal Rp 10 jt dari Kas Kecil saldo Rp 0 memunculkan konfirmasi `Saldo Kas Kecil per 2026-11-24 hanya Rp 0. Tetap simpan pembayaran Rp 10.000.000?`; jawab Batal → tidak tersimpan; jawab OK → tersimpan (Kas Kecil -Rp 10 jt). Bill Paid 18 jt setelah 10 jt + 8 jt. |
| BETA-039 | **Sudah benar** | Transactions `period=2026-11`: hanya transaksi Nov (halaman 1 menampilkan 12 Nov, 18 Nov, 19 Nov, 23 Nov; 2 halaman). Journals `period=2026-11`: 43 entri, total debit=kredit Rp 890.486.722, tanpa baris Des; `period=2026-12`: 1 entri J2026120002 (saldo awal). |

### 3.1 Status skenario U-20 s/d U-39

| Skenario | Hasil | Catatan |
|---|---|---|
| U-20 Reset multi-tab | **Lulus** (dengan cacat terpisah) | Reset dengan tab lain terbuka tetap bersih; tetapi halaman Budget 2 tab hang (BETA-043). |
| U-21 Tanggal pengakuan/pembatalan | **Lulus** | Semua periode benar; default tanggal = eventDate. |
| U-22 `totalPaid` dari kas | **Lulus** | WD001 Rp 250 jt, WD002 Rp 85 jt, EN003 Rp 8 jt, EN004 Rp 5 jt; tidak ada double. |
| U-23 Return rental & refund | **Lulus** | Refund Rp 2.650.000 sekali; tombol Record Return hilang; 1300 tidak negatif. |
| U-24 Hapus rental & deposit | **Lulus** | Hapus rental berbayar diblokir; hapus rental tanpa bayar membersihkan bill/jurnal; tidak ada deposit yatim. |
| U-25 Depresiasi idempoten | **Lulus** (dengan cacat kecil) | Run kedua ditolak; beban Okt Rp 270.833 (hanya AST086 yang punya monthlyDepreciation); notes tidak tersimpan (BETA-047). |
| U-26 Kartu vs tabel By Event | **Lulus** | Agu, Sep, Nov, Des konsisten. |
| U-27 Tanggal invoice & aging | **Sebagian** | Relasi date ≤ dueDate aman; Aging 30 Nov & 31 Des akurat untuk INV-EN004; termin asli 8 Okt hilang karena clamp (BETA-028 sisa). |
| U-28 Nominal negatif/nol | **Lulus** | Negatif ditolak; nol tidak membuat bill. |
| U-29 Kode aset unik | **Lulus** | AST001 duplikat ditolak. |
| U-30 Consumable duplikat | **Gagal (jalur inline)** | Tabel inline tidak memperingatkan duplikat; lihat BETA-042. |
| U-31 Seed akun kas | **Lulus** | 3 akun default tersedia setelah Reset. |
| U-32 Timezone Asia/Jakarta | **Lulus** | Tanggal lokal 30 Des pada 02:30 WIB. |
| U-33 Deposit rental event batal | **Lulus** (Undo tidak membalik refund) | Refund Rp 500.000 otomatis 12 Sep; tidak dobel; Undo Cancel tidak mengembalikan rental ke reserved. |
| U-34 Penanda revisi kontrak | **Lulus** | Badge selisih Rp 30 jt tampil; P&L/invoice tetap Rp 250 jt. |
| U-35 Aksi massal aset | **Belum diuji klik** | Semua baris sudah returned; dialog ada di kode. |
| U-36 Baseline target | **Sebagian** | Target tersimpan; peringatan over-baseline belum dipicu. |
| U-37 Validasi saldo vendor payment | **Lulus** | Wajib rekening; konfirmasi saldo kurang; batal tidak menyimpan. |
| U-38 Filter periode Transactions & Journals | **Lulus** | Nov 43 jurnal / Des 1 jurnal; transactions Nov saja. |
| U-39 Regresi lintas modul | **Lulus dengan temuan baru** | Angka utama konsisten & neraca seimbang; 9 temuan baru di §4. |

---

## 4. Temuan Baru (BETA-040 s/d BETA-048)

**Jumlah temuan baru: High 1 · Medium 6 · Low 2 = 9 temuan.**

| ID | Modul | Keparahan | Ringkasan |
|---|---|---|---|
| BETA-040 | Finance / Reports P&L | Medium | Potongan deposit rental (kerusakan) dibebankan ke Overhead Operasional (6300), bukan HPP event; HPP WD001 kurang Rp 700.000 |
| BETA-041 | Store / Reports Neraca & Cash Flow | Medium | Jurnal saldo awal kas Rp 15 jt bertanggal 1 Des 2026, sehingga Neraca 30 Nov tidak memuat Kas & Modal Rp 15 jt dan tidak sama dengan Ending Balance Cash Flow (selisih Rp 15 jt) |
| BETA-042 | Event → Consumables (tabel inline) | Medium | Duplikat consumable di tabel inline tetap tersimpan tanpa peringatan (BETA-031 belum tuntas di UI yang dipakai) |
| BETA-043 | Event → Budget (multi-tab) | **High** | Membuka 2 tab halaman Budget event yang sama lalu mengedit dari tab lain membuat tab pertama hang (loop render) dan harus di-reload |
| BETA-044 | Event / Payments | Medium | Setelah Revise Contract Completed (250 → 280 jt), Payment Status WD001 menjadi "Partial" padahal totalPaid Rp 250 jt, termin DP & Pelunasan Paid, invoice Paid |
| BETA-045 | Assets / Reports Assets & Recovery | Medium | Accumulated Depreciation & Book Value di Assets & Recovery hanya menghitung penyusutan periodik (Rp 541.667), tidak memasukkan biaya pemakaian aset (Rp 3.686.694); tidak cocok dengan Neraca 1510 Rp 4.228.361 |
| BETA-046 | Purchasing / Event HPP | Medium | Receipt accrued RC202611001 Rp 850.000 untuk WD001 tetap di PDP Rp 850.000 setelah WD001 Completed dan tidak masuk HPP WD001 |
| BETA-047 | Assets → Depreciation | Low | Field Notes pada Run Depreciation tidak disimpan ke entri penyusutan |
| BETA-048 | Reports → Aging | Low | Kartu Vendor Deposits menampilkan Rp 300.000 dengan label hitung "0 unmatched bank transactions" (jumlah held deposit tidak ditampilkan) |

### BETA-040 — Potongan deposit rental dibukukan sebagai Overhead, bukan HPP event
- **Tanggal:** 30 Des 2026
- **Modul:** Reports → Profit & Loss / Event HPP; lib/derive.ts (`deposit-deduction`)
- **Langkah reproduksi:**
  1. Retur RO202612002 (deposit Rp 3 jt) dengan potongan Rp 350.000; RO202612004 potongan Rp 150.000; RO202612006 potongan Rp 200.000 (total Rp 700.000).
  2. Selesaikan WD001 (Complete Service 21 Nov 2026).
  3. Buka Reports → Profit & Loss November 2026 dan tab Actuals & COGS WD001.
- **Hasil diharapkan:** Potongan deposit kerusakan yang terkait event menjadi bagian HPP event (atau minimal diklasifikasikan konsisten), sehingga HPP WD001 = biaya langsung + aset + potongan.
- **Hasil aktual:** Jurnal `Potongan deposit rental RO…` mendebit akun **6300 Beban Perawatan Aset** (overhead) sebesar Rp 350.000 + 150.000 + 200.000 = **Rp 700.000** pada November 2026. P&L Nov: HPP Rp 80.682.944, Overhead Operasional **Rp 700.000**; HPP WD001 Rp 80.682.944 (tidak memuat potongan). Jika dimasukkan ke HPP, HPP menjadi Rp 81.382.944 dan Gross Profit turun Rp 700.000 (Net Profit tetap sama karena hanya reklasifikasi).
- **Keparahan:** Medium — margin per event dan HPP event terlalu tinggi Rp 700.000; pembaca laporan melihat "Overhead Operasional" untuk biaya yang jelas milik event selesai.
- **Screenshot:** `docs/test/screenshots/BETA4_laba_rugi.png`

### BETA-041 — Jurnal saldo awal kas bertanggal 1 Des 2026: Neraca 30 Nov tidak memuat Kas & Modal Rp 15 jt
- **Tanggal:** 30 Des 2026
- **Modul:** Reports → Balance Sheet, Cash Flow; lib/derive.ts (`opening`)
- **Langkah reproduksi:**
  1. Mulai dari data kosong (seed BCA Operasional opening Rp 15.000.000).
  2. Buat transaksi Juli–November 2026 (DP WD002 20 Jul, dst).
  3. Buka Reports → Balance Sheet periode November 2026 dan Cash Flow November 2026; lalu December 2026.
- **Hasil diharapkan:** Saldo awal Rp 15 jt masuk sejak periode paling awal (Juli/Agustus) sehingga Neraca 30 Nov memuat Kas Rp 322 jt dan Modal Disetor Rp 15 jt, serta Ending Balance Cash Flow = akun 1100 di Neraca.
- **Hasil aktual:** `prepareDb` menulis `openingDate: "2026-12-01"` / `openingPeriod: "2026-12"` pada ketiga akun (karena `earliestActivityDate` minimal `2026-12-01`), sehingga jurnal `Saldo awal kas & bank` J2026120002 bertanggal **1 Des 2026**. Neraca 30 Nov 2026: Kas & Bank **Rp 307.000.000**, tanpa akun 3100 Modal Disetor, Ekuitas Rp 248.471.639, total Rp 323.921.639 (seimbang karena Kas dan Ekuitas sama-sama kurang Rp 15 jt). Cash Flow Nov justru menampilkan **Ending Balance Rp 322.000.000** (BCA 332 jt + Kas Kecil -10 jt), selisih **Rp 15.000.000** dari Neraca. Neraca 31 Des: Kas Rp 322.000.000, Modal Disetor Rp 15.000.000 + Laba Kumulatif Rp 248.471.639.
- **Keparahan:** Medium — laporan periode November salah saji Rp 15 jt pada Kas, Total Aset, dan Ekuitas; Cash Flow tidak tie ke Neraca periode yang sama.
- **Screenshot:** `docs/test/screenshots/BETA4_neraca.png` (Neraca 30 Nov tanpa Modal Disetor dan Kas Rp 307 jt)

### BETA-042 — Duplikat consumable di tabel inline tetap diterima tanpa peringatan
- **Tanggal:** 30 Des 2026
- **Modul:** Event → Items & Rentals → Add Consumable (EditableTable)
- **Langkah reproduksi:**
  1. Di WD001 sudah ada consumable "Kain Shifon, Kawat, Lem & Lakban", 20 Nov 2026, Rp 2.850.000.
  2. Klik **Add Consumable**, isi tanggal 20 Nov 2026, Kategori Kain, nama sama, qty 3, satuan buah, Budget line Jasa Florist, nominal Rp 2.850.000.
  3. Pindah fokus.
- **Hasil diharapkan:** Peringatan duplikat (sama seperti yang diklaim untuk BETA-031) sebelum baris tersimpan.
- **Hasil aktual:** Tidak ada peringatan; baris kedua tersimpan; bill `TAG-WD001-C02` Rp 2.850.000 dan jurnal Consumable kedua muncul; HPP WD001 naik Rp 2.850.000 (sampai baris dihapus manual). Pengecekan duplikat hanya ada di `ConsumableFormSheet` (`components/forms/forms.tsx`) yang tidak dirender di halaman Event; UI memakai tabel inline `event-item-tables.tsx`.
- **Keparahan:** Medium — risiko HPP dan utang dobel karena klik ganda/input ulang; perbaikan BETA-031 belum menyentuh jalur yang benar-benar dipakai pengguna.
- **Screenshot:** —

### BETA-043 — Halaman Budget event di dua tab saling bertabrakan: tab hang (loop render)
- **Tanggal:** 30 Des 2026
- **Modul:** Event → Budget (EditableTable); multi-tab
- **Langkah reproduksi:**
  1. Buka `http://localhost:3000/events/WD002?tabs=budget` di tab A dan tab B.
  2. Edit satu sel Baseline di tab A lalu tab lain di tab B (atau buka halaman yang sama dua kali lalu saling edit).
  3. Amati tab lain / coba klik atau baca halaman.
- **Hasil diharapkan:** Kedua tab tersinkron (storage event → refresh data) tanpa hang; perubahan terakhir menang dengan benar.
- **Hasil aktual:** Setelah perubahan di satu tab, tab lain (dan bahkan tab yang sama saat diakses tool) masuk loop render: `evaluate`, `snapshot`, `click`, dan `screenshot` timeout (`The page does not answer because a script on it keeps running`) dan baru pulih setelah reload manual. Ini terjadi dua kali (tab WD002 dan WD001 budget). Penyebab yang terlihat: `EditableTable` menyimpan state internal `items` dan memanggil `onRowsChange` di setiap update; storage event dari tab lain memicu `prepareDb` → array `rows` baru → `rowsKey` berubah → `setItems(rows)` → render ulang/commit berulang.
- **Keparahan:** **High** — aplikasi praktis membeku untuk pengguna yang membuka event yang sama di dua tab (skenario nyata Admin + Finance); harus reload.
- **Screenshot:** —

### BETA-044 — Payment Status menjadi "Partial" setelah Revise Contract padahal sudah lunas
- **Tanggal:** 30 Des 2026
- **Modul:** Event → Contract & Terms / Invoices & Payments; Store `prepareDb` (`withPaymentState`)
- **Langkah reproduksi:**
  1. WD001 selesai dengan kontrak Rp 250 jt; DP Rp 75 jt + Pelunasan Rp 175 jt ditcatat (totalPaid Rp 250 jt, Payment: Paid, kedua termin Paid, invoice Paid).
  2. Revise Contract setelah Completed menjadi Net Value Rp 280 jt (CTR-WD001-02).
  3. Lihat badge Payment di header/daftar event dan tab Invoices & Payments.
- **Hasil diharapkan:** Status pembayaran konsisten dengan uang yang diterima dan pendapatan diakui (paid 250/250 = Paid), atau ada status/penanda selisih revisi yang jelas (mis. "Paid sesuai kontrak awal").
- **Hasil aktual:** `totalPaid` tetap Rp 250.000.000, `recognizedRevenue` Rp 250.000.000, invoice INV-WD001 `paidAmount` Rp 250 jt status paid, kedua termin DP/Pelunasan berstatus Paid, tetapi `paymentStatus` dihitung `totalPaid >= contractValue` (250 < 280) → **Partial**; daftar event menampilkan WD001 "Completed Partial" dan dialog payment menunjukkan Payment: Partial. Termin DP dan Pelunasan tetap Paid karena `totalPaid` Rp 250 jt menutup jumlah termin (75 + 175).
- **Keparahan:** Medium — status pembayaran bertentangan dengan termin dan invoice; pengguna bisa menagih piutang fiktif Rp 30 jt.
- **Screenshot:** —

### BETA-045 — Assets & Recovery: Accumulated Depreciation mengabaikan biaya pemakaian aset
- **Tanggal:** 30 Des 2026
- **Modul:** Reports → Assets & Recovery; `lib/dummy-data/reports.ts` (`getAssetSummary`)
- **Langkah reproduksi:**
  1. Ada pemakaian aset 14 baris dengan total biaya Rp 3.686.694,44 (jurnal 1510 kredit) dan depresiasi periodik 2 entri Rp 541.666,66.
  2. Buka Reports → Assets & Recovery periode November 2026 dan Balance Sheet 30 Nov 2026.
- **Hasil diharapkan:** Accumulated Depreciation dan Book Value di laporan aset sama dengan saldo akun 1510 Akumulasi Penyusutan di Neraca (Rp 4.228.361,10).
- **Hasil aktual:** Assets & Recovery menampilkan Acquisition Cost Rp 150.135.000, **Accumulated Depreciation Rp 541.667**, Book Value **Rp 149.593.333**. Neraca 30 Nov menampilkan 1510 Akumulasi Penyusutan **-Rp 4.228.361**. Selisih **Rp 3.686.694** = biaya pemakaian aset yang dikreditkan ke 1510 tetapi tidak dijumlahkan di `getAssetSummary` (hanya `asset.accumulatedDepreciation`). Akumulasi per aset (mis. AST086 Rp 541.667) juga tidak memuat usage.
- **Keparahan:** Medium — dua laporan aset/neraca saling bertentangan Rp 3,69 jt; nilai buku aset terlalu tinggi.
- **Screenshot:** —

### BETA-046 — PO receipt accrued Rp 850.000 tetap di PDP setelah event Completed dan tidak masuk HPP
- **Tanggal:** 30 Des 2026
- **Modul:** Purchasing → Receipts / Event HPP / Neraca
- **Langkah reproduksi:**
  1. Buat PO202611001 (Bengkel Besi, 10 × Rp 85.000 = Rp 850.000, event WD001, 10 Nov 2026) dan RC202611001 (12 Nov 2026, status accrued, tanpa invoice).
  2. Complete Service WD001 (21 Nov 2026).
  3. Lihat HPP WD001 dan Neraca 30 Nov.
- **Hasil diharapkan:** Karena WD001 sudah selesai, biaya receipt accrued yang terkait event dibebankan ke HPP (atau minimal ada penanda "belum ditagih" yang jelas di event), sehingga PDP event Completed tidak menggantung.
- **Hasil aktual:** Jurnal J2026110024 mendebit **1400 PDP Rp 850.000** / kredit 2300 Biaya Akrual Rp 850.000. HPP WD001 tetap Rp 80.682.944 (tidak memuat Rp 850.000); Neraca 30 Nov masih memuat PDP Rp 850.000 dan Biaya Akrual Rp 850.000 setelah event selesai. P&L Nov tidak memuat beban ini.
- **Keparahan:** Medium — HPP/laba event terlalu tinggi Rp 850.000 dan PDP tidak dibersihkan; receipt accrued tidak terhubung ke event costing.
- **Screenshot:** `docs/test/screenshots/BETA4_payables.png`

### BETA-047 — Notes pada Run Depreciation tidak tersimpan
- **Tanggal:** 30 Des 2026
- **Modul:** Assets → Depreciation → Run Depreciation
- **Langkah reproduksi:**
  1. Klik Run Depreciation, isi Periods `2026-10`, Notes "Penyusutan Oktober 2026", klik Run.
  2. Periksa `localStorage.depreciationEntries`.
- **Hasil diharapkan:** Notes tersimpan di entri/sesi penyusutan.
- **Hasil aktual:** Entri tersimpan `{assetId, period, amount, accumulatedAfter, bookValueAfter}` tanpa field notes; input Notes diabaikan (`DepreciationDialog` tidak memakainya).
- **Keparahan:** Low — kehilangan catatan audit.
- **Screenshot:** —

### BETA-048 — Kartu Vendor Deposits di Aging menampilkan jumlah yang salah label
- **Tanggal:** 30 Des 2026
- **Modul:** Reports → Aging
- **Langkah reproduksi:**
  1. Ada 1 deposit held RO202612008 Rp 300.000 (EN004).
  2. Buka Reports → Aging periode Nov/Des 2026.
- **Hasil diharapkan:** Kartu Vendor Deposits menampilkan jumlah deposit held (1 held · Rp 300.000) atau label yang sesuai.
- **Hasil aktual:** Kartu menampilkan `Vendor Deposits Rp 300.000` dengan sub-label `0 unmatched bank transactions` (nilai diambil dari `openDepositTotal`, count/preview dari `reconciliation.unmatchedCount`). Membingungkan karena bersebelahan dengan istilah rekonsiliasi bank.
- **Keparahan:** Low — label/angka pendukung tidak konsisten.
- **Screenshot:** —

---

## 5. Matriks Kelengkapan Fitur (sesudah Test 4)

Status: **Bekerja** = fungsi utama benar; **Sebagian** = ada tapi belum lengkap/bermasalah; **Tidak Ada** = belum tersedia.

| Fitur | Status | Bukti / temuan |
|---|---|---|
| Reset Data & seed akun kas | **Bekerja** (catatan multi-tab) | Reset bersih; seed 3 akun; BETA-021 & 032 benar. Multi-tab Budget hang (BETA-043). |
| Master Customer | Sebagian | Tambah & validasi duplikat bekerja; CRM belum ada (BETA-015). |
| Master Aset (form/CSV) | **Bekerja** | CSV 85 aset + form AST086; kode unik; 14 kategori; lokasi/tanggal/umur via form; impor CSV masih 6 kolom (BETA-011 sisa). |
| Kategori/props aset & HPP per unit | **Bekerja** | 14 baris usage Rp 3.686.694,44 sesuai rumus unitPrice/durasi × qty; 86 aset Rp 150.135.000. |
| Master Vendor | Sebagian | 10 vendor 10 kategori; belum ada NPWP/rekening/termin/limit (BETA-020 sisa). |
| Event: Create/Edit, kontrak, termin, Confirm, Revise | **Bekerja** | 4 event; revisi v2 tersimpan; badge selisih (BETA-035); Payment Status Partial setelah revisi (BETA-044). |
| Event: Budget line + target | **Bekerja** (peringatan over-target belum dipicu) | 7/6/4/4 baris; target tersimpan (BETA-037 sebagian); tabel Budget multi-tab hang (BETA-043). |
| Event: Consumable, Direct Cost, Rental | **Bekerja** | Bill + jurnal terbentuk; negatif ditolak; duplikat consumable inline lolos (BETA-042). |
| Pemakaian aset & bentrok | **Bekerja** | 14 baris; default tanggal event; bentrok terdeteksi saat qty melebihi kapasitas (AST033 q3 sempat Conflict, q2+q3+… kembali normal); retur mengubah status. |
| Complete/Cancel/Undo + tanggal pengakuan | **Bekerja** | Tanggal dipilih & periode benar (BETA-022); Cancel melepas rental + refund (BETA-034); Undo Cancel tidak membalik refund. |
| Pembayaran pelanggan (DP, Pelunasan) | **Bekerja** | totalPaid = kas (BETA-023); invoice date/due (BETA-028 sebagian). |
| Reports → By Event | **Bekerja** | Kartu = tabel; badge revisi kontrak (BETA-027, 035). |
| Reports → Profit & Loss | **Bekerja** dengan catatan | Per periode benar; Overhead Rp 700 rb dari potongan deposit (BETA-040); PDP receipt 850 rb belum masuk HPP (BETA-046). |
| Reports → Balance Sheet | **Sebagian** | Seimbang, tetapi 30 Nov tidak memuat Kas/Modal Rp 15 jt (BETA-041); 1510 Rp 4.228.361 vs Assets report Rp 541.667 (BETA-045). |
| Reports → Cash Flow | **Sebagian** | Saldo per akun benar; Ending 322 jt vs Neraca 307 jt (BETA-041); proyeksi kas mengecualikan Paid/Cancelled (terverifikasi: hanya tagihan unpaid). |
| Reports → Aging | **Bekerja** | Receivables Rp 20 jt, Payables Rp 75,45 jt, Deposits Rp 300 rb; label deposit count (BETA-048). |
| Reports → Assets & Recovery | **Sebagian** | Depreciation schedule & recovery tampil; accumulated tidak memuat usage (BETA-045). |
| Finance → Overview / Transactions / Journals | **Bekerja** | Filter periode berjalan (BETA-039); Nov 43 jurnal Rp 890.486.722 seimbang; Dec 1 jurnal Rp 15 jt (opening, BETA-041). |
| Finance → Payables & Deposits | **Bekerja** | 18 bill (15 open, Rp 74,6 jt), accrual Rp 850 rb, deposit held Rp 300 rb; vendor payment wajib rekening + konfirmasi saldo (BETA-038). |
| Finance → Receivables & DP | **Bekerja** | 3 invoice (2 paid, 1 partial Rp 20 jt), 4 DP applied/forfeited. |
| Purchasing Orders/Receipts | **Bekerja** (dengan catatan) | PO202611001 received, RC202611001 accrued; belum masuk HPP event selesai (BETA-046). |
| Purchasing Rentals | **Bekerja** | Retur sekali, refund sesuai, deposit sinkron; hapus rental berbayar diblokir. |
| Ekspor laporan (Export) | **Tidak Ada (inert)** | Keenam tombol Export (By Event, Aging, P&L, Balance Sheet, Cash Flow, Assets) klik tidak menghasilkan blob/unduhan (BETA-018 masih terjadi). |
| Cetak dokumen (invoice, kwitansi, PO, BAST) | **Tidak Ada** | BETA-014 masih terjadi. |
| CRM pelanggan | **Tidak Ada** | BETA-015 masih terjadi. |
| Depreciation & Cost Recovery | **Bekerja** (notes hilang) | Idempoten; format periode tervalidasi; recovery 3%; notes tidak tersimpan (BETA-047). |
| Period Close, Rekonsiliasi Bank, Import Bank Statement, Users | Belum diuji | Tidak dijalankan pada sesi ini. |

---

## 6. Status Target Owner

**Target owner "semua fitur lengkap dan Reports serta Finance punya nilai nyata dari event yang sudah dijalankan": SEBAGIAN BESAR TERCAPAI, dengan 1 masalah High (multi-tab) dan beberapa salah saji Medium.**

Sudah tercapai dan terverifikasi:
- Alur uang & HPP nyata dari event: 4 event, 8 rental, 18 bill, 25 transaksi kas, 69 jurnal (debit = kredit Rp 1.364.765.055,54), 3 invoice, 4 DP.
- Perbaikan P0 test 3 berhasil: refund dobel tidak terjadi, `totalPaid` = kas, hapus rental berbayar diblokir, depresiasi idempoten, tanggal pengakuan/pembatalan per periode benar (Agu/Sep/Okt/Nov), By Event kartu = tabel, Finance Transactions & Journals mengikuti periode, seed akun kas tersedia, validasi negatif/kode aset/saldo vendor bekerja, cancel event me-refund deposit rental held, badge selisih kontrak tampil.
- Laporan utama per periode benar secara angka: P&L Agu Rev 85 jt / HPP 11,75 jt; Sep Rev 8 jt + WIP hangus 15,7 jt → Net -7,7 jt; Okt Rev 25 jt / HPP 10.153.750 / Net 14.575.417; Nov Rev 250 jt / HPP 80.682.944 / Net 168.346.222. Neraca 30 Nov seimbang Rp 323.921.639 = Rp 75.450.000 + Rp 248.471.639.

Belum tercapai / masih menghalangi:
1. **BETA-043 (High):** dua tab di Budget event yang sama membekukan halaman; harus reload.
2. **Integritas laporan aset & saldo awal:** BETA-041 (saldo awal Rp 15 jt di jurnal 1 Des, Neraca 30 Nov vs Cash Flow beda Rp 15 jt), BETA-045 (akumulasi penyusutan Assets & Recovery beda Rp 3,69 jt dari Neraca), BETA-046 (PDP Rp 850 rb menggantung setelah event selesai).
3. **Klasifikasi biaya:** BETA-040 (potongan deposit Rp 700 rb di Overhead, bukan HPP event).
4. **Status & UI:** BETA-044 (Payment Partial padahal lunas setelah revisi kontrak), BETA-042 (duplikat consumable inline tanpa peringatan), BETA-047/048 (notes & label aging).
5. **Belum ada:** Export laporan (BETA-018), cetak dokumen (BETA-014), CRM (BETA-015), field vendor lengkap (BETA-020).

---

## 7. Yang Belum Diuji / Catatan Jujur

- **U-35 (Tandai semua kembali):** tidak dapat diuji klik karena semua baris WD001/EN004 sudah returned saat pengecekan (tombol nonaktif); dialog tanggal/kondisi hanya diverifikasi dari kode.
- **U-36 peringatan over-baseline:** target tersimpan benar, tetapi tidak dibuat baris yang melebihi target sehingga Alert over-baseline belum pernah tampil di layar.
- **Retur sebagian per baris/qty** belum ada di UI (BETA-005 sisa).
- **Period Close, Rekonsiliasi Bank, Import Bank Statement, Save Policies, Master Data Settings, Users & Roles** tidak dijalankan.
- **Pembuatan ulang data setelah insiden reset multi-tab:** data akhir dipulihkan dari snapshot (lihat catatan integritas di atas), seluruh angka diverifikasi ulang di layar; riwayat lengkap klik-klik sebelumnya tidak tersimpan di localStorage sebagai audit trail aplikasi (aplikasi tidak punya log audit global untuk event).
- **Tabel aset event (EditableTable):** beberapa baris placeholder ikut tersimpan saat update baris lain; dibersihkan manual dan tidak dihitung sebagai temuan baru tersendiri, tetapi berpotensi menimbulkan baris ganda jika pengguna tidak menghapusnya.

---

## 8. Status Data Akhir

- localStorage `renc:db:v1` **tidak di-reset**; data test 4 tersimpan (108.046 byte) dan dua tab browser dibiarkan terbuka:
  - `http://localhost:3000/finance?period=2026-11&tabs=payables` (Finance → Payables & Deposits Nov 2026)
  - `http://localhost:3000/reports?period=2026-11&tabs=profit-loss` (Reports → Profit & Loss Nov 2026)
- Isi: 4 customer, 10 vendor, 86 aset, 4 event (WD001/WD002/EN004 Completed, EN003 Cancelled), 14 pemakaian aset, 8 rental, 25 transaksi kas, 18 vendor bill, 8 vendor deposit, 3 invoice, 4 customer deposit, 69 jurnal, 2 entri penyusutan, 1 recovery target, 1 PO, 1 receipt.
- Saldo kas (Neraca 30 Nov): BCA Operasional Rp 332.000.000 + Mandiri Rp 0 + Kas Kecil -Rp 10.000.000 = Rp 322.000.000 (tercatat Rp 307.000.000 di Neraca 30 Nov karena BETA-041). Utang vendor Rp 74.600.000; PDP Rp 850.000; Biaya Akrual Rp 850.000; Piutang Rp 20.000.000; Uang Jaminan Vendor Rp 300.000; Akumulasi Penyusutan -Rp 4.228.361.
- Tidak ada commit/push yang dilakukan. Screenshot `BETA4_*.png` disimpan di `docs/test/screenshots/`.

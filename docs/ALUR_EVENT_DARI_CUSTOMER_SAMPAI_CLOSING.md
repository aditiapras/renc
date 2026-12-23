# Alur Event: dari Customer sampai Costing & Closing

Dokumen ini menjelaskan **alur lengkap satu event** mulai dari membuat data pelanggan, membuat event, menyusun kontrak & anggaran, merencanakan dan memakai barang, mencatat biaya, menerima pembayaran, menghitung HPP, sampai menutup event & periode.

Contoh yang dipakai adalah fixture **`WD001` — Andi & Sari** (Wedding, 20 Juli 2026, Gedung Serbaguna Bandung) dengan nilai kontrak **Rp75.000.000**. Semua angka di bawah sama dengan data dummy di `lib/dummy-data/` dan bisa dilihat langsung di aplikasi.

> Catatan: pada MVP ini form belum menyimpan ke database; angka di bawah adalah kondisi data dummy yang menjadi acuan tampilan dan laporan.

---

## Ringkasan Angka Kunci `WD001`

| Komponen | Nilai |
|---|---:|
| Nilai kontrak | Rp75.000.000 |
| DP diterima (2 Juli) | Rp30.000.000 |
| Pelunasan (25 Juli) | Rp45.000.000 |
| Anggaran baseline | Rp36.500.000 |
| HPP aktual | Rp38.000.000 |
| Laba kotor event | Rp37.000.000 |
| Margin kotor | 49,3% |
| Overhead Juli | Rp2.000.000 |
| Beban penyusutan Juli | Rp1.000.000 |
| Laba bersih bisnis Juli | Rp34.000.000 |
| Kas akhir Juli | Rp44.000.000 |
| Persediaan akhir | Rp1.300.000 |
| Nilai buku aset tetap | Rp29.000.000 |
| Neraca 31 Juli | Aset = Liabilitas + Ekuitas = Rp74.300.000 |

---

## Tahap 0 — Data Master & Saldo Awal

Sebelum ada event, aplikasi sudah memiliki data master dan saldo awal.

### 0.1 Tambah Pelanggan

1. Buka **Event → Pelanggan** (`/events?tabs=customers`).
2. Klik **Tambah Pelanggan** (dialog).
3. Isi:
   - **Nama Pelanggan**: `Andi & Sari`
   - **Telepon**: `0812-1111-0001`
   - **Email**: `andi.sari@example.com`
   - **Alamat**: `Jl. Dago No. 10, Bandung`
4. Klik **Simpan Pelanggan**. Pelanggan baru langsung muncul di tabel (avatar dibuat otomatis lewat UI Avatars dengan background random).

### 0.2 Master yang Dibutuhkan

| Master | Contoh data |
|---|---|
| Vendor | Toko Bunga Lestari (supplier), Bengkel Karya Besi (supplier), Vendor Rental Jaya (rental), Florist Anggrek (florist), Trans Jaya Logistik (transport), Kru Dekorasi Lepas (crew) |
| Lokasi | Gudang Utama, Gudang Cabang, Lokasi Event WD001 |
| Satuan | ikat, buah, roll, batang, meter, unit, paket, pcs |
| Kategori biaya | Bahan Consumables, Jasa Florist, Upah Kru, Transportasi, Konsumsi Kru, Rental Barang, Overhead Operasional, Pembelian Aset |
| Rekening kas/bank | BCA Operasional, Mandiri Bisnis, Kas Kecil |
| Kebijakan | Mata uang IDR, zona waktu Asia/Jakarta, batas kapitalisasi Rp1.000.000, DP hangus, penyusutan beban periode, rata-rata bergerak |

### 0.3 Saldo Awal (fixture)

Jurnal pembuka `J2026060001` (30 Juni 2026, periode `2026-06` Closed):

| Akun | Debit | Kredit |
|---|---:|---:|
| Kas & Bank | Rp15.000.000 | |
| Persediaan Consumables | Rp3.300.000 | |
| Aset Tetap | Rp26.000.000 | |
| Akumulasi Penyusutan | | Rp4.000.000 |
| Modal Disetor | | Rp40.300.000 |

Aset bersih awal = `15 + 3,3 + 26 − 4 = Rp40.300.000`.

---

## Tahap 1 — Inquiry: Membuat Event

1. Buka **Event → Semua Event** (`/events?tabs=events`).
2. Klik **Buat Event Baru** (sheet).
3. Isi form:

| Field | Nilai contoh |
|---|---|
| Pelanggan | Andi & Sari |
| Jenis Acara | Wedding |
| Tanggal Acara | 2026-07-20 |
| Tanggal Pasang | 2026-07-19 |
| Tanggal Bongkar | 2026-07-21 |
| Venue | Gedung Serbaguna Bandung |
| Nilai Kontrak | 75000000 |
| Anggaran Baseline | 36500000 |
| Catatan | Paket dekorasi wedding |

4. Klik **Simpan Event**.

**Hasil:**
- Event `WD001` terbentuk dengan status: Operasional `Inquiry`, Review Biaya `Draft`, Pembayaran `Unpaid`, Posting `Draft`.
- Belum ada jurnal, belum ada pengurangan stok, belum ada pendapatan.
- Nilai kontrak di tahap ini masih estimasi; belum menjadi piutang.

---

## Tahap 2 — Confirmed: Kontrak, Termin, Anggaran, Kebutuhan

Buka detail event `/events/WD001`.

### 2.1 Kontrak & Termin

Tab **Kontrak & Termin** → tombol **Revisi Kontrak** (sheet):

| Field | Nilai |
|---|---|
| Versi Kontrak | 1 |
| Tanggal Kontrak | 2026-06-20 |
| Nilai Asli | 75000000 |
| Diskon | 0 |
| Nilai Neto | 75000000 |
| Catatan Revisi | Kontrak awal paket dekorasi wedding |
| Nominal DP | 30000000 |
| Jatuh Tempo DP | 2026-07-02 |
| Nominal Pelunasan | 45000000 |
| Jatuh Tempo Pelunasan | 2026-07-25 |

Klik **Konfirmasi Kontrak** (tombol di atas header) → status operasional menjadi `Confirmed`. Nilai jual dan target biaya dikunci sebagai versi kontrak. **Kontrak bukan uang masuk.**

### 2.2 Anggaran Baseline

Tab **Anggaran** → **Tambah Baris Anggaran** untuk setiap kategori:

| Kategori | Deskripsi | Baseline | Revisi | Realisasi |
|---|---|---:|---:|---:|
| Bahan Consumables | Bunga segar & consumables | Rp14.000.000 | Rp14.000.000 | Rp14.000.000 |
| Jasa Florist | Jasa florist | Rp5.000.000 | Rp5.000.000 | Rp5.000.000 |
| Upah Kru | Upah kru lapangan | Rp7.500.000 | Rp7.500.000 | Rp8.000.000 |
| Transportasi | Transportasi pasang & bongkar | Rp4.000.000 | Rp4.000.000 | Rp4.000.000 |
| Konsumsi Kru | Konsumsi kru | Rp1.000.000 | Rp1.000.000 | Rp1.000.000 |
| Rental Barang | Sewa kursi tambahan & tenda | Rp5.000.000 | Rp5.000.000 | Rp6.000.000 |
| **Total** | | **Rp36.500.000** | **Rp36.500.000** | **Rp38.000.000** |

Selisih realisasi vs baseline: **+Rp1.500.000** (upah kru +Rp500.000, rental +Rp1.000.000).

### 2.3 Kebutuhan Barang & Sewa

Tab **Barang & Sewa** → **Tambah Kebutuhan**:

| Tipe | Nama | Rencana | Aktual | Satuan | Harga Satuan |
|---|---|---:|---:|---|---:|
| asset | Backdrop Besi Utama (`BDP001`) | 1 | 1 | unit | — |
| asset | Rangka Reusable Baru (`RNG001`) | 1 | 1 | unit | — |
| asset | Soko / Tiang Dekorasi (`SKO001`) | 10 | 10 | unit | — |
| consumable | Bunga Segar (`BNG001`) | 300 | 300 | ikat | Rp40.000 |
| consumable | Floral Foam (`FFM001`) | 30 | 30 | buah | Rp15.000 |
| consumable | Pita Satin (`PTA001`) | 60 | 60 | roll | Rp12.000 |
| consumable | Lem Tembak (`LEM001`) | 50 | 50 | batang | Rp5.000 |
| consumable | Kain Tile Sekali Pakai (`KTN001`) | 58 | 58 | meter | Rp10.000 |
| rental | Sewa Kursi & Tenda | 1 | 1 | paket | Rp6.000.000 |
| service | Jasa Florist Anggrek | 1 | 1 | paket | Rp5.000.000 |

Nilai consumables yang akan dipakai:
`Bunga 300 × Rp40.000 = Rp12.000.000` + `stok lama (foam, pita, lem, kain) = Rp2.000.000` → **Rp14.000.000**.

---

## Tahap 3 — Preparation & Pelaksanaan

### 3.1 Terima DP Pelanggan (2 Juli)

Tab **Tagihan & Pembayaran** → **Catat Pembayaran** (dialog):

| Field | Nilai |
|---|---|
| Jenis Pembayaran | Uang Muka (DP) |
| Tanggal | 2026-07-02 |
| Jumlah | 30000000 |
| Rekening Tujuan | BCA Operasional |
| Referensi | DPWD001 |

**Jurnal `J2026070001`:**

| Akun | Debit | Kredit |
|---|---:|---:|
| Kas & Bank | Rp30.000.000 | |
| Uang Muka Pelanggan (DP) | | Rp30.000.000 |

Dampak: kas +Rp30.000.000, liabilitas DP +Rp30.000.000, pendapatan masih **Rp0**. Sisa nilai kontrak Rp45.000.000 tetapi piutang buku besar masih Rp0.

### 3.2 Beli Rangka Reusable Baru (5 Juli) — Aset, bukan HPP

**Pembelian & Vendor → Pesanan** → **Buat Pesanan**:

| Field | Nilai |
|---|---|
| Vendor | Bengkel Karya Besi |
| Tipe | asset |
| Event Terkait | WD001 |
| Tanggal | 2026-07-05 |
| Deskripsi | Rangka Reusable Baru |
| Qty | 1 unit |
| Harga Satuan | 8000000 |

Lalu catat penerimaan (RC202607002) dan pembayaran di **Finance → Transaksi**:

| Field | Nilai |
|---|---|
| Tipe | Pengeluaran |
| Tanggal | 2026-07-05 |
| Rekening | BCA Operasional |
| Jumlah | 8000000 |
| Pihak Terkait | Bengkel Karya Besi |
| Event | WD001 |
| Referensi | PO202607002 |

**Jurnal `J2026070002`:**

| Akun | Debit | Kredit |
|---|---:|---:|
| Aset Tetap | Rp8.000.000 | |
| Kas & Bank | | Rp8.000.000 |

Dampak: kas −Rp8.000.000, aset tetap +Rp8.000.000, **HPP tidak berubah**. Aset baru `RNG001`: perolehan Rp8.000.000, nilai sisa Rp800.000, masa manfaat 30 bulan, penyusutan Rp240.000/bulan.

### 3.3 Beli Bunga Segar untuk Stok (6 Juli) — Persediaan, bukan HPP

**Pembelian & Vendor → Pesanan** → **Buat Pesanan**:

| Field | Nilai |
|---|---|
| Vendor | Toko Bunga Lestari |
| Tipe | consumable |
| Event | WD001 |
| Tanggal | 2026-07-06 |
| Deskripsi | Bunga Segar |
| Qty | 300 ikat |
| Harga Satuan | 40000 |

Penerimaan RC202607001 → pembayaran 6 Juli 2026 sebesar Rp12.000.000 via BCA, referensi PO202607001.

**Jurnal `J2026070003`:**

| Akun | Debit | Kredit |
|---|---:|---:|
| Persediaan Consumables | Rp12.000.000 | |
| Kas & Bank | | Rp12.000.000 |

Dampak: kas −Rp12.000.000, persediaan +Rp12.000.000, belum ada HPP.

### 3.4 Transfer ke Lapangan (18 Juli)

**Inventory → Mutasi Stok** → **Catat Mutasi**:

| Field | Nilai |
|---|---|
| Tipe Mutasi | transfer |
| Tanggal | 2026-07-18 |
| SKU | Bunga Segar (`BNG001`) |
| Lokasi | Gudang Utama |
| Lokasi Tujuan | Lokasi Event WD001 |
| Qty | 300 |
| Event | WD001 |
| Referensi | Transfer ke Lokasi Event WD001 |

Mutasi mencatat `transfer_out` dari Gudang Utama dan `transfer_in` ke Lokasi Event WD001. **Bukan pemakaian**, jadi belum membentuk HPP; nilai persediaan gabungan tidak berubah.

### 3.5 Pemakaian Bahan di Event (19 Juli)

**Inventory → Mutasi Stok** → **Catat Mutasi** tipe `issue_event` untuk tiap SKU:

| SKU | Lokasi | Qty | Harga Satuan | Nilai |
|---|---|---:|---:|---:|
| BNG001 Bunga Segar | Lokasi Event WD001 | 300 ikat | Rp40.000 | Rp12.000.000 |
| FFM001 Floral Foam | Gudang Utama | 30 buah | Rp15.000 | Rp450.000 |
| PTA001 Pita Satin | Gudang Utama | 60 roll | Rp12.000 | Rp720.000 |
| LEM001 Lem Tembak | Gudang Utama | 50 batang | Rp5.000 | Rp250.000 |
| KTN001 Kain Tile | Gudang Utama | 58 meter | Rp10.000 | Rp580.000 |
| **Total** | | | | **Rp14.000.000** |

**Jurnal `J2026070004`:**

| Akun | Debit | Kredit |
|---|---:|---:|
| PDP (Pekerjaan Dalam Proses) | Rp14.000.000 | |
| Persediaan Consumables | | Rp14.000.000 |

Persediaan akhir: `Rp3.300.000 + Rp12.000.000 − Rp14.000.000 = Rp1.300.000`.

### 3.6 Bayar Biaya Langsung (8–11 Juli)

Di **Event detail → Realisasi & HPP → Catat Biaya Langsung** (atau **Finance → Transaksi**):

| Tanggal | Biaya | Vendor/Pihak | Jumlah | Referensi | Status |
|---|---|---|---:|---|---|
| 2026-07-08 | Jasa Florist | Florist Anggrek | Rp5.000.000 | FLRWD001 | PDP |
| 2026-07-09 | Upah Kru | Kru Dekorasi Lepas | Rp8.000.000 | KRUWD001 | PDP |
| 2026-07-10 | Transportasi | Trans Jaya Logistik | Rp4.000.000 | TRPWD001 | PDP |
| 2026-07-11 | Konsumsi Kru | Konsumsi Kru | Rp1.000.000 | KNSWD001 | PDP |

Jurnal:

| No. | Akun Debit | Akun Kredit | Nilai |
|---|---|---|---:|
| J2026070005 | PDP | Kas & Bank | Rp5.000.000 |
| J2026070006 | PDP | Kas & Bank | Rp8.000.000 |
| J2026070007 | PDP | Kas & Bank | Rp4.000.000 |
| J2026070008 | PDP | Kas & Bank | Rp1.000.000 |

Total kas keluar untuk empat biaya ini = **Rp18.000.000**.

### 3.7 Rental Diterima, Belum Dibayar (12 Juli)

**Pembelian & Vendor → Rental** → **Buat Rental** (atau PO langsung event):

| Field | Nilai |
|---|---|
| Vendor | Vendor Rental Jaya |
| Event | WD001 |
| Tanggal Ambil | 2026-07-19 |
| Tanggal Kembali | 2026-07-21 |
| Item | Sewa Kursi Tambahan & Tenda |
| Qty | 1 paket |
| Harga Satuan | 6000000 |
| Deposit | 0 |

Penerimaan RC202607003, faktur INVVRJ0719 (jatuh tempo 2026-07-26).

**Jurnal `J2026070009`:**

| Akun | Debit | Kredit |
|---|---:|---:|
| PDP | Rp6.000.000 | |
| Utang Vendor | | Rp6.000.000 |

Dampak: utang vendor +Rp6.000.000, kas **belum** keluar.

### 3.8 Posisi PDP & Kas Saat Wedding Selesai (sebelum pelunasan)

- Total PDP = `14.000.000 + 5.000.000 + 8.000.000 + 4.000.000 + 1.000.000 + 6.000.000 = Rp38.000.000`.
- Kas saat wedding selesai: `15.000.000 + 30.000.000 − 8.000.000 − 12.000.000 − 18.000.000 = Rp7.000.000`.
- Kebutuhan dana di luar DP yang sudah diterima = Rp8.000.000.
- Sewa Rp6.000.000 masih utang, bukan uang keluar hari itu.

### 3.9 Aset Keluar/Kembali & Inspeksi

Di **Aset → Reservasi** / **Detail Aset → Pemakaian**:

- `BDP001` Backdrop Besi Utama: keluar 2026-07-19, kembali 2026-07-21, kondisi `good`.
- `RNG001` Rangka Reusable Baru: keluar 2026-07-19, kembali 2026-07-21, kondisi `good`.
- `SKO001` Soko / Tiang Dekorasi: keluar 10 unit 2026-07-19, kembali 2026-07-21, kondisi `damaged` (1 unit perlu perbaikan sambungan).
- Tindak lanjut: **Perawatan** `mnt001` (2026-07-23) perbaikan 1 unit Soko Rp350.000; `mnt002` pembersihan backdrop Rp150.000. Biaya maintenance dicatat terpisah dari penyusutan dan cost recovery.

### 3.10 Stok Opname (31 Juli, Draft)

**Inventory → Stok Opname**:

| SKU | Sistem | Fisik | Selisih | Alasan |
|---|---:|---:|---:|---|
| FFM001 Floral Foam | 10 | 10 | 0 | — |
| PTA001 Pita Satin | 40 | 40 | 0 | — |
| LEM001 Lem Tembak | 50 | 48 | −2 | 2 batang patah saat penyimpanan |
| KTN001 Kain Tile | 42 | 42 | 0 | — |

Status opname masih `Draft`; koreksi baru diposting setelah **Setujui Koreksi** oleh Pemilik/Finance (menghasilkan mutasi koreksi + jejak audit).

---

## Tahap 4 — Jasa Selesai & Pengakuan Pendapatan (20 Juli)

Di header detail event klik **Selesaikan Jasa** (dialog konfirmasi).

Jurnal yang terbentuk:

1. **J2026070012 — Pengakuan pendapatan**

| Akun | Debit | Kredit |
|---|---:|---:|
| Piutang Pelanggan | Rp75.000.000 | |
| Pendapatan Event | | Rp75.000.000 |

2. **J2026070013 — Penerapan DP ke tagihan**

| Akun | Debit | Kredit |
|---|---:|---:|
| Uang Muka Pelanggan (DP) | Rp30.000.000 | |
| Piutang Pelanggan | | Rp30.000.000 |

3. **J2026070014 — PDP pindah ke HPP**

| Akun | Debit | Kredit |
|---|---:|---:|
| HPP Event | Rp38.000.000 | |
| PDP | | Rp38.000.000 |

**Hasil:**
- Pendapatan diakui Rp75.000.000.
- DP tersisa Rp0 (sudah diterapkan).
- Piutang buku besar Rp45.000.000.
- PDP Rp0; HPP Rp38.000.000.
- Laba kotor = `75.000.000 − 38.000.000 = Rp37.000.000`.
- Margin kotor = `37.000.000 / 75.000.000 = 49,3%`.
- Selisih biaya vs anggaran baseline = `38.000.000 − 36.500.000 = Rp1.500.000`.

Di tab **Tagihan & Pembayaran** saat ini terlihat: Nilai Kontrak Rp75 jt, DP Diterima Rp30 jt, Pendapatan Diakui Rp75 jt, Piutang Buku Besar Rp45 jt, Kas Masuk Rp30 jt.

---

## Tahap 5 — Pelunasan, Bayar Vendor, Overhead, Penyusutan

### 5.1 Terima Pelunasan (25 Juli)

Tab **Tagihan & Pembayaran** → **Catat Pembayaran**:

| Field | Nilai |
|---|---|
| Jenis Pembayaran | Pelunasan |
| Tanggal | 2026-07-25 |
| Jumlah | 45000000 |
| Rekening Tujuan | BCA Operasional |
| Referensi | PELWD001 |

**Jurnal `J2026070015`:**

| Akun | Debit | Kredit |
|---|---:|---:|
| Kas & Bank | Rp45.000.000 | |
| Piutang Pelanggan | | Rp45.000.000 |

Piutang menjadi 0; kas menjadi `7.000.000 + 45.000.000 = Rp52.000.000`.

### 5.2 Bayar Utang Vendor Rental (26 Juli)

**Finance → Transaksi** → Pengeluaran Rp6.000.000, BCA, referensi VBVRJ0719.

**Jurnal `J2026070016`:**

| Akun | Debit | Kredit |
|---|---:|---:|
| Utang Vendor | Rp6.000.000 | |
| Kas & Bank | | Rp6.000.000 |

Utang vendor 0; kas menjadi Rp46.000.000.

### 5.3 Bayar Overhead Gudang (28 Juli)

**Finance → Transaksi** → Pengeluaran Rp2.000.000, BCA, referensi OVH0726.

**Jurnal `J2026070017`:**

| Akun | Debit | Kredit |
|---|---:|---:|
| Beban Overhead Operasional | Rp2.000.000 | |
| Kas & Bank | | Rp2.000.000 |

Kas menjadi Rp44.000.000.

### 5.4 Penyusutan Aset (31 Juli)

**Aset → Penyusutan → Jalankan Penyusutan** (dialog periode `2026-07`).

**Jurnal `J2026070018`:**

| Akun | Debit | Kredit |
|---|---:|---:|
| Beban Penyusutan | Rp1.000.000 | |
| Akumulasi Penyusutan | | Rp1.000.000 |

Rincian penyusutan Juli:

| Aset | Perolehan | Nilai Sisa | Masa Manfaat | Beban/Bulan |
|---|---:|---:|---:|---:|
| BDP001 Backdrop Besi Utama | Rp8.000.000 | Rp800.000 | 30 bulan | Rp240.000 |
| RNG001 Rangka Reusable Baru | Rp8.000.000 | Rp800.000 | 30 bulan | Rp240.000 |
| SKO001 Soko / Tiang Dekorasi | Rp5.000.000 | Rp500.000 | 30 bulan | Rp150.000 |
| VASA Vas Kaca Tinggi Lot A | Rp3.000.000 | Rp300.000 | 30 bulan | Rp90.000 |
| VASB Vas Kaca Tinggi Lot B | Rp2.500.000 | Rp400.000 | 30 bulan | Rp70.000 |
| KRS001 Kursi Tiffany | Rp6.000.000 | Rp600.000 | 30 bulan | Rp180.000 |
| GSN001 Genset Portable | Rp1.500.000 | Rp300.000 | 40 bulan | Rp30.000 |
| **Total** | **Rp34.000.000** | | | **Rp1.000.000** |

Penyusutan tidak mengurangi kas. Akumulasi penyusutan menjadi `4.000.000 + 1.000.000 = Rp5.000.000`; nilai buku aset tetap `34.000.000 − 5.000.000 = Rp29.000.000`.

---

## Tahap 6 — Cost Recovery (Manajemen, bukan HPP/Jurnal)

Di **Aset → Cost Recovery**:

| Aset | Target | Target Pakai | Tarif/Pakai | Pemakaian | Akumulasi | Sisa | Status |
|---|---:|---:|---:|---:|---:|---:|---|
| BDP001 Backdrop | Rp8.000.000 | 20 | Rp400.000 | 6 | Rp2.400.000 | Rp5.600.000 | 30% in progress |
| SKO001 Soko | Rp5.000.000 | 10 | Rp500.000 | 10 | Rp5.000.000 | Rp0 | 100% tercapai |
| RNG001 Rangka Baru | Rp8.000.000 | 20 | Rp400.000 | 0 | Rp0 | Rp8.000.000 | 0% |
| KRS001 Kursi Tiffany | Rp6.000.000 | 12 | Rp500.000 | 6 | Rp3.000.000 | Rp3.000.000 | 50% |

Angka ini hanya indikator pricing/balik modal internal; **tidak masuk HPP, jurnal, atau laba rugi**.

---

## Tahap 7 — Laporan Setelah Event

### 7.1 Laba Rugi Juli 2026

| Komponen | Nilai |
|---|---:|
| Pendapatan | Rp75.000.000 |
| HPP | (Rp38.000.000) |
| **Laba Kotor** | **Rp37.000.000** |
| Overhead Operasional | (Rp2.000.000) |
| Beban Penyusutan | (Rp1.000.000) |
| **Laba Bersih Periode** | **Rp34.000.000** |

### 7.2 Arus Kas Juli 2026

| Komponen | Nilai |
|---|---:|
| Arus kas operasi (`75 − 12 − 18 − 6 − 2`) | Rp37.000.000 |
| Arus kas investasi (beli rangka) | (Rp8.000.000) |
| Arus kas pendanaan | Rp0 |
| Kenaikan kas bersih | Rp29.000.000 |
| Saldo awal | Rp15.000.000 |
| **Saldo akhir** | **Rp44.000.000** |

Catatan: kontribusi kas terkait event sejak booking = `DP 30 + pelunasan 45 − beli bahan 12 − biaya dibayar 18 − bayar vendor 6 = Rp31.000.000`; berbeda dari margin Rp37.000.000 karena pembelian aset Rp8.000.000 dan penyusutan/overhead.

### 7.3 Posisi Keuangan 31 Juli 2026

| Bagian | Nilai |
|---|---:|
| Kas & Bank | Rp44.000.000 |
| Persediaan Consumables | Rp1.300.000 |
| Aset Tetap (bruto) | Rp34.000.000 |
| Akumulasi Penyusutan | (Rp5.000.000) |
| **Total Aset** | **Rp74.300.000** |
| Liabilitas | Rp0 |
| Modal Disetor | Rp40.300.000 |
| Laba Periode Berjalan | Rp34.000.000 |
| **Total Ekuitas** | **Rp74.300.000** |

Neraca seimbang: `Aset Rp74.300.000 = Liabilitas Rp0 + Ekuitas Rp74.300.000`.

---

## Tahap 8 — Review Biaya, Rekonsiliasi & Closing

### 8.1 Tutup Review Biaya Event

Di header detail event klik **Tutup Review Biaya** (dialog) → status review biaya menjadi `Closed`, angka costing event dikunci. Event juga sudah `Completed` dan posting `Posted`.

### 8.2 Rekonsiliasi Bank

**Finance → Rekonsiliasi**:

- Baris bank yang cocok 1-ke-1: DP 30 jt, pelunasan 45 jt, bunga 12 jt, rangka 8 jt, transport 4 jt, konsumsi 1 jt, vendor rental 6 jt, overhead 2 jt.
- Contoh **1-ke-banyak**: satu mutasi bank `-Rp13.000.000` (FLR-KRU-WD001) dicocokkan ke dua transaksi: florist Rp5.000.000 + kru Rp8.000.000.
- Contoh **belum cocok**: mutasi bank `ADM0731` tanggal 2026-07-31 sebesar `-Rp15.000` (biaya admin bank) belum memiliki transaksi sistem → selesaikan lewat **Catat Biaya Bank** (dialog: tanggal, rekening, deskripsi, jumlah).

### 8.3 Tutup Periode

**Finance → Periode**:

Periode `2026-07` berstatus `Open` (siap tutup) dengan checklist:
- Rekonsiliasi kas/bank
- Umur piutang & utang
- DP & deposit
- Stok & PDP
- Penyusutan
- Jurnal seimbang
- Review & kunci periode

Klik **Tutup Periode** (dialog) → pilih periode `2026-07`, isi catatan, klik **Kunci Periode**. Setelah dikunci:
- Posting mundur ke periode ini ditolak.
- Koreksi harus lewat periode terbuka atau buka kembali dengan alasan & izin.
- Periode `2026-06` sudah `Closed`; `2026-08` masih `Open`.

### 8.4 Output Akhir

Event `WD001` selesai dengan:
- Nilai kontrak Rp75.000.000; seluruhnya sudah ditagih dan dibayar.
- HPP final Rp38.000.000; margin Rp37.000.000 (49,3%).
- Persediaan akhir Rp1.300.000; aset tetap neto Rp29.000.000.
- Kas akhir Juli Rp44.000.000; laba bersih Juli Rp34.000.000; neraca seimbang Rp74.300.000.
- Semua jurnal seimbang (`Debit = Kredit`) dan dapat ditelusuri ke dokumen sumber.

---

## Contoh Tambahan: Event Dibatalkan (`WD007`)

`WD007` — Hasan & Nadia, Wedding 3 Oktober 2026, kontrak Rp40.000.000:

1. **5 Agustus 2026** — Terima DP Rp15.000.000:
   - `Dr Kas & Bank 15.000.000 / Cr Uang Muka Pelanggan 15.000.000`
2. **12 Agustus 2026** — Bayar kru Rp2.500.000 yang tidak dapat dikembalikan:
   - `Dr Beban PDP Hangus 2.500.000 / Cr Kas & Bank 2.500.000`
3. **20 Agustus 2026** — Event dibatalkan (DP hangus):
   - `Dr Uang Muka Pelanggan 15.000.000 / Cr Pendapatan Pembatalan 15.000.000`
   - Status: Operasional `Cancelled`, Review Biaya `Closed`, Posting `Posted`.
   - Tidak ada refund; biaya PDP hangus dibebankan terpisah, transaksi asli tidak dihapus.

---

## Peta Cepat: Fitur UI yang Dipakai di Setiap Tahap

| Tahap | Halaman / Tab | Tombol / Form |
|---|---|---|
| Tambah pelanggan | `/events?tabs=customers` | Tambah Pelanggan (Dialog) |
| Buat event | `/events?tabs=events` | Buat Event Baru (Sheet) |
| Kontrak & termin | `/events/WD001?tabs=contract` | Revisi Kontrak (Sheet), Konfirmasi Kontrak (Dialog) |
| Anggaran | `/events/WD001?tabs=budget` | Tambah Baris Anggaran (Sheet) |
| Kebutuhan barang/sewa | `/events/WD001?tabs=items` | Tambah Kebutuhan (Sheet) |
| Terima DP / pelunasan | `/events/WD001?tabs=billing` | Catat Pembayaran (Dialog) |
| Beli bahan/aset/rental | `/purchasing?tabs=orders` / `rentals` | Buat Pesanan / Buat Rental (Sheet) |
| Terima barang/jasa | `/purchasing?tabs=receipts` | Catat Penerimaan (Sheet) |
| Mutasi & pemakaian stok | `/inventory?tabs=movements` | Catat Mutasi (Sheet) |
| Opname | `/inventory?tabs=opname` | Mulai Stok Opname (Sheet), Setujui Koreksi (Dialog) |
| Catat biaya langsung | `/events/WD001?tabs=costing` | Catat Biaya Langsung (Sheet) |
| Selesaikan jasa | `/events/WD001` header | Selesaikan Jasa (Dialog) |
| Transaksi kas/bank | `/finance?tabs=transactions` | Catat Transaksi (Sheet) |
| Penyusutan | `/assets?tabs=depreciation` | Jalankan Penyusutan (Dialog) |
| Cost recovery | `/assets?tabs=cost-recovery` | Atur Target Recovery (Sheet) |
| Rekonsiliasi | `/finance?tabs=reconciliation` | Impor Mutasi CSV (Dialog), Catat Biaya Bank (Dialog) |
| Tutup periode | `/finance?tabs=periods` | Tutup Periode (Dialog) |
| Laporan | `/reports?tabs=...` | tab Laba Rugi / Posisi Keuangan / Arus Kas / dll. |

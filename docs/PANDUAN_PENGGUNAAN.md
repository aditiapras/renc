# Panduan Penggunaan — Rencana Dekorasi

Rencana Dekorasi adalah aplikasi operasional dan keuangan untuk bisnis dekorasi wedding/engagement. Aplikasi mencakup pengelolaan event, pelanggan, inventory consumables, aset reusable, pembelian & vendor, finance (jurnal, kas/bank, periode), serta laporan.

> Untuk penjelasan lengkap semua fitur dan konsep bisnis, lihat [DOKUMENTASI_FITUR.md](DOKUMENTASI_FITUR.md).
>
> **Status saat ini:** UI MVP berjalan dengan **dummy data** terpusat di `lib/dummy-data/`. Backend Convex, autentikasi nyata, dan penyimpanan permanen belum diaktifkan. Sebagian besar form menampilkan UI dan menutup setelah submit; penambahan pelanggan baru sudah memperbarui tabel secara lokal.

---

## 1. Menjalankan Aplikasi

### Prasyarat

- [Bun](https://bun.sh) (versi proyek: `bun@1.3.14`)
- Node.js >= 20 (disarankan)

### Instalasi & Development

```bash
bun install
bun dev
```

Buka [http://localhost:3000](http://localhost:3000). Halaman `/` otomatis redirect ke `/dashboard`.

### Build & Produksi

```bash
bun run build
bun run start
```

### Pemeriksaan

```bash
bunx tsc --noEmit   # cek TypeScript
bun run lint         # eslint
```

---

## 2. Akses & Halaman Awal

| Route | Keterangan |
|---|---|
| `/` | Redirect ke `/dashboard` |
| `/login` | Halaman login (preview UI, belum terhubung autentikasi) |
| `/forgot-password` | Form lupa password (preview) |
| `/dashboard` | Ringkasan utama aplikasi |
| `/data-table-demo` | Demo komponen DataTable di luar navigasi utama |

---

## 3. Navigasi Utama

Sidebar berisi 8 menu utama (flat):

1. **Dashboard**
2. **Event**
3. **Inventory**
4. **Pembelian & Vendor**
5. **Finance**
6. **Aset**
7. **Laporan**
8. **Pengaturan**

Setiap halaman modul menggunakan **tab berbasis query string** (`nuqs`), contoh:

- `/events?tabs=events` atau `/events?tabs=customers`
- `/inventory?tabs=overview` | `items` | `movements` | `opname` | `warehouse`
- `/purchasing?tabs=overview` | `orders` | `receipts` | `rentals` | `vendors`
- `/finance?tabs=overview` | `transactions` | `receivables` | `payables` | `reconciliation` | `journals` | `periods`
- `/assets?tabs=list` | `reservations` | `maintenance` | `depreciation` | `cost-recovery`
- `/reports?tabs=events` | `inventory` | `balances` | `profit-loss` | `balance-sheet` | `cash-flow` | `assets`
- `/settings?tabs=general` | `users` | `accounts` | `master` | `audit`

Tab yang aktif tersimpan di URL sehingga bisa dibagikan/di-refresh.

---

## 4. Panduan per Modul

### 4.1 Dashboard

Tiga tab: **Events**, **Finance**, **Inventory**.

- **Events**: KPI Total Event, Event Aktif, Nilai Kontrak, Laba Kotor/Margin; daftar event terbaru dengan checkbox dan link ke detail event.
- **Finance**: KPI Posisi Kas Total, Pendapatan Diakui, HPP, Laba Kotor, Piutang & Utang Terbuka, DP Pelanggan; daftar transaksi terbaru.
- **Inventory**: KPI Nilai Persediaan, Stok di Bawah Minimum, Aset Sedang Keluar, Bentrok Reservasi, Rental Belum Kembali; daftar stok menipis dan peringatan.

Tombol aksi di kanan atas berubah sesuai tab aktif (Buat Event Baru / Catat Transaksi / Kelola Inventory).

### 4.2 Event

- **Semua Event**: tabel event dengan pencarian, filter Status Operasional & Jenis Acara, pagination, checkbox seleksi. Klik kode event atau nama pelanggan untuk membuka detail.
- **Pelanggan**: tabel pelanggan dengan jumlah event & total nilai kontrak. Tombol **Tambah Pelanggan** membuka dialog; pelanggan baru langsung muncul di tabel (lokal).
- **Detail Event** (`/events/WD001`):
  - Header berisi judul, tanggal & dibuat oleh, serta **Status** (Operational, Cost Review, Payment, Posting).
  - Tombol aksi di atas header: **Edit Event**, **Konfirmasi Kontrak**, **Selesaikan Jasa**, **Tutup Review Biaya**, **Batalkan Event (DP Hangus)**.
  - 6 tab: **Kontrak & Termin**, **Anggaran**, **Barang & Sewa**, **Realisasi & HPP**, **Tagihan & Pembayaran**, **Riwayat**.
  - Setiap tab memiliki tombol aksi sendiri (mis. Revisi Kontrak, Tambah Baris Anggaran, Catat Biaya Langsung, Catat Pembayaran).

### 4.3 Inventory

- **Ringkasan**: nilai persediaan, SKU di bawah minimum, mutasi terbaru.
- **Barang (SKU)**: tabel SKU dengan stok, minimum, harga rata-rata, nilai, status stok; klik SKU untuk detail. Tombol **Tambah SKU** membuka sheet.
- **Mutasi Stok**: tabel mutasi (tanggal + referensi, barang, tipe, lokasi, qty, nilai) dengan filter tipe & lokasi.
- **Stok Opname**: daftar sesi opname, selisih fisik vs sistem, dan tombol **Setujui Koreksi**.
- **Gudang / Lapangan**: tampilan mobile-first event aktif, daftar kebutuhan, aset keluar, dan reservasi aktif (tanpa angka keuangan).
- **Detail SKU** (`/inventory/items/BNG001`): saldo per lokasi dan kartu riwayat mutasi; tombol **Edit SKU**.

### 4.4 Pembelian & Vendor

- **Ringkasan**: jumlah pesanan, penerimaan belum ditagih (akrual), rental aktif, deposit vendor terbuka.
- **Pesanan**: daftar PO; klik nomor untuk detail PO (baris pesanan, penerimaan terkait, status tagihan).
- **Penerimaan**: daftar penerimaan barang/jasa termasuk status akrual.
- **Rental**: daftar rental; klik nomor untuk detail rental (item, deposit, kondisi kembali) dengan tombol **Catat Retur**.
- **Vendor**: master vendor; klik kode untuk detail vendor (pesanan, rental, tagihan) dengan tombol **Tambah Vendor**.

### 4.5 Finance

- **Ringkasan**: posisi kas, pendapatan, HPP, laba kotor, piutang & utang terbuka, DP pelanggan; saldo per rekening; checklist periode berjalan; transaksi terbaru.
- **Transaksi**: daftar transaksi kas/bank dengan filter tipe, rekening, status; tombol **Catat Transaksi**.
- **Piutang & DP**: tagihan pelanggan dan uang muka (DP) pelanggan; tombol **Alokasi Pembayaran**.
- **Utang & Deposit**: tagihan vendor, beban akrual, deposit vendor; tombol **Catat Tagihan Vendor**.
- **Rekonsiliasi**: mutasi bank vs transaksi sistem (1-ke-1 / 1-ke-banyak, status matched/unmatched), proyeksi kebutuhan dana, tombol **Impor Mutasi CSV** dan **Catat Biaya Bank**.
- **Jurnal**: daftar jurnal berpasangan; klik nomor untuk detail debit/kredit, sumber, dan reversal.
- **Periode**: status periode (`Open`/`Closed`) dan checklist tutup periode; tombol **Tutup Periode**.

### 4.6 Aset

- **Daftar Aset**: tabel aset (kelas, pelacakan unit/lot, kondisi, nilai); klik kode untuk detail.
- **Reservasi**: daftar reservasi dengan peringatan bentrok jadwal dan riwayat keluar/kembali/inspeksi.
- **Perawatan**: daftar pekerjaan perawatan & biaya.
- **Penyusutan**: jadwal penyusutan bulanan (beban periode bisnis).
- **Cost Recovery**: progres balik modal internal per aset (bukan HPP/jurnal).
- **Detail Aset** (`/assets/BDP001`): 3 tab — Ringkasan, Pemakaian, Perawatan; tombol **Edit Aset** / **Catat Pemakaian** / **Tambah Perawatan**.

### 4.7 Laporan

Tab: **Per Event**, **Inventory**, **Umur Saldo**, **Laba Rugi**, **Posisi Keuangan**, **Arus Kas**, **Aset & Recovery**. Setiap tab memiliki tombol ekspor spesifik (UI).

### 4.8 Pengaturan

Tab: **Umum & Kebijakan**, **Pengguna & Peran**, **Rekening & Akun**, **Master Data**, **Jejak Audit**.

- Umum: kebijakan aktif (mata uang IDR, zona waktu, batas kapitalisasi, DP hangus, penyusutan beban periode, rata-rata bergerak).
- Pengguna: daftar pengguna & 5 peran (Pemilik, Admin Event, Gudang/Lapangan, Finance, Auditor).
- Rekening & Akun: rekening kas/bank dan Bagan Akun (CoA).
- Master Data: lokasi, satuan & konversi, kategori biaya/barang.
- Jejak Audit: timeline aktivitas event, reversal jurnal, dan tutup periode.

---

## 5. Pola UI Penting

### Dialog vs Sheet untuk Form

- **Dialog** dipakai untuk form dengan sedikit field (mis. Tambah Pelanggan, Catat Pembayaran, Tambah Vendor, Tambah Pengguna).
- **Sheet** dipakai untuk form dengan banyak field (mis. Buat Event, Tambah Aset, Catat Transaksi, Buat Jurnal Manual). Sheet form 2 kolom tampil lebih lebar (`sm:max-w-3xl`) dan floating dengan jarak 4 dari tepi layar.
- Field isian panjang (deskripsi, catatan, alasan, alamat, venue, item rental) menggunakan **Textarea**.

### Tabel

- Semua tabel memiliki **checkbox seleksi** di kolom paling kiri (tanpa action bar) dan select-all di header.
- Baris dipisahkan border; teks panjang membungkus (tidak dipotong/truncate).
- Kolom nilai uang/qty rata kanan, termasuk header.
- Pencarian global, filter (jika tersedia), dan pagination dengan pilihan jumlah baris per halaman.

### Badge Status

- Semua status memakai `StatusBadge` dengan warna dan ikon berbeda per status (mis. `Posted`, `Paid`, `Partial`, `Overdue`, `Active`, `Conflict`, `Damaged`).
- Nilai status diolah dulu sehingga tampil seperti `Direct Event` (bukan `direct_event`).
- Badge juga mendukung variant warna Tailwind kustom, contoh `primary-emerald`, `outline-indigo`, `secondary-amber`, dan prop `icon`.

### Role Simulasi

Komponen `RoleSwitcher` tersedia di `components/layout/role-switcher.tsx` (dapat diaktifkan di `DashboardHeader`). Saat aktif, peran Gudang/Lapangan menyembunyikan angka keuangan dan Auditor menampilkan mode baca-saja.

---

## 6. Data Dummy & Angka Acuan

Semua data dummy terpusat di `lib/dummy-data/`:

| File | Isi |
|---|---|
| `types.ts` | Tipe domain (role, status, event, inventory, aset, finance, dll.) |
| `master.ts` | Pengguna, pelanggan, vendor, lokasi, satuan, kategori, rekening, CoA, kebijakan |
| `events.ts` | 7 event (`WD001`–`WD007`) mencakup semua status |
| `inventory.ts` | SKU consumables, mutasi stok, stok opname |
| `assets.ts` | Aset hybrid (serial/lot/operasional), reservasi, pemakaian, maintenance, penyusutan, cost recovery |
| `purchasing.ts` | Pesanan, penerimaan, rental |
| `finance.ts` | Transaksi kas/bank, invoice, DP, utang, deposit, mutasi bank, jurnal, periode |
| `reports.ts` | Selector/agregator laporan (laba rugi, neraca, arus kas, proyeksi, dashboard) |

### Fixture `WD001`

- Kontrak Rp75.000.000; DP Rp30.000.000; pelunasan Rp45.000.000
- Anggaran baseline Rp36.500.000; HPP aktual Rp38.000.000; margin Rp37.000.000 (49,3%)
- Persediaan akhir Rp1.300.000
- Laba Juli Rp34.000.000; kas akhir Juli Rp44.000.000
- Neraca 31 Juli: aset = liabilitas + ekuitas = Rp74.300.000
- Arus kas Juli: operasi +Rp37.000.000, investasi −Rp8.000.000, net +Rp29.000.000

Semua nominal disimpan sebagai integer IDR dan ditampilkan penuh lewat `formatIDR` (`Rp 75.000.000`), tanpa singkatan `jt`/`M`.

### Mengubah Data Dummy

Edit file di `lib/dummy-data/`. Semua halaman, tabel, badge, dan laporan membaca dari data tersebut sehingga perubahan otomatis tercermin di UI. Untuk angka turunan laporan, gunakan selector di `lib/dummy-data/reports.ts`.

---

## 7. Struktur Proyek Singkat

```
app/
├─ (auth)/                # layout & halaman login/lupa password
├─ (dashboard)/           # layout sidebar + semua halaman modul
└─ data-table-demo/       # demo komponen DataTable
components/
├─ ui/                    # komponen shadcn/Base UI
├─ layout/                # sidebar, header, breadcrumb, role
├─ common/                # DataTable, SimpleTable, StatusBadge, TabbedPage, HeaderMeta, Timeline, dll.
├─ forms/                 # SchemaForm, semua form fitur, dialog pelanggan
├─ dashboard/ events/ inventory/ purchasing/ finance/ assets/ reports/ settings/
lib/
├─ dummy-data/            # data dummy & selector laporan
├─ format.ts              # format IDR, tanggal, periode, qty, label
└─ avatar.ts              # helper URL avatar ui-avatars
```

---

## 8. Batasan & Rencana Lanjutan

- Belum ada backend Convex; data dummy hilang saat reload (kecuali state lokal seperti tambah pelanggan).
- Form create/edit belum menyimpan ke database; baru UI + validasi dasar.
- Autentikasi masih preview UI; belum ada pembatasan akses nyata di server.
- Laporan memakai periode default Juli 2026 (`WD001`); beberapa saldo terbuka (piutang/utang/DP) memakai posisi 31 Agustus 2026.
- Rencana pengembangan lanjutan ada di `plan.md` dan daftar task di `task.md`.

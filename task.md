# Daftar Task Pengembangan UI & MVP — Rencana Dekorasi

**Acuan:** [plan.md](plan.md) (Kebijakan Tahap 0 & Target MVP Operasional Tahap 1–3)  
**Fokus Gelombang Ini:** (1) Setup Route & Layout → (2) Dummy Data Terpusat → (3) Implementasi UI MVP.  
**Konvensi UI:**
- **Sidebar minimal (menu utama saja):** Sidebar hanya menampilkan **8 menu utama (flat, tanpa sub-menu/dropdown)**.
- **Sub-halaman via Tabs (`nuqs`):** Seluruh sub-bagian di dalam tiap modul menggunakan **Tabs** berbasis **`nuqs`** dengan query string `?tabs=...` (mis. `/finance?tabs=transactions`, `/events/[id]?tabs=budget`).
- **Pengecualian route terpisah:** Route terpisah hanya dibuat untuk bagian yang **tidak bisa menggunakan tabs**, yaitu **8 halaman modul utama** dan **halaman detail entitas (`[id]`)**.
- **Create & Edit via `Dialog`/`Sheet`:** Seluruh aksi **Create, Edit, dan form transaksi** menggunakan **`Dialog`** (form singkat/konfirmasi) atau **`Sheet`** (form panjang/multi-baris) — **tidak membuat route/page khusus `/new` atau `/edit`**.  
*(Integrasi backend Full Convex dikerjakan pada gelombang berikutnya setelah alur dan UI MVP tervalidasi dengan dummy data.)*

---

## Task 1: Setup Route & Pemisahan Layout

Memisahkan layout autentikasi dan layout dashboard menggunakan Next.js App Router Route Groups, lalu menyiapkan seluruh route dan sub-route agar navigasi lengkap berjalan tanpa 404.

### 1.1 Struktur Layout, `nuqs`, & Root Redirect
- [x] Install `nuqs` via `bun add nuqs` dan bungkus children di `app/layout.tsx` dengan `NuqsAdapter` (`nuqs/adapters/next/app`).
- [x] Perbarui metadata di `app/layout.tsx` (judul: *Rencana Dekorasi*, deskripsi operasional & keuangan dekorasi wedding).
- [x] Ubah `app/page.tsx` agar melakukan redirect ke `/dashboard` (nantinya ke `/login` jika belum terautentikasi saat Convex Auth aktif).
- [x] Buat `app/(auth)/layout.tsx` untuk layout khusus autentikasi (split-screen branding *Rencana Dekorasi* + panel visual, tanpa sidebar).
- [x] Pindahkan `app/login/page.tsx` ke `app/(auth)/login/page.tsx` dan rapikan agar memakai `(auth)/layout.tsx`.
- [x] Buat route pendukung auth: `app/(auth)/forgot-password/page.tsx`.
- [x] Buat `app/(dashboard)/layout.tsx` yang membungkus `SidebarProvider`, `AppSidebar`, `SidebarInset`, serta sticky header (trigger sidebar, **dynamic breadcrumb** berdasarkan route aktif, tombol notifikasi, dan menu profil/simulasi peran).
- [x] Pindahkan `app/dashboard/page.tsx` ke `app/(dashboard)/dashboard/page.tsx` dan hapus wrapper sidebar/header duplikat yang sudah pindah ke `(dashboard)/layout.tsx`.
- [x] Perbarui `components/app-sidebar.tsx` & `components/sidebar-nav.tsx` agar hanya menampilkan **8 menu navigasi utama saja (flat, tanpa sub-menu collapsible)**:
  - **Dashboard** (`/dashboard`)
  - **Event** (`/events`)
  - **Inventory** (`/inventory`)
  - **Pembelian & Vendor** (`/purchasing`)
  - **Finance** (`/finance`)
  - **Aset** (`/assets`)
  - **Laporan** (`/reports`)
  - **Pengaturan** (`/settings`)
- [x] Putuskan nasib route demo bawaan (`app/data-table-demo/page.tsx`): hapus atau pertahankan di luar navigasi utama sebagai referensi komponen.

### 1.2 Setup Route Utama (Berbasis Tabs `nuqs`) & Route Detail `[id]`
Semua sub-bagian modul diletakkan sebagai **Tabs (`?tabs=...`)** di 8 halaman utama. Sub-route hanya dibuat untuk **halaman detail `[id]`** yang tidak bisa memakai tabs:

- [x] **Dashboard**
  - `/dashboard` — tabs: `?tabs=events` *(default)* | `finance` | `inventory`
- [x] **Event**
  - `/events` — tabs: `?tabs=events` *(default — Semua Event)* | `customers` *(Pelanggan)*
  - `/events/[id]` *(detail)* — tabs: `?tabs=contract` *(default — Kontrak & Termin)* | `budget` *(Anggaran)* | `items` *(Barang & Sewa)* | `costing` *(Realisasi & HPP)* | `billing` *(Tagihan & Pembayaran)* | `history` *(Riwayat)*
- [x] **Inventory**
  - `/inventory` — tabs: `?tabs=overview` *(default — Ringkasan)* | `items` *(Barang / SKU)* | `movements` *(Mutasi Stok)* | `opname` *(Stok Opname)* | `warehouse` *(Gudang / Lapangan mobile-first)*
  - `/inventory/items/[id]` *(detail SKU & kartu riwayat mutasi)*
- [x] **Pembelian & Vendor**
  - `/purchasing` — tabs: `?tabs=overview` *(default — Ringkasan)* | `orders` *(Pesanan)* | `receipts` *(Penerimaan)* | `rentals` *(Rental)* | `vendors` *(Vendor)*
  - `/purchasing/orders/[id]` *(detail pembelian & status parsial)*
  - `/purchasing/rentals/[id]` *(detail rental, retur, kondisi & deposit)*
  - `/purchasing/vendors/[id]` *(detail vendor & riwayat transaksi)*
- [x] **Finance**
  - `/finance` — tabs: `?tabs=overview` *(default — Ringkasan/Antrean)* | `transactions` *(Transaksi)* | `receivables` *(Piutang & DP)* | `payables` *(Utang & Deposit)* | `reconciliation` *(Rekonsiliasi)* | `journals` *(Jurnal)* | `periods` *(Periode)*
  - `/finance/journals/[id]` *(detail baris debit/kredit, dokumen sumber & reversal)*
- [x] **Aset**
  - `/assets` — tabs: `?tabs=list` *(default — Daftar Aset)* | `reservations` *(Reservasi)* | `maintenance` *(Perawatan)* | `depreciation` *(Penyusutan)* | `cost-recovery` *(Cost Recovery)*
  - `/assets/[id]` *(detail)* — tabs: `?tabs=overview` *(default)* | `usage` *(Pemakaian)* | `maintenance` *(Perawatan)*
- [x] **Laporan**
  - `/reports` — tabs: `?tabs=events` *(default — Per Event)* | `inventory` *(Inventory)* | `balances` *(Umur Saldo)* | `profit-loss` *(Laba Rugi)* | `balance-sheet` *(Posisi Keuangan)* | `cash-flow` *(Arus Kas)* | `assets` *(Aset & Recovery)*
- [x] **Pengaturan**
  - `/settings` — tabs: `?tabs=general` *(default — Umum & Kebijakan)* | `users` *(Pengguna & Peran)* | `accounts` *(Rekening & Bagan Akun)* | `master` *(Master Data)* | `audit` *(Jejak Audit)*
- [x] Sesuaikan `AppBreadcrumb` agar segmen induk pada halaman detail (`items`, `orders`, `rentals`, `vendors`, `journals`) mengarah kembali ke tab induknya (`?tabs=...`), bukan sub-route mati.
- [x] Bersihkan file sub-route lama yang sudah dipindah menjadi tabs di halaman utama (pertahankan hanya 8 halaman utama + 7 halaman detail `[id]`).

### Kriteria Selesai Task 1
- Sidebar hanya menampilkan 8 menu utama secara ringkas tanpa sub-menu menumpuk.
- Seluruh 8 halaman utama (beserta `?tabs=...`) dan 7 halaman detail `[id]` dapat dibuka tanpa error 404/runtime dan `bun run build` lulus.
- Layout `(auth)` dan `(dashboard)` terpisah bersih; menu aktif di sidebar dan breadcrumb bekerja akurat.

---

## Task 2: Buat Dummy Data Terpusat & Konsisten

Menyiapkan kumpulan data tiruan yang realistis, bertipe TypeScript ketat, dan **konsisten secara angka akuntansi** di seluruh modul agar UI dapat diuji ujung-ke-ujung sebelum backend Convex terhubung.

### 2.1 Fondasi Tipe & Utility Formatting (`lib/dummy-data/` & `lib/format.ts`)
- [x] Buat helper formatting di `lib/format.ts`:
  - `formatIDR(amount)` (integer IDR → `Rp 75.000.000`) dan `formatCompactIDR(amount)` (`Rp 75 jt`)
  - `formatDate(isoDate)` (`20 Jul 2026`), `formatPeriod(period)` (`Juli 2026`)
  - `formatMargin(revenue, hpp)` (mengembalikan `"—"` bila pendapatan belum diakui)
  - `formatQty(scaledQty, unit)` (mendukung kuantitas pecahan)
- [x] Definisikan tipe domain di `lib/dummy-data/types.ts` yang mencakup:
  - 5 peran pengguna (`owner`, `event_admin`, `warehouse`, `finance`, `auditor`)
  - 4 status terpisah untuk Event: `operationalStatus`, `costReviewStatus`, `paymentStatus`, `postingStatus`
  - Tipe entitas untuk master data, event/kontrak/termin/anggaran, consumables/mutasi, aset hybrid (unit serial + lot)/reservasi/maintenance, pembelian/penerimaan/rental, transaksi kas/tagihan/rekonsiliasi/jurnal/periode, penyusutan & cost recovery.

### 2.2 Dataset per Domain (Berbasis Fixture `WD-001`)
- [x] `lib/dummy-data/master.ts` — pengguna (5 orang/peran), pelanggan, vendor (florist, rental, toko bunga, transport), lokasi gudang (Gudang Utama, Gudang Cabang, Lokasi Event), satuan & konversi, kategori biaya, rekening kas/bank (BCA Operasional, Mandiri Bisnis, Kas Kecil), dan Bagan Akun awal (CoA) + kebijakan aktif (batas kapitalisasi Rp1.000.000, DP hangus, penyusutan beban periode).
- [x] `lib/dummy-data/events.ts` — minimal 7 event yang mencakup **seluruh status**:
  - **`WD-001` (Andi & Sari — Wedding, 20 Jul 2026, Rp75.000.000, `Completed` / `Closed`)** — mengikuti seluruh angka fixture `plan.md` Bagian 10 (anggaran Rp36,5 jt, DP Rp30 jt, HPP Rp38 jt, margin Rp37 jt / 49,3%, pelunasan Rp45 jt).
  - `WD-002` s/d `WD-006` (menyelaraskan event yang sudah ada di `components/event-list.tsx`: `Inquiry`, `Confirmed`, `Preparation`, `In Progress`) lengkap dengan versi kontrak, jadwal termin, anggaran baseline vs revisi, kebutuhan barang, dan riwayat aktivitas.
  - `WD-007` (contoh event **`Cancelled`** dengan DP Rp15 jt hangus diakui sebagai pendapatan pembatalan & biaya PDP hangus).
- [x] `lib/dummy-data/inventory.ts` — master consumables (bunga segar, floral foam, pita satin, lem tembak, kain tile sekali pakai, dll.) dengan stok awal konsisten fixture `WD-001` (Rp3,30 jt + beli Rp12 jt - pakai Rp14 jt = **Rp1,30 jt**), saldo per lokasi, harga rata-rata bergerak, daftar mutasi stok, contoh transfer ke lapangan, dan contoh dokumen stok opname.
- [x] `lib/dummy-data/assets.ts` — master aset **Hybrid**:
  - Aset per **unit serial** (Backdrop Besi Utama `BDP-001`, Rangka Reusable Baru Rp8 jt dari `WD-001`, Genset Portable)
  - Aset per **kelompok/lot** (Soko/Tiang Dekorasi 10 unit, Vas Kaca Tinggi Lot-A & Lot-B, Kursi Tiffany)
  - Barang operasional **di bawah batas kapitalisasi** (Gunting Kawat, Tang Potong — dilacak fisik tanpa disusutkan)
  - Data reservasi (termasuk 1 contoh **peringatan bentrok jadwal**), riwayat keluar/kembali & inspeksi (layak/rusak/hilang), pekerjaan maintenance, jadwal penyusutan Juli 2026 (Rp1 jt — nilai buku akhir Rp29 jt), dan target **Cost Recovery** (termasuk 1 aset progres 30% dan 1 aset sudah 100% tercapai).
- [x] `lib/dummy-data/purchasing.ts` — pesanan pembelian (bunga Rp12 jt, rangka Rp8 jt, pembelian parsial), penerimaan barang/jasa (termasuk 1 item diterima tapi faktur belum masuk → akrual), order rental vendor (Sewa Kursi & Tenda Rp6 jt untuk `WD-001` + 1 rental aktif dengan deposit vendor Rp2 jt).
- [x] `lib/dummy-data/finance.ts` — transaksi kas/bank, tagihan pelanggan, uang muka (DP), utang vendor, deposit vendor, mutasi rekening bank (untuk latihan pencocokan rekonsiliasi 1-ke-1, 1-ke-banyak, dan biaya bank), daftar **jurnal berpasangan** seimbang (`Debit = Kredit`) lengkap untuk seluruh kejadian `WD-001` + setoran modal + contoh dividen tahunan + contoh jurnal `Reversed`, serta status periode akuntansi (`2026-06` Closed, `2026-07` Open/Siap Tutup, `2026-08` Open).
- [x] `lib/dummy-data/reports.ts` — selector/agregator turunan dari dummy data di atas untuk menghasilkan angka laporan yang konsisten dengan fixture `WD-001` (Laba Juli Rp34 jt, Kas akhir Rp44 jt, Neraca seimbang **Rp74,30 jt = Rp74,30 jt**, Arus Kas operasi +Rp37 jt / investasi -Rp8 jt / bersih +Rp29 jt, serta proyeksi kebutuhan dana terpisah).
- [x] Refactor `components/event-list.tsx`, `components/finance-list.tsx`, dan `app/(dashboard)/dashboard/page.tsx` agar membaca dari `lib/dummy-data/` (menghapus array dummy hardcoded yang tersebar).

### Kriteria Selesai Task 2
- Tidak ada angka yang saling bertentangan antara Dashboard, Detail Event `WD-001`, Inventory, Finance, Jurnal, dan Laporan.
- Semua angka nominal tersimpan sebagai integer IDR dan diformat konsisten lewat `lib/format.ts`.

---

## Task 3: Buat UI Berdasarkan MVP

Membangun antarmuka pengguna yang responsif (desktop + mobile-first untuk gudang) dengan memakai komponen shadcn/Base UI, Tailwind v4, dan TanStack Table yang sudah tersedia di repo. *(Interaksi form/aksi pada tahap ini menggunakan state lokal / feedback UI yang realistis dan siap disambungkan ke Convex mutation pada gelombang berikutnya.)*

### 3.1 Komponen Bersama & Pengalaman Lintas Halaman
- [x] Komponen **StatusBadge** terpisah untuk 4 dimensi status (Operasional, Review Biaya, Pembayaran Pelanggan, Posting) agar tidak tercampur.
- [x] Komponen **PageHeader** (judul, deskripsi singkat, tombol aksi utama) dan **FilterBar** (pencarian, filter status/tanggal/lokasi/rekening).
- [x] Komponen **RoleSwitcher** (simulasi ganti peran di sidebar footer/header) untuk menguji perbedaan tampilan antar 5 peran (mis. Gudang tidak melihat angka laba/rekening; Auditor mode baca-saja).
- [x] Lengkapi komponen UI tambahan yang dibutuhkan via shadcn — khususnya **`Dialog`** (melengkapi `Sheet` yang sudah ada) sebagai standar seluruh form create/edit/konfirmasi, plus `Badge`, `Alert`, dan `Progress`.

### 3.2 UI Autentikasi (`(auth)`)
- [ ] Sempurnakan `/login` (form email & password, validasi dasar, link ke `/dashboard` untuk mode preview dummy, link lupa password).
- [ ] Bangun `/forgot-password` dengan tampilan konsisten memakai `(auth)/layout.tsx`.

### 3.3 UI Dashboard (`/dashboard`)
- [x] Sempurnakan halaman `/dashboard` yang sudah dirintis dengan 3 tab utama berbasis `nuqs` (`?tabs=events | finance | inventory`) memakai data dari `lib/dummy-data/`.
- [x] Tampilkan KPI inti sesuai pertanyaan bisnis `plan.md`:
  - Ringkasan Event (Total, Aktif, Nilai Kontrak, Laba Kotor/Margin)
  - Ringkasan Finance (Posisi Kas Total, Pendapatan Diakui, HPP, Piutang & Utang Terbuka, DP Pelanggan)
  - Ringkasan Inventory (Stok di bawah minimum, Aset sedang keluar, Peringatan bentrok reservasi, Rental belum kembali)
- [x] Tambahkan tautan langsung dari baris Event/Transaksi menuju halaman terkait (`/events/[id]`, `/finance?tabs=transactions`).

### 3.4 UI Modul Event (`/events` & `/events/[id]`)
- [ ] `/events?tabs=events`: tabel event memakai `DataTable` + filter status operasional, status biaya, jenis acara (Wedding/Engagement), serta **`Sheet` Buat/Edit Event** (pelanggan, jenis acara, tanggal layanan, jadwal pasang-bongkar, venue, paket & estimasi awal).
- [ ] `/events?tabs=customers`: tabel master pelanggan + ringkasan jumlah event & total nilai kontrak + **`Dialog`/`Sheet` Tambah & Edit Pelanggan**.
- [ ] `/events/[id]` (**6 Tab Utama via `nuqs` `?tabs=...` sesuai `plan.md`**):
  - **Header Detail Event:** nama pasangan, kode (`WD-001`), venue, tanggal acara, 4 badge status terpisah, **`Sheet` Edit Event**, serta tombol aksi tahap via **`Dialog` konfirmasi** (*Konfirmasi Kontrak*, *Selesaikan Jasa*, *Tutup Review Biaya*, *Batalkan Event — DP Hangus*).
  - **Tab Kontrak & Termin (`?tabs=contract`, default):** riwayat versi kontrak (nilai asli, diskon, neto), jadwal termin pembayaran, syarat pembatalan (DP hangus), dan **`Sheet` Buat/Revisi Kontrak & Termin**.
  - **Tab Anggaran (`?tabs=budget`):** perbandingan baseline anggaran vs revisi vs realisasi per kategori biaya + indikator selisih (*variance*) + **`Sheet` Tambah/Edit Baris Anggaran**.
  - **Tab Barang & Sewa (`?tabs=items`):** daftar kebutuhan & realisasi aset reusable (reservasi/keluar/kembali), consumables (rencana vs pakai aktual), dan rental vendor + **`Sheet` Tambah/Edit Kebutuhan Barang & Sewa**.
  - **Tab Realisasi & HPP (`?tabs=costing`):** rincian biaya langsung (bahan, upah kru, florist/vendor, rental, transport, konsumsi), pemisahan jelas antara **Draf/Komitmen**, **PDP (sebelum selesai)**, dan **HPP Aktual (setelah selesai)**, kalkulasi margin, serta **`Sheet` Catat/Edit Biaya Langsung**.
  - **Tab Tagihan & Pembayaran (`?tabs=billing`):** pemisahan visual yang tegas antara **Nilai Kontrak**, **DP Diterima (Liabilitas)**, **Pendapatan Diakui**, **Piutang Buku Besar**, dan **Kas Masuk**, plus daftar pembayaran & **`Dialog`/`Sheet` Catat Terima DP / Pelunasan**.
  - **Tab Riwayat (`?tabs=history`):** timeline perubahan status, persetujuan, dan tautan ke jurnal terkait.

### 3.5 UI Modul Inventory (`/inventory` & `/inventory/items/[id]`)
- [ ] `/inventory?tabs=overview`: ringkasan nilai persediaan, daftar SKU di bawah stok minimum, dan pintasan ke tab gudang & mutasi.
- [ ] `/inventory?tabs=items` & `/inventory/items/[id]`: tabel SKU consumables (stok fisik, reservasi aktif, tersedia dipesan, harga rata-rata bergerak, total nilai, saldo per lokasi), **`Sheet` Tambah/Edit SKU**, dan halaman detail kartu mutasi per SKU.
- [ ] `/inventory?tabs=movements`: riwayat mutasi stok + **`Sheet` Catat Mutasi** (**Pengeluaran ke Event**, **Transfer ke Lapangan/Gudang**, **Retur Sisa Layak**, dan **Barang Rusak/Kedaluwarsa**, dengan indikator validasi anti stok negatif).
- [ ] `/inventory?tabs=opname`: daftar sesi stok opname + **`Sheet` Buat/Edit Stok Opname** (input selisih fisik vs catatan sistem) dan **`Dialog` Persetujuan Koreksi** (Pemilik/Finance).
- [ ] `/inventory?tabs=warehouse` (**Prioritas Mobile-First**): tampilan ringkas untuk HP di gudang/lapangan — fokus pada *Event Hari Ini / Minggu Ini*, checklist barang keluar & kembali, **`Sheet` Input Keluar/Kembali & Kondisi (Layak/Rusak/Hilang)**, dan kode/nama barang besar **tanpa angka kas/laba/rekening**.

### 3.6 UI Modul Pembelian & Vendor (`/purchasing` & detail `[id]`)
- [ ] `/purchasing?tabs=overview`: kartu ringkasan pembelian bulan ini, penerimaan belum ditagih (akrual), rental sedang berlangsung, dan deposit vendor terbuka.
- [ ] `/purchasing?tabs=orders` & `/purchasing/orders/[id]`: daftar pesanan pembelian (stok consumables, pembelian langsung event, aset baru, jasa) + **`Sheet` Buat/Edit Pembelian** (mendukung input 1-klik untuk pembelian kecil tanpa PO formal) & halaman detail progres terima/tagih/bayar.
- [ ] `/purchasing?tabs=receipts`: daftar penerimaan barang/jasa parsial, indikator kewajiban akrual sebelum faktur vendor masuk, dan **`Sheet` Catat Penerimaan**.
- [ ] `/purchasing?tabs=rentals` & `/purchasing/rentals/[id]`: daftar rental vendor, jadwal ambil-kembali, status pengembalian, **`Sheet` Buat/Edit Order Rental**, serta **`Dialog`/`Sheet` Catat Retur, Kondisi & Penyelesaian Deposit Vendor** (kembali / dipotong / diterapkan ke tagihan).
- [ ] `/purchasing?tabs=vendors` & `/purchasing/vendors/[id]`: master vendor (kategori, kontak, saldo utang terbuka, riwayat order/rental) + **`Dialog`/`Sheet` Tambah & Edit Vendor**.

### 3.7 UI Modul Finance (`/finance` & `/finance/journals/[id]`)
- [ ] `/finance?tabs=overview`: antrean kerja Finance — transaksi butuh review/posting, tagihan jatuh tempo, DP belum diterapkan, mutasi bank belum cocok, dan status periode berjalan.
- [ ] `/finance?tabs=transactions`: daftar transaksi kas/bank + **`Sheet` Catat/Edit Transaksi** (**Penerimaan**, **Pengeluaran**, **Transfer Antar Rekening** dengan biaya transfer terpisah, **Setoran Modal**, dan **Pembagian Dividen Tahunan**) — tanpa meminta user menginput debit/kredit.
- [ ] `/finance?tabs=receivables`: daftar piutang pelanggan (hanya dari event yang jasanya sudah selesai), daftar **Uang Muka (DP) Pelanggan** terpisah (pakai toggle/sub-filter di dalam tab), status jatuh tempo, dan **`Dialog`/`Sheet` Alokasi Pembayaran**.
- [ ] `/finance?tabs=payables`: daftar utang vendor, kewajiban akrual (penerimaan belum ditagih), saldo **Deposit Vendor** yang belum kembali, serta **`Sheet` Catat Tagihan / Pembayaran Vendor**.
- [ ] `/finance?tabs=reconciliation`: layar rekonsiliasi per rekening kas/bank — panel kiri mutasi bank (**`Dialog` Impor CSV Mutasi**) dan panel kanan transaksi sistem untuk pencocokan 1-ke-1 / 1-ke-banyak + **`Dialog` Catat Biaya Bank / Selisih**.
- [ ] `/finance?tabs=journals` & `/finance/journals/[id]`: daftar jurnal berpasangan (otomatis & manual), filter periode/akun/event, halaman detail tabel Debit vs Kredit yang selalu seimbang & tautan ke dokumen sumber, **`Sheet` Buat Jurnal Manual** (khusus Finance/Pemilik), dan **`Dialog` Konfirmasi Reversal**.
- [ ] `/finance?tabs=periods`: daftar periode bulanan (`Open` / `Closed`), checklist pra-tutup periode (kas, piutang/utang, DP, stok, PDP, penyusutan, jurnal seimbang), dan **`Dialog` Konfirmasi Kunci / Buka Kembali Periode** (wajib alasan).

### 3.8 UI Modul Aset (`/assets` & `/assets/[id]`)
- [ ] `/assets?tabs=list` & `/assets/[id]`: filter kelas (**Aset Tetap** vs **Barang Operasional Non-Kapitalisasi**) & metode pelacakan (**Unit Serial** vs **Kelompok/Lot**), tampilan kondisi, lokasi, nilai perolehan, dan nilai buku; **`Sheet` Tambah/Edit Aset, Lot & Unit Serial**; halaman detail memakai tabs `?tabs=overview | usage | maintenance`.
- [ ] `/assets?tabs=reservations`: daftar & jadwal reservasi aset (rentang pasang–bongkar), banner peringatan bentrok jadwal, **`Sheet` Buat/Edit Reservasi**, serta **`Sheet` Keluar → Kembali → Inspeksi (Layak/Rusak/Hilang)**.
- [ ] `/assets?tabs=maintenance`: daftar pekerjaan perawatan rutin/perbaikan, keterkaitan dengan event atau operasional umum, biaya perawatan, dan **`Sheet` Tambah/Edit Pekerjaan Maintenance**.
- [ ] `/assets?tabs=depreciation` *(kerangka UI siap pakai)*: pratinjau jadwal penyusutan garis lurus bulanan per lot/aset (beban periode bisnis), total penyusutan bulan berjalan, dan **`Dialog` Konfirmasi Jalankan Posting Penyusutan**.
- [ ] `/assets?tabs=cost-recovery` *(kerangka UI siap pakai)*: kartu & tabel progres balik modal per aset (target nominal, target jumlah pakai, tarif internal per pakai, progress bar persentase, sisa target, dan badge **"Target Tercapai — Rp0 sisa"** saat ≥100%, disertai catatan eksplisit bahwa angka ini tidak masuk HPP/jurnal) + **`Dialog` Atur/Edit Target Cost Recovery**.

### 3.9 UI Modul Laporan (`/reports`)
- [ ] Toolbar global di `/reports`: filter periode, lokasi/rekening, dan tombol ekspor CSV (dummy download/preview) yang berlaku untuk semua tab laporan.
- [ ] `/reports?tabs=events`: tabel kinerja & margin seluruh event (Kontrak, Pendapatan Diakui, HPP, Laba Kotor, Margin %, DP, Piutang).
- [ ] `/reports?tabs=inventory`: rekap qty awal/masuk/keluar/akhir, stok tersedia vs dipesan, nilai stok per SKU/lokasi, dan ringkasan aset keluar/rusak/rental belum kembali.
- [ ] `/reports?tabs=balances`: tabel umur piutang & utang (`0-30`, `31-60`, `>60` hari), daftar DP pelanggan, deposit vendor, dan kotak pengecekan kecocokan dengan akun kontrol buku besar.
- [ ] `/reports?tabs=profit-loss`: format Laba Rugi (Pendapatan, Pendapatan Pembatalan, HPP, Laba Kotor, Overhead, Beban Penyusutan Periode, Laba Bersih).
- [ ] `/reports?tabs=balance-sheet`: format Neraca (Aset vs Liabilitas & Ekuitas) lengkap dengan indikator visual **`Aset = Liabilitas + Ekuitas (Seimbang)`**.
- [ ] `/reports?tabs=cash-flow`: arus kas per rekening (Operasi, Investasi, Pendanaan — tanpa transfer internal) + bagian terpisah bertanda **Proyeksi Kebutuhan Dana** dari jadwal termin & komitmen.
- [ ] `/reports?tabs=assets`: laporan nilai perolehan, akumulasi penyusutan, nilai buku, biaya maintenance, dan ringkasan progres cost recovery (dipisahkan dari laba rugi).

### 3.10 UI Modul Pengaturan (`/settings`)
- [ ] `/settings?tabs=general`: profil badan usaha, zona waktu bisnis, kartu **Kebijakan Aktif** (nominal batas kapitalisasi aset, metode stok rata-rata bergerak, DP hangus, penyusutan beban periode, aturan *self-approve* Pemilik), dan **`Dialog` Edit Profil & Kebijakan**.
- [ ] `/settings?tabs=users`: tabel pengguna, assignment multi-peran (5 peran), status aktif/nonaktif, matriks ringkas hak akses, dan **`Dialog`/`Sheet` Tambah & Edit Pengguna**.
- [ ] `/settings?tabs=accounts`: pengelolaan **Rekening Kas/Bank** dan **Bagan Akun (CoA)** dengan klasifikasi Aset, Liabilitas, Ekuitas, Pendapatan, HPP, dan Beban + **`Dialog` Tambah/Edit Rekening & Akun**.
- [ ] `/settings?tabs=master`: pengelolaan **Lokasi Gudang**, **Satuan & Konversi**, dan **Kategori Biaya/Barang** + **`Dialog` Tambah/Edit Master**.
- [ ] `/settings?tabs=audit`: log jejak audit (aktor, waktu, aksi, dokumen sumber, ringkasan perubahan) dan riwayat persetujuan transaksi sensitif *(read-only, detail via `Sheet`)*.

### Kriteria Selesai Task 3
- Seluruh alur utama `WD-001` dapat ditelusuri secara visual dari `/dashboard` → `/events/wd-001` (6 tab `?tabs=...`) → `/inventory` → `/purchasing` → `/finance` (transaksi & jurnal) → `/reports` (Laba Rugi, Neraca, Arus Kas).
- Tampilan responsif rapi di desktop dan HP (khususnya `/inventory?tabs=warehouse` dan daftar utama).
- `bun run build` dan `bun run lint` lulus tanpa error.

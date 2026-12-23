# Dokumentasi Fitur — Rencana Dekorasi

> Lihat juga [ALUR_EVENT_DARI_CUSTOMER_SAMPAI_CLOSING.md](ALUR_EVENT_DARI_CUSTOMER_SAMPAI_CLOSING.md) untuk contoh langkah demi langkah membuat event sampai closing.

Dokumen ini menjelaskan **semua fitur yang ada** di aplikasi Rencana Dekorasi, cara menggunakannya, serta konsep bisnis di baliknya. Cocok dibaca sambil mencoba aplikasi (`bun dev` → buka `/dashboard`).

> Aplikasi saat ini adalah **MVP UI dengan dummy data** di `lib/dummy-data/`. Belum ada backend Convex, autentikasi nyata, atau persistensi permanen. Sebagian besar form menampilkan UI dan menutup setelah submit; khusus **Tambah Pelanggan**, data baru langsung masuk ke tabel secara lokal.

---

## 1. Konsep Bisnis Dasar

Aplikasi memisahkan tiga lapisan agar tidak terjadi pencatatan ganda:

1. **Operasional** — apa yang terjadi di event, barang yang dipakai, jasa yang dibeli.
2. **Costing** — bagaimana biaya dialokasikan ke event untuk menghitung HPP.
3. **Keuangan** — bagaimana transaksi dicatat dalam jurnal, kas, aset, dan laporan.

### Aturan penting

- **Pengakuan pendapatan**: saat jasa selesai dan hak tagihan tidak bersyarat. Pembayaran sebelum itu dicatat sebagai **uang muka pelanggan (DP)** (liabilitas), bukan pendapatan.
- **PDP → HPP**: biaya langsung event ditampung di **PDP** (Pekerjaan Dalam Proses) sebelum jasa selesai, lalu dipindahkan ke **HPP** saat jasa selesai.
- **Consumables**: pembelian masuk persediaan; HPP timbul saat barang **dipakai**. Penilaian memakai **rata-rata bergerak** per SKU.
- **Aset reusable**: pembelian masuk aset tetap (bukan HPP). Penyusutan garis lurus bulanan dicatat sebagai **beban periode bisnis** (tidak dialokasikan ke HPP event pada rilis awal).
- **Cost recovery**: hanya indikator manajemen/pricing untuk melihat balik modal aset. Tidak masuk HPP/jurnal; berhenti di 100% dan sisa target menjadi Rp0.
- **Pembatalan**: DP hangus, tanpa refund. DP diakui sebagai **pendapatan pembatalan**; biaya PDP yang terlanjur keluar dibebankan terpisah.
- **Prive/dividen**: pemilik hanya setoran modal & dividen tahunan; bukan biaya operasional.
- **Transfer antar rekening**: bukan pendapatan/beban; biaya bank dicatat terpisah.

### Status yang tidak dicampur

- **Operasional**: `Inquiry`, `Confirmed`, `Preparation`, `In Progress`, `Completed`, `Cancelled`
- **Review biaya**: `Draft`, `Needs Review`, `Closed`
- **Pembayaran pelanggan**: `Unpaid`, `Partial`, `Paid`, `Overpaid`, `Overdue`
- **Posting**: `Draft`, `Approved`, `Posted`, `Reversed`

---

## 2. Halaman Awal & Navigasi

| Route | Fungsi |
|---|---|
| `/` | Redirect ke `/dashboard` |
| `/login` | Login (preview; ada tombol show/hide password) |
| `/forgot-password` | Form lupa password (preview) |
| `/dashboard` | Ringkasan utama |
| `/data-table-demo` | Demo komponen DataTable di luar navigasi utama |

Sidebar berisi 8 menu utama: **Dashboard, Event, Inventory, Pembelian & Vendor, Finance, Aset, Laporan, Pengaturan**. Menu aktif disorot; breadcrumb di header mengikuti route.

Setiap halaman modul memakai tab berbasis URL (`nuqs`): `?tabs=...`. Contoh: `/events?tabs=customers`, `/events/WD001?tabs=budget`, `/finance?tabs=journals`.

Header halaman detail menampilkan:
- Judul
- Baris info (tanggal / dibuat oleh / periode)
- Baris **Status** (hanya jika ada status) dengan `StatusBadge` berwarna + ikon

---

## 3. Fitur per Halaman

### 3.1 Dashboard (`/dashboard`)

Tiga tab (`?tabs=events | finance | inventory`):

- **Events**
  - KPI: Total Event, Event Aktif, Nilai Kontrak, Laba Kotor + margin.
  - Daftar **Event Terbaru** (bukan tabel; layout flex) dengan checkbox, avatar, nama pelanggan (link ke detail), venue, status operasional (badge), jenis, kode, tanggal, nilai kontrak, margin.
- **Finance**
  - KPI: Posisi Kas Total, Pendapatan Diakui, HPP, Laba Kotor, Piutang & Utang Terbuka, DP Pelanggan.
  - Daftar **Transaksi Terbaru** dengan checkbox, ikon pemasukan/pengeluaran, deskripsi (link ke `/finance?tabs=transactions`), status, tipe, kode event, tanggal, rekening, nominal.
- **Inventory**
  - KPI: Nilai Persediaan, Stok di Bawah Minimum, Aset Sedang Keluar, Bentrok Reservasi, Rental Belum Kembali.
  - Daftar **Stok Menipis** + peringatan bentrok reservasi & rental belum kembali.

Tombol aksi kanan atas berubah per tab: **Buat Event Baru**, **Catat Transaksi**, **Kelola Inventory**.

### 3.2 Event (`/events`)

Tab **Semua Event**:
- Tabel event dengan search global, filter **Status Operasional** & **Jenis Acara**, pagination, checkbox seleksi.
- Kolom: Event (kode link + nama pelanggan + venue), Jenis, Tanggal, Status (operasional + pembayaran), Nilai Kontrak, aksi Detail.
- Tombol **Buat Event Baru** (sheet).

Tab **Pelanggan**:
- Tabel pelanggan: nama + avatar (UI Avatars background random), telepon, alamat, total nilai kontrak.
- Tombol **Tambah Pelanggan** membuka dialog (nama, telepon, email, alamat). Setelah submit, pelanggan baru langsung muncul di tabel.

### 3.3 Detail Event (`/events/[id]`)

Contoh: `/events/WD001`.

**Header**: judul `WD001 — Andi & Sari`, info tanggal & created by, dan Status (Operational, Cost Review, Payment, Posting).

**Tombol di atas header** (satu baris `flex gap-2`, variant secondary, dengan ikon):
- **Edit Event** — sheet edit data event (prefill dari data)
- **Konfirmasi Kontrak** — dialog konfirmasi (nilai jual & target biaya dikunci)
- **Selesaikan Jasa** — dialog konfirmasi (pendapatan diakui, PDP → HPP)
- **Tutup Review Biaya** — dialog konfirmasi
- **Batalkan Event (DP Hangus)** — dialog konfirmasi

**6 Tab**:

1. **Kontrak & Termin**
   - Kartu Nilai Kontrak, Total Diskon, Nilai Neto.
   - Riwayat versi kontrak (versi, tanggal, nilai asli, diskon, neto, catatan).
   - Jadwal termin pembayaran (label, nominal, jatuh tempo, status).
   - Catatan kebijakan DP hangus.
   - Tombol **Revisi Kontrak** (sheet: versi, tanggal, nilai asli/diskon/neto, catatan, DP + jatuh tempo, pelunasan + jatuh tempo).

2. **Anggaran**
   - Ringkasan Baseline, Revisi, Realisasi, Selisih.
   - Tabel per kategori biaya: baseline, revisi, realisasi, variance (merah jika melebihi anggaran).
   - Tombol **Tambah Baris Anggaran** (sheet: kategori, deskripsi, baseline, revisi, realisasi).

3. **Barang & Sewa**
   - Kebutuhan & realisasi (tipe asset/consumable/rental/service, rencana vs aktual, satuan, harga satuan).
   - Reservasi & pemakaian aset untuk event (status, kondisi kembali).
   - Mutasi consumables terkait event.
   - Rental vendor terkait event.
   - Tombol **Tambah Kebutuhan** (sheet).

4. **Realisasi & HPP**
   - Kartu Anggaran Baseline, HPP Aktual, Pendapatan Diakui, Margin.
   - Penjelasan PDP → HPP.
   - Rincian biaya langsung per kategori + status (PDP/Draft atau HPP).
   - Tombol **Catat Biaya Langsung** (sheet: kategori, deskripsi, tanggal, jumlah, status Draft/PDP/HPP, catatan).

5. **Tagihan & Pembayaran**
   - Kartu Nilai Kontrak, DP Diterima (liabilitas), Pendapatan Diakui, Piutang Buku Besar, Kas Masuk.
   - Tagihan pelanggan, DP pelanggan, daftar pembayaran terkait event.
   - Tombol **Catat Pembayaran** (dialog: DP/Pelunasan, tanggal, jumlah, rekening, referensi).

6. **Riwayat**
   - **Timeline** aktivitas event (ikon sesuai jenis aktivitas: DP/pelunasan, pembelian, selesai, batal).
   - Jurnal terkait event dengan link ke detail jurnal.
   - Tombol **Ekspor Riwayat**.

### 3.4 Inventory (`/inventory`)

Tab **Ringkasan**: nilai persediaan, jumlah SKU di bawah minimum, total mutasi, opname terakhir, tabel SKU menipis, aktivitas mutasi terbaru, tombol pintasan.

Tab **Barang (SKU)**:
- Tabel: SKU (link detail), nama, kategori, stok, minimum, rata-rata, total nilai, status stok.
- Filter Kategori & Status Stok, search, pagination, checkbox.
- Tombol **Tambah SKU** (sheet: SKU, nama, kategori, satuan dasar, konversi kemasan, stok minimum, harga rata-rata, lokasi awal, stok awal).

Tab **Mutasi Stok**:
- Tabel ringkas: Tanggal (+ referensi), Barang (SKU link + nama), Tipe, Lokasi, Qty, Nilai.
- Filter Tipe Mutasi & Lokasi.
- Tombol **Catat Mutasi** (sheet: tipe mutasi purchase_in/issue_event/transfer/return_event/damaged/opname_adjust, tanggal, SKU, lokasi, lokasi tujuan, qty, event, referensi, catatan).

Tab **Stok Opname**:
- Sesi opname: tanggal, lokasi, status, tabel sistem vs fisik vs selisih + alasan.
- Tombol **Mulai Stok Opname** (sheet) dan **Setujui Koreksi** (dialog: nama penyetuju, alasan).

Tab **Gudang / Lapangan** (mobile-first):
- Event aktif & persiapan, daftar kebutuhan barang (rencana vs aktual), aset sedang keluar, reservasi aktif.
- Tidak menampilkan angka kas/laba/rekening.
- Tombol **Input Barang Keluar** (sheet: event, nama/kode barang, qty, kondisi good/damaged/lost, catatan).

Detail SKU (`/inventory/items/BNG001`): kartu stok total, harga rata-rata, nilai persediaan, status stok; saldo per lokasi; kartu riwayat mutasi; tombol **Edit SKU** dan **Kembali**.

### 3.5 Pembelian & Vendor (`/purchasing`)

Tab **Ringkasan**: total pesanan, penerimaan belum ditagih (akrual), rental aktif, deposit vendor terbuka; peringatan akrual; daftar pesanan terbaru & rental aktif.

Tab **Pesanan**: tabel PO (no. link detail, tanggal, vendor, tipe, event, status, total) dengan filter tipe/status; tombol **Buat Pesanan** (sheet: vendor, tipe consumable/asset/service/direct_event, event, tanggal, deskripsi, qty, satuan, harga satuan, catatan).

Detail PO (`/purchasing/orders/po001`): header info + status; kartu total, sudah diterima, status tagihan; baris pesanan; penerimaan terkait.

Tab **Penerimaan**: tabel penerimaan (no., tanggal, vendor, PO, event, total, status, no. faktur); status `accrued` menandakan belum ditagih; tombol **Catat Penerimaan** (sheet: vendor, no. PO, tanggal, deskripsi, qty, satuan, harga, no. faktur, status).

Tab **Rental**: tabel rental (no. link detail, vendor, event, periode, total, deposit, status deposit, status rental); tombol **Buat Rental** (sheet: vendor, event, tanggal ambil/kembali, item, qty, harga, deposit).

Detail Rental (`/purchasing/rentals/rental001`): header info; kartu periode, total, deposit; item rental; kondisi pengembalian; tombol **Catat Retur** (sheet: tanggal kembali, kondisi good/damaged, status deposit returned/deducted/applied, potongan, catatan).

Tab **Vendor**: tabel vendor (kode link detail, nama, kategori, kontak, telepon, jumlah pesanan, jumlah rental); tombol **Tambah Vendor** (dialog: nama, kategori, kontak, telepon, alamat).

Detail Vendor (`/purchasing/vendors/vend001`): header info (kontak, telepon, alamat, kategori); kartu jumlah pesanan/penerimaan/rental/utang terbuka; tabel pesanan, rental, tagihan.

### 3.6 Finance (`/finance`)

Tab **Ringkasan**: KPI kas, pendapatan, HPP, laba kotor, piutang/utang terbuka, DP pelanggan; saldo per rekening; status periode + checklist; transaksi terbaru; tombol pintasan.

Tab **Transaksi**:
- Tabel transaksi: tanggal, deskripsi, pihak, tipe, rekening, event, nominal (+/-), status.
- Filter tipe/rekening/status.
- Tombol **Catat Transaksi** (sheet: tipe receipt/payment/transfer/capital/dividend, tanggal, rekening, rekening tujuan, jumlah, biaya transfer, pihak, event, referensi, deskripsi).

Tab **Piutang & DP**: kartu piutang terbuka & DP; tabel tagihan pelanggan (nominal, dibayar, sisa, status) dan DP pelanggan (diterapkan, rekening, status); tombol **Alokasi Pembayaran** (sheet).

Tab **Utang & Deposit**: kartu utang vendor, beban akrual, deposit vendor; tabel tagihan vendor, penerimaan belum ditagih, deposit vendor; tombol **Catat Tagihan Vendor** (sheet).

Tab **Rekonsiliasi**: kartu total baris bank, sudah cocok, belum cocok, proyeksi kas; tabel mutasi bank vs transaksi sistem (status matched/unmatched, termasuk 1-ke-banyak); tabel proyeksi kebutuhan dana; tombol **Impor Mutasi CSV** (dialog) dan **Catat Biaya Bank** (dialog: tanggal, rekening, deskripsi, jumlah).

Tab **Jurnal**: tabel jurnal (no. link detail, tanggal, periode, deskripsi, sumber, event, total debit, status posting) dengan filter periode & status; tombol **Buat Jurnal Manual** (sheet: tanggal, periode, deskripsi, akun debit, akun kredit, jumlah, event).

Detail Jurnal (`/finance/journals/j2026070012`): header info & status; kartu total debit, total kredit, keseimbangan; dokumen sumber/event; referensi reversal; tabel baris debit/kredit + total; tombol **Reversal Jurnal** (dialog: tanggal, alasan) dan **Kembali**.

Tab **Periode**: kartu per periode (status Closed/Open, tanggal tutup, checklist pra-tutup); tombol **Tutup Periode** (dialog: pilih periode, catatan/alasan).

### 3.7 Aset (`/assets`)

Tab **Daftar Aset**: tabel aset (kode link detail, nama, kelas fixed_asset/operational, pelacakan unit/lot, kategori, lokasi, kondisi, qty, perolehan, nilai buku) dengan filter kelas/pelacakan/kondisi; tombol **Tambah Aset** (sheet: kode, nama, kelas, pelacakan, kategori, tanggal beli, biaya perolehan, nilai sisa, masa manfaat, lokasi, kondisi, qty, satuan, lot/serial).

Tab **Reservasi**: peringatan bentrok jadwal; tabel reservasi (aset, event, periode, qty, status) dan riwayat keluar/kembali/inspeksi (kondisi, catatan); tombol **Buat Reservasi** (sheet: aset, event, tanggal mulai/selesai, qty, catatan).

Tab **Perawatan**: kartu total pekerjaan, total biaya perawatan, biaya terkait event; tabel pekerjaan (aset, tanggal, jenis routine/repair, deskripsi, event, biaya, status); tombol **Jadwalkan Perawatan** (sheet).

Tab **Penyusutan**: catatan kebijakan beban periode; kartu total penyusutan periode, jumlah aset, nilai buku akhir; tabel jadwal penyusutan (aset, periode, beban, akumulasi, nilai buku); tombol **Jalankan Penyusutan** (dialog: periode, catatan).

Tab **Cost Recovery**: catatan indikator manajemen; kartu per aset dengan progress bar, target nominal, target penggunaan, tarif internal, akumulasi, sisa target, badge target tercapai; tombol **Atur Target Recovery** (sheet: aset, target nominal, target penggunaan, tarif, catatan).

Detail Aset (`/assets/BDP001`): header info (aset, kondisi, qty); tab **Ringkasan** (nilai perolehan, akumulasi, nilai buku, kondisi & lokasi, detail aset, unit serial, cost recovery), **Pemakaian** (riwayat pemakaian & reservasi), **Perawatan** (riwayat pekerjaan); tombol **Edit Aset**, **Catat Pemakaian**, **Tambah Perawatan**.

### 3.8 Laporan (`/reports`)

- **Per Event**: total kontrak, pendapatan diakui, HPP, laba kotor/margin; tabel per event (status, kontrak, pendapatan, HPP, margin).
- **Inventory**: nilai persediaan, SKU di bawah minimum, nilai buku aset, akumulasi penyusutan; tabel posisi per SKU.
- **Umur Saldo**: piutang terbuka, DP pelanggan terbuka, utang & akrual, deposit vendor; rincian tagihan pelanggan & utang vendor.
- **Laba Rugi**: pendapatan, HPP, laba kotor, overhead, penyusutan, laba bersih; rekonsiliasi penyusutan; tabel komponen.
- **Posisi Keuangan**: total aset, liabilitas, ekuitas; indikator seimbang `Aset = Liabilitas + Ekuitas`; rincian akun aset/liabilitas/ekuitas.
- **Arus Kas**: arus operasi, investasi, pendanaan, perubahan bersih, saldo awal/akhir; saldo per rekening; proyeksi kebutuhan dana.
- **Aset & Recovery**: nilai perolehan, akumulasi penyusutan, nilai buku, target tercapai; jadwal penyusutan; progres cost recovery.

Setiap tab punya tombol ekspor spesifik (UI).

### 3.9 Pengaturan (`/settings`)

- **Umum & Kebijakan**: ringkasan badan usaha, zona waktu, batas kapitalisasi, pengguna aktif; tabel parameter kebijakan aktif; tombol **Simpan Kebijakan** (sheet).
- **Pengguna & Peran**: tabel pengguna (nama, email, peran, status aktif) dengan badge peran; tombol **Tambah Pengguna** (dialog: nama, email, peran, status).
- **Rekening & Akun**: tabel rekening kas/bank (kode, nama, tipe, saldo awal) dan Bagan Akun (kode, nama, tipe, saldo normal); tombol **Tambah Akun** (dialog).
- **Master Data**: tabel lokasi, satuan & konversi, kategori biaya/barang; tombol **Tambah Master Data** (sheet: jenis master, kode, nama, tipe/grup, faktor konversi, catatan).
- **Jejak Audit**: timeline aktivitas event, reversal jurnal, tutup periode; tombol **Ekspor Jejak Audit**.

---

## 4. Komponen UI & Perilakunya

### Tabel
- Semua tabel punya **checkbox** di kolom kiri + select-all di header (tanpa action bar).
- Border antar baris; konten tidak dipotong (`truncate` dihapus, sel membungkus).
- Kolom nilai (uang/qty) rata kanan, termasuk header.
- DataTable mendukung search global, filter dropdown, sorting klik header (asc → desc → default), pagination + pilih jumlah baris.
- Link data di dalam tabel berwarna **indigo**.

### StatusBadge
- Setiap status punya warna & ikon berbeda (mis. `Paid` emerald, `Partial` amber, `Overdue` red, `Posted` emerald, `Reversed` rose, `Conflict` rose, `Maintenance` amber, `Reserved` indigo, `Low` rose).
- Nilai enum diolah dulu (`direct_event` → `Direct Event`).

### Badge kustom
`Badge` mendukung variant warna Tailwind: `primary-emerald`, `outline-indigo`, `secondary-amber`, `ghost-rose`, dll., serta prop `icon` / `iconPosition`.

### Form
- **Dialog**: form sedikit field (≤5), mis. Tambah Pelanggan, Catat Pembayaran, Tambah Vendor, Tambah Pengguna.
- **Sheet**: form banyak field, floating dengan jarak 4 dari tepi layar; 2 kolom memakai lebar lebih besar (`sm:max-w-3xl`); field panjang memakai Textarea.
- Validasi dasar: field `required` mencegah submit kosong. Setelah submit, form menutup dan mereset input.

### Timeline
Dipakai di Riwayat event dan Jejak Audit: node bulat berikon, garis penghubung antar node, judul, deskripsi, waktu/aktor.

---

## 5. Data Dummy & Angka Acuan (`WD001`)

Semua data ada di `lib/dummy-data/`. Angka disimpan sebagai integer IDR dan ditampilkan penuh (`Rp 75.000.000`) tanpa `jt`.

Fixture `WD001` (Andi & Sari, 20 Juli 2026):
- Kontrak Rp75.000.000, DP Rp30.000.000, pelunasan Rp45.000.000
- Anggaran baseline Rp36.500.000, HPP aktual Rp38.000.000, margin Rp37.000.000 (49,3%)
- Persediaan: awal Rp3.300.000 + beli Rp12.000.000 − pakai Rp14.000.000 = Rp1.300.000
- Laba Juli Rp34.000.000; kas akhir Juli Rp44.000.000
- Neraca 31 Juli: aset = liabilitas + ekuitas = Rp74.300.000
- Arus kas Juli: operasi +Rp37.000.000, investasi −Rp8.000.000, net +Rp29.000.000

Status periode: `2026-06` Closed, `2026-07` Open (siap tutup), `2026-08` Open.

Cara mengubah data: edit file di `lib/dummy-data/`; semua halaman membaca dari sana. Untuk angka laporan, gunakan selector di `lib/dummy-data/reports.ts`.

---

## 6. Struktur Proyek

```
app/(auth)/        layout & halaman autentikasi
app/(dashboard)/   layout sidebar + halaman modul
components/ui/     komponen shadcn/Base UI
components/layout/ sidebar, header, breadcrumb, role
components/common/ DataTable, SimpleTable, StatusBadge, TabbedPage, HeaderMeta, Timeline, dll.
components/forms/  SchemaForm, semua form fitur
components/{dashboard,events,inventory,purchasing,finance,assets,reports,settings}/
lib/dummy-data/    data dummy & selector laporan
lib/format.ts      format IDR, tanggal, periode, qty, label
```

---

## 7. Batasan Saat Ini

- Belum ada backend Convex; data kembali ke dummy saat reload (kecuali state lokal seperti tambah pelanggan).
- Form create/edit belum menyimpan ke database.
- Autentikasi masih preview UI.
- Laporan memakai periode Juli 2026; beberapa saldo terbuka memakai posisi 31 Agustus 2026.
- Role switcher (`components/layout/role-switcher.tsx`) tersedia tetapi sedang tidak ditampilkan di header (bisa diaktifkan di `dashboard-header.tsx`).

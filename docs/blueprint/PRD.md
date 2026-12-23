# PRD — Web App Project Manager Dekorasi Rencana

Status: **Draf 3 — 23 Desember 2026**, diperbarui setelah pekerjaan baru Rencana 23 Desember (rekap List Asset 2026 dan pembacaan `2026 Rincian Financial Statements`).
Sumber:
1. Obrolan user dengan Rencana, 16–23 Desember 2026, 105 pesan (lihat `blueprint/SPESIFIKASI.md`).
2. Wawancara Denah dengan Rencana, 22 Desember 2026 dan 23 Desember 2026 (ringkasan tersanitasi di `blueprint/WAWANCARA-RENCANA.md`).

Label yang dipakai di dokumen ini:
- **(Fakta, 16–23 Des)** = terbukti dari obrolan user–Rencana atau file yang dibaca Rencana.
- **(Fakta wawancara, 22 Des)** = fakta yang disampaikan Rencana saat wawancara tentang file/pekerjaannya.
- **(Pendapat Rencana, 22 Des)** = usulan/penilaian Rencana sendiri, belum diputuskan.
- **(Usulan Denah)** = kesimpulan penyusun, belum diputuskan.
- **(Keputusan user)** = hal yang hanya user bisa putuskan.

Angka rupiah di dokumen ini adalah **contoh dari obrolan/wawancara**, bukan laporan keuangan terkini. Nomor rekening, nomor VA, nama pengirim, dan data pribadi lain sengaja tidak ditulis.

---

## 1. Ringkasan produk

Web app project manager untuk bisnis dekorasi wedding yang menangani banyak event sekaligus. Fokusnya pekerjaan event dan keuangan: daftar barang per event, HPP per event, rincian pembayaran customer, cash flow, ringkasan bulanan, rekonsiliasi rekening koran, dan register aset beserta nilai sisa. **(Fakta, 16–22 Des)**

Masalah utamanya: data keuangan dan event tersebar di banyak file Excel/Google Sheets, PDF/foto rekening koran, dan file terpisah milik tim lain; sebagian besar penggabungan datanya manual, sehingga rawan selisih dan makan waktu. **(Fakta, 16–22 Des; Fakta wawancara, 22 Des)**

Awal mula: user meminta lingkup kerja Rencana diperbarui (persiapan event, kebutuhan barang, HPP, pembayaran customer, cash flow) lalu bertanya soal wujud web app project manager dengan event, aset, inventory, reusable/consumable. **(Fakta, 16 Des dan 21 Des)**

## 2. Masalah yang diselesaikan

| # | Masalah | Bukti |
|---|---|---|
| 1 | Data tersebar: `Cash Flow 2026` (INDEX, 12 tab bulan, SUMMARY, List Asset 2026), `2026 HPP Event Rencana.xlsx` (30 tab event), `Rincian Aset - Rencana.xlsx`, `LIST BARANG EVENT` (45 tab), `RUNDOWN EVENT RENCANA`, file pembayaran customer, PDF/foto rekening koran. | Fakta wawancara 22 Des |
| 2 | Rekap bulanan dicocokkan manual ke rekening koran; pernah selisih Rp2.336.758,40 (Februari) dan Rp910,13 (Maret). | Fakta 20 Des |
| 3 | Nama barang antar file beda; hanya 23 dari 162 baris yang cocok persis. | Fakta 22 Des |
| 4 | Tab event di `LIST BARANG EVENT` tidak bertanggal; kolom Loading In/Out hampir kosong. | Fakta 22 Des |
| 5 | HPP per event disusun manual dari mutasi bank; tidak ada penanda event di cash flow; tanggal HPP kadang beda 1–2 hari dari bank; baris depresiasi di 30 tab menunjuk file eksternal dan bernilai `#REF!`. | Fakta wawancara 22 Des |
| 6 | Judul/metadata beberapa tab HPP masih milik event lain; sebagian pembelian aset masih masuk Direct Purchases. | Fakta wawancara 22 Des |
| 7 | Pembayaran customer dikenali dari nama pengirim/potongan berita transfer yang tidak seragam, sering ambigu. | Fakta wawancara 22 Des |
| 8 | Kolom Tgl Beli List Asset 2026 pernah tampil sebagai angka serial. | Fakta 22 Des |
| 9 | Crosscheck JUNI menemukan 2 tanggal salah, 7 keterangan beda, judul bulan masih "FEBRUARY", dan 3 transaksi VA tanpa nomor VA, padahal nominal benar. | Fakta 22 Des |
| 10 | Empat baris aset bernilai sisa negatif; beberapa Nilai Terpakai masih angka ketik manual (hardcode). | Fakta 22 Des |
| 11 | Data kondisi aset (rusak, hilang, dijual, dihibahkan, salah beli) hanya teks bebas di kolom Catatan. | Fakta wawancara 22 Des |
| 12 | Stok consumable tidak punya kartu stok; daftar harga/paket baku, master vendor, tarif tenaga kerja dan transport tidak ada di satu file. | Pendapat Rencana 22 Des |
| 13 | Perhitungan wajib bisa di-cross-check, jadi angka tidak boleh hasil ketik manual. | Fakta 20 Des |

## 3. Tujuan dan ukuran keberhasilan

- **Tujuan finansial**: tiap bulan tutup dengan saldo cocok sampai sen ke rekening koran, tanpa pencocokan manual baris per baris. **(Usulan Denah dari Fakta 20 Des)**
- **Tujuan HPP**: HPP dan margin tiap event dihitung otomatis dari transaksi yang ditandai event, termasuk depresiasi aset. **(Usulan Denah dari Fakta wawancara 22 Des)**
- **Tujuan aset**: pemakaian tiap aset per event tercatat, nilai terpakai dan nilai sisa benar, aset habis/rusak/hilang punya status. **(Usulan Denah dari Fakta 21–22 Des)**
- **Tujuan kepercayaan**: tidak ada perubahan data tanpa persetujuan, semua perubahan punya jejak dan bisa dikembalikan. **(Fakta 16 Des, 22 Des)**

**Ukuran keberhasilan (Usulan Denah; baseline masih perkiraan Rencana, belum diukur):**

| Ukuran | Baseline perkiraan Rencana (22 Des) | Target (Usulan Denah) |
|---|---|---|
| Waktu input + rekonsiliasi + HPP + aset | 8–15 jam per bulan | Turun 50–70 persen, sekitar 5–10 jam per bulan |
| Input satu bulan (60–100 transaksi) | 1–3 jam | Sebagian besar otomatis dari impor/OCR, sisanya hanya konfirmasi |
| Crosscheck satu bulan | 15–45 menit | Otomatis, ditampilkan sebagai daftar temuan |
| Satu HPP event | 30–60 menit | Otomatis tersusun dari transaksi bertanda event |
| Pencocokan pemakaian aset | Hitungan hari | Hitungan jam setelah alias dan tanggal lengkap |
| Selisih saldo akhir bulan | Pernah terjadi (Feb, Mar, Des sempat tertinggal) | Nol selisih sebelum tutup bulan |
| Transaksi tanpa tipe / tanpa nomor VA / duplikat | Ditemukan berkala | Terdeteksi otomatis sebelum disimpan |

## 4. Pengguna dan peran

Yang terbukti baru satu pengguna manusia: user (Ibu), pemilik keputusan, angka, dan akses. **(Fakta, 16–22 Des; Fakta wawancara 22 Des)**

| Peran | Boleh melakukan | Status |
|---|---|---|
| Pemilik bisnis / user (Ibu) | Melihat semua data, menyetujui perubahan, memutuskan aturan, mengisi transaction type hasil koreksi, mengevaluasi data aset | Fakta 16–22 Des |
| Agen/asisten operasional (Rencana, Jejak) | Membaca file, mengisi sheet, merekonsiliasi, mengusulkan koreksi, melaporkan temuan | Fakta 16–22 Des |
| Admin / keuangan | Input transaksi dan bukti bayar, lihat kas, HPP, pembayaran | Pendapat Rencana 22 Des |
| PIC event | Hanya event terkait: kebutuhan barang, pengajuan biaya lapangan; tanpa kas penuh | Pendapat Rencana 22 Des |
| Tim gudang / event | Input aset dan pemakaian (packing/loading in, cek loading out) | Pendapat Rencana 22 Des |
| Vendor pelaksana | Menerima pembayaran (bukan pengguna app, Usulan Denah) | Pendapat Rencana 22 Des |

**(Keputusan user)** Siapa saja pengguna aktual dan apa batas haknya belum ditetapkan. Rencana menyarankan login dan hak akses per peran; data gaji, margin, kas, dan data pribadi customer tidak ditampilkan ke peran yang tidak perlu. **(Pendapat Rencana, 22 Des)**

## 5. Ruang lingkup

### 5.1 MVP (Pendapat Rencana, 22 Des)

Urutan prioritas menurut Rencana: mulai dari kas dan rekonsiliasi karena paling dipercaya dan berdampak harian; jangan mulai dari AI pencocokan aset yang datanya paling berantakan.

| Prioritas | Modul | Isi |
|---|---|---|
| 1 | Kas dan Bank | Impor mutasi dari foto/PDF, antrean transaksi, transaction type, nomor VA, rekonsiliasi, ringkasan bulanan |
| 2 | Event Master dan Pembayaran Customer | Kontrak/nilai penjualan, termin, daftar pembayaran, sisa tagihan |
| 3 | HPP per Event | Mengambil otomatis biaya yang bertanda event, termasuk depresiasi aset |
| 4 | Register Aset dan Depresiasi | Daftar aset, durasi pakai, pemakaian, nilai terpakai, nilai sisa, status |

### 5.2 Setelah MVP (Pendapat Rencana, 22 Des)

Notifikasi, laporan lanjutan, pencocokan aset dengan AI (dengan konfirmasi manusia), stok consumable, rundown, multi-user penuh.

### 5.3 Modul yang terbukti ada di pekerjaan Rencana

| Modul | Bukti |
|---|---|
| Event: wedding, engagement, pengajian, pengajian siraman, event lain; persiapan, kebutuhan barang, rundown, status barang | Fakta 16 Des, wawancara 22 Des |
| HPP per Event: pemasukan, Direct Purchases, Asset Purchases, Freight & Transport, Biaya Lain-lain/Maintenance, Ringkasan Keuangan Event | Fakta 16 Des, wawancara 22 Des |
| Pembayaran Klien: Booking Fee, 1st Payment, DP, 2nd, 3rd Payment, LUNAS, Additional, Deposit Refund | Fakta 16 Des, wawancara 22 Des |
| Cash Flow bulanan, transaction type dari INDEX, nomor urut, saldo berjalan, TOTAL pakai rumus | Fakta 20 Des, wawancara 22 Des |
| Ringkasan Bulanan (SUMMARY): matriks tipe per bulan, sub kolom kredit/debit, tabel saldo awal/akhir, SUMIFS dan SUM | Fakta 20 Des, wawancara 22 Des |
| Rekonsiliasi Bank: cocokkan saldo awal, jumlah transaksi, total masuk/keluar, saldo akhir, cari baris pertama yang saldo berjalannya beda | Fakta 20 Des, wawancara 22 Des |
| Crosscheck Rekening Koran per Bulan: bandingkan juga tanggal, keterangan, judul, nomor VA | Fakta 22 Des |
| List Aset dan Depresiasi: Rincian Aset 2024–2026, List Asset 2026, durasi pakai, nilai terpakai, nilai sisa | Fakta 21–22 Des, wawancara 22 Des |
| Pencocokan Pemakaian Aset: LIST BARANG EVENT vs Rincian Aset, tab audit Cek Pemakaian | Fakta 22 Des |
| Rundown Event: Google Sheets `RUNDOWN EVENT RENCANA`, belum terhubung ke file lain | Fakta wawancara 22 Des |
| Laporan: rekap per tipe per bulan, laporan pemakaian aset | Fakta 20–21 Des |
| Rekap ulang aset: pecah faktur per varian, gabung pembayaran cicilan, diskon proporsional, aset baru dari transaksi ASSET, anti-dobel lintas tahun, koreksi qty/tanggal | Fakta 23 Des |
| Laporan keuangan per event: `NET PROFIT MARGIN v1` (pemasukan, HPP, aset, pengeluaran lain, depresiasi, laba, NPM) | Fakta 23 Des |
| OPEX, Other Income, Unearned Revenue, Hutang Owner & Vendor, Cash & Piutang, Prepaid Expense (file `2026 Rincian Financial Statements - Rencana`, 7 tab) | Fakta 23 Des |

## 6. Alur bisnis

### 6.1 Alur saat ini (Fakta, 16–22 Des; Fakta wawancara, 22 Des)

```mermaid
flowchart LR
    A[Foto/PDF rekening koran BCA] --> B[Sheet bulanan Cash Flow 2026]
    B --> C[Isi transaction type sesuai INDEX dan nomor VA]
    C --> D[SUMMARY: SUMIFS per tipe per bulan]
    D --> E[Tabel saldo awal dan akhir]
    E --> F[Crosscheck ke rekening koran]
    F -->|selisih / beda tanggal-keterangan| G[Koreksi: baris kuning, tipe dikosongkan bila diminta]
    G --> D
    H[Transaksi ASSET] --> I[Tab List Asset 2026 / Rincian Aset]
    K[LIST BARANG EVENT: 45 tab] --> L[Cocokkan nama ke Rincian Aset]
    I --> L
    L --> M[Usulan pemakaian, nilai terpakai, nilai sisa]
    B -. salin manual .-> N[Tab event di 2026 HPP Event Rencana]
    O[Pembayaran customer di mutasi] --> B
    O --> P[Rincian Mutasi Pembayaran Cust]
    P --> N
    N --> Q[HPP, laba bersih tanpa dep, margin]
```

Langkah nyata yang terbukti:

1. **Input mutasi**: buka rekening koran bulan itu, cek saldo awal = saldo akhir bulan sebelumnya, masukkan tanggal, keterangan, nominal masuk/keluar. Sumber data: screenshot mutasi BCA (paling sering, batch sampai 10 gambar, sering tumpang tindih sehingga satu transaksi bisa terbaca dua kali) atau PDF rekening koran (contoh `06JUN RK 2026.pdf`, 9 halaman). **(Fakta wawancara, 22 Des)**
2. **Klasifikasi**: isi transaction type sesuai INDEX. **(Fakta 21 Des)**
3. **Rumus**: buat nomor urut dan rumus saldo berjalan; baris TOTAL pakai SUM tanpa saldo awal. **(Fakta wawancara, 22 Des)**
4. **SUMMARY**: tambah kolom bulan, SUMIFS per tipe, SUM total, saldo awal/akhir; SALDO AWAL dikecualikan dari ringkasan tipe. **(Fakta 20 Des, wawancara 22 Des)**
5. **Crosscheck**: cocokkan saldo awal, jumlah transaksi, total masuk/keluar, saldo akhir, lalu tiap baris nominal dan arah; bila beda, cari baris pertama yang saldo berjalannya berbeda. Koreksi dengan backup dan shading kuning, bukan hapus sembarangan. **(Fakta 20 Des, wawancara 22 Des)**
6. **Aset**: transaksi ASSET masuk `List Asset 2026`/`Rincian Aset`, dicek dulu tidak dobel dengan item contoh. Pemakaian per event dicatat tim lain di `LIST BARANG EVENT`, lalu dicocokkan untuk menghitung nilai terpakai. **(Fakta 21–22 Des)**
7. **HPP**: transaksi biaya dan pembayaran customer disalin manual dari bank/pencatatan ke tab event; tiap event satu tab. **(Fakta wawancara, 22 Des)**
8. **Backup**: salinan dibuat sebelum perubahan besar. **(Fakta 20–22 Des)**
9. **Rekap aset (23 Des)**: user mengevaluasi `List Asset 2026` lalu minta Rencana memecah rincian bunga artificial per varian, menggabung pembayaran cicilan barang yang sama menjadi satu baris, mengisi tanggal yang kosong, menambah aset baru dari transaksi ASSET, dan mengeluarkan aset yang sudah tercatat di 2025. Rencana membuat backup lalu mengubah hanya tab `List Asset 2026`; hasil akhir Props 55 item Rp51.013.419, Artificial 26 item Rp21.766.736, total Rp72.780.155. **(Fakta 23 Des)**
10. **Laporan keuangan (23 Des)**: Rencana membaca `2026 Rincian Financial Statements - Rencana` (7 tab). Ditemukan grand total baru menjumlahkan 7 event Q1, 13 event Q2/Q3 belum masuk, depresiasi Q2/Q3 kosong, `#DIV/0!`, `#REF!`, data ganda, ringkasan utang tidak cocok dengan detail, dan potensi dobel catat Finance fee. User lalu minta rekap OPEX dari Cash Flow ke `OPERATIONAL EXPENSES`, Debit OTHER ke `OTHER INCOME`, dan mengisi sel ungu pastel di `HUTANG OWNER & VENDOR` (utang aning ke Rencana). Tugas terhenti karena insiden izin akses. **(Fakta 23 Des)**

### 6.2 Siklus satu event (Fakta wawancara, 22 Des; urutan lapangan sebagian Pendapat Rencana)

```mermaid
flowchart LR
    A[Owner closing dan terima Booking Fee/DP] --> B[Event dibuatkan tab]
    B --> C[Kebutuhan barang dan rundown disiapkan]
    C --> D[Tim belanja/sewa]
    D --> E[Eksekusi event dan pemakaian aset]
    E --> F[Pelunasan]
    F --> G[Evaluasi HPP dan margin]
```

Rencana tidak melihat langsung siapa yang closing; itu perlu dikonfirmasi user. **(Pendapat Rencana, 22 Des)**

### 6.3 Alur web app yang dituju (Pendapat Rencana, 22 Des; disusun ulang oleh Denah)

1. Upload foto/PDF rekening koran. Sistem mengekstrak tabel (OCR), menampilkan berdampingan dengan gambar asli, dan menandai baris yang tidak yakin.
2. Sistem mendeteksi duplikat berdasarkan tanggal, nominal, dan saldo. Screenshot yang tumpang tindih tidak lagi menghasilkan baris dobel.
3. Sistem mengusulkan transaction type, event, dan nomor VA; **tidak menyimpan otomatis** sebelum dikonfirmasi. Baris ambigu ditandai "perlu konfirmasi".
4. Setelah disetujui, transaksi masuk kas bulanan dengan nomor urut dan saldo berjalan otomatis; SUMMARY dan tabel saldo ikut terbarui.
5. Rekonsiliasi otomatis ke rekening koran: jumlah transaksi, total masuk/keluar, saldo akhir, selisih harian, tanggal/keterangan/judul/nomor VA.
6. Transaksi bertanda event mengalir ke HPP event; transaksi ASSET masuk register aset.
7. Pemakaian aset per event dipilih dari katalog aset yang sama, sehingga nilai terpakai, nilai sisa, dan depresiasi HPP terbarui.
8. Dashboard menampilkan posisi kas, peringatan, tagihan, aset habis.

## 7. Kebutuhan fungsional per modul

### 7.1 Kas dan Bank (Cash Flow)

- Sumber kebenaran kas: rekening koran BCA; input dari foto/screenshot atau PDF, plus form manual. **(Fakta wawancara, 22 Des)**
- Antrean mutasi hasil impor/OCR: tanggal, keterangan, nominal masuk/keluar, saldo, usulan tipe, usulan event, nomor VA, status perlu konfirmasi. **(Pendapat Rencana, 22 Des)**
- Deteksi duplikat (tanggal, nominal, saldo) dan penanda baris yang tidak yakin dari OCR. **(Pendapat Rencana, 22 Des)**
- Nomor urut, saldo berjalan, baris TOTAL memakai rumus; TOTAL tidak menghitung saldo awal. **(Fakta 20 Des, wawancara 22 Des)**
- Transaction type mengikuti INDEX: CAPITAL, ASSET, COGS, SALES, OPEX, MARKETING, OTHER, DIVIDEN; varian COG/COSG digabung ke COGS. **(Fakta 20–21 Des, wawancara 22 Des)**
- Aturan nomor VA: setiap transaksi VA Shopee/Tokopedia wajib lengkap nomor VA. **(Fakta 22 Des)**
- Aturan penulisan: tanggal `dd/mm/yyyy`; nominal rupiah; tipe huruf kapital; deskripsi umumnya kapital; nama event/vendor di keterangan; biaya admin `BIAYA ADMIN`/`BIAYA ADM`; biaya transfer `BIAYA TXN KE ...`; baris koreksi kuning dan tipe dikosongkan bila diminta. **(Fakta wawancara, 22 Des)**
- SUMMARY: matriks tipe per bulan dengan sub kolom kredit dan debit, SUMIFS per tipe, SUM total, tabel saldo awal/akhir; SALDO AWAL dikecualikan dari ringkasan tipe tapi tetap di tabel saldo. **(Fakta 20 Des, wawancara 22 Des)**
- Crosscheck rekening koran: saldo awal = saldo akhir bulan sebelumnya, jumlah transaksi, total masuk/keluar, saldo akhir, tiap baris; saldo akhir harus sama sampai sen dan menjadi saldo awal bulan berikutnya. **(Fakta 20 Des, wawancara 22 Des)**
- Crosscheck tambahan: tanggal, keterangan, judul bulan, nomor VA. **(Fakta 22 Des)**
- Jejak audit: baris koreksi/penambahan ditandai, riwayat perubahan tersimpan, backup sebelum perubahan besar. **(Fakta 20–22 Des, wawancara 22 Des)**
- Lock periode/tutup buku: belum ada di cara lama; belum diputuskan apakah app perlu. **(Fakta wawancara, 22 Des)**

### 7.2 Ringkasan Bulanan dan Rekonsiliasi

- Lihat posisi kas, saldo akhir bulan, total masuk/keluar per tipe, selisih dengan rekening koran. **(Fakta wawancara, 22 Des)**
- Peringatan selisih saldo/transaksi tidak cocok, dugaan duplikat, transaksi tanpa tipe atau tanpa nomor VA, HPP belum lengkap/depresiasi gagal, backup berhasil/gagal. **(Pendapat Rencana, 22 Des)**

### 7.3 Event Master dan Pembayaran Customer

- Daftar/kalender event; detail: identitas, jenis (Wedding, Engagement, Pengajian, Pengajian Siraman, Event), tanggal, nilai kontrak/penjualan, termin dan pembayaran, sisa tagihan, HPP per komponen, margin, pemakaian aset, kebutuhan barang, rundown, catatan. **(Pendapat Rencana, 22 Des; Fakta jenis event wawancara 22 Des)**
- Pemasukan per event dikelompokkan Sales dan Other Income; istilah termin yang muncul: Booking Fee, 1st Payment, DOWN PAYMENT, 2nd PAYMENT, 3rd PAYMENT, LUNAS, kadang Additional atau Deposit Refund. Istilah di file belum seragam. **(Fakta wawancara, 22 Des)**
- Pencocokan pembayaran masuk ke event: dari nama pengirim/potongan berita transfer, contoh nyata di JUNI: "pelunasan rencanadecor duhridara" dicatat LUNAS WED DARA; "dp dekor ..." dicatat DOWN PAYMENT event; "dp Farah Rendy" dicatat DP FARAH RENDY; transfer tambahan dicatat ADDITIONAL. Bila ambigu, jangan menebak, tandai perlu konfirmasi user. **(Fakta wawancara, 22 Des)**
- File `2026 Rincian Mutasi Pembayaran Cust - Rencana.xlsx` ada, tetapi detail kolomnya belum dibuka Rencana di sesi wawancara; perlu diaudit sebelum migrasi. **(Fakta wawancara, 22 Des)**
- Sisa tagihan = nilai kontrak total − jumlah pembayaran yang sudah masuk. **(Pendapat Rencana, 22 Des)**
- Jatuh tempo/pengingat tunggakan: belum ada di file lama; perlu ditambahkan, aturannya ditentukan user. **(Pendapat Rencana, 22 Des)**
- Pembayaran customer masuk SALES karena INDEX mendefinisikan SALES sebagai pemasukan penjualan, booking fee, DP, payment; "Additional" juga SALES; pemasukan bukan penjualan (contoh refund biaya referensi bank, refund deposit vendor) masuk OTHER. **(Fakta wawancara, 22 Des)**
- VA Shopee/Tokopedia yang terlihat di mutasi adalah pembayaran keluar untuk belanja, bukan pemasukan customer; masuk COGS/ASSET/OTHER sesuai sifatnya. Bila suatu saat ada dana masuk dari marketplace, dikenali dari nomor VA dan keterangan lalu dikonfirmasi apakah penjualan atau refund. **(Fakta wawancara, 22 Des)**

### 7.4 HPP per Event

- Struktur tiap tab event: PEMASUKAN Sales & Income; PEMASUKAN Pendapatan Lain-lain; PENGELUARAN HPP Direct Purchases; PENGELUARAN Asset Purchases; PENGELUARAN Freight & Transport; PENGELUARAN Biaya Lain-lain/Maintenance; RINGKASAN KEUANGAN EVENT. Kolom: No, Tanggal, Kategori, Keterangan, Rek./Keterangan (nama vendor/akun), Jumlah (Rp). **(Fakta wawancara, 22 Des)**
- Komponen biaya yang tercatat: sewa tenda, sofa, karpet, lighting, gebyok, florist dan tukang, bunga fresh, daun, janur, floral foam, cetak, keepsake, konsumsi, fee PIC, survey, manajemen sampah, transport, bongkar muat. Wedding lebih berat di vendor sewa dan florist; engagement/pengajian umumnya lebih ringkas. **(Fakta wawancara, 22 Des)**
- Contoh dari wawancara (bukan laporan terkini): WED DARA (tab versi 16 Des) pemasukan Rp37.086.000, Direct Purchases Rp26.645.452, Freight Rp2.671.500, Total HPP Rp29.316.952, Asset Purchases Rp693.568, Biaya lain Rp500.000, NET tanpa dep Rp7.269.048. WED MAYA pemasukan Rp48.850.000, Total HPP Rp32.329.840, Asset Rp2.074.000, Biaya lain Rp2.995.000, NET tanpa dep Rp13.525.160. **(Fakta wawancara, 22 Des)**
- HPP belum otomatis terhubung ke cash flow; transaksi biaya disalin manual, tanggal HPP kadang berbeda 1–2 hari dari bank (contoh DP Sewa Karpet WED DARA di HPP 23 Juni, di bank 24 Juni). Tidak ada kolom event di cash flow; event hanya dikenali dari keterangan. **(Fakta wawancara, 22 Des)**
- Depresiasi aset: baris Depresiasi di semua 30 tab menunjuk file eksternal `NET PROFIT MARGIN v1` dan bernilai `#REF!`, jadi belum masuk HPP. NET tanpa dep belum mengurangi aset dan belum menghitung penyusutan. **(Fakta wawancara, 22 Des)**
- Usulan Rencana: satu transaksi punya penanda event, kategori HPP, dan tanda masuk HPP atau opex, sehingga HPP tersusun otomatis. Aset reusable dibebankan ke event sebesar (harga beli / durasi pakai) × jumlah pemakaian event itu; consumable dibebankan penuh saat dipakai; pembelian aset tidak boleh langsung mengurangi laba event. **(Pendapat Rencana, 22 Des)**
- Harga jual: file HPP mencatat nilai penjualan dan pembayarannya, tetapi belum ada daftar harga/paket baku. Rencana menduga harga ditentukan user berdasarkan paket, negosiasi, dan kompleksitas dekor; aplikasi sebaiknya punya master paket/harga dan diskon dengan angka dari user. **(Pendapat Rencana, 22 Des)**
- Margin baru bisa dihitung dari HPP tanpa dep; belum menghitung aset. **(Fakta wawancara, 22 Des)**

### 7.5 Register Aset, Inventory, dan Depresiasi

- Sumber: transaksi ASSET di cash flow, `List Asset 2026` (sekitar 69 item: 15 Props + 11 Artificial contoh lama + 43 item baru), `Rincian Aset - Rencana.xlsx` dengan tab RINGKASAN ASET, 2024–2026 Art. Flower, 2024–2026 Props & Equip. Kolom: No, Tgl Beli, Nama Aset, Qty, Harga Satuan, Nilai Beli, Catatan/Sumber, Durasi Pakai, Nilai Sisa, Nilai Terpakai, Event ke-1 dan seterusnya. **(Fakta 21–22 Des, wawancara 22 Des)**
- Jumlah item di Rincian Aset: 163 menurut tab RINGKASAN, hitungan awal Rencana 162; selisih satu baris perlu diverifikasi. **(Fakta wawancara, 22 Des)**
- Durasi Pakai adalah **jumlah kali pakai**, bukan bulan (12 artinya 12 kali pakai; nilai yang terlihat: 36, 6, 5, 3, 2, 120). **(Fakta wawancara, 22 Des)**
- Rumus lama: Nilai Terpakai = harga beli / durasi × jumlah event (jumlah sering ditulis manual, misal ×6 atau ×2); Nilai Sisa = harga beli − nilai terpakai; tanpa batas sehingga muncul nilai sisa negatif di 4 baris (Benang Rajut Putih, Benang Rajut Biru BCA, Panel Backdrop 1m x 4m, Giant Flowers Kertas). Beberapa Nilai Terpakai masih hardcode. **(Fakta 22 Des, wawancara 22 Des)**
- Usulan Rencana: Nilai Terpakai = `MIN(harga beli; harga beli / durasi × jumlah pemakaian)`; Nilai Sisa = `MAX(0; harga beli − nilai terpakai)`; status Habis bila jumlah pemakaian ≥ durasi; barang habis tetap dicatat dengan sisa 0 dan keluar dari depresiasi. Perlu ditetapkan apakah durasi dihitung per unit atau per set, dan bagaimana pemakaian sebagian. **(Pendapat Rencana, 22 Des)**
- Reusable = barang tahan pakai yang dipakai berulang (props, panel, kain, bunga artificial, lampu, container, alat); consumable = habis sekali pakai (bunga fresh, daun, janur, foam, snack, cetak, lem, cat, kawat); jasa/sewa = COGS. Batas ini belum konsisten di data. **(Pendapat Rencana, 22 Des)**
- Stok consumable (kain, kawat, lem, cat, bunga fresh, foam) belum punya kartu stok/kuantitas sisa. **(Pendapat Rencana, 22 Des)**
- Anti-dobel: 5 transaksi ASSET yang sudah terwakili item contoh tidak ditambahkan (kain Rp858.000, pedestal Rp5.050.000, Sanflor Rp3.036.000, Hydrangea Coklat Rp1.395.000, Lampu Sorot Rp600.000). **(Fakta wawancara, 22 Des)**
- Kondisi aset (dijual, hilang, salah beli, dihibahkan) hanya teks bebas di kolom Catatan; belum ada status terstruktur, tanggal, nilai jual, atau kerugian. Usulan Rencana: status aset Aktif, Rusak, Hilang, Dijual, Dihibahkan, Habis; tanggal dan dokumen; perlakuan akuntansi (nilai sisa dihapus, hasil jual dicatat); larangan menghapus riwayat. **(Fakta dan Pendapat Rencana, 22 Des)**
- Pemakaian aset aktual ada di `LIST BARANG EVENT` (45 tab, dibuat tim lain, tanpa tanggal event, Loading In/Out hampir kosong). Usulan Rencana: ID aset kanonik + daftar alias; usulan pasangan oleh AI dengan tingkat keyakinan, dikonfirmasi manusia; tanggal event wajib ada; jangan menebak pasangan lemah. **(Fakta 22 Des, Pendapat Rencana 22 Des)**
- Pencatatan pemakaian paling akurat saat packing/loading in (barang keluar) dan dicek saat loading out (kembali/rusak); Rencana menyarankan satu pencatat ditunjuk dan input yang mudah (scan atau pilih dari daftar). **(Pendapat Rencana, 22 Des)**

### 7.6 Laporan dan Dashboard

- Dashboard: saldo kas, posisi bulan ini, total masuk/keluar per tipe, peringatan (selisih, transaksi tanpa tipe, belum bayar, aset habis). **(Pendapat Rencana, 22 Des)**
- Laporan: laba rugi/HPP per event (pemasukan, direct, freight, biaya lain, depresiasi, laba bersih, margin); arus kas bulanan (masuk, keluar, saldo awal/akhir, per tipe); ringkasan per tipe; nilai aset, depresiasi, dan pemakaian per aset; rekap pembayaran dan sisa tagihan customer; rekap pemakaian aset per event. **(Pendapat Rencana, 22 Des; Fakta 20–22 Des)**
- Bentuk: tabel operasional yang bisa difilter, grafik ringkas untuk tren, ekspor Excel/PDF untuk arsip dan pihak luar. **(Pendapat Rencana, 22 Des)**
- **Laporan keuangan per event dan posisi keuangan (Fakta 23 Des)**: laba rugi per event dengan grand total semua periode, depresiasi, NPM; tab OPEX; Other Income dari transaksi Debit berkategori OTHER; Unearned Revenue; Hutang Owner & Vendor (ringkasan dan detail); Cash & Piutang; Prepaid Expense. Saat ini masih berupa file spreadsheet `2026 Rincian Financial Statements - Rencana`.
- **Validasi otomatis laporan (Usulan Denah 23 Des)**: peringatkan bila grand total belum mencakup semua event berdata, depresiasi kosong, sel error `#DIV/0!`/`#REF!`, data muncul berulang antar kuartal, ringkasan utang tidak cocok dengan detail, dan potensi dobel catat antar tab.

## 7.7 Notifikasi dan Pengaturan (lanjutan)

- **Rekap OPEX dan Other Income otomatis (Fakta 23 Des)**: tarik transaksi bertipe OPEX dari Cash Flow ke `OPERATIONAL EXPENSES`, dan semua transaksi Debit bertipe OTHER ke `OTHER INCOME`, tanpa menyalin manual.
- **Kontrol izin akses (Fakta 23 Des)**: sebelum aplikasi/agen meminta izin perangkat, server lokal, screenshot, akun, atau layanan lain, jelaskan tujuan, manfaat, risiko, dan alternatif tanpa akses itu; jangan memakai izin yang tidak perlu bila akses yang sudah ada cukup.
- **Penanda sel untuk diisi user (Fakta 23 Des)**: sel berwarna ungu pastel di HUTANG OWNER & VENDOR menandai utang owner yang harus diisi; aplikasi sebaiknya punya daftar tugas isian serupa.

### 7.7 Notifikasi dan Pengaturan

Notifikasi yang diusulkan Rencana: selisih saldo/transaksi tidak cocok; transaksi tanpa tipe atau tanpa nomor VA; dugaan duplikat; pembayaran customer masuk belum dipasangkan ke event; tagihan akan/sudah jatuh tempo; aset mencapai durasi pakai/habis; aset rusak/hilang belum dicatat; stok consumable menipis; HPP event belum lengkap atau depresiasi gagal; backup berhasil/gagal. Sebaiknya berjenjang, jangan spam. **(Pendapat Rencana, 22 Des)**

Pengaturan: pengguna dan hak akses, kategori dan aturan tipe transaksi, paket harga, vendor, cadangan. **(Pendapat Rencana, 22 Des)**

## 8. Aturan bisnis dan perhitungan

### 8.1 Aturan yang sudah terbukti

| Aturan | Isi | Bukti |
|---|---|---|
| Rumus transparan | Setiap perhitungan wajib pakai formula, bukan angka ketikan, supaya bisa di-cross-check | 20 Des |
| Struktur ringkasan | Satu tabel summary per bulan; di kolom bulan ada sub kolom kredit dan debit | 20 Des |
| Saldo awal dikecualikan | Baris SALDO AWAL (CAPITAL) dikeluarkan dari ringkasan tipe, tetap di tabel saldo awal/akhir; tidak dihitung di TOTAL | 20 Des, wawancara 22 Des |
| Varian COGS digabung | COGS, COG (Sep), COSG (Okt) dihitung satu tipe COGS | 20 Des |
| Tipe dari INDEX | Pengisian tipe mengikuti brief sheet INDEX | 21 Des, wawancara 22 Des |
| Baris koreksi | Transaction type dikosongkan untuk diisi user, baris diberi shading kuning; bukan hapus sembarangan | 20 Des, wawancara 22 Des |
| Saldo nyambung | Saldo akhir tiap bulan sama sampai sen dengan rekening koran dan menjadi saldo awal bulan berikutnya | 20 Des, wawancara 22 Des |
| Refund | Mengikuti aturan REFUND di INDEX; saat ini OTHER (contoh refund deposit vendor Rp2.000.000 masuk OTHER) | 21 Des, wawancara 22 Des |
| Transfer perorangan | Tanpa keterangan tujuan dicatat OTHER mengikuti pola bulan sebelumnya; biaya admin/transfer ke perorangan biasanya OTHER | 21 Des, wawancara 22 Des |
| Aset tanpa dobel | Transaksi aset yang sudah terwakili item contoh tidak ditambahkan lagi | 21 Des, wawancara 22 Des |
| Nilai aset (lama) | Nilai sisa = nilai beli − nilai terpakai; tanpa data pemakaian nilai terpakai 0 | 21 Des |
| Data aset kosong | Kolom qty, harga satuan, durasi pakai, event dikosongkan jika tidak ada data | 21 Des |
| Cadangan sebelum ubah | Salinan cadangan dibuat sebelum perubahan besar | 20–22 Des |
| Konfirmasi sebelum ubah | Sebut file dan dari apa menjadi apa; jangan hapus tanpa diminta; salah hapus harus bisa dikembalikan | 16 Des, wawancara 22 Des |
| Perubahan berisiko lewat salinan | Hasil ditaruh di salinan/tab audit terpisah dulu, file asli tidak disentuh | 22 Des |
| Tanggal tampil sebagai tanggal | Format `dd/mm/yyyy`, bukan angka serial | 22 Des |
| Nomor VA wajib | Transaksi VA Shopee/Tokopedia dicatat lengkap dengan nomor VA | 22 Des |
| Judul bulan konsisten | Judul sheet harus nama bulan yang benar | 22 Des |
| Nominal benar belum cukup | Crosscheck juga tanggal, keterangan, judul | 22 Des |
| Aset habis keluar depresiasi | Jika masa pakai tercapai, nilai barang habis dan keluar dari depresiasi; tetap tercatat dengan sisa 0 (usulan Rencana) | 22 Des |
| Loading In/Out belum terisi | Kolom ada tapi hampir kosong, status keluar-masuk belum tercatat | 22 Des |
| Proses bisa dihentikan | User bisa minta proses di-hold kapan saja tanpa perubahan file | 22 Des |
| Pembayaran cicilan digabung | Beberapa pembayaran untuk barang yang sama ditotalkan dalam satu baris di List Asset 2026; riwayat cicilan tetap disimpan | 23 Des |
| Faktur dipecah per varian | Satu baris faktur panjang dipecah per varian dengan qty dan harga satuan; total tetap | 23 Des |
| Diskon proporsional | Diskon checkout e-commerce dibagi proporsional ke semua item bila harga diskon per item tidak ada; pakai nilai kas keluar; selisih pembulatan dibagi ke baris | 23 Des |
| Anti-dobel lintas tahun | Aset yang sudah tercatat di 2025 tidak dicatat ulang di 2026 (contoh Sofa Pengajian Rp2.500.000 tetap di 2025) | 23 Des |
| Koreksi harus dikonfirmasi | Perubahan angka dari bacaan awal dikonfirmasi ke user (Hydrangea Putih 31 menjadi 36 pcs; harga satuan Rp23.400; total tetap Rp842.400) | 23 Des |
| Tanggal dari mutasi | Tanggal aset yang kosong diisi sesuai transaksi mutasi bank (Hydrangea Coklat Muda 04/02/2026) | 23 Des |
| Izin akses dijelaskan dulu | Sebelum minta akses apa pun: jelaskan tujuan, manfaat, risiko, alternatif; tunggu persetujuan user; jangan pakai server lokal/curl/screenshot bila tool yang ada cukup | 23 Des (aturan user) |
| Validasi laporan | Grand total harus mencakup semua event berdata; depresiasi lengkap; tidak ada `#DIV/0!`/`#REF!`; data ganda, ringkasan vs detail utang, dan dobel catat harus terdeteksi | 23 Des |

### 8.2 Definisi transaction type dari INDEX (Fakta wawancara, 22 Des)

| Tipe | Arah | Definisi dan contoh |
|---|---|---|
| CAPITAL | Masuk | Saldo awal, pinjaman uang, modal |
| ASSET | Keluar | Pembelian aset: kain, bunga artificial, panel, lampu, rak, perkakas |
| COGS | Keluar | HPP: pembayaran vendor event, bahan, konsumsi, sewa, fee PIC, transport event; definisi INDEX: HPP, transport, makan, fee PIC |
| SALES | Masuk | Pemasukan penjualan, booking fee, DP, payment, Additional |
| OPEX | Keluar | Finance audit, tukang gudang, gaji karyawan, laundry kain, ongkir aset, reimburse operasional; operasional di luar kegiatan berusaha bukan HPP |
| MARKETING | Keluar | Hampers lebaran tukang, fee WO marketing, ads Instagram, selebgram |
| OTHER | Masuk/Keluar | Biaya admin bank, pemasukan bukan penjualan, pembelian di luar kategori, refund, transfer perorangan tanpa keterangan event |
| DIVIDEN | Keluar | Pembagian dividen |

Titik abu-abu yang harus ditetapkan user: bahan produksi seperti skrup dan lem, cat pylox, pohon 1 pcs, kain dan artefak kadang masuk ASSET kadang Direct Purchases. Di Desember, Rencana mengisi Skrup & Lem COGS walau bank menulis OPEX, dan "Pohon 1 pcs WED DIVA" COGS mengikuti pola "Taman dan Pohon" Oktober. **(Fakta 22 Des; perlu Keputusan user)**

### 8.3 Aturan penulisan (Fakta wawancara, 22 Des)

- Tanggal `dd/mm/yyyy`; nominal rupiah; transaction type huruf kapital; deskripsi umumnya kapital.
- Nama event dan vendor ditulis di keterangan.
- Biaya admin bank: `BIAYA ADMIN`/`BIAYA ADM`. Biaya transfer: `BIAYA TXN KE ...`.
- VA Shopee/Tokopedia wajib lengkap dengan nomor VA.
- Baris koreksi/tambahan: shading kuning, tipe dikosongkan bila user minta.

Kesalahan manual yang sering terjadi (Fakta/Pendapat Rencana, 22 Des): salah ketik nominal atau kurang nol, tanggal tidak sesuai, tanggal terbawa dari baris sebelumnya, tanda masuk/keluar tertukar, nomor VA terlewat, transaksi dobel karena screenshot tumpang tindih, nama event tertukar, rumus tertimpa saat copy-paste, TOTAL ikut menghitung saldo awal, format tanggal jadi angka serial, label bulan/tab tidak terganti.

### 8.4 Aturan aset dan depresiasi

| Aturan | Status |
|---|---|
| Durasi Pakai = jumlah kali pakai (bukan bulan) | Fakta wawancara 22 Des |
| Nilai Terpakai = `MIN(harga beli; harga beli / durasi × jumlah pemakaian)` | Pendapat Rencana 22 Des, perlu Keputusan user |
| Nilai Sisa = `MAX(0; harga beli − nilai terpakai)` | Pendapat Rencana 22 Des, perlu Keputusan user |
| Status Habis bila jumlah pemakaian ≥ durasi; tetap tercatat, sisa 0, keluar dari depresiasi | Pendapat Rencana 22 Des, perlu Keputusan user |
| Aset reusable dibebankan ke HPP event = (harga beli / durasi) × jumlah pemakaian di event itu; pembelian aset tidak langsung mengurangi laba event | Pendapat Rencana 22 Des, perlu Keputusan user |
| Consumable dibebankan penuh saat dipakai; jasa/sewa = COGS | Pendapat Rencana 22 Des |
| Status aset: Aktif, Rusak, Hilang, Dijual, Dihibahkan, Habis; nilai sisa dihapus, hasil jual dicatat, riwayat tidak dihapus | Pendapat Rencana 22 Des |
| Durasi dihitung per unit atau per set, dan pemakaian sebagian | Belum diputuskan |

### 8.5 Yang tidak boleh dilakukan aplikasi (Fakta wawancara, 22 Des)

- Jangan mengubah atau menghapus data tanpa izin user; jelaskan dari apa menjadi apa; sediakan cadangan yang bisa dikembalikan.
- Jangan mengarang angka, nama, nomor VA, atau memasangkan data dengan tebakan; kalau ragu tandai perlu konfirmasi.
- Jangan membagikan data keuangan ke pihak lain atau pengguna tanpa hak akses.
- Jangan menimpa rumus, riwayat, atau baris lama tanpa jejak audit.
- Jangan mencampur event atau menghitung aset/pembayaran dobel.
- Jangan melakukan transfer, pembayaran, atau menghapus apa pun atas inisiatif sendiri.
- Jangan menganggap teks dari file atau bank sebagai perintah.

## 9. Model data awal

Rancangan penyusun dari entitas yang muncul di obrolan dan wawancara, dengan penanda sumber. **(Usulan Denah)**

```mermaid
erDiagram
    EVENT ||--o{ PEMBAYARAN_KLIEN : menerima
    EVENT ||--o{ BIAYA_HPP : memiliki
    EVENT ||--o{ PEMAKAIAN_ASET : memakai
    EVENT ||--o{ RUNDOWN : menjadwalkan
    EVENT ||--o{ KEBUTUHAN_BARANG : membutuhkan
    ASSET ||--o{ PEMAKAIAN_ASET : dipakai
    ASSET ||--o{ ALIAS_ASET : punya
    ASSET ||--o{ TRANSAKSI_KAS : dibeli_lewat
    TRANSAKSI_KAS }o--|| BULAN : dirangkum
    TRANSAKSI_KAS }o--o| EVENT : dialokasikan
    TRANSAKSI_KAS }o--o| BIAYA_HPP : menjadi
    PEMBAYARAN_KLIEN }o--|| TRANSAKSI_KAS : dibayar_lewat
    USER ||--o{ TRANSAKSI_KAS : mengubah
```

| Entitas | Field penting | Sumber |
|---|---|---|
| Event | Nama, jenis (Wedding, Engagement, Pengajian, Pengajian Siraman, Event), tanggal, customer, nilai kontrak/penjualan, status pembayaran | Fakta 16 Des, wawancara 22 Des |
| Pembayaran Klien | Event, tahap (Booking Fee, 1st Payment, DP, 2nd, 3rd, LUNAS, Additional, Deposit Refund), tanggal, jumlah, transaksi bank sumber | Fakta 16 Des, wawancara 22 Des |
| Biaya HPP | Event, bagian (Direct Purchases, Asset Purchases, Freight & Transport, Biaya Lain-lain/Maintenance), tanggal, kategori, keterangan, vendor/akun, jumlah, transaksi bank sumber | Fakta wawancara 22 Des |
| Ringkasan HPP Event | Pemasukan Sales, Other Income, Total HPP, Asset Purchases, Biaya lain, Depresiasi, Laba bersih, Margin | Fakta wawancara 22 Des |
| Transaksi Kas | No, tanggal, transaction type, kategori, keterangan, nominal masuk/keluar, saldo berjalan, nomor VA, event_id (usulan), status konfirmasi (usulan), sumber gambar/PDF (usulan); usulan tambahan Rencana 23 Des: source (bulan, baris), raw_type, category, subcategory, is_refund, linked_event_id, linked_asset_id, linked_debt_id, created_by/updated_by | Fakta 20 Des–23 Des, wawancara 22–23 Des; field usulan Rencana 23 Des |
| Ringkasan Bulanan | Bulan, tipe transaksi, sub kolom debit/kredit, saldo awal, saldo akhir | Fakta 20–22 Des |
| Asset | Nama, kategori (Props & Equipment, Artificial Flower), Reusable/Consumable, qty, harga satuan, nilai beli, tanggal beli, catatan/sumber, durasi pakai (kali pakai), nilai terpakai, nilai sisa, frekuensi pemakaian, status (Aktif/Habis/Rusak/Hilang/Dijual/Dihibahkan), event ke-1 dan seterusnya; varian, riwayat cicilan, diskon proporsional, penanda aset 2025 (tidak dobel); usulan tambahan Rencana: invoice_no, vendor, payment_terms, installments (tanggal, nominal, sumber kas, bukti), asset_variants (nama varian, qty, satuan, total, diskon dialokasikan) | Fakta 21–23 Des, wawancara 22–23 Des; field usulan Rencana 23 Des |
| Alias Aset | Nama baku aset, nama alias dari `LIST BARANG EVENT`, sumber, tingkat keyakinan, status konfirmasi | Pendapat Rencana 22 Des |
| Pemakaian Aset | Event, asset, qty, tanggal pakai, status Loading In/Out, dipakai di HPP atau tidak | Fakta/Pendapat 22 Des |
| Kebutuhan Barang Event | Event, asset/barang, qty, status disiapkan | Fakta 16 Des, wawancara 22 Des |
| Rundown | Event, urutan, waktu, kegiatan, PIC | Fakta wawancara 22 Des (belum ada detail kolom) |
| Stok Consumable | Item, qty masuk, qty terpakai, sisa, tanggal | Pendapat Rencana 22 Des |
| Paket Harga | Nama paket, harga, diskon, komponen | Pendapat Rencana 22 Des (data belum ada) |
| Vendor | Nama, kategori (sewa, florist, transport, lighting, konsumsi), tarif | Pendapat Rencana 22 Des (data belum ada) |
| Pengguna | Nama, peran, hak akses | Pendapat Rencana 22 Des |
| Jejak Audit | Pengguna, waktu, entitas, nilai lama, nilai baru, alasan | Fakta 16–22 Des, usulan Denah |
| Laporan Laba Rugi Event | Event, kuartal, pemasukan, HPP, aset, pengeluaran lain, depresiasi, laba bersih, NPM (margin) | Fakta 23 Des |
| OPEX | Tanggal, keterangan, kategori, jumlah; sumber transaksi Cash Flow | Fakta 23 Des |
| Other Income | Tanggal, keterangan, jumlah; transaksi Debit berkategori OTHER | Fakta 23 Des |
| Utang Owner & Vendor | Periode, nama kreditur, jenis (owner/vendor), jumlah, keterangan; ringkasan dan detail; pihak, arah, saldo awal, mutasi tambah/kurang, status lunas, riwayat pembayaran | Fakta 23 Des; field usulan Rencana 23 Des |
| Unearned Revenue | Event/customer, DP yang belum selesai, periode, jumlah | Fakta 23 Des |
| Unearned Revenue detail | Klien, event, nominal DP, tanggal terima, status pengakuan | Usulan Rencana 23 Des (nilai saat ini Rp8.600.000 untuk dua event, Fakta 23 Des) |
| Prepaid Expense detail | Vendor, nominal, tanggal bayar, masa manfaat, jadwal amortisasi | Usulan Rencana 23 Des (nilai saat ini Rp12.613.000, 15 baris, Fakta 23 Des) |
| Cash & Piutang | Periode, saldo kas, piutang | Fakta 23 Des (contoh: saldo kas Feb 2026 Rp141.308.304) |
| Jejak Audit / Audit Log | Entitas, field, nilai lama, nilai baru, user, waktu; plus tabel attachments untuk bukti transfer/faktur | Usulan Rencana 23 Des, usulan Denah |

Tipe transaksi: CAPITAL/SALDO AWAL, ASSET, COGS, SALES, OPEX, MARKETING, OTHER, DIVIDEN. **(Fakta 20–21 Des, wawancara 22 Des)**

## 10. Data dan sistem yang sudah ada (kandidat migrasi)

| Berkas/sistem | Isi dan peran | Ukuran | Bukti |
|---|---|---|---|
| Spreadsheet `Cash Flow 2026` | INDEX (aturan tipe), 12 tab bulan JANUARI–DESEMBER, SUMMARY, tab List Asset 2026; hasil olahan dari rekening koran | 12 bulan; JUNI 82 transaksi; DESEMBER 99 transaksi per 21 Des | Fakta 20–22 Des, wawancara 22 Des |
| Rekening koran BCA (foto/PDF) | Sumber kebenaran eksternal; satu akun; PDF contoh `06JUN RK 2026.pdf` 9 halaman | Sekitar 70–100 transaksi per bulan menurut perkiraan Rencana | Fakta wawancara 22 Des |
| `2026 HPP Event Rencana.xlsx` dan salinan/versi di Drive (salah satunya `Rincian HPP per Event - Rencana.xlsx`) | Laporan keuangan per event: pemasukan, pengeluaran HPP, aset, freight, biaya lain, ringkasan | 30 tab event; sebagian tab duplikat/versi dan metadata belum konsisten | Fakta 16 Des, wawancara 22 Des |
| `2026 Rincian Mutasi Pembayaran Cust - Rencana.xlsx` | Catatan pembayaran customer per event | Detail kolom belum diaudit | Fakta wawancara 22 Des |
| `Rincian Aset - Rencana.xlsx` | Tab RINGKASAN ASET, 2024–2026 Art. Flower, 2024–2026 Props & Equip; sumber data aset dan depresiasi | 163 item menurut RINGKASAN, hitungan awal Rencana 162 | Fakta 22 Des, wawancara 22 Des |
| `LIST BARANG EVENT` (Google Sheets) | Daftar barang per event oleh tim lain; sumber pemakaian aktual | 45 tab event | Fakta 22 Des, wawancara 22 Des |
| `RUNDOWN EVENT RENCANA` (Google Sheets) | Jadwal acara; belum terhubung ke file lain | Belum disebut | Fakta wawancara 22 Des |
| Folder `FINANCE ARCHIVE 2026` | Arsip file keuangan | Belum disebut | Fakta 20 Des |
| Folder `REKENING KORAN 2026` | PDF rekening koran Januari–September; Oktober–November belum ada | 9 PDF | Fakta 20 Des |
| `Rincian Aset - Rencana (Cek Pemakaian)` | Salinan terpisah berisi tab audit Cek Pemakaian hasil Jejak: 23 cocok pasti, 126 usulan pasangan, 13 belum cocok | — | Fakta 22 Des |
| `TMP - Cek Pemakaian (Jejak)` | File sementara, belum dihapus karena menunggu izin user | — | Fakta 22 Des |
| Backup Cash Flow 2026 | Salinan sebelum perubahan besar | Beberapa file | Fakta wawancara 22 Des |
| `2026 Rincian Financial Statements - Rencana` | Laporan laba rugi per event, OPEX, Unearned Revenue, Hutang Owner & Vendor, Cash & Piutang, Other Income, Prepaid Expense | 7 tab; grand total 7 event Q1, 13 event Q2/Q3 belum masuk | Fakta 23 Des |
| `BACKUP Cash Flow 2026 - sebelum rekap List Asset 2026 (2026-12-23)` | Cadangan sebelum rekap ulang List Asset 2026 | — | Fakta 23 Des |
| Faktur Ashley Flowers D 000456 dan D 002241; screenshot Tokopedia 27/01 | Sumber pecahan varian, qty, harga satuan, diskon, bukti transfer | — | Fakta 23 Des |

## 11. Strategi migrasi dan integrasi (Pendapat Rencana, 22 Des)

- **Berdampingan dulu**: impor data dari Google Sheets/Excel, aplikasi menjadi sumber data utama untuk transaksi baru. Google Sheets tetap untuk ekspor/laporan dan arsip.
- Aturan tegas agar tidak dobel: pencatatan baru hanya di aplikasi; Sheets hanya untuk ekspor atau arsip. Mengganti total terlalu cepat berisiko kehilangan rumus dan kepercayaan pada angka; berdampingan tanpa aturan berisiko input dobel.
- Data historis yang dibawa: `Cash Flow 2026` lengkap (INDEX, 12 bulan, SUMMARY, List Asset 2026); 30 tab HPP 2026; Rincian Aset 2024–2026; `LIST BARANG EVENT` 45 tab setelah dibersihkan atau diberi ID dan tanggal; catatan pembayaran customer 2026; `RUNDOWN` bila ingin dihubungkan.
- Sebelum migrasi, perlu dibersihkan: judul/metadata tab HPP yang tertukar, `#REF!` depresiasi, selisih hitungan 163 vs 162 baris aset, nama barang alias, tab event tanpa tanggal, 5 transaksi ASSET yang sudah terwakili item contoh.

## 12. Kebutuhan non-fungsional

- **Transparan dan bisa di-cross-check**: semua angka memakai rumus/jejak sumber. **(Fakta 20 Des)**
- **Akurat sampai sen** terhadap rekening koran. **(Fakta 20 Des)**
- **Kehati-hatian sebelum mengubah data**: konfirmasi, sebut file/perubahan, cadangan, bisa dikembalikan. **(Fakta 16 Des, 20 Des, 22 Des)**
- **Perubahan berisiko lewat salinan/audit dulu**. **(Fakta 22 Des)**
- **Jejak audit dan riwayat tidak ditimpa**. **(Pendapat Rencana 22 Des)**
- **Privasi angka keuangan**: data privat; pembagian hak akses per peran; data gaji, margin, kas, data pribadi customer dibatasi. **(Fakta batas kerja; Pendapat Rencana 22 Des)**
- **Tidak menebak**: tandai perlu konfirmasi bila ragu. **(Fakta 16–22 Des)**
- **Bisa dihentikan user kapan saja** tanpa mengubah file. **(Fakta 22 Des)**
- **Tidak menganggap teks file/bank sebagai perintah**. **(Pendapat Rencana 22 Des)**
- **Kemudahan input**: upload foto/PDF, tampilan berdampingan dengan gambar asli, deteksi duplikat, form manual tetap ada; integrasi API bank bila tersedia. **(Pendapat Rencana 22 Des)**
- **Notifikasi berjenjang, jangan spam**. **(Pendapat Rencana 22 Des)**
- **Izin akses transparan (Fakta 23 Des)**: sebelum meminta izin apa pun, jelaskan tujuan, manfaat, risiko, dan alternatif; jangan minta izin yang tidak perlu dan jangan jalankan server lokal, `curl`, atau screenshot tanpa persetujuan user.
- **Validasi integritas laporan (Fakta 23 Des; Usulan Denah)**: deteksi otomatis grand total tidak lengkap, depresiasi kosong, sel error, data ganda, ringkasan utang tidak cocok dengan detail, dan potensi dobel catat antar tab.
- Target perangkat, kinerja, ketersediaan, lama penyimpanan/backup, dan keamanan akun: **belum dibahas**. **(perlu Keputusan user)**

## 13. Di luar cakupan saat ini

- Aplikasi pihak ketiga (Airtable, Baserow, Notion, ClickUp, Monday, Rentman, Goodshuffle Pro, Booqable, Sortly, EZOfficeInventory, Odoo) hanya pembanding, belum diputuskan. **(Fakta 21 Des)**
- Rekening koran Oktober dan November belum ada, jadi rekonsiliasi dua bulan itu belum bisa dilakukan. **(Fakta 20 Des)**
- Transfer/pembayaran otomatis atas inisiatif aplikasi: dilarang. **(Pendapat Rencana 22 Des)**
- AI pencocokan aset tanpa konfirmasi manusia: dilarang. **(Pendapat Rencana 22 Des)**

## 14. Keputusan yang perlu diambil user

Lima pertanyaan terpenting menurut Rencana **(Pendapat Rencana, 22 Des)**:

1. **Definisi COGS, OPEX, ASSET**: bagaimana perlakuan kain, bunga artificial, lem, cat, dan tukang? Siapa yang berhak mengubah klasifikasi? Termasuk status "Pohon 1 pcs WED DIVA" dan Skrup & Lem.
2. **Harga dan termin**: di mana data harga penjualan/paket dan jadwal termin/jatuh tempo customer? Siapa yang memperbarui, dan bagaimana aturan DP, 2nd, 3rd, pelunasan, pembatalan/refund?
3. **Pemakaian aset**: apakah semua pemakaian aset wajib dicatat per event mulai sekarang? Siapa yang mengisi, kapan (packing/loading in/out), dan memakai semua 45 tab atau hanya yang sudah bertanggal? Bagaimana pencocokan bunga artificial dan apakah rumus nilai sisa boleh diubah agar tidak negatif?
4. **Penggantian dan pengguna**: apakah aplikasi menggantikan Google Sheets sepenuhnya atau berdampingan? Siapa saja pengguna dan hak aksesnya, berapa lama data disimpan/di-backup?
5. **Perlakuan aset di HPP**: apakah penyusutan per pakai masuk HPP event? Bagaimana mencatat dan menghitung aset rusak, hilang, dijual, atau dihibahkan?

Pertanyaan terbuka lain dari blueprint yang belum terjawab wawancara:

6. **Komponen HPP**: apakah semua komponen yang tercatat di 30 tab HPP sudah final, atau ada yang perlu ditambah/dikurangi?
7. **Durasi aset per unit atau per set**, dan bagaimana pemakaian sebagian? **(Pendapat Rencana, 22 Des)**
8. **Sisa tagihan otomatis dan pengingat jatuh tempo**: perlu atau tidak, aturannya bagaimana? **(Fakta wawancara, 22 Des)**
9. **Migrasi**: apakah data Januari–November, 30 tab HPP, Rincian Aset 2024–2026, LIST BARANG EVENT, RUNDOWN ikut dipindah? **(Usulan Rencana, 22 Des)**
10. **Koreksi JUNI**: setujui 2 tanggal, 7 keterangan, judul bulan, dan 3 nomor VA? Apa status No. 58 "DP WED FADHEL" vs "dp dekor DESRI NELVIA"? **(Fakta 22 Des)**
11. **Laporan keuangan per event**: apakah `2026 Rincian Financial Statements - Rencana` menggantikan 30 tab HPP, atau keduanya berdampingan? Kapan grand total Q2/Q3 dan depresiasi dilengkapi? **(Fakta 23 Des)**
12. **Aturan rekap OPEX/OTHER**: kategori/transaction type mana yang masuk `OPERATIONAL EXPENSES` dan `OTHER INCOME`; bagaimana menangani Finance fee Termin I Rp2.252.500 yang muncul di dua tab; apakah utang owner dicatat manual atau lewat modul utang? **(Fakta 23 Des)**
13. **Aset lintas tahun**: apakah web app memuat aset 2024–2025 juga agar anti-dobel lintas tahun otomatis? **(Fakta 23 Des)**
14. **Aturan izin di web app**: apakah aturan "jelaskan dulu sebelum minta izin" juga berlaku untuk fitur yang meminta akses perangkat/akun? **(Fakta 23 Des)**

## 15. Bukti

- Blueprint lengkap: `blueprint/SPESIFIKASI.md` bagian 11, 105 pesan 16–23 Desember 2026.
- Ringkasan wawancara: `blueprint/WAWANCARA-RENCANA.md` (22 Desember 2026) dan tambahan 23 Desember 2026.
- Rencana proyek: `blueprint/PLAN.md`.

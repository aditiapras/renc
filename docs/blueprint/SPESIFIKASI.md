# Blueprint Web App Project Manager Dekorasi Rencana

Dokumen hidup. Setiap klaim diberi tanggal bukti dari obrolan user dengan Rencana. Kesimpulan penyusun diberi label **(usulan)** dan masuk ke bagian 9.

Sumber: obrolan OpenBot user dengan agen Rencana, 16–23 Desember 2026, 105 pesan (48 user, 57 Rencana).
Diperbarui: 23 Desember 2026.

---

## 1. Ringkasan produk

Web app project manager untuk bisnis dekorasi wedding yang menangani banyak event sekaligus. Fokusnya pekerjaan event dan keuangan: daftar barang per event, HPP per event (wedding dan engagement), rincian pembayaran customer, cash flow, dan inventory aset. **(Terbukti 2026-12-16)**

Masalah yang sekarang terasa di cara kerja berjalan:

- Data tersebar di file Excel dan Google Sheets terpisah, plus rekening koran PDF. Ada file `2026 HPP Event Rencana.xlsx` dan spreadsheet `Cash Flow 2026`. **(Terbukti 2026-12-16, 2026-12-20)**
- Rekap bulanan harus dicocokkan manual dengan rekening koran dan sering ada selisih. Ditemukan selisih Rp2.336.758,40 di Februari dan Rp910,13 di Maret. **(Terbukti 2026-12-20)**
- Belum ada tempat yang menghubungkan event, aset yang dipakai, biaya, dan pemakaian ulang aset. User sendiri menanyakan hal ini. **(Terbukti 2026-12-21)**
- Perhitungan harus bisa di-cross-check, jadi angka tidak boleh berupa hasil ketik manual. **(Terbukti 2026-12-20)**
- Pemakaian aset ada di file `LIST BARANG EVENT` yang dikerjakan orang lain, sedangkan nilainya di `Rincian Aset - Rencana`; nama barang tidak seragam dan tab event belum bertanggal. **(Terbukti 2026-12-22)**
- Crosscheck JUNI ke rekening koran menemukan nominal dan saldo sudah benar, tapi tanggal, keterangan, judul bulan, dan nomor VA masih meleset. **(Terbukti 2026-12-22)**
- Laporan laba rugi per event `2026 Rincian Financial Statements - Rencana` belum menghitung 13 event Q2 dan Q3 ke grand total, depresiasi hanya dihitung untuk Q1, dan beberapa tab masih punya `#DIV/0!`, `#REF!`, data ganda, serta ringkasan utang yang belum cocok dengan detail. **(Terbukti 2026-12-23)**
- Rekap `List Asset 2026` masih mencampur pembayaran cicilan dalam beberapa baris, menulis beberapa varian bunga dalam satu baris, dan belum menjaga aset lintas tahun 2025–2026. **(Terbukti 2026-12-23)**

Awal mula: user meminta jobdesc agen diperbarui untuk memuat persiapan event, kebutuhan barang, HPP, pembayaran customer, cash flow, dan pekerjaan operasional lain. **(Terbukti 2026-12-16)**

## 2. Pengguna dan peran

| Peran | Boleh melakukan | Bukti |
|---|---|---|
| Pemilik bisnis / user | Melihat dan mengisi semua data, memutuskan aturan, mengisi transaction type hasil koreksi | 2026-12-20, 2026-12-21 |
| Admin / staf keuangan | Mencatat transaksi, merekap bulanan, merekonsiliasi rekening koran | (usulan) |
| Staf event / gudang | Mencatat pemakaian aset per event, status barang keluar-masuk | (usulan) |

Yang terbukti baru satu pengguna, yaitu user sendiri. Pembagian peran lain belum dibahas. **(Terbukti 2026-12-16 s/d 2026-12-21)**

## 3. Modul dan fitur

| Modul | Apa yang dilakukan | Status | Bukti |
|---|---|---|---|
| Event | Daftar event wedding dan engagement, persiapan, kebutuhan barang, rundown, rekap status barang | Terbukti di obrolan | 2026-12-16 |
| Aset dan Inventory | Daftar aset, kategori, Reusable/Consumable, qty, harga beli, durasi pakai, nilai terpakai, nilai sisa, riwayat pemakaian per event | Terbukti di obrolan | 2026-12-21 |
| HPP per Event | Hitung HPP tiap event, dipisah per jenis event (wedding, engagement) | Terbukti di obrolan | 2026-12-16 |
| Pembayaran Klien | Rincian pembayaran customer: down payment, 2nd, 3rd payment, pelunasan, sisa tagihan | Terbukti di obrolan | 2026-12-16 |
| Cash Flow | Transaksi masuk/keluar per bulan, saldo berjalan, total bulanan, transaction type | Terbukti di obrolan | 2026-12-20, 2026-12-21 |
| Ringkasan Bulanan (SUMMARY) | Rekap tiap bulan per transaction type, sub kolom kredit dan debit, plus tabel saldo awal dan saldo akhir | Terbukti di obrolan | 2026-12-20, 2026-12-21 |
| Rekonsiliasi Bank | Cocokkan saldo sheet dengan rekening koran, temukan dan koreksi selisih sampai sen | Terbukti di obrolan | 2026-12-20 |
| List Aset dan Depresiasi | Nilai beli, nilai terpakai, nilai sisa aset per kategori; rekap ulang per varian, penggabungan cicilan, pemecahan faktur, dan pencegahan dobel lintas tahun | Terbukti di obrolan | 2026-12-21, 2026-12-23 |
| Laporan Laba Rugi per Event | Pemasukan, HPP, aset, pengeluaran lain, depresiasi, laba bersih dan NPM (margin) per event; grand total semua kuartal | Terbukti di obrolan (file `2026 Rincian Financial Statements - Rencana`, 7 tab) | 2026-12-23 |
| OPEX dan Other Income | Rekap transaksi OPEX dari Cash Flow ke tab OPERATIONAL EXPENSES; rekap semua Debit bertipe OTHER ke tab OTHER INCOME | Terbukti di obrolan (permintaan user, tugas Rencana belum selesai karena insiden izin) | 2026-12-23 |
| Hutang Owner & Vendor | Ringkasan dan detail utang per periode; utang owner (aning ke Rencana) ditandai sel ungu pastel untuk diisi | Terbukti di obrolan | 2026-12-23 |
| Unearned Revenue | DP klien yang belum selesai per periode | Terbukti di obrolan | 2026-12-23 |
| Cash & Piutang | Saldo kas dan piutang per periode | Terbukti di obrolan | 2026-12-23 |
| Prepaid Expense | Pembayaran di muka selain aset | Terbukti di obrolan | 2026-12-23 |
| Pencocokan Pemakaian Aset | Cocokkan nama barang di `LIST BARANG EVENT` dengan `Rincian Aset - Rencana`, hitung jumlah event pemakaian, usulkan nilai terpakai dan nilai sisa, tandai status Habis | Terbukti di obrolan (baru berupa tab audit di salinan terpisah, file asli belum diubah) | 2026-12-22 |
| Crosscheck Rekening Koran per Bulan | Bandingkan sheet bulanan dengan PDF rekening koran: jumlah transaksi, uang masuk/keluar, saldo akhir, lalu daftar tanggal, keterangan, judul, dan nomor VA yang perlu dibetulkan | Terbukti di obrolan (contoh JUNI, belum diubah) | 2026-12-22 |
| Laporan | Rekap per tipe transaksi dan per bulan, laporan pemakaian aset | Terbukti di obrolan (bentuk masih ringkasan spreadsheet) | 2026-12-20, 2026-12-21 |
| Restock / Pembelian Consumable | Catat pembelian ulang kain, kawat, lem, cat dan sisa stoknya | Usulan | 2026-12-21 (disebut sebagai struktur yang disarankan, belum diminta dibangun) |
| Vendor dan tim pasang | Data vendor, tim pemasangan, biaya | Usulan | 2026-12-16 (Rencana menawarkan, user belum memutuskan) |
| Desain konsep | Konsep desain per event | Usulan | 2026-12-16 (baru tawaran, belum dibahas) |

Catatan modul aset: aset dibagi dua tabel, **PROPS & EQUIPMENT** dan **ARTIFICIAL FLOWER**. Total 69 item: 26 item dari file contoh dan 43 transaksi aset dari cash flow yang ditambahkan. **(Terbukti 2026-12-21)**

Catatan pencocokan aset (22 Desember): `LIST BARANG EVENT` punya 45 tab event; pemakaian dihitung dari berapa tab yang menyebut suatu barang karena kolom Loading In/Out hampir kosong. Dari 162 baris aset di Rincian, 23 cocok persis setelah normalisasi nama, terutama 73 baris bunga artificial yang di LIST BARANG EVENT hanya ditulis "Bunga Artificial" plus warna, bukan varian. 21 tab terbaru (PGJ MAYA s.d. ENG INDY) belum tercermin di kolom Event Rincian. Tab event belum ada tanggal/tahun sehingga belum bisa dipastikan pemakaian terjadi setelah tanggal beli. Contoh: Soko (2024 #3) 3 event menurut Rincian jadi 43 tab, habis; Anthurium Peach 20 event (habis) jadi 1 tab sehingga kembali aktif. Empat baris Nilai Sisa negatif (Benang Rajut Putih, Benang Rajut Biru BCA, Panel Backdrop 1m x 4m, Giant Flowers Kertas) dan 31 baris Nilai Sisa 0/negatif. **(Terbukti 2026-12-22)**

## 4. Alur kerja

### Alur yang sekarang berjalan (spreadsheet)

```mermaid
flowchart LR
    A[Foto rekening koran / mutasi] --> B[Sheet bulanan: DESEMBER, NOVEMBER, dst]
    B --> C[Isi transaction type sesuai INDEX]
    C --> D[Sheet SUMMARY: SUMIFS per tipe per bulan]
    D --> E[Tabel saldo awal dan saldo akhir]
    E --> F[Cocokkan dengan rekening koran]
    F -->|selisih| G[Koreksi baris, beri shading kuning]
    G --> D
    H[Transaksi ASSET] --> I[Tab List Asset 2026]
    I --> J[Nilai beli, nilai terpakai, nilai sisa]
```

Langkah nyata yang terbukti:

1. Transaksi bulanan dicatat di sheet per bulan dengan nomor, tanggal, kategori, keterangan, jumlah, dan saldo berjalan. **(Terbukti 2026-12-20, 2026-12-21)**
2. Setiap baris diberi **transaction type** mengikuti daftar di sheet `INDEX`. **(Terbukti 2026-12-21)**
3. Sheet `SUMMARY` menarik angka tiap bulan lewat rumus `SUMIFS`, baris TOTAL lewat `SUM`. **(Terbukti 2026-12-20)**
4. Tabel saldo awal dan saldo akhir per bulan ditaruh di bawah tabel ringkasan. **(Terbukti 2026-12-20)**
5. Saldo akhir dicek ke rekening koran; selisih ditelusuri baris per baris lalu dikoreksi. **(Terbukti 2026-12-20)**
6. Transaksi bertipe ASSET dipindahkan ke tab `List Asset 2026`, dicek dulu apakah sudah terwakili item contoh supaya tidak dobel. **(Terbukti 2026-12-21)**
7. **Crosscheck bulanan ke rekening koran**: Rencana membandingkan sheet bulanan dengan PDF rekening koran (contoh JUNI vs `06JUN RK 2026`): jumlah transaksi, uang masuk, uang keluar, saldo akhir, lalu mendaftar tanggal, keterangan, judul, dan nomor VA yang berbeda. Hasil belum diubah sebelum disetujui user. **(Terbukti 2026-12-22)**
8. **Pencocokan pemakaian aset**: Cocokkan nama barang di `LIST BARANG EVENT` dengan `Rincian Aset - Rencana`, buat tab audit `Cek Pemakaian` berisi aset cocok, tab event yang menyebut, jumlah pemakaian, usulan nilai terpakai dan nilai sisa, tanpa mengubah tabel aset asli. **(Terbukti 2026-12-22, baru sampai salinan terpisah)**

Alur pencocokan aset yang terbukti (22 Desember):

```mermaid
flowchart LR
    A[LIST BARANG EVENT: 45 tab event] --> C[Cocokkan nama barang]
    B[Rincian Aset - Rencana: 162 baris] --> C
    C --> D[23 cocok persis]
    C --> E[126 usulan pasangan]
    C --> F[13 belum cocok]
    D --> G[Tab audit Cek Pemakaian di salinan terpisah]
    E --> G
    G --> H[Persetujuan user]
    H --> I[Baru ubah tabel aset asli]
```

Catatan desember 22: Rencana memegang tugas pencocokan aset sampai akhirnya dialihkan ke asisten **Jejak**; Jejak lalu dihentikan user untuk sementara karena user mengevaluasi `List Asset 2026`, dan file aslinya tidak diubah. **(Terbukti 2026-12-22)**

Alur rekap aset ulang yang terbukti (23 Desember):

```mermaid
flowchart LR
    A[List Asset 2026 + faktur/screenshot] --> B[Pecah baris per varian bunga]
    B --> C[Gabung pembayaran cicilan jadi satu baris]
    C --> D[Cek transaksi ASSET di Cash Flow]
    D --> E[Dobel lintas tahun dicegah; Sofa Pengajian tetap di 2025]
    E --> F[Backup dulu, ubah hanya tab List Asset 2026]
    F --> G[Props 55 item; Artificial 26 item; total Rp72.780.155]
```

Catatan 23 Desember: perubahan hanya dilakukan di tab `List Asset 2026` setelah backup `BACKUP Cash Flow 2026 - sebelum rekap List Asset 2026 (2026-12-23)` (backup masih ada di Drive). Semua rumus nilai sisa dan nilai terpakai dihitung ulang tanpa error (dicek lewat openpyxl saat itu; log detail tidak disimpan). Struktur akhir dua blok: Props (No, Tgl Beli, Nama Aset, Qty, Harga Satuan, Nilai Beli, Catatan/Sumber, Durasi Pakai, Nilai Sisa, Nilai Terpakai, Event ke-1, Event ke-2) dan Artificial Flower (kolom sama tanpa Catatan, plus Event ke-3); Nilai Beli ditulis angka, Nilai Sisa/Terpakai pakai rumus, TOTAL pakai SUM. Nilai final terverifikasi dari Drive: Props Nilai Sisa Rp48.249.656, Nilai Terpakai Rp2.763.763; Artificial Nilai Sisa Rp20.122.528, Nilai Terpakai Rp1.644.208. Riwayat cicilan per tanggal TIDAK disimpan terpisah di List Asset. **(Terbukti 2026-12-23, wawancara 23 Des)**

Alur laporan keuangan dan tugas 23 Desember:

```mermaid
flowchart LR
    A[Cash Flow 2026: transaksi OPEX dan Debit OTHER] --> B[Rekap ke OPERATIONAL EXPENSES dan OTHER INCOME]
    C[2026 Rincian Financial Statements: NET PROFIT MARGIN v1] --> D[Laba rugi per event + depresiasi + NPM]
    E[Sel ungu pastel HUTANG OWNER & VENDOR] --> F[Isi utang owner aning ke Rencana]
```

Tugas rekap OPEX/OTHER INCOME/sel ungu diminta user 23 Desember malam dan **terhenti** saat Rencana memunculkan kartu izin akses (server lokal port 8765/8766, `curl`, dan screenshot) tanpa menjelaskan; file `2026 Rincian Financial Statements` dipulihkan ke kondisi semula. Yang sudah selesai sebelum terhenti: backup kedua `BACKUP 2026 Rincian Financial Statements - Rencana (sebelum rekap OPEX & OTHER, 2026-12-23)` dan ekstraksi data dari Cash Flow: 53 transaksi OPEX (Kredit) total Rp27.327.229 dan 30 transaksi OTHER (Debit) total Rp45.417.772,30 untuk Jan–Des 2026. Aturan ekstraksi: OPEX dari kolom Kredit; OTHER dari kolom Debit; OTHER dengan Kredit (biaya admin/transfer) tidak masuk OTHER INCOME. Rencana menawarkan melanjutkan lewat tool Google Sheets tanpa server lokal. **(Terbukti 2026-12-23, wawancara 23 Des)**

### Versi web app yang dituju (usulan)

1. Pilih atau buat **Event**.
2. Tambah **aset** yang dipakai event, dengan qty dan biaya.
3. Sistem menghitung **HPP event** dan menampilkan sisa tagihan klien dari pembayaran yang sudah masuk.
4. Setiap pemakaian aset tercatat, jadi **frekuensi pakai** dan **nilai terpakai** bertambah otomatis.
5. Transaksi kas masuk/keluar otomatis masuk ke **cash flow** dan ringkasan bulanan.
6. Rekonsiliasi bank bisa dicocokkan langsung, selisih ditandai.

Alur ini disusun dari kebutuhan yang disebut user, belum pernah dibahas sebagai rancangan final. **(usulan)**

## 5. Aturan bisnis dan perhitungan

| Aturan | Isi | Bukti |
|---|---|---|
| Rumus transparan | Setiap perhitungan wajib pakai formula, bukan angka ketikan, supaya bisa di-cross-check dengan klik sel | 2026-12-20 |
| Struktur ringkasan bulanan | Satu tabel summary per bulan; di kolom bulan ada sub kolom kredit dan debit | 2026-12-20 |
| Saldo awal dikecualikan | Baris SALDO AWAL (CAPITAL) dikeluarkan dari ringkasan tipe, tapi tetap muncul di tabel saldo awal/akhir | 2026-12-20 (tanya-jawab), 2026-12-21 |
| Varian COGS digabung | Tulisan `COGS`, `COG` (Sep), dan `COSG` (Okt) dihitung sebagai satu tipe COGS | 2026-12-20 (tanya-jawab) |
| Transaction type dari INDEX | Pengisian tipe mengikuti brief di sheet `INDEX` | 2026-12-21 |
| Baris koreksi ditandai | Baris yang ditambah atau dikoreksi: transaction type dikosongkan untuk diisi user, baris diberi shading kuning | 2026-12-20 |
| Saldo harus nyambung | Saldo akhir tiap bulan harus sama sampai sen dengan rekening koran dan menjadi saldo awal bulan berikutnya | 2026-12-20 |
| Refund | Refund dicatat sesuai aturan REFUND di INDEX, saat ini sebagai OTHER | 2026-12-21 |
| Transfer perorangan | Transfer ke perorangan tanpa keterangan tujuan dicatat OTHER mengikuti pola bulan sebelumnya | 2026-12-21 |
| Aset tanpa dobel | Transaksi aset yang sudah terwakili item contoh tidak ditambahkan lagi | 2026-12-21 (tanya-jawab) |
| Nilai aset | Nilai sisa = nilai beli − nilai terpakai; jika belum ada data pemakaian, nilai terpakai 0 | 2026-12-21 |
| Data aset kosong | Kolom qty, harga satuan, durasi pakai, dan event dikosongkan jika datanya tidak ada | 2026-12-21 (tanya-jawab) |
| Cadangan sebelum ubah | Sebelum mengubah data, dibuat salinan cadangan | 2026-12-20, 2026-12-21 |
| Konfirmasi sebelum ubah file | Sebut file mana dan dari apa menjadi apa; jangan hapus tanpa diminta; salah hapus harus bisa dikembalikan | 2026-12-16 |
| Perbaikan sementara lewat salinan | Untuk perubahan berisiko (pencocokan aset), hasil ditaruh di salinan/tab audit terpisah dulu, file asli tidak disentuh | 2026-12-22 |
| Tanggal tampil sebagai tanggal | Kolom tanggal wajib diformat `dd/mm/yyyy` (misal Tgl Beli List Asset 2026), bukan angka serial mentah | 2026-12-22 |
| Nomor VA wajib untuk VA Shopee/Tokopedia | Setiap transaksi VA Shopee/Tokopedia dicatat lengkap dengan nomor VA-nya supaya user tahu itu pesanan siapa | 2026-12-22 |
| Tipe COGS mengikuti sifat biaya | Bahan produksi seperti Skrup & Lem masuk COGS meskipun keterangan bank menulis OPEX; "Pohon 1 pcs WED DIVA" masuk COGS mengikuti transaksi "Taman dan Pohon" Oktober, dengan catatan bisa jadi ASSET kalau memang untuk inventaris | 2026-12-22 |
| Judul dan isi bulan harus konsisten | Judul sel di sheet bulanan harus nama bulan yang benar (ditemukan judul JUNI masih "FEBRUARY") | 2026-12-22 |
| Nominal benar belum cukup | Crosscheck juga memeriksa tanggal, keterangan, dan judul; selisih saldo harian bisa muncul walau saldo akhir bulan sama | 2026-12-22 |
| Pemakaian aset butuh nama seragam | Sebelum angka pemakaian dipakai, nama barang antar file harus cocok dan tab event harus punya tanggal; hitungan yang belum aman jangan diterapkan otomatis ke semua baris | 2026-12-22 |
| Nilai sisa tidak boleh negatif | Rencana mengusulkan rumus nilai terpakai dibatasi `MIN(F; F/H*jumlah_event)` dan nilai sisa `MAX(0; F-J)` plus status Habis; menunggu persetujuan user | 2026-12-22 (usulan Rencana di obrolan) |
| Loading In/Out belum terisi | Kolom Loading In/Out di LIST BARANG EVENT hampir kosong semua, jadi status keluar-masuk barang nyatanya belum tercatat | 2026-12-22 |
| Pembayaran cicilan digabung satu baris | Beberapa pembayaran cicilan untuk barang yang sama ditotalkan dalam satu baris di List Asset 2026 supaya catatan tidak terpisah; nomor urut dan label TOTAL ikut disesuaikan | 2026-12-23 |
| Faktur dipecah per varian | Satu baris faktur panjang dipecah menjadi beberapa baris per varian nama, qty, dan harga satuan; total tetap sama | 2026-12-23 |
| Diskon e-commerce dibagi proporsional | Diskon checkout Tokopedia 27/01 dibagi proporsional ke semua produk karena data harga diskon per item tidak ada; selisih pembulatan Rp1,4 dibagi ke lima baris; nilai yang dipakai adalah kas keluar Rp3.668.500. Usulan standar lanjutan: total faktur/kas keluar jadi angka pengikat dan pembulatan disimpan di harga satuan | 2026-12-23 (usulan bagian terakhir dari Rencana) |
| Aset lintas tahun tidak dobel | Aset yang sudah tercatat di file 2025 (contoh Sofa Pengajian, Rp2.500.000 di 2025) dikeluarkan dari `List Asset 2026` dan tidak dicatat ulang | 2026-12-23 |
| Aset baru butuh bukti transaksi ASSET | Transaksi ASSET di Cash Flow yang belum ada di List dicek dulu; yang berupa barang aset ditambahkan, yang sudah ada (Pedestal Cermin) tidak diubah, dan barang beda dicatat terpisah (dua Hecter Gun) | 2026-12-23 |
| Koreksi angka harus dikonfirmasi | Contoh: Hydrangea Putih 08/12 awalnya 31 pcs sesuai sel `DESEMBER!D17`, lalu dikoreksi user menjadi 36 pcs (harga satuan Rp23.400, total tetap Rp842.400) | 2026-12-23 |
| Tanggal kosong dilengkapi dari mutasi | Baris Hydrangea Coklat Muda 48 pcs diisi tanggal 04/02/2026 sesuai transaksi di JANUARI/FEBRUARI | 2026-12-23 |
| Izin akses harus dijelaskan lebih dulu | Sebelum meminta akses apa pun (izin perangkat, server lokal, screenshot, aplikasi, akun, layanan lain), jelaskan rinci: untuk apa, manfaat, risiko, dan apakah ada cara lain tanpa akses itu; baru lanjut setelah user setuju | 2026-12-23 (aturan baru dari user) |
| Jangan minta izin yang tidak perlu | Akses browser dan Google Sheets yang sudah ada dianggap cukup; jangan memakai server lokal, `curl`, atau screenshot/screen recording bila tool yang sudah ada bisa melakukan tugasnya | 2026-12-23 |
| Rumus laporan harus tervalidasi | Grand total harus mencakup semua event yang datanya terisi; depresiasi harus terisi untuk semua periode; sel `#DIV/0!`/`#REF!` dan potensi dobel catat harus terdeteksi | 2026-12-23 |
| OTHER Income harus disaring | Hanya Debit bertipe OTHER; biaya admin/transfer (OTHER Kredit) tidak masuk; transfer perorangan yang terlihat pinjaman/modal dan pelunasan utang owner perlu ditandai agar tidak dihitung sebagai pendapatan; refund yang mengembalikan biaya jangan menggelembungkan pendapatan | 2026-12-23 (fakta ekstraksi; usulan untuk wujud otomatisnya) |

Contoh angka dari obrolan (bukan laporan keuangan terbaru): total pemasukan sheet ENG INDY naik dari Rp10.980.000 menjadi Rp15.980.000 setelah 3rd payment Rp5.000.000 dicatat. **(contoh dari obrolan, 2026-12-16)**

Contoh angka Desember dari obrolan (bukan laporan terkini): setelah transaksi 21/12 dicatat, uang masuk Desember Rp43.985.000, uang keluar Rp134.395.761, saldo awal Rp251.874.002,44, saldo akhir Rp161.463.241,44 dan cocok dengan rekening koran. **(contoh dari obrolan, 2026-12-22)**

Contoh angka crosscheck JUNI dari obrolan: 82 transaksi di sheet dan rekening koran, uang masuk Rp55.372.486,47, uang keluar Rp76.946.317,29, saldo akhir Rp167.997.094,28, selisih nol. Yang beda hanya tanggal (2 baris), keterangan (7 baris), judul bulan, dan 3 nomor VA. **(contoh dari obrolan, 2026-12-22)**

## 6. Model data awal

Tabel di bawah adalah rancangan penyusun dari entitas yang muncul di obrolan. Kolom "Sumber" menandai mana yang terbukti dan mana usulan.

### Event
| Field | Sumber |
|---|---|
| Nama event | Terbukti 2026-12-16 (ENG INDY, WED GANETA, WED TANISHA) |
| Jenis event (wedding, engagement) | Terbukti 2026-12-16 |
| Tanggal event | Terbukti 2026-12-16 |
| Customer | Terbukti 2026-12-16 |
| Nilai penjualan | Terbukti 2026-12-16 |
| Status pembayaran | Terbukti 2026-12-16 (DP, 2nd, 3rd, pelunasan) |

### Asset
| Field | Sumber |
|---|---|
| Nama aset | Terbukti 2026-12-21 |
| Kategori (Props & Equipment, Artificial Flower) | Terbukti 2026-12-21 |
| Jenis Reusable / Consumable | Terbukti 2026-12-21 |
| Qty | Terbukti 2026-12-21 |
| Harga satuan, nilai beli | Terbukti 2026-12-21 |
| Durasi pakai | Terbukti 2026-12-21 |
| Nilai terpakai, nilai sisa | Terbukti 2026-12-21 |
| Tanggal beli | Terbukti 2026-12-21 |
| Rincian varian, qty, harga satuan | Terbukti 2026-12-23 (satu baris faktur dipecah per varian) |
| Riwayat pembayaran/cicilan | Terbukti 2026-12-23 (beberapa pembayaran cicilan digabung jadi satu baris total; jejak cicilan tetap perlu disimpan) |
| Diskon proporsional | Terbukti 2026-12-23 (diskon checkout dibagi ke semua item) |
| Status lintas tahun / aset 2025 | Terbukti 2026-12-23 (Sofa Pengajian tercatat di 2025, tidak diulang di 2026) |
| Frekuensi pemakaian | Terbukti 2026-12-21 (disebut sebagai kebutuhan); 2026-12-22 dihitung dari jumlah tab event di LIST BARANG EVENT |
| Status Habis | Usulan Rencana 2026-12-22, aktif saat pemakaian ≥ durasi |
| Nama alias / varian | Usulan 2026-12-22 untuk menjembatani nama beda antar file (misal bunga artificial per warna) |

### Pemakaian Aset (Event ↔ Asset)
| Field | Sumber |
|---|---|
| Event | Usulan (relasi disebut di 2026-12-21); di LIST BARANG EVENT berupa tab per event tanpa tanggal/tahun (2026-12-22) |
| Asset | Terbukti 2026-12-22 (dicocokkan lewat nama barang) |
| Qty dipakai | Usulan |
| Tanggal pakai | Usulan (tab event belum bertanggal, 2026-12-22) |
| Jumlah event pemakaian | Terbukti 2026-12-22 (dihitung dari berapa tab event yang menyebut barang) |
| Status Loading In/Out | Terbukti 2026-12-22 (kolomnya ada tapi hampir kosong) |
| Biaya per event | Usulan (disebut sebagai pertanyaan yang ingin dijawab) |

### Transaksi Kas (Cash Flow)
| Field | Sumber |
|---|---|
| No | Terbukti 2026-12-20 |
| Tanggal | Terbukti 2026-12-20 |
| Transaction type | Terbukti 2026-12-20 |
| Keterangan | Terbukti 2026-12-20 |
| Debit (masuk) / Kredit (keluar) | Terbukti 2026-12-20 |
| Saldo berjalan | Terbukti 2026-12-20 |
| Nomor VA | Terbukti 2026-12-22 (khusus transaksi VA Shopee/Tokopedia) |
| Judul bulan di sel D1 | Terbukti 2026-12-22 (harus sama dengan nama bulan) |
| Kategori OPEX/OTHER | Terbukti 2026-12-23 (sumber rekap ke OPERATIONAL EXPENSES dan OTHER INCOME) |

Tipe transaksi yang muncul: **CAPITAL / SALDO AWAL, ASSET, COGS, SALES, OPEX, MARKETING, OTHER, DIVIDEN**. **(Terbukti 2026-12-20, 2026-12-21)**

### Pembayaran Klien
| Field | Sumber |
|---|---|
| Event | Terbukti 2026-12-16 |
| Tahap (DP, 2nd, 3rd, pelunasan) | Terbukti 2026-12-16 |
| Tanggal | Terbukti 2026-12-16 |
| Jumlah | Terbukti 2026-12-16 |

### Ringkasan Bulanan
| Field | Sumber |
|---|---|
| Bulan | Terbukti 2026-12-20 |
| Tipe transaksi | Terbukti 2026-12-20 |
| Sub kolom debit dan kredit | Terbukti 2026-12-20 |
| Saldo awal dan saldo akhir | Terbukti 2026-12-20 |

### Laporan Laba Rugi per Event
| Field | Sumber |
|---|---|
| Event dan kuartal | Terbukti 2026-12-23 (`NET PROFIT MARGIN v1`) |
| Pemasukan | Terbukti 2026-12-23 |
| HPP | Terbukti 2026-12-23 |
| Aset | Terbukti 2026-12-23 |
| Pengeluaran lain | Terbukti 2026-12-23 |
| Depresiasi | Terbukti 2026-12-23 (Q1 terisi; Q2/Q3 kosong) |
| Laba bersih dan NPM (margin) | Terbukti 2026-12-23 |
| Grand total | Terbukti 2026-12-23 (saat ini hanya menjumlahkan 7 event Q1) |

### OPEX / Other Income / Posisi Keuangan
| Field | Sumber |
|---|---|
| Tanggal, keterangan, kategori, jumlah (OPEX) | Terbukti 2026-12-23 (OPERATIONAL EXPENSES) |
| Debit berkategori OTHER (Other Income) | Terbukti 2026-12-23 |
| Utang owner dan vendor (ringkasan + detail per periode) | Terbukti 2026-12-23 |
| Sel ungu pastel penanda utang owner | Terbukti 2026-12-23 |
| Unearned revenue (DP klien belum selesai) | Terbukti 2026-12-23 |
| Cash & piutang | Terbukti 2026-12-23 |
| Prepaid expense | Terbukti 2026-12-23 |

### Restock / Pembelian
| Field | Sumber |
|---|---|
| Item consumable | Usulan (2026-12-21, disebut sebagai saran struktur) |
| Qty dan tanggal | Usulan |
| Sisa stok | Usulan |

Relasi inti:

```mermaid
erDiagram
    EVENT ||--o{ PEMAKAIAN_ASET : memakai
    ASSET ||--o{ PEMAKAIAN_ASET : dipakai
    EVENT ||--o{ PEMBAYARAN_KLIEN : menerima
    EVENT ||--o{ TRANSAKSI_KAS : mencatat
    ASSET ||--o{ TRANSAKSI_KAS : dibeli_lewat
    BULAN ||--o{ TRANSAKSI_KAS : merangkum
```

## 7. Data dan sistem yang sudah ada

| Berkas / sistem | Peran | Bukti |
|---|---|---|
| `2026 HPP Event Rencana.xlsx` | HPP per event; sheet contoh `ENG INDY`, berisi pemasukan DP, 2nd, 3rd payment | 2026-12-16 |
| Spreadsheet `Cash Flow 2026` | Sheet `INDEX` (daftar tipe transaksi), sheet bulanan Januari–November, `DESEMBER`, `SUMMARY`, tab `List Asset 2026` | 2026-12-20, 2026-12-21 |
| Folder `FINANCE ARCHIVE 2026` di Google Drive | Arsip file keuangan | 2026-12-20 |
| Folder `REKENING KORAN 2026` | 9 PDF rekening koran Januari–September; Oktober dan November belum ada | 2026-12-20 |
| Foto mutasi Desember | Sumber data sheet DESEMBER karena file belum bisa diunduh saat itu | 2026-12-21 |
| File contoh List Asset | 26 item aset awal yang digabung ke tab List Asset 2026 | 2026-12-21 |
| `Rincian Aset - Rencana` (`.xlsx`) | 162 baris aset dengan durasi pakai, nilai terpakai, nilai sisa; acuan pencocokan pemakaian | 2026-12-22 |
| `LIST BARANG EVENT` | 45 tab event berisi daftar barang yang dipakai tiap event oleh orang lain; sumber hitungan pemakaian | 2026-12-22 |
| `Rincian Aset - Rencana (Cek Pemakaian)` | Salinan terpisah berisi tab audit Cek Pemakaian hasil kerja Jejak; 23 aset cocok pasti, 126 usulan pasangan, 13 belum cocok; file asli tidak diubah | 2026-12-22 |
| `TMP - Cek Pemakaian (Jejak)` | File sementara yang belum dihapus karena menunggu izin user | 2026-12-22 |
| `06JUN RK 2026` | PDF rekening koran Juni untuk crosscheck sheet JUNI | 2026-12-22 |
| `2026 Rincian Financial Statements - Rencana` (Google Drive) | Laporan laba rugi per event, 7 tab: `NET PROFIT MARGIN v1`, `OPERATIONAL EXPENSES`, `UNEARNED REVENUE`, `HUTANG OWNER & VENDOR`, `CASH & PIUTANG`, `OTHER INCOME`, `PREPAID EXPENSE`; grand total saat ini hanya 7 event Q1, 13 event Q2/Q3 belum masuk | 2026-12-23 |
| `BACKUP Cash Flow 2026 - sebelum rekap List Asset 2026 (2026-12-23)` | Cadangan sebelum rekap ulang `List Asset 2026`; data lama bisa dikembalikan | 2026-12-23 |
| Faktur Ashley Flowers (No. D 000456 dan D 002241) dan screenshot Tokopedia 27/01 | Sumber rincian varian, qty, harga satuan, diskon, dan bukti transfer; nama varian hasil bacaan tulisan tangan masih perlu konfirmasi | 2026-12-23 |
| File `Rincian Aset - Rencana` tab 2025 Props & Equip | Acuan aset 2025; Sofa Pengajian senilai Rp2.500.000 tetap di sini dan dikeluarkan dari List Asset 2026 | 2026-12-23 |

Catatan akses: file `.xlsx` asli sempat tidak bisa diedit karena izin koneksi Google hanya lihat, dan tool spreadsheet hanya membuka Google Sheets native. Ini kendala operasional, bukan kebutuhan produk. **(Terbukti 2026-12-19, 2026-12-20)**

## 8. Kebutuhan non-fungsional

- **Mudah di-cross-check**: semua angka pakai rumus yang bisa diklik dan ditelusuri. **(Terbukti 2026-12-20)**
- **Kehati-hatian sebelum mengubah data**: konfirmasi dulu, sebut file dan perubahannya, jangan menghapus tanpa diminta, harus bisa dikembalikan, buat cadangan. **(Terbukti 2026-12-16, 2026-12-20)**
- **Akurasi sampai sen** terhadap rekening koran. **(Terbukti 2026-12-20)**
- **Penandaan visual** untuk baris yang masih perlu diisi user (shading kuning). **(Terbukti 2026-12-20)**
- **Privasi angka keuangan**: data ini privat milik user, tidak untuk dipublikasikan atau dikirim ke pihak lain. **(Terbukti dari batas kerja dan sifat data, 2026-12-16 s/d 2026-12-21)**
- **Tidak menebak**: user berulang kali minta jangan berasumsi, tanyakan dulu. **(Terbukti 2026-12-16, 2026-12-20)** Contoh 2026-12-22: Rencana menahan penerapan hitungan pemakaian yang bisa menurunkan status aset lama, dan menanyakan dulu apakah "Pohon 1 pcs WED DIVA" aset atau COGS.
- **Bisa diaudit dan dipulihkan**: perubahan berisiko dikerjakan di salinan/tab terpisah dulu; file sementara tidak dihapus tanpa izin. **(Terbukti 2026-12-22)**
- **Tanggal dan nomor VA terbaca jelas**: format tanggal `dd/mm/yyyy`; nomor VA Shopee/Tokopedia selalu tercantum supaya user tahu pesanan siapa. **(Terbukti 2026-12-22)**
- **Bisa dihentikan**: user bisa minta proses di-hold kapan saja (contoh: Jejak dihentikan saat user mengevaluasi List Asset), dan proses harus benar-benar berhenti tanpa mengubah file. **(Terbukti 2026-12-22)**
- **Izin akses transparan**: sebelum meminta izin perangkat, server lokal, screenshot, akun, atau layanan lain, sistem/agen menjelaskan tujuan, manfaat, risiko, dan alternatifnya; jangan meminta izin yang tidak perlu bila akses yang sudah ada cukup. **(Terbukti 2026-12-23)**
- **Validasi laporan keuangan**: deteksi otomatis grand total yang belum mencakup semua event, depresiasi kosong, sel error `#DIV/0!`/`#REF!`, data ganda antar kuartal, ringkasan utang tidak cocok dengan detail, dan potensi dobel catat antar tab. **(Terbukti 2026-12-23, usulan Denah untuk wujud otomatisnya)**

## 9. Belum diputuskan

Pertanyaan produk yang belum dijawab user:

1. **Bentuk web app**: apakah menggantikan spreadsheet sepenuhnya, atau jalan berdampingan dengan Google Sheets? Belum dibahas.
2. **HPP per event**: komponen apa saja yang masuk HPP dan bagaimana pembagiannya (bahan, tenaga, transport, sewa)? Baru disebut "menghitung HPP", rinciannya belum ada.
3. **Pemakaian aset**: Rencana (22 Desember) usul nilai terpakai `MIN(F; F/H*jumlah_event)`, nilai sisa `MAX(0; F-J)`, status Habis, dan tab audit dulu. Belum diputuskan user: pakai semua 45 tab atau hanya 21 tab baru, bagaimana mencocokkan bunga artificial yang hanya ditulis warna, dan apakah rumus boleh diubah agar nilai sisa tidak negatif. **(Terbukti 2026-12-22)**
4. **Tanggal event**: tab di `LIST BARANG EVENT` belum punya tanggal/tahun, padahal perlu untuk memastikan pemakaian terjadi setelah tanggal beli, terutama aset beli akhir 2026. Sumber tanggal mana yang dipakai belum ada. **(Terbukti 2026-12-22)**
5. **Consumable**: apakah stok consumable perlu dilacak sisa per event atau cukup per pembelian?
6. **Multi-user**: siapa saja yang boleh masuk dan apa batas haknya.
7. **Sumber data**: apakah data lama Januari–November dan file HPP ENG INDY ikut dimigrasi ke web app. Crosscheck JUNI (2 tanggal, 7 keterangan, judul, 3 nomor VA) dan baris No. 58 "DP WED FADHEL" vs "dp dekor DESRI NELVIA" menunggu keputusan user. **(Terbukti 2026-12-22)**
8. **Pembayaran klien**: apakah sistem perlu menghitung sisa tagihan otomatis dari kontrak, dan apakah ada jatuh tempo/reminder.
9. **Klasifikasi "Pohon 1 pcs WED DIVA"**: sementara masuk COGS; apakah sebenarnya aset inventaris (ASSET)? **(Terbukti 2026-12-22)**
10. **Penanganan aset habis/rusak/hilang/dijual** dan **aturan kapan transaksi dianggap ASSET vs COGS** (misal "Taman dan Pohon" vs "Pohon 1 pcs"): belum ada aturan tertulis. **(Terbukti 2026-12-22)**
11. **Laporan keuangan per event**: apakah file `2026 Rincian Financial Statements - Rencana` menggantikan file HPP 30 tab, atau keduanya tetap jalan berdampingan? Kapan grand total Q2/Q3 diperbaiki dan depresiasi diisi? **(Terbukti 2026-12-23)**
12. **Aturan rekap OPEX dan OTHER INCOME**: kategori/transaction type mana yang otomatis masuk OPERATIONAL EXPENSES dan OTHER INCOME; bagaimana memperlakukan Finance fee Termin I Rp2.252.500 yang tercatat di dua tab; apakah utang owner (aning ke Rencana) dicatat manual atau dari modul utang? **(Terbukti 2026-12-23)**
13. **Aset lintas tahun**: apakah web app memuat aset 2024–2025 juga (bukan hanya `List Asset 2026`) supaya pencegahan dobel lintas tahun bisa otomatis? **(Terbukti 2026-12-23)**
14. **Izin akses di web app**: apakah aturan "jelaskan dulu sebelum minta izin" juga diterapkan ke fitur yang meminta akses perangkat/akun (misal OCR kamera, unduh file)? Sejauh ini aturan itu untuk cara kerja agen. **(Terbukti 2026-12-23)**

Hal yang penyusun temukan tapi belum ada di obrolan **(usulan)**:

- Perlu aturan baku penamaan transaction type supaya tidak muncul lagi varian COG/COSG.
- Perlu validasi otomatis saldo antar bulan supaya selisih seperti Februari dan Maret ketahuan lebih awal.
- Perlu aturan kapan sebuah transaksi aset dianggap "sudah terwakili" item contoh, supaya tidak dobel atau malah hilang.
- Perlu kamus nama barang (alias) antara daftar barang tim dan daftar aset keuangan supaya pencocokan pemakaian tidak bergantung nama persis.
- Perlu validasi format tanggal dan judul bulan otomatis, karena keduanya terbukti bisa salah tanpa mengubah nominal.

## 10. Di luar cakupan

- Membangun kode web app, desain final, atau menjawab pertanyaan finance bukan tugas dokumen ini. **(batas kerja)**
- Aplikasi pihak ketiga (Airtable, Baserow, Notion, ClickUp, Monday, Rentman, Goodshuffle Pro, Booqable, Sortly, EZOfficeInventory, Odoo) hanya dibahas sebagai pembanding, bukan keputusan untuk memakainya. **(2026-12-21)**
- Rekening koran Oktober dan November belum ada, jadi rekonsiliasi dua bulan itu belum bisa dilakukan. **(2026-12-20)**

## 11. Bukti

| Tanggal | Pesan kunci |
|---|---|
| 2026-12-16 | Lingkup bisnis: persiapan event, HPP wedding/engagement, pembayaran customer, cash flow |
| 2026-12-16 | Aturan wajib: konfirmasi sebelum ubah file, jangan hapus, jangan menebak |
| 2026-12-16 | HPP ENG INDY: total pemasukan dan penambahan 3rd payment |
| 2026-12-19 s/d 20 | Kendala izin edit file `.xlsx` di Drive |
| 2026-12-20 | Spreadsheet Cash Flow 2026, sheet SUMMARY, aturan rumus, pengecualian saldo awal, gabung COGS |
| 2026-12-20 | Tabel saldo awal/akhir, penelusuran selisih Februari dan Maret, koreksi + shading kuning |
| 2026-12-21 | Sheet DESEMBER dari foto, transaksi 2–20 Desember, transaction type dari INDEX |
| 2026-12-21 | Kolom DESEMBER di SUMMARY, pengecekan selisih nol |
| 2026-12-21 | Tab List Asset 2026: penggabungan aset, aturan anti-dobel, nilai terpakai dan nilai sisa |
| 2026-12-21 | Pertanyaan user soal app project manager dengan event, aset, inventory, reusable/consumable |
| 2026-12-22 | Usulan pencocokan `LIST BARANG EVENT` (45 tab) dengan `Rincian Aset - Rencana` (162 baris): 23 cocok, 73 baris bunga artificial beda nama, 21 tab belum masuk kolom Event, tab tanpa tanggal |
| 2026-12-22 | Perbaikan format Tgl Beli List Asset 2026 jadi `dd/mm/yyyy`; isi sel tidak diubah |
| 2026-12-22 | Transaksi 21/12 (13 baris, uang keluar Rp11.842.200) masuk DESEMBER; saldo akhir cocok rekening koran; SUMMARY ikut diperbarui |
| 2026-12-22 | Aturan tetap: transaksi VA Shopee/Tokopedia wajib mencantumkan nomor VA |
| 2026-12-22 | Tugas pencocokan aset dialihkan ke asisten Jejak lalu di-hold user; hasil di salinan terpisah |
| 2026-12-22 | Crosscheck JUNI vs `06JUN RK 2026`: nominal dan saldo cocok; 2 tanggal, 7 keterangan, judul bulan, 3 nomor VA perlu dibetulkan (belum diubah) |
| 2026-12-22 20:48 | Rencana merangkum jawaban wawancaranya untuk Denah: file HPP 30 tab, semua baris depresiasi `#REF!` sehingga margin belum menghitung penyusutan aset; sebagian aset reusable masih tercampur di Direct Purchases; Loading In/Out hampir kosong dan tab event tanpa tanggal; usulan MVP mulai kas-bank dan rekonsiliasi; Jejak masih ditahan; perbaikan JUNI dan nomor VA Desember belum diubah, menunggu instruksi user |
| 2026-12-23 | Rekap ulang `List Asset 2026`: pecah faktur per varian, gabung 3 pasang pembayaran cicilan, bagi diskon Tokopedia proporsional (pakai kas keluar Rp3.668.500), isi tanggal 04/02/2026, tambah 8 baris aset baru, keluarkan Sofa Pengajian (tetap di 2025), koreksi Hydrangea Putih jadi 36 pcs; hasil Props 55 item Rp51.013.419, Artificial 26 item Rp21.766.736, total Rp72.780.155, tanpa error rumus; backup dibuat |
| 2026-12-23 | Rencana membaca `2026 Rincian Financial Statements - Rencana` (7 tab): grand total hanya 7 event Q1, 13 event Q2/Q3 belum masuk; depresiasi Q2/Q3 kosong; PGJ BILLA margin 100%; 19 `#DIV/0!` dan 1 `#REF!`; UNEARNED REVENUE berulang per kuartal; ringkasan vs detail HUTANG OWNER & VENDOR beda; Finance fee Termin I berpotensi dobel catat; format tanggal campur |
| 2026-12-23 | User minta rekap OPEX ke OPERATIONAL EXPENSES, Debit OTHER ke OTHER INCOME, dan isi sel ungu pastel HUTANG OWNER & VENDOR (utang aning ke Rencana); tugas terhenti karena insiden permintaan izin akses |
| 2026-12-23 | Insiden izin: server lokal 127.0.0.1 port 8765/8766 + `curl` dan screenshot (dialog screen recording) tanpa dijelaskan lebih dulu; user meminta aturan baru: selalu minta izin dan jelaskan rinci sebelum mengakses apa pun; Rencana menyetujui, cukup pakai browser dan Google Sheets yang sudah ada |

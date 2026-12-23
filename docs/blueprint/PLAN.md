# Plan — Proyek Web App Project Manager Dekorasi Rencana

Status: **Draf 3 — 23 Desember 2026**, diperbarui setelah pekerjaan baru Rencana 23 Desember. Semua urutan, estimasi, dan peran di dokumen ini **(usulan Denah)** kecuali yang ditandai sebagai pendapat Rencana. Fakta kebutuhan merujuk ke `blueprint/PRD.md` dan `blueprint/SPESIFIKASI.md`.

Sumber: obrolan user–Rencana 16–23 Desember 2026 (105 pesan), wawancara Denah–Rencana 22 dan 23 Desember 2026. Ringkasan wawancara: `blueprint/WAWANCARA-RENCANA.md`.

## 1. Tujuan dan prinsip

Tujuan: mengganti pekerjaan manual Rencana di spreadsheet dan rekening koran dengan satu web app untuk kas, rekonsiliasi, event, pembayaran customer, HPP, aset, dan laporan. **(Usulan Denah dari Fakta 16–22 Des)**

Prinsip kerja proyek:

- **Mulai dari yang paling dipercaya dan berdampak harian**: kas, bank, rekonsiliasi. Jangan mulai dari AI pencocokan aset yang datanya paling berantakan. **(Pendapat Rencana, 22 Des)**
- **Satu sumber kebenaran untuk transaksi baru**: aplikasi. Google Sheets/Excel dipakai untuk impor data lama, ekspor, dan arsip. **(Pendapat Rencana, 22 Des)**
- **Manusia mengonfirmasi**: usulan tipe, event, VA, dan pasangan aset dari AI tidak disimpan otomatis sebelum dikonfirmasi. **(Pendapat Rencana, 22 Des)**
- **Tidak mengubah data asli saat eksperimen**: salinan/tab audit dulu, konfirmasi user, cadangan, bisa dikembalikan. **(Fakta 16 Des, 22 Des)**
- **Angka selalu bisa ditelusuri**: tiap angka punya rumus/jejak transaksi sumber. **(Fakta 20 Des)**
- **Privat**: data keuangan tidak dipublikasikan atau dikirim ke pihak lain; hak akses per peran. **(Fakta batas kerja; Pendapat Rencana, 22 Des)**

## 2. Keputusan yang dibutuhkan user sebelum atau saat mulai

Diurutkan berdasarkan dampak ke jadwal. Tiga teratas adalah yang paling menghambat.

| # | Keputusan | Menghambat | Usulan default jika user belum memutuskan **(usulan Denah)** |
|---|---|---|---|
| 1 | **Definisi COGS, OPEX, ASSET** untuk kain, bunga artificial, lem, cat, tukang; siapa yang boleh mengubah klasifikasi; status "Pohon 1 pcs WED DIVA" dan Skrup & Lem | Modul kas/bank dan HPP (Fase 2–3) | Ikuti definisi INDEX dan pola yang sudah dipakai; titik abu-abu masuk antrean "perlu konfirmasi" dan tidak menghalangi impor |
| 2 | **Pemakaian aset**: wajib dicatat per event mulai sekarang? Siapa pengisi dan kapan? Semua 45 tab atau hanya 21 tab baru? Aturan bunga artificial? Rumus nilai sisa tidak negatif? | Modul aset dan depresiasi (Fase 4) | Bangun register aset dan rumus tidak negatif lebih dulu; pencocokan penuh menunggu keputusan user; mulai dari baris yang cocok pasti |
| 3 | **Bentuk akhir dan pengguna**: berdampingan atau mengganti total? Siapa pengguna dan hak aksesnya? Berapa lama backup disimpan? | Fase 5 dan peluncuran | Berdampingan: aplikasi sumber transaksi baru, Sheets untuk ekspor/arsip; satu login pemilik dulu |
| 4 | **Harga, termin, jatuh tempo**: di mana data paket/harga dan jadwal termin? Siapa yang memperbarui? Bagaimana pembatalan/refund? | Modul pembayaran customer (Fase 3) | Catat nilai kontrak dan pembayaran aktual; jatuh tempo dan pengingat ditunda |
| 5 | **Perlakuan aset reusable di HPP**: penyusutan per pakai masuk HPP event? Bagaimana aset rusak/hilang/dijual/dihibahkan? | Modul HPP lengkap dengan depresiasi (Fase 3–4) | Masuk HPP dengan rumus Rencana: (harga beli / durasi) × jumlah pemakaian; status aset terstruktur |
| 6 | **Cakupan migrasi**: data 2026 mana yang dipindah dulu? Apakah aset 2024–2025 dan laporan `2026 Rincian Financial Statements` ikut dimigrasi? | Fase 1 | Cash Flow 2026, List Asset 2026, dan laporan keuangan per event 2026 dulu; aset 2024–2025 menyusul untuk anti-dobel lintas tahun |
| 7 | **Aturan rekap OPEX/OTHER dan utang owner**: kategori mana yang ditarik otomatis; bagaimana Finance fee Termin I yang muncul di dua tab; apakah utang owner dicatat manual? | Fase 5 | Tarik OPEX dan Debit OTHER langsung dari transaksi; tandai potensi dobel catat untuk dikonfirmasi; utang owner diisi manual dulu |

## 3. Tahapan proyek (Usulan Denah)

Estimasi memakai satuan sprint (1 sprint = 1 minggu kerja pengembang, asumsi satu pengembang penuh waktu; belum termasuk waktu tunggu jawaban user). Total kasar **10–13 sprint**. Angka ini perkiraan penyusun, bukan komitmen.

### Fase 0 — Penetapan aturan dan pembersihan data (1 sprint, sebagian sudah berjalan)

**Sudah selesai 22 Des 2026:** wawancara Rencana 38 pertanyaan, blueprint 84 pesan, PRD dan rencana ini.
**Sudah selesai 23 Des 2026:** wawancara lanjutan Rencana, rekap ulang `List Asset 2026` (Props 55 item Rp51.013.419, Artificial 26 item Rp21.766.736, total Rp72.780.155, backup tersimpan), audit awal `2026 Rincian Financial Statements - Rencana` (7 tab, temuan grand total Q2/Q3, depresiasi kosong, error rumus, utang tidak cocok, potensi dobel catat). Tugas rekap OPEX/OTHER dan isi sel ungu HUTANG OWNER & VENDOR masih menunggu kelanjutan.

**Kegiatan:**
- Audit `2026 Rincian Mutasi Pembayaran Cust - Rencana.xlsx` (detail kolom belum diketahui Rencana).
- Verifikasi selisih hitungan aset: 163 item menurut RINGKASAN vs 162 hitungan awal Rencana.
- Daftar 30 tab HPP: pisahkan tab asli, duplikat/versi, judul dan metadata yang tertukar.
- Susun kamus transaction type baku (definisi INDEX + titik abu-abu yang sudah diputuskan user).
- Tetapkan aturan durasi aset: per unit atau per set, pemakaian sebagian.
- Susun daftar alias nama barang dari `LIST BARANG EVENT` untuk 23 cocok pasti, 126 usulan pasangan, 13 belum cocok.

**Keluaran:** dokumen aturan transaksi, daftar event unik dan tab HPP bersih, kamus alias aset versi 1, daftar keputusan user.
**Selesai bila:** 6 keputusan di bagian 2 sudah dijawab atau diberi default oleh user; tidak ada pertanyaan yang menghalangi Fase 1–2.

### Fase 1 — Fondasi data dan migrasi (1–2 sprint)

**Kegiatan:**
- Model data: event, transaksi kas, ringkasan bulanan, pembayaran klien, biaya HPP, aset, alias aset, pemakaian aset, pengguna, jejak audit.
- Impor `Cash Flow 2026`: INDEX, 12 tab bulan, SUMMARY, List Asset 2026.
- Impor `Rincian Aset - Rencana` (2024–2026) dan `List Asset 2026`, termasuk aset 2025 (misal Sofa Pengajian) agar pencegahan dobel lintas tahun berjalan otomatis.
- Impor data acuan dari `2026 Rincian Financial Statements - Rencana` (laba rugi per event, OPEX, Other Income, Unearned Revenue, Hutang Owner & Vendor, Cash & Piutang, Prepaid Expense) setelah aturan OPEX/OTHER jelas.
- Mekanisme impor Excel/Google Sheets yang aman: file asli tidak diubah, cadangan, laporan selisih.

**Keluaran:** database awal, laporan hasil impor per bulan dan per file.
**Selesai bila (angka contoh dari obrolan/wawancara, bukan laporan terkini):**
- Saldo akhir tiap bulan hasil impor sama sampai sen dengan sheet; Desember Rp161.463.241,44 dan JUNI Rp167.997.094,28.
- Jumlah transaksi JUNI 82 dan DESEMBER 99 per 21 Desember sesuai.
- Jumlah aset sesuai setelah selisih 163 vs 162 diverifikasi.
- Tidak ada data pribadi sensitif (nomor rekening, nomor VA, kredensial) yang terekspos di luar tampilan yang semestinya.

### Fase 2 — Kas, bank, ringkasan, rekonsiliasi (2–3 sprint) — MVP inti

**Kegiatan:**
- Impor mutasi: upload foto/PDF, OCR mengekstrak tanggal, keterangan, nominal, saldo; tampilan berdampingan dengan gambar asli; tandai yang tidak yakin.
- Deteksi duplikat (tanggal, nominal, saldo) untuk screenshot tumpang tindih.
- Antrean transaksi: usulan transaction type, event, nomor VA; status perlu konfirmasi; simpan hanya setelah disetujui.
- Aturan otomatis: tanggal `dd/mm/yyyy`, transaction type kapital, nomor urut, saldo berjalan, TOTAL tanpa saldo awal, nomor VA wajib untuk VA Shopee/Tokopedia, penanda baris koreksi.
- SUMMARY: SUMIFS per tipe per bulan, sub kolom kredit/debit, pengecualian SALDO AWAL, tabel saldo awal/akhir.
- Rekonsiliasi: jumlah transaksi, total masuk/keluar, saldo akhir, saldo awal = saldo akhir bulan sebelumnya, cari baris pertama yang saldo berjalannya beda, daftar beda tanggal/keterangan/judul/nomor VA.
- Jejak audit dan cadangan sebelum perubahan besar.
- (Bila sudah diputuskan) kunci periode atau tutup buku. **(Usulan Denah)**

**Keluaran:** modul kas/bank, ringkasan, rekonsiliasi.
**Selesai bila:**
- Bulan JUNI bisa diimpor ulang dan menghasilkan 82 transaksi, total masuk Rp55.372.486,47, total keluar Rp76.946.317,29, saldo akhir Rp167.997.094,28, serta daftar temuan: 2 tanggal beda, 7 keterangan beda, judul "FEBRUARY" seharusnya "JUNI", 3 transaksi VA tanpa nomor VA. Koreksi hanya usulan sampai user setuju.
- Transaksi tanpa tipe, tanpa nomor VA, atau duplikat muncul sebagai peringatan sebelum disimpan.
- Saldo akhir tiap bulan cocok sampai sen.

### Fase 3 — Event, pembayaran customer, HPP (2–3 sprint)

**Kegiatan:**
- Event master: daftar/kalender, jenis (Wedding, Engagement, Pengajian, Pengajian Siraman, Event), tanggal, customer, nilai kontrak, catatan; kebutuhan barang dan rundown (awalnya tautan/ekspor, integrasi penuh setelahnya).
- Pembayaran customer: tahap (Booking Fee, 1st Payment, DP, 2nd, 3rd, LUNAS, Additional, Deposit Refund), jumlah, tanggal, transaksi bank sumber; sisa tagihan = nilai kontrak − total pembayaran.
- Impor 30 tab HPP 2026 setelah dibersihkan; pemetaan bagian: Direct Purchases, Asset Purchases, Freight & Transport, Biaya Lain-lain/Maintenance; pemasukan Sales dan Other Income.
- Penanda event, kategori HPP, dan tanda masuk HPP atau opex pada transaksi kas; HPP tersusun otomatis dari transaksi bertanda event.
- Depresiasi aset masuk HPP memakai rumus yang disetujui; pembelian aset tidak langsung mengurangi laba event.
- Laporan laba rugi/HPP per event: pemasukan, direct, freight, biaya lain, depresiasi, laba bersih, margin; ekspor Excel/PDF.
- (Bila sudah diputuskan) master paket harga, diskon, vendor, jatuh tempo dan pengingat. **(Usulan Denah)**

**Keluaran:** modul event, pembayaran, HPP, laporan per event.
**Selesai bila:**
- Satu event contoh bisa ditampilkan lengkap dengan pemasukan, HPP per komponen, depresiasi, laba bersih, margin, dan sisa tagihan.
- Contoh dari wawancara untuk verifikasi: ENG INDY pemasukan naik dari Rp10.980.000 menjadi Rp15.980.000 setelah 3rd payment Rp5.000.000 (contoh dari obrolan 16 Des); WED DARA pemasukan Rp37.086.000, Total HPP Rp29.316.952, Asset Purchases Rp693.568, Biaya lain Rp500.000, NET tanpa dep Rp7.269.048 (contoh dari wawancara 22 Des). Selisih dengan angka lama harus bisa dijelaskan (misal karena depresiasi atau koreksi tanggal).
- Tidak ada `#REF!`; tidak ada tab dengan judul event tertukar.

### Fase 4 — Register aset, pemakaian, depresiasi (2 sprint)

**Kegiatan:**
- Register aset: field PRD bagian 9, kategori Props & Equipment dan Artificial Flower, Reusable/Consumable, tanggal `dd/mm/yyyy`, durasi pakai dalam kali pakai, nilai terpakai, nilai sisa, status Habis/Rusak/Hilang/Dijual/Dihibahkan, riwayat event.
- Rincian varian per faktur (qty, harga satuan), riwayat pembayaran cicilan yang ditampilkan sebagai satu total per barang, alokasi diskon proporsional, dan penanda aset lintas tahun agar tidak dobel. **(Fakta 23 Des; Usulan Denah untuk bentuk otomatisnya)**
- Rumus: nilai terpakai `MIN(harga beli; harga beli / durasi × jumlah pemakaian)`, nilai sisa `MAX(0; harga beli − nilai terpakai)`, status Habis bila pemakaian ≥ durasi; tidak ada nilai sisa negatif.
- Anti-dobel saat transaksi ASSET baru dibuat: cek terhadap aset yang sudah ada.
- Kamus alias dan pencocokan nama dengan `LIST BARANG EVENT`: tampilkan usulan pasangan beserta tingkat keyakinan; user mengonfirmasi; jangan menebak pasangan lemah.
- Input pemakaian aset per event (pilih dari katalog, qty, tanggal, loading in/out); catat siapa dan kapan.
- Impor 45 tab `LIST BARANG EVENT` ke tab audit, lalu promosikan ke pemakaian aktual setelah tanggal event dan alias jelas.
- Peringatan aset mencapai durasi pakai.

**Keluaran:** modul aset, alias, pemakaian, laporan pemakaian dan depresiasi.
**Selesai bila:**
- 163/162 baris Rincian Aset masuk dan selisihnya terjelaskan.
- 4 baris bernilai sisa negatif (Benang Rajut Putih, Benang Rajut Biru BCA, Panel Backdrop 1m x 4m, Giant Flowers Kertas) menjadi 0 dengan status Habis, bukan negatif.
- 5 transaksi ASSET yang sudah terwakili item contoh tidak dobel (kain, pedestal, Sanflor, Hydrangea Coklat, Lampu Sorot).
- Aset 2025 tidak muncul lagi di daftar 2026 (contoh Sofa Pengajian tetap di 2025); hasil rekap 23 Des bisa direproduksi: Props 55 item Rp51.013.419, Artificial 26 item Rp21.766.736, total Rp72.780.155.
- 21 tab terbaru (PGJ MAYA s.d. ENG INDY) tidak lagi hilang dari kolom Event setelah tanggal event diisi.
- Perubahan pemakaian satu event langsung memperbarui nilai terpakai, nilai sisa, dan depresiasi di HPP event.

### Fase 5 — Laporan, notifikasi, pengguna, ekspor (1–2 sprint)

**Kegiatan:**
- Dashboard: saldo kas, posisi bulan ini, total masuk/keluar per tipe, peringatan.
- Laporan: arus kas bulanan, ringkasan per tipe, nilai aset dan depresiasi, rekap pembayaran dan sisa tagihan, rekap pemakaian aset per event, laba/HPP per event; tabel bisa difilter, grafik tren, ekspor Excel/PDF.
- Laporan keuangan per event dan posisi keuangan: `NET PROFIT MARGIN` dengan grand total semua periode, depresiasi, NPM; OPEX otomatis dari transaksi OPEX; Other Income dari transaksi Debit bertipe OTHER; Unearned Revenue; Hutang Owner & Vendor (ringkasan dan detail); Cash & Piutang; Prepaid Expense. **(Fakta 23 Des)**
- Validasi laporan: peringatan grand total belum mencakup semua event, depresiasi kosong, sel error `#DIV/0!`/`#REF!`, data ganda antar kuartal, ringkasan utang tidak cocok, potensi dobel catat. **(Usulan Denah 23 Des)**
- Notifikasi berjenjang: selisih rekonsiliasi, transaksi tanpa tipe/VA, dugaan duplikat, pembayaran belum dipasangkan, tagihan jatuh tempo, aset habis, aset rusak/hilang belum dicatat, stok consumable menipis, HPP belum lengkap, backup berhasil/gagal.
- Pengguna dan hak akses sesuai keputusan user: owner penuh; admin/keuangan; PIC event; tim gudang; data gaji/margin/kas/data pribadi customer dibatasi. **(Pendapat Rencana, 22 Des)**
- Pengaturan: kategori dan aturan tipe, paket harga, vendor, cadangan.
- Transparansi izin akses: jelaskan tujuan, manfaat, risiko, dan alternatif sebelum meminta izin perangkat/akun; jangan minta izin yang tidak perlu. **(Fakta 23 Des, aturan user)**
- (Setelah MVP) stok consumable, integrasi rundown, AI pencocokan aset yang lebih luas. **(Pendapat Rencana, 22 Des)**

**Keluaran:** modul laporan, notifikasi, pengguna.
**Selesai bila:** user bisa memeriksa satu bulan dan satu event tanpa membuka spreadsheet; hak akses tiap peran diuji.

### Fase 6 — Uji coba dan peluncuran bertahap (1 sprint)

**Kegiatan:** uji coba dengan data bulan berjalan; bandingkan hasil dengan cara lama selama satu siklus tutup bulan; latih pengguna; perbaikan; peluncuran.
**Keluaran:** laporan perbandingan cara lama vs app, keputusan go/no-go.
**Selesai bila:** satu tutup bulan dikerjakan penuh di app, cocok sampai sen dengan rekening koran, dan tidak ada input dobel di Sheets sesuai aturan yang disepakati.

## 4. Backlog MVP menurut prioritas Rencana (22 Des)

| Urutan | Fitur | Alasan |
|---|---|---|
| 1 | Impor mutasi bank (foto/PDF) + antrean konfirmasi | Paling sering dikerjakan, 60–100 transaksi per bulan |
| 2 | Transaction type + nomor VA + aturan penulisan | Paling rawan salah dan memengaruhi ringkasan |
| 3 | SUMMARY + rekonsiliasi otomatis | Menghilangkan pengecekan manual dan selisih |
| 4 | Event master + pembayaran customer + sisa tagihan | Pembayaran sering ambigu ke event |
| 5 | HPP per event otomatis dari transaksi bertanda event | Saat ini salin manual, rawan beda 1–2 hari dan metadata tertukar |
| 6 | Register aset + depresiasi | 163 baris, 4 nilai negatif, depresiasi `#REF!` |
| 7 | Kamus alias + pemakaian aset per event | Data paling berantakan, butuh keputusan user |
| 8 | Laporan, notifikasi, pengguna, ekspor | Penyempurnaan setelah inti terpercaya |

## 5. Ketergantungan dan risiko

| Risiko | Dampak | Mitigasi | Pemilik |
|---|---|---|---|
| Definisi COGS/OPEX/ASSET belum disepakati | Klasifikasi salah, HPP dan ringkasan salah | Default INDEX + antrean "perlu konfirmasi"; jangan blokir impor | User dan Rencana |
| Nama barang beda, tab event tanpa tanggal | Nilai aset salah | ID aset kanonik, alias, konfirmasi manusia, tanggal event wajib | User dan tim gudang |
| User masih mengevaluasi List Asset 2026; Jejak di-hold | Modul aset tertunda | Fase 2 kas/bank tetap jalan; modul aset menunggu keputusan | User |
| Data HPP kotor: 30 tab, duplikat/versi, metadata tertukar, `#REF!` | Migrasi HPP salah | Audit dan pembersihan di Fase 0; file asli tidak diubah | Rencana dan Denah |
| `2026 Rincian Mutasi Pembayaran Cust` belum diaudit | Struktur pembayaran customer tidak diketahui | Audit di Fase 0 sebelum desain final modul pembayaran | Rencana |
| Rekening koran Oktober–November belum ada | Dua bulan tidak bisa direkonsiliasi | Mulai dari bulan yang ada PDF-nya; tandai bulan belum lengkap | User |
| OCR salah baca nominal/tanggal, screenshot tumpang tindih | Data kas salah | Tampilan berdampingan gambar asli, tandai tidak yakin, deteksi duplikat, konfirmasi manusia | Pengembang |
| Dua sumber data (app dan Sheets) | Input dobel | Aturan tegas: transaksi baru hanya di app; Sheets untuk ekspor/arsip | User |
| Data keuangan dan pribadi sensitif | Kebocoran | Akses per peran, tanpa publikasi, tanpa kirim ke pihak lain, backup | Pengembang |
| Waktu user untuk menjawab pertanyaan produk | Proyek tertunda | Maksimal 3 keputusan per tahap; ada default yang bisa dipakai | Denah |
| Estimasi waktu penghematan belum terukur | Target tidak realistis | Ukur waktu aktual di Fase 0 (satu bulan input, satu event HPP) sebagai baseline | Rencana |
| Laporan keuangan per event belum lengkap: grand total belum mencakup Q2/Q3, depresiasi kosong, `#DIV/0!`/`#REF!`, ringkasan utang tidak cocok, potensi dobel catat Finance fee | Laba rugi per event salah | Validasi otomatis di aplikasi; lengkapi dan cocokkan data di Fase 0 sebelum migrasi | Rencana dan user |
| Aset dicatat dobel lintas tahun atau pembayaran cicilan terpisah | Nilai beli dan nilai sisa salah | Muat aset 2024–2025; gabung total per barang dengan riwayat cicilan; cek duplikat saat impor | Pengembang dan user |
| Meminta izin akses perangkat/server/screenshot yang tidak perlu | User tidak nyaman, tugas terhenti | Pakai integrasi yang sudah ada; jelaskan tujuan, risiko, alternatif sebelum minta izin | Rencana dan pengembang |

## 6. Peran dan tanggung jawab

| Peran | Tanggung jawab | Status |
|---|---|---|
| User / pemilik bisnis (Ibu) | Menjawab aturan, menyetujui perubahan dan migrasi, uji terima, memutuskan hak akses | Fakta |
| Rencana | Narasumber proses, validator hasil terhadap cara kerja lama, pemilik file sumber | Fakta |
| Denah | Menjaga PRD dan rencana tetap sesuai bukti; memperbarui dokumen saat ada keputusan | Fakta |
| Jejak (bila diaktifkan lagi) | Pencocokan pemakaian aset di salinan terpisah | Fakta 22 Des |
| Pengembang | Membangun web app sesuai PRD; belum ditentukan siapa | Usulan |
| Admin / keuangan | Input transaksi dan bukti bayar; uji coba tutup bulan | Pendapat Rencana |
| PIC event dan tim gudang | Pengguna input pemakaian, kebutuhan barang, pengajuan biaya | Pendapat Rencana |

## 7. Definisi selesai

- Fitur berjalan dengan data contoh dari obrolan/wawancara dan data bulan berjalan.
- Semua angka bisa ditelusuri ke transaksi atau rumus sumber.
- Saldo cocok sampai sen dengan rekening koran; nilai sisa aset tidak pernah negatif.
- Perubahan data berisiko selalu lewat pratinjau dan persetujuan; versi sebelumnya bisa dipulihkan; jejak audit tersimpan.
- Usulan AI (tipe, event, VA, pasangan aset) tidak pernah disimpan otomatis.
- Tidak ada data pribadi (nomor rekening, nomor VA, email, nomor telepon, kredensial) atau angka keuangan yang terekspos tanpa hak akses.
- Aplikasi bisa dihentikan/di-hold tanpa mengubah data.

## 8. Langkah berikutnya

1. Denah sudah menyelesaikan wawancara lanjutan Rencana dan memperbarui seluruh dokumen blueprint (23 Desember 2026).
2. Ajukan 3 keputusan utama ke user: definisi COGS/OPEX/ASSET, aturan pencatatan pemakaian aset, dan bentuk akhir (berdampingan atau mengganti Sheets) beserta pengguna; ditambah keputusan laporan keuangan per event dan aturan rekap OPEX/OTHER.
3. Setelah user menjawab atau menyetujui default, mulai Fase 0: audit file pembayaran customer, pembersihan 30 tab HPP, verifikasi 163 vs 162 aset, kamus transaction type, dan pembersihan temuan `2026 Rincian Financial Statements`.

# Changelog Blueprint Rencana

## 2026-12-21 — Pembacaan penuh pertama (62 pesan)

- Rentang obrolan: 16–21 Desember 2026 (27 pesan user, 35 pesan Rencana).
- Membuat `blueprint/SPESIFIKASI.md` dari nol dengan 11 bagian sesuai kerangka skill.
- Modul yang tercatat: Event, Aset dan Inventory, HPP, Pembayaran Klien, Cash Flow, Ringkasan Bulanan, Rekonsiliasi Bank, List Aset dan Depresiasi, Laporan.
- Aturan bisnis yang tercatat: rumus transparan, struktur ringkasan debit/kredit per bulan, saldo awal dikecualikan dari ringkasan, COG/COSG digabung ke COGS, transaction type dari INDEX, baris koreksi pakai shading kuning, saldo nyambung sampai sen dengan rekening koran, anti-dobel aset, nilai sisa = nilai beli − nilai terpakai, cadangan sebelum ubah data, konfirmasi sebelum ubah file.
- Sistem lama yang dipetakan: `2026 HPP Event Rencana.xlsx`, spreadsheet `Cash Flow 2026` (INDEX, bulanan, SUMMARY, List Asset 2026), folder FINANCE ARCHIVE 2026, folder REKENING KORAN 2026.
- Menambahkan 8 pertanyaan terbuka, termasuk bentuk web app, komponen HPP, dan perlakuan biaya aset reusable.
- Kursor disimpan di `blueprint/status.json` pada pesan terakhir 2026-12-21T15:24:54.489Z.

## 2026-12-22 — 21 pesan baru (total 83 pesan)

- Rentang obrolan baru: 22 Desember 2026 pukul 11:33–18:33 (10 pesan user, 11 pesan Rencana).
- Menambah modul Pencocokan Pemakaian Aset dan Crosscheck Rekening Koran per Bulan.
- Aturan baru: perubahan berisiko lewat salinan/tab audit, tanggal tampil `dd/mm/yyyy`, nomor VA wajib untuk VA Shopee/Tokopedia, COGS mengikuti sifat biaya (Skrup & Lem, Pohon 1 pcs WED DIVA), judul bulan harus benar, crosscheck juga tanggal/keterangan/judul, pemakaian aset butuh nama seragam, usulan nilai sisa tidak negatif (usulan Rencana), Loading In/Out belum terisi, proses bisa di-hold.
- Data baru: `Rincian Aset - Rencana` (162 baris), `LIST BARANG EVENT` (45 tab), salinan `Rincian Aset - Rencana (Cek Pemakaian)`, `TMP - Cek Pemakaian (Jejak)`, `06JUN RK 2026`.
- Contoh angka Desember setelah 21/12 dan crosscheck JUNI dicatat sebagai contoh dari obrolan.
- Memperbarui pertanyaan terbuka: keputusan cakupan tab pencocokan aset, tanggal event, koreksi JUNI, klasifikasi Pohon 1 pcs, dan penanganan aset habis/rusak/hilang.
- Kursor baru: `1d286552-7419-4167-9057-86b21e9b5909:assistant:7` (2026-12-22T11:33:46.926Z).
- Menambah draf pertama `blueprint/PRD.md` dan `blueprint/PLAN.md` dari bukti obrolan; menunggu jawaban wawancara Rencana untuk penyempurnaan.
- Mengirim wawancara mendalam ke Rencana (22 Desember 2026) atas permintaan user, mencakup proses kerja, file, event/HPP, pembayaran klien, cash flow, aset, risiko, dan visi aplikasi.
- Menerima jawaban lengkap wawancara 38 pertanyaan dari Rencana (22 Desember 2026); menyimpan ringkasan tersanitasi di `blueprint/WAWANCARA-RENCANA.md`.
- Memperbarui `blueprint/PRD.md` ke draf final 2: definisi INDEX lengkap, struktur 30 tab HPP dan komponen biaya, temuan `#REF!` depresiasi, siklus event dan istilah termin, aturan VA sebagai pengeluaran, rumus aset kali pakai, status aset, daftar file dan ukuran data, kebutuhan fungsional dan non-fungsional per modul, 10 keputusan user.
- Memperbarui `blueprint/PLAN.md` ke draf final 2: 7 fase (Fase 0–6, perkiraan 10–13 sprint), backlog MVP sesuai prioritas Rencana, risiko dan mitigasi, peran, definisi selesai.
- Tidak ada file Rencana/Drive yang diubah.
- Pesan baru 22 Desember 2026 20:48 dari Rencana (ringkasan wawancara untuk Denah, total 84 pesan): HPP 30 tab dengan depresiasi `#REF!`, aset reusable tercampur di Direct Purchases, Loading In/Out kosong dan tab tanpa tanggal, usulan MVP kas-bank dan rekonsiliasi, Jejak masih ditahan, perbaikan JUNI dan nomor VA Desember menunggu instruksi user. Kursor baru: `1233b398-311c-4188-ab53-1441d8ac4b31:assistant:2` (2026-12-22T13:48:44.900Z).

## 2026-12-23 — 22 pesan baru (total 106 pesan) + wawancara lanjutan

- Rentang obrolan baru: 23 Desember 2026 pukul 14:20–22:37 (11 pesan user, 10+1 pesan Rencana).
- Wawancara lanjutan Denah–Rencana 17 pertanyaan (A–D) tentang pekerjaan baru 23 Desember; jawaban tersimpan di `blueprint/WAWANCARA-RENCANA.md`.
- Pekerjaan baru yang tercatat: rekap ulang `List Asset 2026` (pecah faktur per varian, gabung 3 pasang cicilan, diskon Tokopedia proporsional, 8 aset baru, Sofa Pengajian keluar ke 2025, koreksi Hydrangea Putih 36 pcs; hasil Props 55 item Rp51.013.419, Artificial 26 item Rp21.766.736, total Rp72.780.155, dua backup dibuat).
- Modul baru di SPESIFIKASI: Laporan Laba Rugi per Event, OPEX dan Other Income, Hutang Owner & Vendor, Unearned Revenue, Cash & Piutang, Prepaid Expense (file `2026 Rincian Financial Statements - Rencana`, 7 tab) beserta temuan error (grand total hanya Q1, depresiasi Q2/Q3 kosong, `#DIV/0!`, `#REF!`, data ganda, ringkasan utang tidak cocok, Finance fee dobel catat).
- Aturan baru: izin akses harus dijelaskan rinci dan disetujui dulu; jangan pakai server lokal/curl/screenshot bila tool yang ada cukup; cicilan digabung satu baris; faktur dipecah per varian; diskon proporsional; anti-dobel lintas tahun; OTHER Income harus disaring (hanya Debit OTHER; pinjaman/refund ditandai); rumus laporan harus tervalidasi.
- Tugas user yang belum selesai (tercatat sebagai status): rekap OPEX ke OPERATIONAL EXPENSES, Debit OTHER ke OTHER INCOME, dan isi sel ungu pastel HUTANG OWNER & VENDOR (utang owner ke Rencana); ekstraksi awal: 53 transaksi OPEX Rp27.327.229 dan 30 transaksi OTHER Debit Rp45.417.772,30; backup kedua sudah dibuat.
- `PRD.md` draf 3: modul dan aturan baru, model data diperluas (invoice, cicilan, varian, kategori/subkategori, is_refund, linked_*, hutang, unearned revenue, prepaid, audit_log, attachments), 14 keputusan user.
- `PLAN.md` draf 3: keputusan #7 (aturan rekap OPEX/OTHER dan utang owner), migrasi laporan keuangan per event, register aset wajib dukung cicilan dan faktur multi-varian, validasi konsistensi otomatis, risiko baru (dobel lintas tahun, laporan belum lengkap, izin akses).
- Kursor baru: `67a6db1f-6013-4d7e-a964-b8447939f25a:message:8:text:1` (2026-12-23T15:37:36.787Z), total 106 pesan.

# Rencana Aplikasi Operasional dan Keuangan Dekorasi Wedding

**Status:** kebijakan bisnis Tahap 0 dan pilihan arsitektur (**Full Convex**) telah disetujui pemilik bisnis; parameter operasional awal (nominal batas kapitalisasi, bagan akun awal, zona waktu, dan penyedia autentikasi) akan dikunci pada awal Tahap 1.  
**Sumber:** [Business Process Dekorasi Wedding](business_process_dekorasi_wedding.md) dan simulasi wedding Rp75 juta (`WD-001`).  
**Lingkup:** aplikasi web mandiri, tanpa Airtable, menggunakan backend **Full Convex**, untuk satu badan usaha dan 3-5 pengguna internal sebagai titik awal. Mendukung beberapa lokasi penyimpanan dan rekening kas/bank. Rupiah (IDR) menjadi mata uang awal.

## 1. Tujuan dan Batas Lingkup

| Pertanyaan bisnis | Jawaban yang harus tersedia |
|---|---|
| Barang apa yang tersedia untuk wedding berikutnya? | Stok aktual, stok dipesan, aset dibawa, barang rusak/hilang, dan jadwal penggunaan per lokasi. |
| Berapa biaya dan hasil tiap wedding? | Anggaran awal/revisi, biaya aktual per komponen, pendapatan, margin, tagihan dan pembayaran terkait. |
| Apakah uang yang tersedia cukup untuk menjalankan event? | Posisi kas per rekening, jadwal tagihan, penerimaan/pembayaran aktual, serta proyeksi kebutuhan dana yang dipisahkan dari kas aktual. |
| Bagaimana kondisi bisnis secara keseluruhan? | Laba rugi, posisi keuangan, arus kas, saldo piutang/utang dan rekonsiliasi yang bisa ditelusuri ke sumbernya. |
| Apakah investasi aset layak? | Riwayat pemakaian, biaya perawatan, penyusutan, nilai buku, dan target cost recovery untuk evaluasi harga. |

Tidak termasuk rilis awal: portal pelanggan/vendor, pembayaran online, sinkron otomatis dengan bank, alur refund pelanggan (kebijakan awal DP hangus), alokasi penyusutan ke HPP event, pelaporan pajak, penggajian/gaji pemilik, prive rutin, multi-mata uang, multi-badan usaha, dan input offline. Bukti transaksi dan mutasi bank dapat masuk melalui unggahan atau impor dengan pemeriksaan. Web responsif diutamakan untuk pemakaian gudang/lapangan via HP. Laporan versi awal ditujukan untuk manajemen; kebijakan yang dipakai untuk laporan resmi perlu ditinjau bersama akuntan.

## 2. Kebijakan Bisnis yang Disetujui (Tahap 0)

| Keputusan | Kebijakan disetujui | Catatan implementasi |
|---|---|---|
| Pengakuan pendapatan | Saat jasa selesai dan hak atas tagihan tidak bersyarat. Pembayaran sebelum pengakuan adalah uang muka pelanggan (liabilitas). | Termin pembayaran tidak menentukan kapan pendapatan diakui. |
| Biaya langsung dan tenaga kerja | Upah kru (jumlah dan personel fleksibel per event), jasa vendor, konsumsi kru, transportasi, sewa, dan bahan yang benar-benar dipakai masuk HPP. | Pemilik tidak digaji dan tidak dicatat sebagai biaya operasional/HPP; pemilik menerima dividen setiap akhir tahun. |
| Biaya event sebelum jasa selesai | Biaya langsung yang memenuhi kebijakan ditampung sebagai pekerjaan dalam proses (PDP), lalu dipindahkan ke HPP saat jasa selesai. | Layar event tetap menampilkan biaya yang sudah terjadi. Anggaran, reservasi, dan pesanan yang belum diterima bukan biaya aktual. |
| Penilaian consumables | Rata-rata bergerak per SKU gabungan seluruh lokasi; biaya pada saat pemakaian disimpan bersama mutasi. | FIFO bukan bagian alur awal. Saldo kuantitas tetap dilacak per lokasi. Tentukan satuan dasar dan konversi kemasan. Koreksi historis tidak boleh mengubah laporan periode terkunci diam-diam. |
| Klasifikasi aset | Barang tahan lama di atas batas kapitalisasi dicatat sebagai aset tetap dan disusutkan. Barang bernilai rendah di bawah batas langsung dibebankan saat beli, tetapi tetap dilacak fisiknya di gudang. | Nominal batas kapitalisasi (mis. Rp500rb atau Rp1jt), perlakuan ongkir/instalasi, dan kriteria perbaikan besar vs perawatan rutin diatur di Pengaturan awal. |
| Pelacakan aset | **Hybrid:** per unit (kode serial) untuk barang mahal/unik; per kelompok (lot) untuk barang homogen seperti vas, soko, kain, atau kursi. | Kelompok dengan harga perolehan atau tanggal siap pakai berbeda dapat punya beberapa lot. Tetapkan cara memilih lot untuk pemakaian dan pelepasan parsial. |
| Penyusutan | Garis lurus bulanan, dicatat sebagai **beban periode bisnis** (tidak dialokasikan ke HPP event). | Mulai saat aset siap dipakai sesuai konvensi tanggal. Masa manfaat dan nilai sisa ditentukan per kategori/lot. |
| Overhead dan cost recovery | Overhead umum (sewa gudang, admin, marketing, listrik, dll.) tetap menjadi beban operasional bisnis. Cost recovery hanya indikator manajemen/pricing internal untuk pantau balik modal. | Cost recovery tidak masuk jurnal atau HPP. Setelah target balik modal tercapai (100%), sisa target menjadi Rp0 sebagai referensi ruang margin/pricing pada event berikutnya. |
| Pembukuan | Jurnal berpasangan (*double-entry*) otomatis sejak alur posting pertama, dengan UI transaksi rutin yang tidak meminta pengguna memasukkan debit/kredit manual. | Memastikan saldo uang muka, piutang, utang, stok, PDP, aset, dan laba ditahan untuk dividen tahunan selalu seimbang dan dapat direkonsiliasi. Bagan akun awal dan saldo awal dikunci di Tahap 1. |
| Diskon, pembatalan, refund, deposit | Diskon disetujui lewat revisi kontrak. Pembatalan event: **DP hangus dan tidak ada refund** (diakui sebagai pendapatan pembatalan saat resmi batal). Deposit vendor yang dapat kembali tetap aset sampai dikembalikan, dipakai untuk tagihan, atau dipotong. | Alur refund belum dibuka di rilis awal; bila suatu saat kebijakan berubah, refund akan ditambahkan sebagai transaksi terpisah dengan persetujuan khusus. |
| Modal dan dividen pemilik | Hanya mendukung **setoran modal dan pembagian dividen tahunan** (tanpa gaji pemilik dan tanpa prive rutin), dipisahkan sepenuhnya dari biaya operasional. | Pembagian dividen mengacu pada laba ditahan dan posisi kas yang sah setelah memperhitungkan kewajiban (DP klien, utang vendor). |
| Otorisasi dan penutupan | Persetujuan dibedakan dari posting; koreksi melalui pembalikan (*reversal*) atau penyesuaian dengan jejak audit. | Untuk tim 3-5 orang, **Pemilik diperbolehkan *self-approve*** transaksi sensitif (diskon, koreksi stok, pembatalan, jurnal manual, tutup periode). Peran lain tetap memerlukan persetujuan Pemilik/Finance. |

Seluruh kebijakan inti di atas sudah disepakati pada Tahap 0. Parameter operasional yang memengaruhi hasil laporan (seperti nominal batas kapitalisasi, bagan akun awal, dan masa manfaat kategori aset) disimpan dengan versi/tanggal efektif; jangan menambah banyak opsi konfigurasi untuk metode yang tidak dipakai.

## 3. Pengguna dan Halaman Utama

| Peran | Aktivitas dan akses awal |
|---|---|
| Pemilik | Dashboard laba/kas, persetujuan kebijakan dan pengecualian (boleh *self-approve*), laporan bisnis, persetujuan tutup periode, setoran modal dan dividen tahunan. |
| Admin event | Pelanggan, event, kontrak, jadwal termin, anggaran, kebutuhan, vendor, dan serah terima. Akses angka sensitif disesuaikan mandat. |
| Gudang/lapangan | Kalender persiapan, daftar barang, pengeluaran dan retur aktual, kondisi, stok opname, dan perawatan. Tidak perlu akses ke rekening atau laba. |
| Finance | Bukti transaksi, pembelian, piutang/utang, pembayaran, pembatalan, bank, jurnal, rekonsiliasi, dan penutupan. |
| Pembaca/auditor | Lihat laporan dan jejak sesuai izin, tanpa bisa mengubah atau memposting. |

- Satu pengguna dapat memegang beberapa peran, tetapi akses tetap diperiksa di server (Convex query/mutation). Pemilik boleh *self-approve* transaksi sensitif; peran lain tetap memerlukan persetujuan Pemilik/Finance sesuai kebijakan.
- Navigasi: **Dashboard, Event, Inventory, Pembelian & Vendor, Finance, Aset, Laporan, Pengaturan**.
- Detail event menyediakan tab **Kontrak & Termin**, **Anggaran**, **Barang/Sewa**, **Realisasi & HPP**, **Tagihan & Pembayaran**, dan **Riwayat**.
- Tampilan gudang: event hari ini, barang keluar/kembali, selisih kuantitas, dan kondisi. Tata letak HP mengutamakan kode/nama barang dan jumlah, bukan tabel finansial lebar.
- Tampilan finance: antrean transaksi perlu review/posting, tagihan jatuh tempo, uang muka belum diterapkan, mutasi belum cocok, dan periode belum ditutup.

## 4. Alur Kerja Event dari Booking sampai Penutupan

| Tahap | Input atau tindakan | Hasil |
|---|---|---|
| Inquiry | Pelanggan, jenis wedding/engagement, venue, tanggal acara, jadwal pasang-bongkar, paket dan estimasi. | Data calon event; belum ada jurnal atau pengurangan stok. |
| Confirmed | Kontrak, versi harga/diskon, jadwal termin dan anggaran awal yang disetujui. | Nilai jual dan target biaya terkunci sebagai versi; kontrak bukan uang masuk. |
| Preparation | Rencana aset, bahan, rental, kru, jasa, transportasi; reservasi aset/bahan dan pengadaan kekurangan. | Ketersediaan dan potensi bentrok terlihat. Anggaran revisi tidak menimpa baseline. |
| Pelaksanaan | Catat barang keluar/kembali, bahan terpakai, rental, biaya aktual dan bukti. | Mutasi stok/pemakaian dan biaya diakui sesuai sumbernya; pembayaran dicatat tersendiri. |
| Jasa selesai | Bukti pekerjaan selesai; Finance memeriksa hak atas tagihan, DP dan biaya yang belum ditagihkan vendor. | Posting pendapatan, penerapan DP, piutang sisa dan transfer PDP ke HPP sesuai kebijakan. |
| Review biaya | Selesaikan pengecekan retur, kerusakan, rental, stok, biaya aktual/akrual, dan dokumen pembayaran. | Event layak ditutup secara finansial. Tagihan yang sah boleh masih terbuka; status belum lunas terlihat. |
| Penutupan | Pengguna berwenang menutup costing event; Finance menutup periode lewat proses terpisah. | Angka final dilindungi; koreksi berikutnya diuji terhadap status periode dan dicatat dengan alasan. |
| Pembatalan | Catat alasan, kontrak yang berlaku, pengakuan DP hangus sebagai pendapatan pembatalan (belum ada refund di rilis awal), biaya hangus, dan tindak lanjut barang/vendor. | Reservasi dilepas, aset yang sudah keluar tetap harus kembali, dan transaksi yang telanjur terjadi tidak dihapus. |

Status yang tidak dicampur:

- **Operasional:** `Inquiry`, `Confirmed`, `Preparation`, `In Progress`, `Completed`, `Cancelled`.
- **Review biaya:** `Draft`, `Needs Review`, `Closed`. Jasa dapat selesai walaupun Finance belum menyelesaikan review biaya.
- **Pembayaran pelanggan:** diturunkan dari termin, pembayaran dan tagihan; bisa belum dibayar, sebagian, lunas, lebih bayar, atau lewat jatuh tempo. Status jatuh tempo dapat muncul bersamaan dengan status sebagian dibayar.
- **Posting:** `Draft`, `Approved`, `Posted`, `Reversed`. Hanya dokumen yang sudah diposting memengaruhi buku besar dan saldo resmi. Reversal membuat entri lawan; entri asli tetap terlihat.

Nilai kontrak, termin, pendapatan diakui, piutang dan kas masuk ditampilkan terpisah. Misalnya sebelum acara, sisa nilai kontrak bisa Rp45 juta setelah DP, **tanpa** berarti saldo piutang buku besar sudah Rp45 juta. Draf biaya, pesanan, dan estimasi biaya tersisa ditampilkan terpisah dari HPP aktual.

## 5. Inventory, Aset dan Pengadaan

### 5.1 Consumables

- Master barang: SKU unik, kategori, satuan dasar, konversi yang disetujui, stok minimum, lokasi, dan vendor. Kuantitas boleh pecahan apabila satuannya mendukung.
- Mutasi: saldo awal, penerimaan pembelian, pengeluaran untuk event, retur sisa yang masih layak, retur ke vendor, transfer lokasi, koreksi stok opname, dan barang rusak/kedaluwarsa. Setiap mutasi mencatat tanggal, SKU, lokasi, jumlah, sumber, dan pelaku.
- Turunkan stok fisik dari mutasi. `Tersedia untuk dipesan = stok layak pakai - reservasi aktif yang belum dipenuhi`. Reservasi tidak mengurangi stok fisik dan tidak membentuk HPP.
- Bila bahan diserahkan ke lapangan sebelum dipakai, perpindahan ke lokasi sementara/event adalah transfer, bukan pemakaian. HPP/PDP terbentuk saat pemakaian dikonfirmasi. Bahan yang dibeli khusus untuk event dapat diterima dan langsung dipakai dalam satu alur, tetapi diposting sebagai dua kejadian terhubung.
- Rata-rata bergerak awal dihitung per SKU untuk satu badan usaha: `(nilai stok sebelum penerimaan + nilai penerimaan neto) / (qty sebelum + qty diterima)`. Buku nilai resmi disajikan per SKU gabungan, sedangkan saldo kuantitas tetap per lokasi. Transfer mengubah lokasi kuantitas tanpa mengubah nilai persediaan gabungan atau menciptakan HPP.
- Simpan biaya satuan dan nilai total saat pengeluaran. Jika pemakaian yang sudah diposting dibalik, gunakan biaya transaksi asal. Retur atas barang yang hanya ditransfer tidak perlu membalik HPP. Pembulatan rupiah harus menjaga total nilai; sisa pembulatan diselesaikan pada pemakaian terakhir atau penyesuaian yang tercatat.
- Blok stok negatif pada posting. Jika catatan tidak sesuai keadaan fisik, pengguna berwenang menyetujui koreksi stok/rekam penerimaan yang hilang terlebih dahulu; jangan mengubah saldo langsung atau mengeluarkan barang bernilai tanpa dasar.

### 5.2 Aset reusable

- Master aset/lot: kode, nama, kelas (aset tetap atau barang operasional yang tidak dikapitalisasi), kategori, tanggal beli/siap pakai, biaya perolehan, kuantitas, satuan, lokasi, kondisi, nilai sisa, masa manfaat, dan metode penyusutan.
- Alur: **reservasi → keluar → kembali → inspeksi → tersedia/perawatan/rusak/hilang**. Jumlah kembali yang layak, rusak dan hilang direkam terpisah. Satu event dapat memakai beberapa unit/lot, dan satu aset dapat dipakai di banyak event pada tanggal yang berbeda.
- Reservasi memeriksa rentang pasang sampai kembali, termasuk waktu bongkar/perawatan bila relevan. Aset serial tidak boleh bentrok; untuk kelompok, jumlah reservasi yang tumpang tindih dibatasi stok layak. Aset tidak tersedia tidak boleh dikeluarkan tanpa persetujuan, alasan, dan resolusi yang sah, misalnya aset pengganti.
- Perawatan rutin dicatat sebagai biaya sesuai keterkaitan dengan event. Penambahan yang memenuhi syarat kapitalisasi dan pelepasan aset memakai transaksi terpisah. Pelepasan parsial mengurangi jumlah, nilai perolehan dan akumulasi penyusutan bagian yang dilepas; selisih terhadap hasil penjualan adalah laba/rugi pelepasan.
- Penyusutan bulanan: `(biaya perolehan - nilai sisa) / jumlah bulan masa manfaat` dengan aturan awal/akhir bulan dan pembulatan yang disetujui. Tidak boleh turun di bawah nilai sisa dari penyusutan reguler. Jadwal per lot/periode tidak boleh terposting dua kali.
- Sesuai keputusan Tahap 0, penyusutan dicatat seluruhnya sebagai **beban periode bisnis** (tidak dialokasikan ke HPP event pada rilis awal).
- Cost recovery: `tarif target per penggunaan penuh = target nominal / target jumlah penggunaan`; `ekuivalen penggunaan` dapat diprorata dari unit yang benar-benar dipakai sesuai kebijakan. Simpan versi target, tarif, pemakaian aktual, progres, dan sisa target. Tampilkan sebagai pemulihan **berdasarkan alokasi internal**, bukan pendapatan, HPP, atau kas yang terbukti diterima. Setelah target mencapai 100%, sisa target menjadi Rp0.

### 5.3 Rental, jasa vendor, dan pembelian

- Rental menyimpan vendor, barang, event, qty, jadwal pengambilan/pengembalian, harga sewa, ongkir, deposit, kondisi kembali dan potongan. Barang rental tidak menambah stok milik bisnis. Reservasi rental adalah komitmen, bukan biaya sampai jasa/barang digunakan sesuai kebijakan.
- Catat pemesanan, penerimaan/jasa diterima, tagihan dan pembayaran secara terpisah; mendukung sebagian diterima/ditagih/dibayar. Tidak semua pembelian kecil perlu pesanan formal; bukti tunggal tetap dapat memicu dokumen terkait dalam satu tindakan.
- Jika barang/jasa diterima lebih dulu, posting ke akun kewajiban akrual/penerimaan belum ditagih. Saat faktur masuk, pindahkan ke utang vendor dan catat selisih harga sesuai kebijakan; jangan bentuk biaya kedua. Jika faktur datang dulu, transaksi tetap menunggu penerimaan atau diklasifikasikan sebagai kewajiban/uang muka sesuai substansinya, bukan otomatis HPP.
- Biaya jasa/transport/perawatan ditambahkan ke event bila langsung terkait. Tagihan vendor yang mencakup banyak event/lokasi dipecah di baris sumber berdasarkan nominal atau dasar alokasi yang disetujui.

## 6. Finance, Jurnal, dan Rekonsiliasi

### 6.1 Alur dan kontrol

- Master akun membedakan **akun kas/bank** yang dipakai pengguna dari **akun buku besar**. Bagan akun awal mencakup kas/bank, piutang, persediaan, PDP, aset tetap dan akumulasi penyusutan, deposit vendor, utang usaha, beban akrual, uang muka pelanggan, modal/laba ditahan/dividen, pendapatan, pendapatan pembatalan, HPP, overhead, penyusutan, dan penyesuaian terkait.
- Penerimaan/pembayaran menyimpan tanggal, jumlah, akun, metode, pihak, nomor referensi eksternal jika tersedia, bukti, status dan sumber. Satu pembayaran dapat dialokasikan ke beberapa tagihan, dan satu tagihan dapat dilunasi bertahap; nominal tak teralokasi tetap terlihat. Bukti yang sama atau referensi duplikat diberi peringatan/blok sesuai kekuatan pencocokan.
- Tagihan pelanggan di rilis awal berasal dari jasa yang sudah diakui; permintaan DP atau jadwal termin pra-acara bukan otomatis piutang buku besar. DP penerimaan diklasifikasikan sebagai kewajiban sampai diterapkan ke tagihan atau diakui sebagai pendapatan pembatalan saat event resmi dibatalkan. Lebih bayar dicatat sebagai kredit pelanggan, bukan tambahan pendapatan.
- Rekonsiliasi per rekening dan periode: impor CSV atau input mutasi, cocokkan dengan transaksi sistem, dukung satu-ke-banyak jika nilai seimbang, tangani biaya bank dan selisih, simpan bukti review. Baris bank yang belum cocok bukan otomatis pendapatan/beban. Impor ulang file tidak boleh menggandakan baris yang sudah dikenali.
- Transfer kas internal memindahkan dana antar akun tanpa pendapatan/beban. Transfer beda tanggal dapat lewat akun transit; biaya transfer dicatat terpisah. Laporan arus kas gabungan tidak menghitung transfer internal sebagai arus eksternal.
- Tutup periode hanya setelah pemeriksaan kas/bank, umur piutang/utang, DP/deposit, stok, PDP, penyusutan, dan jurnal. Event yang belum selesai tetap dapat membawa saldo PDP sepanjang sah. Periode terkunci menolak posting mundur; perbaikan memakai periode terbuka atau pembukaan kembali dengan alasan dan izin.
- Posting jurnal dilakukan bersamaan dengan perubahan buku pembantu dalam **satu Convex mutation yang atomik (ACID serializable)**. Jumlah debit harus sama dengan kredit; satu sumber/aksi posting tidak boleh menghasilkan jurnal ganda. Jurnal manual hanya untuk Finance/Pemilik berwenang dengan bukti dan review; akun kontrol piutang/utang/stok/aset tidak boleh disesuaikan tanpa referensi buku pembantu yang sesuai.

### 6.2 Pemetaan jurnal awal

Tabel mengasumsikan biaya langsung yang memenuhi syarat ditampung di PDP sebelum event selesai. Biaya yang baru terverifikasi setelah penyelesaian masuk ke HPP atau koreksi sesuai periode dan kebijakan yang berlaku.

| Kejadian | Debit | Kredit | Dampak pada event/kas |
|---|---|---|---|
| Terima DP sebelum jasa selesai | Bank | Uang muka pelanggan | Kas bertambah; belum ada pendapatan. |
| Jasa selesai dan penagihan sudah menjadi hak | Piutang pelanggan | Pendapatan event | Pendapatan diakui; tanpa kas masuk saat posting. |
| Terapkan DP ke tagihan | Uang muka pelanggan | Piutang pelanggan | Mengurangi sisa tagihan, bukan kas masuk kedua. |
| Pelunasan pelanggan | Bank | Piutang pelanggan | Kas bertambah, piutang berkurang, tidak menambah pendapatan. |
| Beli dan terima bahan untuk stok | Persediaan | Bank / utang vendor / kewajiban akrual | Belum HPP. Jika pembelian kredit, kas belum berkurang. |
| Bahan benar-benar dipakai | PDP event | Persediaan | Biaya event terjadi, tanpa kas keluar lagi. |
| Sewa/jasa/upah langsung diterima | PDP event | Bank / utang vendor / kewajiban akrual | Biaya event terbentuk sekali, walau belum dibayar. |
| Akui HPP saat jasa selesai | HPP event | PDP event | Biaya berpindah dari PDP ke HPP; tidak berdampak ke kas. |
| Bayar tagihan vendor | Utang vendor | Bank | Utang dan kas berkurang; tidak membuat HPP kedua. |
| Beli aset reusable yang dikapitalisasi | Aset tetap | Bank / utang vendor / kewajiban akrual | Masuk daftar aset, bukan beban penuh event. |
| Penyusutan bulanan | Beban penyusutan | Akumulasi penyusutan | Beban nonkas periode bisnis (tidak masuk HPP event). |
| Biaya umum, misalnya sewa gudang | Beban operasional | Bank / utang vendor / kewajiban akrual | Mengurangi laba bisnis, bukan margin langsung event. |
| Bayar / terima kembali deposit vendor | Deposit vendor / Bank | Bank / Deposit vendor | Bukan biaya. Potongan yang sah dipindah ke biaya, atau deposit diterapkan ke tagihan. |
| DP hangus setelah event dibatalkan | Uang muka pelanggan | Pendapatan pembatalan | Seluruh DP yang sudah masuk diakui sebagai pendapatan pembatalan; biaya PDP yang terlanjur keluar dibebankan terpisah. |
| Setoran modal pemilik | Bank | Modal disetor | Penambahan ekuitas. Bukan pendapatan usaha. |
| Deklarasi / pembayaran dividen tahunan | Laba ditahan (atau utang dividen) | Utang dividen / Bank | Distribusi laba akhir tahun. Bukan biaya operasional. |
| Transfer antar kas/bank | Bank tujuan atau akun transit | Bank sumber atau akun transit | Perpindahan kas internal; biaya bank dibukukan terpisah. |

*(Catatan: pemetaan jurnal refund DP dan nota kredit pasca-pengakuan tidak diaktifkan pada rilis awal karena kebijakan awal menetapkan DP hangus tanpa refund.)*

## 7. Model Data dan Sumber Kebenaran

Nama di bawah merupakan rancangan entitas logis yang akan dipetakan ke skema Convex (`convex/schema.ts`) lengkap dengan indeksnya. Setiap dokumen utama memiliki ID Convex, nomor bisnis, tanggal transaksi, status, pembuat/waktu, dan rujukan ke dokumen sumber bila ada. Baris finansial menyimpan nominal IDR integer, dan baris stok menyimpan kuantitas/harga satuan berpresisi tetap (*scaled integer*) serta satuan snapshot.

| Entitas | Field atau relasi minimum |
|---|---|
| `users`, `roles`, `user_roles` | Identitas aktif/nonaktif, peran dan izin. Pengguna yang dinonaktifkan tetap tercantum pada riwayat. |
| `customers`, `vendors`, `locations`, `units`, `categories` | Kode, nama, kontak yang relevan, tipe lokasi, satuan dasar/konversi dan klasifikasi biaya. |
| `events`, `contract_versions`, `payment_terms` | Pelanggan 1:N event; event 1:N versi kontrak/termin. Tanggal layanan, venue, status, nilai asli/diskon/neto, syarat pembatalan, nominal dan jatuh tempo. |
| `event_budgets`, `event_budget_lines`, `event_requirements` | Versi anggaran/baseline, kategori, satuan, qty rencana, harga rencana, jenis barang/jasa, dan kebutuhan aktual yang terhubung. |
| `items`, `asset_lots`, `asset_units` | Master barang, jenis, kelas aset dan cara pelacakan. Lot menyimpan nilai perolehan, masa manfaat, nilai sisa dan tanggal siap pakai; unit serial opsional. |
| `reservations`, `asset_movements`, `asset_usages`, `maintenance_jobs` | Periode reservasi, unit/lot, lokasi, qty, status kondisi, keluar/kembali, event, pekerjaan perawatan dan referensi biaya. |
| `inventory_movements`, `inventory_balances` | Buku mutasi stok dengan SKU, lokasi, qty bertanda, biaya snapshot, nilai, tanggal posting, dokumen sumber. Saldo adalah hasil baca/cache dari mutasi, bukan input bebas. |
| `rental_orders`, `rental_lines`, `rental_returns` | Penyedia, periode, item, biaya, penerimaan, retur, kondisi dan referensi deposit/potongan. |
| `purchases`, `purchase_lines`, `receipts`, `receipt_lines` | Pemesanan/penerimaan parsial, vendor, jenis perolehan, kuantitas, nilai, lokasi tujuan, event bila relevan dan dokumen pendukung. |
| `event_costs`, `cost_allocations` | Buku biaya event dari baris sumber: kategori, event, jumlah, tanggal, status PDP/HPP, alokasi bila sumber mencakup banyak event. Bukan formulir tambahan untuk mengetik ulang biaya yang sudah ada. |
| `customer_invoices`, `vendor_bills`, `deposits` | Dokumen tagihan dan jaminan, pihak, event bila ada, tanggal, jatuh tempo, nominal, keterkaitan pembayaran dan pengakuan. *(Entitas nota kredit/refund disiapkan hanya bila kebijakan refund dibuka di masa depan.)* |
| `cash_accounts`, `cash_transactions`, `settlement_allocations` | Penerimaan/pengeluaran/transfer, akun bank/kas, metode, referensi, bukti, dan alokasi ke tagihan/DP/deposit. |
| `bank_statement_lines`, `bank_matches` | Mutasi luar sistem, sidik impor/ref bank, akun dan hasil pencocokan ke satu atau lebih transaksi. |
| `ledger_accounts`, `journal_entries`, `journal_lines`, `accounting_periods` | Bagan akun, header jurnal, baris debit/kredit, dimensi event/pihak, tanggal efektif, sumber/idempotensi, referensi pembalikan, periode dan status penguncian. |
| `depreciation_entries`, `recovery_targets`, `recovery_usages` | Aset/lot, periode, kebijakan versi terkait, jurnal/beban penyusutan periode, target dan ekuivalen penggunaan cost recovery. |
| `attachments`, `approvals`, `audit_events`, `policy_versions` | Bukti (referensi Convex File Storage), keputusan/alasan, aktor, waktu, perubahan penting, dan kebijakan bertanggal efektif. |

- **Sumber kebenaran:** kontrak versi disetujui untuk nilai kesepakatan; mutasi untuk stok; daftar keluar/kembali untuk pemakaian aset; buku biaya untuk komponen HPP; jurnal terposting untuk laporan keuangan; mutasi eksternal untuk rekonsiliasi bank. Laporan tidak menjumlahkan kembali jurnal dan dokumen sumber sebagai dua transaksi terpisah.
- Kaitkan sumber sampai level baris. Misalnya tagihan florist boleh menghasilkan biaya jasa, tetapi pembayaran tagihan tidak boleh membuat biaya jasa kedua. Penerimaan bunga, pemakaian, dan pembayaran masing-masing punya identitas dan dampak berbeda.
- Terapkan referensi dokumen bertipe (`Id<"table">`), indeks unik yang dijaga secara atomik di mutation, batas nominal/qty, dan kunci idempotensi per sumber/jenis aksi. Manfaatkan sifat transaksi **ACID serializable** pada Convex mutation saat memproses stok, reservasi bersamaan, penerapan pembayaran, atau posting agar dua pengguna tidak menghabiskan saldo yang sama.
- Gunakan saldo ter-materialisasi (*materialized balances*) yang diperbarui di dalam mutation yang sama untuk bacaan cepat saldo stok, saldo akun kas, dan saldo akun buku besar per periode agar query laporan di Convex tetap ringan dan tidak membaca seluruh riwayat mentah setiap kali dibuka.
- Lakukan perhitungan dengan **IDR bilangan bulat (`Number.isSafeInteger`)** di jurnal dan **integer terskala (*scaled integer*, mis. x1000 atau x10000)** untuk kuantitas/harga satuan pecahan; jangan gunakan floating point biasa untuk uang. Tanggal bisnis (`YYYY-MM-DD`), waktu posting (timestamp), dan periode (`YYYY-MM`) disimpan terpisah; zona waktu awal dikonfirmasi dengan bisnis.

## 8. Laporan dan Cara Membacanya

| Laporan | Isi minimum dan kontrol |
|---|---|
| Ringkasan per event | Nilai kontrak, pendapatan, termin, DP diterima, piutang/lebih bayar, baseline vs aktual, HPP per kategori, margin, barang, vendor dan audit. Tampilkan `Pendapatan diakui - HPP` dan `margin / pendapatan`; bila belum ada pendapatan, persentase tidak tersedia. Pisahkan proyeksi dan aktual. |
| Posisi inventory | Qty awal, masuk, keluar, akhir, tersedia, dipesan, biaya satuan, nilai, gudang serta riwayat SKU; aset keluar/kembali, bentrok, kerusakan, maintenance, rental belum kembali, dan stok minimum. |
| Piutang, utang, DP dan deposit | Saldo terbuka per pihak/event, umur tagihan, jatuh tempo, lebih bayar, deposit belum kembali, alokasi pembayaran, dan selisih terhadap akun kontrol buku besar. |
| Laba rugi | Pendapatan, pendapatan pembatalan, HPP, laba kotor, overhead operasional, beban penyusutan periode, dan laba/rugi bersih periode. |
| Posisi keuangan | Kas/bank, piutang, persediaan, PDP, deposit vendor, aset bruto, akumulasi penyusutan/nilai buku, utang, DP pelanggan, dan ekuitas. Syarat rilis: `aset = liabilitas + ekuitas` dan akun kontrol cocok dengan buku pembantu. |
| Arus kas dan kebutuhan dana | Saldo awal/akhir per rekening; arus operasi, investasi, dan pendanaan. Hilangkan transfer internal pada konsolidasi, pisahkan perubahan nonkas. Proyeksi dari tanggal jatuh tempo termin/pembayaran dan komitmen, diberi label proyeksi dan tidak mengubah kas resmi. |
| Aset dan cost recovery | Harga perolehan, penyusutan, nilai buku, pemakaian, biaya maintenance, versi target, tarif, akumulasi alokasi internal, sisa/persentase pemulihan. Tidak digabung ke HPP atau laba rugi. |

Filter sesuai laporan: tanggal/periode, event, kategori, pelanggan/vendor, lokasi, rekening, dan status posting. Laporan keuangan dan umur tagihan menggunakan tanggal posisi, termasuk pembayaran yang berlaku hingga tanggal itu. Setiap total penting dapat ditelusuri ke baris transaksi, lalu bukti sesuai izin. Ekspor awal **CSV**; PDF/cetak diprioritaskan jika diperlukan untuk kebutuhan rutin.

## 9. Arsitektur dan Operasional Aplikasi

- **Stack yang disepakati:** TypeScript, Next.js (App Router), React, Tailwind CSS, shadcn/Base UI, dan TanStack Table untuk UI; **Convex (full backend)** untuk database, *queries*, *mutations* (ACID serializable), *actions*, *file storage*, dan penjadwalan job; serta **Bun** untuk instalasi paket dan perintah proyek.
- Satu aplikasi modular dengan pemisahan domain yang jelas di `convex/` (`events`, `inventory`, `assets`, `purchasing`, `finance`, `reporting`, `identity`) dan satu deployment Convex per lingkungan. Pisahkan UI, fungsi Convex (`queries`/`mutations`), aturan domain murni (*pure TypeScript* agar mudah di-unit-test), dan helper akses tabel.
- Buat aksi domain (Convex mutations) yang jelas, misalnya `reserveAssets`, `issueConsumables`, `postReceipt`, `completeService`, `recordPayment`, `runDepreciation`, dan `closePeriod`. Setiap mutation memeriksa identitas, peran, versi/status dokumen, duplikasi (idempotensi), dan status periode di server. Jangan membuka mutation generik yang bisa mengubah saldo final langsung.
- Penyusutan, review, dan saldo proyeksi dijalankan manual terlebih dahulu dengan pratinjau dan log hasil; jadwal otomatis (Convex crons) menyusul bila diperlukan. Buat operasi pengulangan aman (idempoten) dan laporkan kegagalan tanpa membuat posting parsial.
- Login individual melalui penyedia autentikasi yang terintegrasi dengan Convex (pilihan dikunci di awal Tahap 1, mis. `@convex-dev/auth` agar 100% di Convex atau penyedia eksternal seperti Clerk/Better Auth), sesi aman, TLS, akses minimal, dan MFA untuk akun sensitif bila tersedia. Simpan bukti transaksi di **Convex File Storage**; batasi tipe/ukuran unggahan dan periksa otorisasi di Convex sebelum memberikan akses/URL unduhan.
- Siapkan lingkungan Convex dev/uji dan produksi terpisah. Rahasia tidak disimpan di repo; log tidak memuat detail bank/dokumen sensitif. Pantau kegagalan posting, job, dan backup.
- Tentukan target pemulihan data bersama bisnis. Minimum usulan: ekspor/backup snapshot Convex dan bukti transaksi terjadwal, retensi yang disepakati, serta uji restore sebelum go-live dan berkala. Hak ekspor, penghapusan data pribadi, serta retensi bukti mengikuti kewajiban usaha; jejak finansial tidak boleh dihapus lewat UI biasa.

## 10. Skenario Uji Penerimaan: `WD-001`

Semua nominal tabel ini dalam **Rp juta**. Satu wedding 20 Juli, kontrak 75, DP diterima 2 Juli, pelunasan 25 Juli. Saldo awal kas 15. Untuk menguji posisi keuangan lengkap, tambahkan **asumsi fixture**: stok awal 3,30; aset lama bruto 26; akumulasi penyusutan awal 4; ekuitas awal 40,30; tidak ada saldo awal lain.

| Input dan waktu | Hasil yang harus bisa diperiksa |
|---|---|
| DP 30 sebelum event | Kas bertambah 30, uang muka 30, pendapatan 0; sisa nilai kontrak 45, tetapi piutang buku besar masih 0. |
| Beli rangka reusable 8 | Kas keluar 8, aset tetap bertambah 8, HPP tidak berubah. |
| Beli bunga 12, gunakan semuanya; gunakan stok lama 2 | Persediaan akhir `3,30 + 12 - 14 = 1,30`. Biaya pemakaian 14; bukan biaya pembelian 12 ditambah biaya pemakaian 14. |
| Sewa 6 belum dibayar; bayar florist 5, kru 8, transport 4, konsumsi 1 | Biaya langsung selain bahan 24; utang vendor 6; kas keluar untuk empat biaya yang dibayar = 18. |
| Tutup pengakuan layanan pada 20 Juli; terapkan DP | Pendapatan 75, DP tersisa 0, piutang 45, biaya langsung 38 berpindah dari PDP ke HPP; margin 37 (49,3%). Anggaran 36,50; selisih biaya 1,50. |
| Posisi kas saat wedding selesai | `15 + 30 - 8 - 12 - 18 = 7`. Kebutuhan dana di luar DP yang sudah diterima adalah 8. Item sewa masih utang, bukan uang keluar hari itu. |
| Terima pelunasan 45 dan bayar vendor 6 | Piutang dan utang vendor menjadi 0. Kas menjadi 46; kontribusi kas terhubung event sejak booking 31, berbeda dari margin 37. |
| Bayar overhead gudang 2 dan susutkan aset 1 | Kas akhir 44; penyusutan tidak mengurangi kas. Laba bisnis Juli `75 - 38 - 2 - 1 = 34`. |
| Rekonsiliasi posisi keuangan akhir Juli | Aset: kas 44 + stok 1,30 + aset tetap neto `(34 - 5)` = **74,30**. Liabilitas 0. Ekuitas: `40,30 + 34 = 74,30`. |
| Rekonsiliasi arus kas akhir Juli | Operasi `75 - 12 - 18 - 6 - 2 = 37`; investasi `-8`; pendanaan `0`; kenaikan kas bersih 29; saldo `15 + 29 = 44`. |

Skenario tambahan wajib:

- Dua pengguna mencoba mengambil stok atau memesan aset terakhir pada waktu yang sama: hanya transaksi sah yang lolos. Stok opname yang disetujui menghasilkan mutasi dan audit, bukan edit saldo.
- DP sebagian, pelunasan dalam beberapa transaksi, lebih bayar, pembayaran silang tagihan, dan pembatalan dengan DP hangus serta biaya PDP yang sudah terlanjur terjadi; pastikan pengakuan DP hangus dan pembebanan biaya tidak menggandakan biaya atau menghapus transaksi asal.
- Penerimaan dan faktur vendor berbeda tanggal/nominal, retur bahan, potongan deposit vendor, transfer antar rekening dengan biaya bank, pembagian dividen tahunan, serta koreksi biaya event yang periodenya sudah tertutup.
- Hitung ulang pembulatan persediaan, retur dengan biaya asal, pelepasan aset sebagian, penyusutan sampai nilai sisa (beban periode), dan cost recovery yang berhenti bertambah di 100% serta tidak mengubah jurnal.
- Posting ulang setelah koneksi terputus tidak menambah jurnal kedua. Uji penolakan lintas peran, tautan lampiran, pencegahan perubahan dokumen terposting, impor bank ulang, dan pemulihan backup.

## 11. Tahapan Pembangunan dan Kriteria Selesai

| Tahap | Yang dikerjakan | Kriteria selesai sebelum lanjut |
|---|---|---|
| 0. Konfirmasi alur *(Selesai kebijakan inti)* | Kebijakan bagian 2 dan stack **Full Convex** telah disetujui. Sisa persiapan: kunci nominal batas kapitalisasi, bagan akun awal, zona waktu, metode auth Convex, dan bentuk 3 layar utama (tab event, layar stok, penerimaan/pembayaran). | Parameter awal dan auth disepakati; fixture `WD-001` dan hasilnya dapat dipahami pengguna. |
| 1. Fondasi dan kontrak | Setup proyek Convex, autentikasi, peran, skema & indeks Convex, master data, event, versi kontrak, termin, anggaran, dan fondasi jurnal/periode/audit. | Admin membuat satu wedding lengkap tanpa mengubah data gudang/keuangan. Akses diuji di server dan jurnal fondasi seimbang. |
| 2. Inventory dan HPP dasar | Pengadaan/penerimaan, aset (hybrid unit + lot) dan reservasi, mutasi bahan (rata-rata bergerak), rental, jasa langsung/kru dan tampilan realisasi. Integrasikan posting sumber ke persediaan/PDP/utang; gunakan transaksi uji sampai kas dan buku pembantu tersedia. | Fixture stok akhir 1,30, biaya langsung 38, aset baru tidak masuk HPP; stok negatif dan bentrok reservasi ditolak. |
| 3. Finance dan penutupan event | DP, penyelesaian layanan, pengakuan pendapatan, HPP, tagihan, pembayaran, pembatalan (DP hangus), biaya umum, modal/dividen, rekonsiliasi bank, dan penguncian periode. | Dari event 75, piutang 45 pada hari acara, margin 37, kas 44 setelah vendor dan overhead. Penelusuran ke jurnal/bukti, reversal, dan tutup periode lulus. |
| 4. Aset, penyusutan dan recovery | Maintenance, pelepasan, jadwal penyusutan bulanan (beban periode), dan pemantauan cost recovery internal. | Penyusutan fixture 1, nilai buku 29, laba 34. Tidak ada penyusutan atau cost recovery yang terhitung ganda. |
| 5. Pelaporan, migrasi dan pilot | Laporan lintas modul, filter, ekspor, proyeksi kas, saldo awal, fitur operasional, dan uji pengguna. Jalankan beberapa event nyata secara paralel. | Posisi keuangan seimbang, laporan cocok dengan buku pembantu dan bank, peran/bukti aman, backup bisa dipulihkan, dan pengguna menyetujui hasil pilot. |

**Target MVP operasional:** tahap 0-3, setelah lolos uji end-to-end di lingkungan uji. Jangan menjadikan laporan keuangan MVP sebagai laporan periode lengkap jika penyusutan, saldo awal atau rekonsiliasi terkait belum tersedia. **Target aplikasi lengkap:** tahap 4-5 juga lulus; fitur seperti impor bank otomatis, refund pelanggan, alokasi penyusutan ke HPP, dan portal tetap di luar lingkup awal.

**Strategi pengujian:** unit test untuk perhitungan harga, persediaan, settlement, penyusutan dan jurnal; integration test dengan `convex-test` untuk konkurensi mutation, transaksi atomik, saldo dan posting ulang; end-to-end untuk `WD-001` dan alur dipakai pengguna; uji penerimaan manual di HP dan desktop untuk bagian yang dipakai tim. Gunakan data sintetis atau data yang dianonimkan di luar produksi.

**Migrasi dan go-live:** tentukan tanggal pisah buku. Siapkan template impor untuk pelanggan/vendor, event terbuka, stok per lokasi dan nilai awal, aset bruto/akumulasi penyusutan, kas/bank, piutang/utang terbuka, DP/deposit, PDP, dan ekuitas. Lakukan impor percobaan, validasi relasi dan neraca saldo, cocokkan kas dan stok fisik, serta simpan bukti persetujuan. Impor saldo dan subledger yang cocok sekali saja: jangan sekaligus mengimpor transaksi historis yang membentuk saldo tersebut tanpa aturan tanggal yang jelas. Jalankan pilot paralel dan tetapkan prosedur pemulihan sebelum mengandalkan aplikasi sebagai catatan utama.

**Urutan kerja berikutnya (masuk Tahap 1):** (1) kunci parameter teknis awal: pilihan autentikasi Convex, bagan akun awal, nominal batas kapitalisasi aset, dan zona waktu; (2) bangun skema Convex, auth & 5 peran, master data, event/kontrak/anggaran, dan fondasi jurnal; (3) bangun alur satu event ujung-ke-ujung sesuai `WD-001` dan verifikasi kecocokan tiga laporan sebelum menambah variasi kasus.

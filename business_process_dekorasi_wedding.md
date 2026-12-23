# Business Process --- Wedding & Engagement Decoration Business

**Dokumen:** Business Requirements / Process Definition\
**Versi:** 1.0\
**Tujuan:** Menjadi acuan bagi AI coding agent, developer, dan tim
operasional dalam membangun sistem pengelolaan event, inventaris, HPP,
keuangan, dan laporan menggunakan Airtable.

------------------------------------------------------------------------

## 1. Tujuan Sistem

Sistem digunakan untuk mengelola operasional dan keuangan bisnis
dekorasi wedding/engagement dari awal hingga akhir.

Tujuan utamanya:

1.  Mencatat seluruh event dan pendapatan dari setiap event.
2.  Mengelola aset reusable milik bisnis.
3.  Mengelola bahan habis pakai atau consumables.
4.  Mencatat barang atau peralatan yang disewa dari pihak lain.
5.  Menghitung HPP setiap event secara konsisten.
6.  Mencatat seluruh penerimaan dan pengeluaran uang.
7.  Menghasilkan laporan laba rugi, posisi aset, arus kas, dan ringkasan
    kinerja.
8.  Menyediakan informasi laba yang dapat menjadi dasar evaluasi dan
    pembagian keuntungan.

Sistem awal dirancang menggunakan **Airtable sebagai database sekaligus
aplikasi operasional**, dengan perkiraan 3--5 pengguna.

## 2. Prinsip Dasar Sistem

Pisahkan tiga hal berikut agar tidak terjadi pencatatan ganda:

-   **Operasional:** apa yang terjadi pada event, barang yang digunakan,
    dan jasa yang dibeli.
-   **Costing:** bagaimana biaya dialokasikan ke event untuk menghitung
    HPP.
-   **Keuangan:** bagaimana transaksi pendapatan, pengeluaran, aset, dan
    kewajiban dicatat dalam laporan.

Satu aktivitas operasional dapat menghasilkan dampak costing dan
keuangan yang berbeda. Contohnya, pembelian aset reusable mengurangi kas
dan menambah aset, tetapi bukan langsung menjadi seluruh beban HPP pada
saat pembelian.

### 2.1 Aturan anti-double-counting

-   Pembelian aset reusable tidak boleh langsung dicatat sebagai beban
    event seluruhnya.
-   Depresiasi aset yang dialokasikan ke event merupakan beban; cost
    recovery hanya indikator pengembalian modal internal dan **tidak
    ditambahkan lagi** ke beban HPP jika depresiasi sudah
    diperhitungkan.
-   Pembelian consumables untuk stok dicatat sebagai persediaan. Beban
    HPP timbul ketika barang digunakan untuk event.
-   Biaya sewa barang dicatat sebagai biaya event sesuai
    periode/penggunaan sewanya.
-   Pembayaran uang muka pelanggan adalah penerimaan kas. Jangan
    otomatis menganggap seluruh uang muka sebagai pendapatan yang sudah
    diperoleh sebelum kebijakan pengakuan pendapatan ditetapkan.
-   Penarikan uang oleh pemilik bukan biaya operasional. Klasifikasikan
    terpisah sebagai prive, distribusi laba, atau akun ekuitas sesuai
    bentuk usaha dan kebijakan yang dipilih.
-   Transfer antar rekening milik bisnis bukan pendapatan atau beban.

## 3. Alur Bisnis Utama

### 3.1 Penerimaan pesanan

1.  Admin membuat data event.
2.  Isi informasi pelanggan, tanggal event, lokasi, jenis acara,
    paket/layanan, dan nilai kesepakatan.
3.  Catat termin pembayaran: uang muka, pelunasan, atau termin lain.
4.  Event memiliki status, misalnya: `Inquiry`, `Confirmed`,
    `Preparation`, `Completed`, `Cancelled`.
5.  Setelah pesanan dikonfirmasi, tim membuat daftar kebutuhan barang
    dan jasa.

### 3.2 Perencanaan kebutuhan event

Untuk setiap event, catat:

-   Aset reusable milik bisnis yang akan digunakan.
-   Consumables yang diperlukan.
-   Barang/peralatan yang harus disewa.
-   Jasa eksternal, seperti florist atau tenaga tambahan.
-   Biaya transportasi, pengiriman, dan biaya langsung lainnya.

Daftar kebutuhan harus terhubung ke master inventaris atau master biaya
agar nama barang, satuan, dan kategori konsisten.

### 3.3 Persiapan dan pelaksanaan event

1.  Tim menyiapkan barang sesuai daftar kebutuhan.
2.  Catat jumlah aktual aset yang dibawa/digunakan.
3.  Catat consumables yang benar-benar digunakan.
4.  Catat barang sewa beserta vendor, biaya, dan periode sewanya.
5.  Catat biaya aktual yang timbul selama persiapan dan pelaksanaan.
6.  Setelah event selesai, catat barang yang kembali, rusak, hilang,
    atau perlu perawatan.
7.  Perbarui stok dan riwayat penggunaan aset.

### 3.4 Penyelesaian event

1.  Verifikasi seluruh pendapatan event.
2.  Verifikasi biaya aktual.
3.  Pastikan penggunaan aset, consumables, sewa, dan jasa eksternal
    sudah tercatat.
4.  Hitung HPP event.
5.  Hitung laba kotor/kontribusi event.
6.  Tandai event selesai setelah pemeriksaan data.

## 4. Klasifikasi Inventaris

Setiap barang harus masuk ke salah satu klasifikasi utama berikut.

### 4.1 Reusable Asset --- Aset milik bisnis

Barang yang dimiliki bisnis dan dapat digunakan berulang kali dalam
banyak event.

Contoh:

-   Soko/tiang dekorasi.
-   Backdrop.
-   Meja dekorasi.
-   Vas dan properti dekorasi.
-   Peralatan pendukung yang memiliki masa manfaat lebih dari satu
    periode.

Data minimal:

-   Nama dan kode aset.
-   Kategori.
-   Tanggal pembelian.
-   Harga perolehan.
-   Jumlah/unit.
-   Nilai sisa (residual value), jika ada.
-   Estimasi masa manfaat.
-   Metode depresiasi.
-   Kondisi/status aset.
-   Lokasi penyimpanan.
-   Riwayat pemakaian dan perawatan.

Aset dapat dicatat per unit atau per kelompok barang yang homogen. Pilih
metode yang memungkinkan pelacakan kondisi dan pemakaian secara akurat.

### 4.2 Consumable --- Bahan habis pakai

Barang yang habis, rusak secara normal, atau tidak diharapkan digunakan
kembali setelah event.

Contoh:

-   Bunga segar.
-   Floral foam.
-   Pita, lem, dan bahan perekat.
-   Material dekorasi sekali pakai.
-   Bahan pendukung lain yang habis saat digunakan.

Data minimal:

-   Nama barang.
-   Satuan.
-   Stok tersedia.
-   Batas minimum stok, jika diperlukan.
-   Harga pembelian.
-   Vendor.
-   Riwayat pembelian dan pemakaian.

Pembelian untuk stok dicatat sebagai persediaan. Ketika dipakai pada
event, kuantitas persediaan berkurang dan nilainya dialokasikan sebagai
HPP event.

### 4.3 Rental Item --- Barang sewaan

Barang milik pihak lain yang disewa untuk kebutuhan event.

Contoh:

-   Kursi tambahan.
-   Peralatan dekorasi khusus.
-   Properti yang tidak dimiliki bisnis.
-   Peralatan teknis dari vendor.

Barang sewa **bukan aset milik bisnis dan bukan consumable**.

Catat:

-   Nama barang/peralatan.
-   Vendor pemilik.
-   Event terkait.
-   Kuantitas.
-   Periode sewa.
-   Harga sewa.
-   Biaya pengiriman/pengambilan.
-   Deposit/jaminan.
-   Status pengembalian.

Biaya sewa menjadi HPP event. Deposit yang dapat dikembalikan dicatat
sebagai uang jaminan/piutang atau aset lain, bukan langsung sebagai
beban. Jika deposit dipotong karena kerusakan atau ketentuan kontrak,
catat sesuai alasan pemotongannya.

## 5. Konsep Depresiasi dan Cost Recovery

Kedua perhitungan ini harus disimpan terpisah karena memiliki tujuan
berbeda.

### 5.1 Depresiasi --- Asset Accounting

Depresiasi adalah alokasi nilai aset yang dapat disusutkan selama
estimasi masa manfaatnya.

Contoh:

  Parameter                                    Nilai
  ------------------------------------ -------------
  Harga perolehan 10 soko                Rp5.000.000
  Nilai sisa                               Rp500.000
  Masa manfaat                               5 tahun
  Nilai yang dapat didepresiasi          Rp4.500.000
  Depresiasi per tahun (garis lurus)       Rp900.000
  Depresiasi per bulan                      Rp75.000

Rumus metode garis lurus:

`Depresiasi per periode = (Harga Perolehan - Nilai Sisa) / Jumlah Periode Masa Manfaat`

Depresiasi bukan pengeluaran kas bulanan. Kas keluar ketika aset dibeli;
depresiasi merupakan pengakuan beban dan akumulasi penyusutan dalam
pencatatan keuangan.

Kebijakan masa manfaat, nilai sisa, waktu mulai depresiasi, dan metode
depresiasi harus ditetapkan secara konsisten. Untuk laporan resmi,
kebijakan perlu disesuaikan dengan standar akuntansi dan ketentuan yang
berlaku.

### 5.2 Alokasi depresiasi ke event

Jika bisnis ingin memasukkan biaya pemakaian aset ke HPP event,
alokasikan beban depresiasi secara konsisten.

Contoh sederhana: total depresiasi bulanan kelompok aset adalah Rp75.000
dan ada lima event dengan tingkat pemakaian setara. Masing-masing event
dapat menerima alokasi Rp15.000.

Jika pemakaian antar-event berbeda, gunakan dasar alokasi yang relevan,
misalnya:

-   Jumlah unit yang digunakan.
-   Hari atau durasi penggunaan.
-   Jumlah pemakaian aktual.
-   Bobot pemakaian yang ditetapkan bisnis.

Pastikan total alokasi ke event tidak melebihi depresiasi yang diakui
untuk periode tersebut. Jika tidak seluruh depresiasi dialokasikan ke
event, selisihnya tetap terlihat sebagai beban periode yang belum
dialokasikan, bukan dihilangkan.

### 5.3 Cost Recovery --- Management Costing

Cost recovery adalah metrik internal untuk memantau seberapa jauh modal
pembelian aset telah kembali melalui alokasi biaya penggunaan atau
kebijakan harga internal.

Contoh:

-   Harga pembelian 10 soko: Rp5.000.000.
-   Target cost recovery: 10 kali penggunaan penuh.
-   Alokasi cost recovery per penggunaan penuh: Rp500.000.
-   Setelah 10 penggunaan penuh: target modal internal dianggap
    tercapai.

Rumus sederhana:

`Cost Recovery per Use = Target Nilai Pemulihan / Target Jumlah Penggunaan`

Sistem perlu menyimpan:

-   Target nilai pemulihan.
-   Target jumlah penggunaan.
-   Jumlah penggunaan aktual.
-   Akumulasi nilai cost recovery.
-   Sisa target pemulihan.
-   Status target: belum tercapai/tercapai.

Cost recovery tidak otomatis menjadi beban akuntansi dan tidak boleh
ditambahkan ke HPP di atas depresiasi untuk penggunaan aset yang sama.
Gunakan sebagai metrik manajemen, analisis pricing, dan pemantauan
investasi aset.

### 5.4 Perawatan aset

Biaya perawatan dicatat terpisah dari depresiasi dan cost recovery.

Contoh:

-   Pembersihan.
-   Perbaikan ringan.
-   Penggantian bagian kecil.
-   Servis berkala.

Jika biaya perawatan secara langsung terkait event tertentu, alokasikan
ke event tersebut. Jika bersifat umum, catat sebagai biaya operasional
periode atau alokasikan menggunakan kebijakan yang konsisten.

## 6. Perhitungan HPP Event

HPP event adalah seluruh biaya yang secara wajar terkait dengan
penyediaan dekorasi untuk event tersebut.

Komponen HPP dapat meliputi:

1.  Consumables yang benar-benar digunakan.
2.  Biaya sewa barang/peralatan.
3.  Jasa florist dan vendor eksternal.
4.  Tenaga kerja langsung, jika ingin dihitung.
5.  Transportasi dan pengiriman.
6.  Biaya langsung lain.
7.  Alokasi depresiasi aset reusable sesuai kebijakan costing.
8.  Biaya perawatan yang dapat diatribusikan ke event.

Rumus ringkas:

`HPP Event = Consumables Used + Rental Cost + External Services + Direct Labor + Transport + Other Direct Costs + Allocated Depreciation + Attributable Maintenance`

Cost recovery ditampilkan terpisah dan **tidak ditambahkan lagi** ke
rumus HPP apabila depresiasi sudah dialokasikan.

### 6.1 Pendapatan dan laba event

`Laba Kotor Event = Pendapatan Event - HPP Event`

Untuk analisis yang lebih lengkap, biaya operasional umum seperti
administrasi, internet, pemasaran, dan biaya kantor dicatat pada tingkat
bisnis. Biaya tersebut dapat dianalisis terpisah atau dialokasikan ke
event dengan metode yang disepakati.

Jangan mencampur biaya langsung event dengan biaya umum tanpa label yang
jelas.

## 7. Pengelolaan Keuangan

Semua transaksi uang masuk dan keluar harus tercatat.

### 7.1 Penerimaan

Contoh:

-   Uang muka pelanggan.
-   Pelunasan event.
-   Pendapatan tambahan.
-   Pendapatan lain-lain.

Setiap penerimaan minimal memiliki tanggal, jumlah, rekening/kas tujuan,
sumber, event terkait (jika ada), metode pembayaran, dan status.

Pisahkan **penerimaan kas** dari **pengakuan pendapatan**. Kebijakan
pengakuan pendapatan perlu ditentukan, misalnya berdasarkan penyelesaian
jasa atau ketentuan kontrak.

### 7.2 Pengeluaran

Contoh:

-   Pembelian aset.
-   Pembelian consumables.
-   Pembayaran vendor.
-   Biaya sewa.
-   Transportasi.
-   Perawatan aset.
-   Biaya operasional umum.

Setiap pengeluaran minimal memiliki tanggal, jumlah, kategori,
penerima/vendor, rekening/kas sumber, event terkait (jika ada), bukti
transaksi, dan status.

### 7.3 Pembelian aset

Saat aset dibeli:

-   Catat pembayaran sebagai arus kas keluar.
-   Tambahkan nilai perolehan ke daftar aset.
-   Jangan langsung membebankan seluruh harga pembelian ke HPP event.
-   Mulai catat depresiasi sesuai kebijakan yang telah ditetapkan.

### 7.4 Pembelian consumables

Jika barang dibeli untuk stok:

-   Catat kas keluar dan penambahan persediaan.
-   Ketika barang digunakan, kurangi stok.
-   Alokasikan nilai barang yang digunakan ke HPP event.

Jika barang dibeli khusus untuk satu event dan langsung digunakan,
sistem dapat mencatat pembelian sekaligus pemakaian dengan relasi ke
event, tetapi tetap harus menghindari pencatatan beban dua kali.

### 7.5 Pembayaran pelanggan

Simpan setiap pembayaran sebagai transaksi tersendiri dan hubungkan ke
event. Satu event dapat memiliki beberapa pembayaran.

Sistem harus dapat menampilkan:

-   Nilai kontrak event.
-   Total pembayaran diterima.
-   Sisa tagihan.
-   Status pembayaran.

`Sisa Tagihan = Nilai Kontrak - Total Pembayaran Diterima`

## 8. Laporan yang Dibutuhkan

### 8.1 Laporan per event

-   Nilai kontrak/pendapatan.
-   Total pembayaran diterima.
-   Sisa tagihan.
-   Rincian HPP.
-   Laba kotor event.
-   Margin laba event.
-   Daftar aset yang digunakan.
-   Consumables yang digunakan.
-   Biaya sewa dan vendor.

### 8.2 Laporan laba rugi bisnis

Minimal menampilkan:

-   Pendapatan.
-   HPP.
-   Laba kotor.
-   Beban operasional.
-   Depresiasi.
-   Laba/rugi periode.

Pastikan depresiasi tidak dihitung dua kali. Jika depresiasi sudah
dialokasikan ke HPP event, jangan kembali memasukkan jumlah yang sama
sebagai beban depresiasi terpisah dalam laporan laba rugi. Laporan harus
merekonsiliasi total depresiasi periode dengan bagian yang dialokasikan
ke HPP dan bagian yang belum dialokasikan.

### 8.3 Laporan posisi keuangan

Jika sistem menerapkan pencatatan akuntansi yang memadai, tampilkan:

-   Kas dan bank.
-   Piutang pelanggan.
-   Persediaan consumables.
-   Aset tetap.
-   Akumulasi depresiasi.
-   Nilai buku aset.
-   Utang dan kewajiban.
-   Ekuitas/modal.

### 8.4 Laporan arus kas

Tampilkan uang masuk dan keluar berdasarkan tanggal transaksi dan
rekening/kas.

Arus kas berbeda dari laba rugi. Pembelian aset adalah arus kas keluar
investasi, sedangkan depresiasi adalah beban nonkas.

### 8.5 Laporan cost recovery

Tampilkan per aset:

-   Harga perolehan.
-   Target cost recovery.
-   Akumulasi cost recovery.
-   Sisa target pemulihan.
-   Persentase pemulihan.
-   Jumlah penggunaan aktual.

Laporan ini adalah laporan manajemen, bukan pengganti laporan akuntansi.

## 9. Rekomendasi Struktur Database Airtable

Gunakan tabel yang saling terhubung (*linked records*). Nama tabel
berikut adalah rancangan awal dan dapat disesuaikan.

  -----------------------------------------------------------------------
  Tabel                               Fungsi
  ----------------------------------- -----------------------------------
  `Events`                            Data utama setiap event

  `Customers`                         Data pelanggan

  `Event Items`                       Daftar barang/jasa yang
                                      direncanakan atau digunakan per
                                      event

  `Assets`                            Master aset reusable milik bisnis

  `Asset Usage`                       Riwayat pemakaian aset per event

  `Asset Maintenance`                 Riwayat biaya dan aktivitas
                                      perawatan

  `Consumables`                       Master bahan habis pakai

  `Inventory Movements`               Pembelian, penambahan, pemakaian,
                                      penyesuaian, dan pengurangan stok

  `Rental Items`                      Data barang sewaan dan vendor

  `Event Expenses`                    Biaya langsung yang terkait dengan
                                      event

  `Event Payments`                    Pembayaran pelanggan per event

  `Vendors`                           Data vendor, florist, penyedia
                                      sewa, dan pemasok

  `Financial Transactions`            Catatan penerimaan dan pengeluaran
                                      kas/bank

  `Accounts`                          Daftar rekening bank dan kas

  `Depreciation Records`              Perhitungan depresiasi aset per
                                      periode

  `Cost Recovery Records`             Pemantauan pengembalian modal aset

  `Accounting Categories`             Kategori transaksi dan klasifikasi
                                      laporan
  -----------------------------------------------------------------------

### 9.1 Relasi penting

-   Satu customer dapat memiliki banyak event.
-   Satu event dapat memiliki banyak event items, asset usage, expenses,
    dan payments.
-   Satu asset dapat memiliki banyak asset usage dan maintenance
    records.
-   Satu consumable dapat memiliki banyak inventory movements.
-   Satu vendor dapat terkait dengan banyak pembelian, sewa, atau biaya
    event.
-   Satu financial transaction dapat terhubung ke event, aset,
    pembelian, atau biaya tertentu.
-   Depreciation records terhubung ke aset dan periode.
-   Cost recovery records terhubung ke aset dan penggunaan/event
    terkait.

Hindari menyimpan nilai yang sama secara manual di banyak tabel jika
nilainya dapat dihitung dari relasi dan rollup.

## 10. Kebutuhan Interface Airtable

Buat interface sesuai peran dan aktivitas pengguna:

1.  **Dashboard:** ringkasan event, pendapatan, pengeluaran, laba, dan
    status tagihan.
2.  **Event Management:** membuat event, mengelola kebutuhan, dan
    menyelesaikan event.
3.  **Inventory:** melihat aset, stok consumables, barang rusak, dan
    barang yang perlu dirawat.
4.  **Event Costing:** melihat rincian HPP dan laba setiap event.
5.  **Finance:** memasukkan penerimaan, pengeluaran, dan transaksi
    rekening.
6.  **Asset Management:** melihat depresiasi, nilai buku, penggunaan,
    dan cost recovery.
7.  **Reports:** laporan periode dan ekspor data.

Gunakan permission dan pembatasan akses sesuai tanggung jawab pengguna.
Dengan 3--5 pengguna, tetapkan siapa yang boleh membuat, mengubah,
menyetujui, dan menutup transaksi.

## 11. Validasi dan Kontrol Data

Sistem perlu memiliki validasi berikut:

-   Event tidak dapat ditandai selesai jika biaya dan pembayaran belum
    diperiksa.
-   Penggunaan consumables tidak boleh melebihi stok tersedia, kecuali
    ada penyesuaian yang disetujui.
-   Aset yang rusak atau tidak tersedia tidak boleh dipilih untuk event
    tanpa override yang tercatat.
-   Setiap biaya harus memiliki kategori dan tanggal.
-   Setiap pembayaran harus terhubung ke event atau diberi keterangan
    sumber yang jelas.
-   Setiap transaksi kas/bank harus memiliki akun sumber/tujuan.
-   Perubahan nilai transaksi yang sudah ditutup harus meninggalkan
    jejak perubahan.
-   Sistem harus mencegah transaksi yang sama tercatat dua kali.
-   Pembatalan event harus memiliki prosedur pembatalan, refund, dan
    biaya yang sudah terlanjur timbul.

## 12. Tahapan Implementasi

### Tahap 1 --- Master data dan event

-   Customers.
-   Events.
-   Vendors.
-   Assets.
-   Consumables.
-   Rental Items.

### Tahap 2 --- Pemakaian dan HPP

-   Event Items.
-   Asset Usage.
-   Inventory Movements.
-   Event Expenses.
-   Perhitungan HPP per event.

### Tahap 3 --- Keuangan

-   Accounts.
-   Financial Transactions.
-   Event Payments.
-   Rekonsiliasi penerimaan dan pengeluaran.

### Tahap 4 --- Depresiasi dan cost recovery

-   Kebijakan depresiasi.
-   Depreciation Records.
-   Alokasi depresiasi ke event.
-   Cost Recovery Records.
-   Laporan nilai buku dan pemulihan modal.

### Tahap 5 --- Dashboard dan laporan

-   Laporan event.
-   Laporan laba rugi.
-   Laporan posisi keuangan.
-   Laporan arus kas.
-   Laporan cost recovery.

## 13. Hal yang Harus Dikonfirmasi Sebelum Implementasi

AI agent/developer tidak boleh mengasumsikan keputusan berikut.
Tampilkan sebagai pertanyaan atau konfigurasi yang perlu disetujui
pemilik bisnis:

1.  Apakah pendapatan diakui saat event selesai, berdasarkan termin,
    atau berdasarkan kebijakan lain?
2.  Apakah tenaga kerja pemilik dan tim internal akan dihitung sebagai
    HPP?
3.  Apakah depresiasi dialokasikan ke event berdasarkan jumlah unit,
    durasi, atau bobot pemakaian?
4.  Bagaimana menentukan masa manfaat dan nilai sisa setiap kategori
    aset?
5.  Apakah consumables dinilai menggunakan FIFO, weighted average, atau
    metode sederhana yang disepakati?
6.  Apakah biaya operasional umum akan dialokasikan ke event untuk
    menghitung laba bersih per event?
7.  Bagaimana perlakuan prive, gaji pemilik, dan distribusi laba?
8.  Apakah diperlukan pencatatan akuntansi berpasangan (*double-entry
    bookkeeping*) untuk menghasilkan laporan posisi keuangan yang dapat
    direkonsiliasi?
9.  Bagaimana menangani diskon, refund, pembatalan event, dan deposit
    pelanggan/vendor?
10. Apakah pencatatan persediaan dan aset perlu menggunakan pelacakan
    per unit atau cukup per kelompok barang?

## 14. Instruksi untuk AI Coding Agent

Gunakan dokumen ini sebagai sumber kebutuhan bisnis (*business
requirements*), bukan sebagai izin untuk mengarang kebijakan yang belum
diputuskan.

Sebelum membangun:

1.  Uraikan entitas, relasi, dan alur data.
2.  Identifikasi keputusan yang masih perlu dikonfirmasi.
3.  Usulkan skema tabel Airtable beserta field, tipe field, relasi,
    formula, rollup, dan validasi.
4.  Jelaskan bagaimana setiap transaksi memengaruhi HPP, laba rugi,
    aset, persediaan, dan kas.
5.  Berikan contoh perhitungan dengan data uji.
6.  Pastikan tidak ada double counting antara pembelian aset,
    depresiasi, cost recovery, pembelian consumables, dan pemakaian
    consumables.
7.  Implementasikan bertahap dan validasi hasil tiap tahap sebelum
    melanjutkan.

**Prinsip akhir:** sistem harus dapat menjawab tiga pertanyaan yang
berbeda dengan data yang konsisten:

-   Berapa keuntungan yang dihasilkan setiap event?
-   Bagaimana kondisi keuangan bisnis secara keseluruhan?
-   Seberapa jauh modal yang ditanamkan pada aset reusable sudah
    kembali?

# Review plan/plan.md (Pembagian Dividen)

Tanggal: 2 Januari 2027.
Dasar: dokumen dan kode di working tree, termasuk perubahan yang belum di-commit. Fitur belum diimplementasi, jadi semua akibat di bawah adalah perkiraan dari pembacaan kode.

## Penilaian singkat

Arah bisnisnya masuk akal: pool laba kumulatif cocok untuk usaha yang pendapatannya naik turun, jadwal hanya sebagai pengingat, dan keputusan skip ikut dicatat. Desainnya **belum siap diimplementasi** karena ada lima hal yang akan membuat angka atau catatan salah.

## Harus diperbaiki sebelum implementasi

### 1. Persentase owner berjumlah 99%

39 + 39 + 21 = 99. Validasi di bagian 3.1 mewajibkan total 100, sehingga nilai default ditolak oleh aturannya sendiri. Konfirmasi angka yang benar ke owner. Jangan ditebak.

### 2. Kas akan tercatat keluar dua kali

Bagian 5 membuat transaksi kas bertipe `payment` lalu membuat jurnal Dr 3200 / Cr 1100 secara manual. `derive.sync` juga menjurnal setiap `payment` tanpa `billId` atau `assetId` sebagai beban overhead (`convex/lib/derive.ts`, seksi kas keluar).

Akibatnya untuk satu pembayaran: kas dikredit dua kali, dividen muncul sebagai beban operasional, dan pool periode berikutnya ikut berkurang.

Kode sudah punya tipe transaksi `dividend`, yang otomatis dijurnal Dr 3200 / Cr 1100 dan dikategorikan `financing`. Pakai tipe itu, hapus langkah jurnal manual, dan batalkan penambahan `cashFlowCategory: "dividend"`.

### 3. Rumus pool laba keliru

- "Jurnal non-Reversed" akan salah hitung. Saat reversal, entri asal berstatus `Reversed` dan entri pembaliknya `Posted`. Membuang entri asal saja membuat nilainya terbalik. Laporan yang ada menghitung keduanya.
- Akun 4150 Diskon bersaldo normal debit, tetapi di rumus ia ditambahkan. Hitung semua akun P&L sebagai kredit dikurangi debit.
- `journalEntryLines` tidak ada. Baris jurnal tersimpan di `journalEntries.lines`.

### 4. Forecast kas bisa terlalu optimistis atau menghitung ganda

- Overhead dan biaya operasional tidak masuk forecast, padahal tujuan gate adalah menutup operasional 3 bulan. Tambahkan estimasi bulanan (input manual atau rata-rata beberapa bulan terakhir).
- Termin customer dan invoice customer dijumlahkan sekaligus. Event Completed punya keduanya untuk uang yang sama.
- Vendor bill dari consumable, direct cost, dan rental sudah terbentuk sebelum event selesai. Menambah `revisedAmount` budget untuk event yang belum Complete menghitung biaya itu lagi. Hitung sisa anggaran yang belum menjadi tagihan.
- `revisedAmount` bisa bernilai 0 bila tidak diisi. Perlu fallback ke `baselineAmount`.
- Filter "Confirmed/Completed" melewatkan status Preparation dan In Progress.
- Tagihan dan termin yang sudah lewat jatuh tempo tidak jelas masuk bulan mana. Tagihan vendor yang terlambat sebaiknya masuk bulan pertama, sedangkan piutang terlambat tidak dianggap pasti.

### 5. Saldo kas awal terlewat

Bagian 4.3 mengambil `kasTotal` dari `cashTransactions` saja. `cashAccounts.openingBalance` harus ikut dihitung.

## Perlu diputuskan

| Hal | Masalah | Usulan |
|---|---|---|
| Override di atas Suggested | Flag `force` bisa membagi melebihi pool atau kas | Boleh melewati gate forecast dengan catatan wajib, tidak boleh melewati pool dan saldo rekening sumber |
| Batas aman kas | Syarat `balance >= 0` mengizinkan kas habis tepat nol | Tambahkan saldo minimum di setting |
| Satu rekening sumber | Total kas bisa cukup walau rekening terpilih tidak | Cek saldo rekening sumber |
| Salah bagi | Transaksi `posted` tidak bisa dihapus, dan alur koreksi belum dirancang | Alur reversal yang juga mengubah status keputusan |
| Skip lalu berubah pikiran | Satu keputusan per periode memblokir pembagian | Keputusan skip boleh direvisi |
| Ganti frekuensi | `2027-01` dan `2027-Q1` dianggap periode berbeda | Tolak periode yang rentang tanggalnya beririsan |
| Jatuh tempo 15 hari | Tagihan otomatis sekarang memakai 30 hari, rental memakai tanggal selesai | Satu aturan dipakai di `deriveVendorBills` dan forecast. Nama field tanggalnya `date`, bukan `billDate` |
| Jalan pintas | Form transaksi kas sudah bisa membuat tipe `dividend` tanpa gate | Tutup opsi itu atau arahkan ke `decideDividend` |
| Siapa yang boleh | Belum ada auth, fungsi Convex bersifat publik | Auth dan peran pemilik sebelum dipakai dengan data asli |

## Prasyarat di luar dokumen ini

Pool bergantung pada laba di jurnal, jadi dua masalah yang ada sekarang perlu dibereskan dulu:

- `actualAmount` di budget line masuk HPP tanpa jurnal yang mendebit PDP.
- Biaya per pemakaian aset dan penyusutan bulanan bisa membebani aset yang sama dua kali, sehingga laba terlihat lebih kecil.

Perlakuan pajak dividen tidak dibahas di dokumen. Tanyakan ke akuntan.

## Urutan yang disarankan

1. Konfirmasi persentase owner.
2. Revisi bagian 4 dan 5 dokumen: tipe `dividend`, rumus pool, forecast, saldo awal.
3. Tulis contoh angka (seperti `WD-001` di `plan.md` root) untuk pool, D_max, dan pembagian per owner.
4. Implementasi modul hitung murni beserta test-nya, baru mutation dan UI.

Untuk pertanyaan terbuka di bagian 9: pakai `financing` yang sudah ada, dan untuk override ikuti usulan di tabel.

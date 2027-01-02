# Review ulang plan/plan.md (Pembagian Dividen, DESAIN v3)

Tanggal: 2 Januari 2027.
Dasar: dokumen v3 dan kode di working tree, termasuk perubahan yang belum di-commit. Fitur belum diimplementasi, jadi akibat di bawah adalah perkiraan dari pembacaan kode.

## Penilaian singkat

Temuan review v2 sudah ditangani: tanda TotalDividen, opex ganda, jatuh tempo, dan alur reversal. Tersisa **dua masalah yang harus diperbaiki** sebelum implementasi. Keduanya muncul dari perubahan di v3.

## Harus diperbaiki

### 1. COGS event yang sudah lunas hilang dari forecast (bagian 4.2)

Expected COGS sekarang hanya dihitung untuk event "yang memasok receipts di window". Event bulan depan yang sudah dibayar lunas tidak punya sisa termin, sehingga biayanya tidak dihitung sama sekali. Hal yang sama terjadi bila terminnya jatuh tempo setelah window.

Contoh: event bulan depan, sudah lunas 100 juta, biaya belum dikeluarkan 60 juta. Kas 100 juta terlihat bebas, padahal 60 juta akan terpakai.

Perbaikan: hitung COGS untuk **gabungan** dari event non-terminal yang (a) `eventDate`-nya dalam window, (b) `eventDate`-nya sudah lewat, atau (c) memasok receipts di window. Batasi ke event non-terminal. Rumusan sekarang juga memasukkan event Completed yang masih punya sisa tagihan, sehingga sisa anggarannya dianggap akan keluar.

### 2. Transaksi reversal dibaca sebagai uang keluar (bagian 5.2)

Reversal memakai tipe `dividend` dengan penanda `reversalOf`. Rencana hanya mengubah jurnalnya. Tempat lain menentukan arah kas dari tipe saja:

- `signedCashFlow` di `lib/dummy-data/reports.ts` (saldo kas, arus kas, dan `getCashBalance` yang dipakai forecast)
- `components/finance/finance-tables.tsx`
- `components/dashboard/finance-list.tsx`

Akibatnya, setelah reversal 10 juta, jurnal menambah kas 10 juta sedangkan saldo rekening berkurang 10 juta lagi.

Perbaikan: pilih salah satu. Tambahkan tipe baru `dividend_reversal` supaya arah kas jelas, atau buat satu helper arah kas yang membaca `reversalOf` dan pakai di semua tempat tersebut. `lib/derive.ts` (mirror di klien) juga harus ikut diubah, karena laporan memakainya.

## Perlu diperjelas

| Hal | Masalah | Usulan |
|---|---|---|
| Receipt `accrued` | Masuk Payments, tetapi `committedCosts` hanya memuat `billed`, jadi juga terhitung di expected COGS | Masukkan `accrued` ke `committedCosts` |
| Flag `enabled` | Guard `decideDividend` tidak memeriksanya | Tolak bila `enabled` bernilai false |
| `periodStart` / `periodEnd` | Dikirim klien, sehingga cek irisan bisa dilewati | Server menurunkannya dari `period` dan `frequency` |
| Edit transaksi dividen | Hanya nominal dan status yang ditolak | Tolak semua edit, termasuk tanggal dan rekening |
| `billDueDays` di derive | `loadDeriveDb` belum membaca tabel `settings` | Tambahkan ke input derive di server dan klien |
| `getCashBalance` | Helper itu ada di kode klien | Tulis bahwa logikanya diport ke modul server |
| Rujukan bagian 7 | Kedua masalah jurnal disebut tercatat di "code review BETA-061". BETA-061 membahas nilai buku dan cost recovery | Hapus rujukan itu, uraian masalahnya sudah cukup |

## Fixture tambahan

Tiga skenario di bagian 9 sudah tepat. Tambahkan:

1. Event dalam window yang sudah lunas (temuan 1).
2. Saldo rekening setelah reversal sama dengan sebelum pembagian (temuan 2).
3. Receipt `accrued` milik event hanya terhitung sekali.

## Kesimpulan

Setelah dua temuan di atas diperbaiki, desain ini menurut saya cukup matang untuk mulai dari fixture dan modul hitung murni. Syarat di bagian 7 (perbaikan jurnal dan auth sebelum `enabled`) sebaiknya dipertahankan.

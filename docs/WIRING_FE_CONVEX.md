# Wiring FE ke Convex — Tahap 5 Rencana Dekorasi

Tanggal: 31 Desember 2026.
Repo: `C:\Proj\renc`. Dev deployment: `dapper-trout-345` (`NEXT_PUBLIC_CONVEX_URL` di `.env.local`).

## Ringkasan

Frontend sekarang membaca dan menulis data levat Convex, bukan `localStorage renc:db:v1`.
Provider dipasang di root (`app/layout.tsx`), data bersama dibagikan lewat
`ConvexDataProvider` di layout dashboard (`app/(dashboard)/layout.tsx`).

## File baru

| File | Isi |
| --- | --- |
| `lib/convex-client.ts` | Satu `ConvexReactClient` untuk seluruh app, helper `mutate(fn, args)`, `syncDerived()`, `getConvexClient()`, `errorMessage(error)`. |
| `lib/convex-data.tsx` | Hook per koleksi (`useCustomers`, `useEvents`, `useAssets`, `useCashTransactions`, `useJournalEntries`, …), `useDb()` pengganti `useDb` localStorage, dan `ConvexDataProvider`. Query berpaginasi dimuat penuh lewat `useAllPages` (halaman laporan butuh seluruh data). |
| `lib/ids.ts` | `createId(prefix)` — dipisah dari store supaya tidak mengimpor localStorage. |
| `components/providers/convex-provider.tsx` | `"use client"` client `ConvexProvider` (server-safe). |
| `docs/WIRING_FE_CONVEX.md` | Dokumen ini. |

## File diubah (utama)

- `app/layout.tsx`: `ConvexClientProvider` membungkus seluruh app.
- `app/(dashboard)/layout.tsx`: `ConvexDataProvider` membungkus halaman dashboard.
- `lib/event-hpp.ts`: `syncEventHpp`/`syncCompletedEventsHpp` kini memanggil `derive.sync` (server menghitung `actualHpp`).
- `components/forms/schema-form.tsx`: `onSubmit` boleh async; tombol submit menampilkan "Menyimpan..." dan nonaktif selama menyimpan; error server tidak menutup form.
- `components/forms/forms.tsx`: semua 20+ form dipindah ke mutation Convex (`api.events.*`, `api.eventActions.*`, `api.financeOps.*`, `api.assets.*`, `api.rentalOrders.*`, `api.journalEntries.*`, `api.depreciation.*`, `api.settings.*`, `api.*.create` master data).
- `components/events/*`, `components/assets/*`, `components/purchasing/*`, `components/finance/*`, `components/common/detail-pages.tsx`, `components/common/period-select.tsx`, `components/dashboard/*`, `components/reports/*`, `components/settings/*`, `components/layout/app-breadcrumb.tsx`: `useCollection`/`useDb` diganti hook `lib/convex-data`.
- `components/settings/reset-data-button.tsx`: reset dari browser dinonaktifkan (data di Convex); tidak lagi memanggil `resetStore` localStorage.
- `components/events/event-detail.tsx`: edit budget line/consumable/direct cost lewat `events.update` + `derive.sync`; edit pemakaian aset lewat `assetUsages.create/update/remove` + `derive.sync`; hapus rental lewat `rentalOrders.remove`; cek pembayaran rental dari data Convex.
- `components/events/customers-provider.tsx`: `addCustomer` memanggil `customers.create`.

## Halaman yang sudah dipindah (semua halaman aplikasi)

| Halaman | Status |
| --- | --- |
| Dashboard `/dashboard` | Convex |
| Event `/events`, `/events/[id]`, `/events/[id]-v2` (semua tab) | Convex |
| Purchasing `/purchasing` (overview, orders, receipts, rentals, vendors, detail) | Convex |
| Finance `/finance` (overview, transactions, receivables, payables, reconciliation, journals, periods, detail jurnal) | Convex |
| Assets `/assets`, `/assets/[id]` (list, reservation, maintenance, depreciation, cost recovery) | Convex |
| Reports `/reports` (semua tab + export CSV) | Convex |
| Settings `/settings` (general, users, accounts, master, audit) | Convex (users kosong, lihat catatan) |

Tidak ada lagi `useCollection`/`updateCollection` di `app/` maupun `components/`.
`lib/store/index.ts` (localStorage) tetap ada sebagai adapter sementara yang tidak
dipakai halaman lagi, belum dihapus sesuai brief.

## Kontrak mutation yang dipakai FE

- Setelah mutation yang mengubah input derive, FE memanggil `syncDerived()` (`api.derive.sync`):
  transaksi kas, events, event actions (internal), rental, receipts, pembayaran tagihan,
  alokasi pembayaran, deposit, aset, pemakaian aset, depresiasi, periode, rekening.
- `events.update` dipakai untuk edit event, budget lines, consumables, direct costs
  (field `operationalStatus` dan `contractValue` saat Completed tidak dikirim).
- `eventActions.stage` untuk Confirm/Complete/Cancel/Undo/Close Review.
- `eventActions.reviseContract` untuk Revise Contract.
- `financeOps.recordCustomerPayment`, `financeOps.allocateCustomerPayment`,
  `financeOps.payVendorBill`, `financeOps.recordVendorDeposit`.
- `rentalOrders.create` (nomor + deposit kas otomatis), `rentalOrders.returnRentalOrder`
  (refund deposit otomatis), `receipts.create` upsert status PO otomatis, `receipts.markBilled`.
- `assets.create/update` (bookValue & monthlyDepreciation dihitung server).
- `assetUsages.create/update/remove` (allocatedCost & conflict dihitung server).
- `depreciation.runDepreciation`, `recoveryTargets.upsert`.
- `journalEntries.create` / `.reverse`, `accountingPeriods.close`.
- `settings.update`.
- Master data: `customers/vendors/locations/units/costCategories/itemCategories/cashAccounts.create`.

## Pengganti `prepareDb` di FE

`lib/dummy-data/reports.ts` masih memanggil `prepareDb(db)` pada data yang sudah
berasal dari Convex. `prepareDb` bersifat murni dan idempoten di atas data yang
sudah disinkronkan; hasilnya sama dengan data server karena `derive.sync` sudah
menulis field turunan, jurnal auto, dan status termin. Tidak ada penulisan
kembali ke localStorage.

## Yang belum selesai / catatan

- **Users & Roles**: tabel `users` memang ditunda sampai integrasi auth. Tab
  Users menampilkan tabel kosong, `UserFormDialog` menampilkan pesan bahwa
  pengelolaan user menyusul setelah auth.
- **Reset Data**: dinonaktifkan dari UI karena data ada di Convex.
- **Id auto jurnal** (`auto:receipt:...`) mengandung titik dua; link detail jurnal
  yang memakai id tersebut perlu decode param (sudah ditangani `safeDecode` di
  `detail-pages.tsx`). Membuka jurnal auto via nomor (`J2026120002`) berjalan normal.
- **Paginated load**: koleksi kas, jurnal, tagihan, invoice, deposit, mutasi bank,
  pemakaian aset, depresiasi dimuat penuh per 100 baris lalu `loadMore` otomatis.
  Untuk data ribuan baris perlu ditingkatkan (server-side filter/aggregate) — di
  luar scope tahap wiring.
- **Jurnal auto Reversed sisa uji Tahap 3** masih ada 2 baris di dev (jejak audit,
  tidak bisa dihapus via API). Data uji FE sudah dibersihkan; deployment kosong
  selain 2 jurnal tersebut + CoA default + 1 dokumen settings.
- **Test otomatis** belum ada; verifikasi lewat typecheck + uji browser manual
  (event, transaksi, aset, PO, rental, return, vendor bill, pembayaran, jurnal detail).
- Tidak ada commit/push (hanya PM).

## Perbaikan temuan BETA tahap 6 (BETA-053, BETA-055, BETA-056)

- **BETA-053 Direct Cost inline**: `EventDirectCostTable` kini punya `validateRow` (deskripsi, nominal > 0, budget line) dan `commitWhen` (deskripsi + nominal > 0). `EventConsumableTable` juga menambah syarat kategori/budget line di `commitWhen`. `EditableTable` tidak lagi mengirim baris pending ke parent/server saat baris lain disimpan dan mempertahankan baris pending saat prop disegarkan. Error simpan event tampil sebagai banner "Perubahan belum tersimpan" di halaman event (`components/events/event-detail.tsx`), bukan alert beruntun. Form modal Direct Cost/Consumable memakai `validate` di dalam form.
- **BETA-055 kategori biaya**: field "Type / Group" di Add Master Data jadi select enum `costCategoryGroup` (Consumable, Labor, Service, Rental, Transport, Overhead, Asset); Location Type juga select. `SchemaForm` mendukung `options` dinamis, `when`, `validate`, dan error inline (`FormError`); `errorMessage` memetakan `ArgumentValidationError` ke pesan ramah.
- **BETA-056 loading laporan**: `lib/convex-data.tsx` menambah `useDbLoading()` (true selama koleksi Convex belum selesai dimuat) dan hook `*State` untuk semua koleksi. Semua 6 tab laporan menampilkan placeholder "Memuat ..." alih-alih angka Rp 0/banner balanced, dan tombol export nonaktif selama memuat.

## Perbaikan temuan QA tahap 6 (QA-072, QA-073)

- **QA-072 ContractFormSheet**: `components/forms/schema-form.tsx` menambah `derive(values, previous)` (hitung field turunan tiap perubahan), `readOnly`, `hint`, `placeholder` dinamis, dan prefill ulang saat form dibuka (`initialValues` terbaru). `ContractFormSheet` (`components/forms/forms.tsx`) kini prefill No. Kontrak, tanggal, Original Value, Diskon, Net Value, catatan, DP + jatuh tempo, Final Payment + jatuh tempo dari versi & termin terakhir event; Net Value otomatis = Original - Diskon bila keduanya diubah; Final Payment otomatis = Net Value - DP (ada teks petunjuk); validasi klien menolak total termin != netValue dengan pesan sisa yang harus diisi. Error server tampil inline (`FormError`) karena `onSubmit` melempar error, bukan `alertError`. Error simpan di semua form lain di `forms.tsx` juga diubah jadi inline (window.alert di form tinggal pesan info user-management yang belum aktif); `runStageAction` mengembalikan Promise agar error stage tampil inline di dialog.
- **QA-073 periode**: `ClosePeriodDialog` memakai `periodOptions(db)` (bulan berjalan + 12 bulan ke belakang + periode beraktivitas) sehingga fresh deployment pun berisi pilihan; opsi yang sudah Closed ditandai "(sudah ditutup)" dan dinonaktifkan; bila baris periode belum ada, mutation `accountingPeriods.upsert {status:"Open"}` dijalankan dulu sebelum `close`, lalu `derive.sync`. `ReopenPeriodDialog` baru (konfirmasi + alasan, memanggil `accountingPeriods.reopen` lalu `derive.sync`). `PeriodsSection` menampilkan semua periode relevan dengan status Open/Closed (termasuk periode tanpa baris sebagai Open) dan tombol Reopen Period hanya untuk yang Closed. `FinanceOverviewSection` menampilkan status efektif periode berjalan (Open) walau belum ada baris periode.

# Catatan Kerja — Rencana Dekorasi

Tanggal catatan: 28 Desember 2026.
Dokumen ini ditujukan untuk agent atau developer yang melanjutkan pekerjaan. Baca juga `docs/DOKUMENTASI_FITUR.md` (fitur) dan `docs/ALUR_EVENT_DARI_CUSTOMER_SAMPAI_CLOSING.md` (alur akuntansi), tapi perlu dicatat bahwa beberapa bagian di kedua dokumen itu sudah tidak sesuai dengan kondisi terbaru (lihat bagian "Perbedaan dengan dokumen lama").

---

## 1. Tentang proyek

Aplikasi manajemen operasional dan keuangan untuk bisnis dekorasi wedding dan engagement. Mencakup event, kontrak dan pembayaran customer, budget dan HPP per event, aset reusable (penyusutan per pemakaian), consumable, rental vendor, pembelian dan vendor, keuangan (kas, jurnal, periode), dan laporan.

Stack: Next.js 16 (App Router, Cache Components aktif), React 19, TypeScript, Tailwind, TanStack Table, nuqs (state di URL).

Saat ini **belum ada backend**. Semua data disimpan di localStorage browser, key `renc:db:v1`. Semua form dan tabel membaca dan menulis lewat store (`lib/store/index.ts`).

---

## 2. Cara verifikasi

- Typecheck: `node node_modules/typescript/bin/tsc --noEmit -p .`
  Catatan: `npx tsc` tidak berfungsi di lingkungan ini (memasang paket lain). Gunakan path di atas.
- Dev server dijalankan oleh user sendiri (`bun run dev`). Jangan menjalankan build atau lint kecuali diminta.
- Tidak ada test otomatis.

---

## 3. Arsitektur data (store)

File: `lib/store/index.ts`

- `useCollection(key)` — membaca satu koleksi (re-render saat berubah).
- `useDb()` — membaca seluruh database (dipakai laporan).
- `updateCollection(key, updater)` — satu-satunya cara menulis data. Otomatis disimpan ke localStorage.
- `getDbSnapshot()` — baca sekali di luar render.
- `resetStore()` — hapus localStorage, kembali ke seed.
- `restore()` — saat membaca localStorage, array kosong tidak menimpa default (lihat `defaultX` di bawah).

Seed (nilai awal):
- Kosong: semua koleksi transaksi dan master, kecuali yang di bawah.
- `lib/coa.ts`: `defaultLedgerAccounts` (Chart of Accounts) dan `defaultCostCategories` (C01–C08).
- `lib/defaults.ts`: `defaultLocations` (Gudang Soreang, Gudang Bekasi), `defaultUnits` (ikat, buah, roll, batang, meter, unit, paket, pcs), `defaultItemCategories` (Fresh Flower, Oasis, Kain, Stage, Styrofoam, ATK, Cat, Lem, Kawat, Lakban, Karpet).
- `policy` masih diambil dari `lib/dummy-data/master.ts`.

Catatan penting ID akun: laporan (`lib/dummy-data/reports.ts`) memakai ID tetap `acchpp`, `accpenyusutan`, `accearnings`. Jangan diubah.

Koleksi yang sudah dihapus: `assetReservations`, `consumableItems`, `inventoryMovements`, `stockOpnames`. Reservasi aset sekarang digabung ke `assetUsages`.

---

## 4. Yang dikerjakan hari ini

### 4.1 Migrasi dari dummy ke store
- Semua halaman dan komponen utama membaca dari store: Event (daftar, detail, pelanggan), Pembelian & Vendor, Aset, Finance, Dashboard, Laporan, Pengaturan, breadcrumb.
- Halaman detail (`app/.../[id]/page.tsx`) hanya meneruskan `id` ke client component di `components/common/detail-pages.tsx` dan `components/events/event-detail-page.tsx`.
- Laporan (`lib/dummy-data/reports.ts`): setiap fungsi menerima `db` sebagai parameter pertama. Nama file masih di folder dummy; rencana dipindah ke `lib/reports.ts`.
- Tombol **Reset Data** di Pengaturan → General.

### 4.2 Form (`components/forms/forms.tsx`)
- Form yang sudah saya periksa menyimpan ke store. Belum semua form diuji satu per satu di browser; cek daftar form di `forms.tsx` jika ada yang tidak menyimpan.
- Form Requirement dan Requirements & Actuals **dihapus** seluruhnya.
- Form Stok (Mutasi, Stok Opname, Setujui Koreksi, Gudang/Input barang keluar, Item SKU) **dihapus**.
- Form baru: `ConsumableFormSheet` (kategori barang dari master, satuan dari master, budget line wajib), `AssetUsageFormSheet` (menggantikan Reservation dan Record Usage), `AssetImportDialog` (impor CSV aset).
- `RentalFormSheet` punya field Budget line. `AssetUsageFormSheet` tidak lagi punya field Budget line (28 Des).
- `OpnameApprovalDialog` sudah dihapus bersama modul stok. Form yang tersisa (misalnya `RentalReturnSheet`, `ReversalDialog`) menerima ID lewat prop.

### 4.3 Tab Items & Rentals di event (`components/events/event-detail.tsx`)
Tiga bagian saja:
1. **Consumable Item** — `EventConsumableTable` (`components/events/event-item-tables.tsx`), tabel editable. Kolom: tanggal, kategori (select dari master kategori barang), nama barang (bebas), qty, satuan (select dari master satuan), budget line (select), nominal. Tombol tambah ada di bagian bawah tabel.
2. **Asset Reservation & Usage** — `EventAssetTable` (`components/events/event-asset-table.tsx`), tabel editable, satu koleksi `assetUsages`. Kolom: asset, qty, biaya (HPP), status, keluar (aktual), kembali (aktual), kondisi. Tidak ada budget line; biaya pemakaian aset langsung masuk HPP. Rencana mulai/selesai disimpan tapi disembunyikan dari tabel. Statusnya: `reserved` → `out` → `returned`, atau `conflict`.
3. **Vendor Rentals** — `SimpleTable` dengan tombol Create Rental di header dan tombol hapus per baris (dengan konfirmasi).

### 4.4 Biaya dan HPP (`lib/event-costing.ts`)
- `budgetLineActual(line, event, rentalOrders)` = `line.actualAmount` + total `event.directCosts` dengan `budgetLineId` itu + total consumable dengan `budgetLineId` itu + total rental dengan `budgetLineId` itu.
- `eventAssetCost(event, assetUsages)` = total `allocatedCost` semua pemakaian aset event, tanpa budget line.
- `eventActual(...)` = jumlah `budgetLineActual` semua budget line + `eventAssetCost`. Dipakai sebagai HPP.
- `applyAssetUsageCosts(usages, assets)` menghitung ulang `allocatedCost` untuk semua usage (urut `outDate`), dipanggil di form dan `saveUsages` event-detail.
- Record Direct Cost memilih budget line yang sudah ada (dibuat manual di tab Budget) dan menyimpan entri di `event.directCosts`. Budget line tidak dibuat otomatis.
- Tab Budget dan Actuals & COGS menampilkan baris sintetis "Pemakaian Aset" (Budget "-") bila event punya usage aset.
- `actualHpp` di event diisi ulang saat tombol Complete Service ditekan (laporan membacanya).
- Tab Budget dan Actuals & COGS sudah memakai angka turunan ini.
- Tab Budget dan Actuals & COGS memakai `SimpleTable` (layout default) di kedua varian, termasuk v2.

### 4.5 Aset (`components/assets/`, `lib/dummy-data/types.ts`)
- `AssetRecord` punya `durasiPakai` (jumlah pemakaian) dan `unitPrice` (opsional).
- Biaya per pemakaian = `acquisitionCost / durasiPakai`, hanya selama jumlah pemakaian sebelumnya belum mencapai durasi. Dihitung ulang setiap kali usage disimpan (form maupun tabel inline event), disimpan di `allocatedCost`.
- Penyusutan (depresiasi) **ditunda**; tidak diubah. Itu akan dibahas lanjutan.
- Impor CSV: tombol "Import Assets (CSV)" di tab Asset List. Kolom: nama aset, kategori, Qty, Unit Price, Durasi Pakai, Nilai Beli. Baris identik di dalam file, dan baris yang sudah ada di daftar, dilewati. Kode aset otomatis `AST001`, dst.
- Cek stok: `markConflicts(usages, assets)` di `lib/event-costing.ts`. Jika total qty yang tumpang-tindih (berdasarkan rencana mulai–selesai) melebihi `asset.quantity`, status jadi `conflict`. Dipanggil dari form dan dari `saveUsages` di event-detail.

### 4.6 Tabel dan UI umum
- `components/common/data-table.tsx`: `autoResetPageIndex: false`. Tanpa ini, pagination selalu kembali ke halaman 1 karena filter dibaca dari URL.
- `components/common/editable-table.tsx`: menerima prop `action` (ditampilkan di baris judul, kanan). Sekarang tidak dipakai lagi oleh tab Items.
- Lebar kolom tabel asset usage sudah diatur ulang; belum dicek di browser.

### 4.7 Lain-lain
- Inventory dihapus dari UI: route `app/(dashboard)/inventory`, `components/inventory`, `components/dashboard/inventory-empty.tsx`, menu sidebar, pencarian header, breadcrumb, tab Inventory di dashboard, bagian Inventory di laporan, baris "Inventory valuation" di pengaturan, koleksi di store.
- Setiap file yang memakai hook sudah diberi `"use client"` di baris pertama.
- Perbaikan bug: nilai kosong dari localStorage menimpa default CoA dan kategori (`restore()` di store).
- Dummy: `assets.ts`, `events.ts`, `finance.ts`, `inventory.ts`, `purchasing.ts` masih ada di `lib/dummy-data/`, tapi tidak dipakai UI. `types.ts` tetap dipakai. Penghapusan file dummy **menunggu konfirmasi user**.

### 4.8 Perubahan 28 Desember 2026 — budget line dan HPP aset
Keputusan user: semua pengeluaran per event harus menempel ke budget line agar terlihat anggaran vs realisasi; budget line dibuat manual dulu (mungkin otomatis nanti); biaya aset sendiri langsung HPP tanpa budget line.

- **Record Direct Cost** (`DirectCostFormSheet`) tidak lagi membuat budget line baru. Field Budget line wajib memilih budget line event yang sudah ada (dibuat lewat Add Budget Line di tab Budget). Entri disimpan di `event.directCosts` (`EventDirectCost`: id, date, budgetLineId, description, amount, notes). Field Cost Status dihapus; Date/Description/Notes sekarang tersimpan.
- **Add Budget Line** (`BudgetLineFormSheet`): Cost Category sekarang wajib.
- **Biaya pemakaian aset** tidak lagi memakai budget line. `AssetUsage.budgetLineId` dihapus dari tipe. `eventAssetCost(event, assetUsages)` menjumlahkan `allocatedCost` semua usage event dan ditambahkan di `eventActual` setelah total budget line.
- **Tabel Asset Reservation & Usage**: kolom Budget Line dihapus, diganti kolom read-only **Biaya (HPP)** (`allocatedCost`). Prop `budgetOptions` dihapus.
- **`applyAssetUsageCosts(usages, assets)`** di `lib/event-costing.ts` menghitung ulang `allocatedCost` untuk semua usage (diurutkan `outDate` lalu `id`; biaya `acquisitionCost / durasiPakai` untuk `durasiPakai` pemakaian pertama yang punya `outDate`). Dipanggil di `AssetUsageFormSheet` dan `saveUsages` di event-detail, sehingga edit inline (tanggal keluar, hapus baris, qty) ikut memperbarui biaya.
- **Tab Budget & Actuals & COGS**: bila event punya usage aset, ditambahkan baris sintetis **"Pemakaian Aset"** (Budget/Revised/Variance "-", Actual = `eventAssetCost`) agar total Actual COGS sama dengan jumlah baris tabel.
- **Kategori biaya**: Jasa Florist = C02 (group service), bukan Rental. Rental Barang = C06 untuk sewa barang (tenda, kursi) dengan Pickup/Return Date.

### 4.9 Edit dan hapus budget line serta direct cost
- Tab Budget memakai `EventBudgetTable` (tabel editable). Kolom Actual dan Variance dihitung dari `budgetLineActual` dan tidak bisa diketik.
- Hapus budget line diblokir bila masih dipakai consumable, direct cost, atau rental. Tombol hapus nonaktif dan tooltip menyebut jumlah entri yang menempel. Tidak ada cascade delete. Aturan ini lewat prop `deleteBlockedBy` di `EditableTable`.
- Tab Actuals & COGS: ringkasan "COGS per Budget Line" (read-only), dan tabel `EventDirectCostTable` yang bisa diedit dan dihapus. Tombol Record Direct Cost tetap membuka form.
- Biaya pemakaian aset sendiri ditampilkan sebagai catatan di bawah tabel Budget, bukan sebagai baris.
- Belum diuji di browser.

---

## 5. Aturan bisnis yang disepakati

- **Pendapatan diakui saat jasa selesai** (`Complete Service`). DP dicatat sebagai liabilitas sampai itu.
- **PDP → HPP** saat jasa selesai. Biaya langsung event masuk PDP saat terjadi.
- **Consumable**: semua barang yang dibeli untuk event dicatat sebagai consumable (tidak ada pemisahan "habis pakai"). Sisa stok consumable belum dihitung sistem. Pilihan "B": biaya langsung dibebankan ke event saat dibeli, tanpa nilai sisa. Modul stok dihapus.
- **Budget line**: dibuat manual per event di tab Budget. Semua pengeluaran per event (direct cost, consumable, rental) wajib menempel ke budget line event. Budget line tidak dibuat otomatis (keputusan 28 Des; mungkin otomatis nanti).
- **Aset**: ada di daftar aset (dari file CSV user). Biaya per pemakaian sampai durasi tercapai, lalu tidak masuk HPP lagi. Biaya pemakaian aset sendiri langsung masuk HPP tanpa budget line.
- **Rental**: biaya masuk HPP sesuai periode sewa. Deposit bukan beban.
- **Diskon influencer**: dicatat di versi kontrak (`discount`), mengurangi pendapatan. Margin dihitung dari pendapatan neto.
- **Biaya operasional umum** (overhead, pemasaran, kantor): level bisnis, bukan event.
- **Penyusutan** tidak dialokasikan ke HPP (ditunda, belum diputuskan lagi).
- **Cost recovery** hanya indikator manajemen; tidak masuk HPP atau jurnal.
- **Direct purchase** (konsumsi pekerja dll.): dicatat sebagai biaya langsung; tipe PO `direct_event` akan diubah menjadi `direct` (dengan atau tanpa event) — **belum dikerjakan**.

---

## 6. Yang belum dikerjakan / menunggu keputusan

1. **Hapus file dummy** di `lib/dummy-data/` (assets, events, finance, inventory, purchasing) — perlu konfirmasi user.
2. **Pindahkan `policy`** dari `master.ts` ke file konfigurasi sendiri.
3. **Pindahkan `reports.ts`** dari `lib/dummy-data/` ke `lib/reports.ts`.
4. **Konversi satuan**: `defaultUnits` belum punya base unit dan faktor konversi. Form Master Data hanya punya field "Conversion Factor" tanpa base unit. Menunggu aturan dari user.
5. **Jurnal otomatis**: transaksi kas, pembelian, pemakaian, dan penyusutan belum membuat jurnal. Jurnal hanya manual. CoA sudah ada (`lib/coa.ts`).
6. **Direct purchase**: rename `direct_event` → `direct`, dan opsi event opsional. Menunggu keputusan user (sudah dibahas, belum diputuskan final).
7. **Penyusutan**: model "per pemakaian" sudah dipakai untuk biaya aset; penyusutan bulanan (`monthlyDepreciation`) masih ada dan ditunda.
8. **Data lama**: rental yang dibuat sebelum budget line wajib tidak punya `budgetLineId`, sehingga tidak masuk biaya; perlu diisi ulang. Pemakaian aset tidak lagi butuh `budgetLineId` (langsung masuk HPP).
9. **Layout v2** masih berbeda (sidebar kiri, tombol aksi di menu titik tiga). Fitur dan tab sudah sama dengan default.
10. **Verifikasi di browser** untuk perubahan hari ini belum dilakukan oleh agent. User sedang menguji sendiri.
11. **Baris identik di CSV** aset: duplikat sudah dibuang saat impor; user menyebut 3 baris identik (Delphinium Smoke Blue, Meja Angpao, Standing Pedestal). Aset dengan nilai 0 ("Delfinum Ungu") dan durasi tidak wajar ("Payung Bali 1.25m" = 120) belum dikonfirmasi.

---

## 7. Perbedaan dengan dokumen lama

- `DOKUMENTASI_FITUR.md` masih menyebut modul Inventory, mutasi stok, dan Gudang/Lapangan. Ini sudah dihapus.
- `DOKUMENTASI_FITUR.md` menyebut penyusutan tidak dialokasikan ke HPP pada rilis awal. Keputusan user sekarang: biaya aset dialokasikan per pemakaian (lihat bagian 5), penyusutan bulanan ditunda.
- `ALUR_EVENT_DARI_CUSTOMER_SAMPAI_CLOSING.md` memakai angka dan alur yang sudah berubah (misalnya persediaan consumable dan HPP dari mutasi stok).
- Dokumen proyek menyebut "moving average" untuk consumable. Keputusan user: harga beli per pembelian, dan saat ini sisa tidak dihitung (opsi B). Ini perlu dicocokkan lagi dengan kebijakan akuntansi.

---

## 8. Sesi 30 Desember 2026 — Devin (agen CLI Cognition)

**Siapa:** Devin, agen command line interaktif dari Cognition (model SWE-2 Flash). Bekerja langsung di working tree; commit & push atas permintaan user.

**Yang dikerjakan:**

1. **Audit dokumen vs kode.** Membaca ulang seluruh dokumen QA (`TEST_LOG*.md`, `IMPROVE_PLAN*.md`, `HANDOFF_*.md` — sekarang di `docs/obsolete/`) dan memverifikasi tiap temuan langsung ke kode. Hasil: 5 temuan P0 masih terbuka, 19 temuan baru BETA-021..039 semuanya masih ada.

2. **Rencana perbaikan P0.** Menulis `docs/obsolete/IMPROVE_PLAN_V2.md` (rencana konkret untuk BETA-022..026) lalu mengimplementasikannya:
   - **BETA-024 (Critical):** `RentalReturnSheet` menolak retur ulang (`status === "returned"` atau `returnDate` terisi); refund deposit dikurangi `alreadyRefunded` dari kas; tombol Record Return disembunyikan untuk rental returned.
   - **BETA-026:** `DepreciationDialog` validasi format periode (`isPeriod`), skip aset yang sudah punya entri untuk periode itu, dan menolak input tidak valid tanpa menutup dialog.
   - **BETA-025:** `deleteRental` di event-detail memblokir hapus bila ada kas `Deposit rental {nomor}`, `Bayar tagihan VB-{nomor}`, atau `billId = auto-vb:rental:{id}`.
   - **BETA-023:** `withPaymentState` memakai `totalPaid = fromCash` (kas satu-satunya sumber; data lama dobel sembuh otomatis); `PaymentFormDialog` hanya menulis `dpReceived`; `markPaidTerm` dihapus.
   - **BETA-022:** `runStageAction` menerima `actionDate`; `recognizedDate`/`cancelledDate` = tanggal pilihan (fallback `eventDate`, bukan hari ini); field tanggal ditambahkan di `StageConfirm` dan `EventV2ActionMenu`.

3. **Perbaikan semua temuan sisanya (BETA-021, 027..039):**
   - **BETA-021:** `updateCollection` selalu `load()` localStorage terbaru sebelum menulis — cache tab tidak lagi menulis ulang snapshot basi (anti-resurrect lintas tab).
   - **BETA-032:** seed `cashAccounts` diisi dari `cashAccounts` di `lib/dummy-data/master.ts` (nama export aktual, bukan `defaultCashAccounts`).
   - **BETA-033:** helper `todayLocal()` baru di `lib/period.ts` (Asia/Jakarta via `Intl.DateTimeFormat`); menggantikan `today()`/`todayIso()`/`toISOString` inline di forms, derive, dan tabel. Satu-satunya `toISOString` tersisa adalah aritmatika `addDays` (sengaja benar).
   - **BETA-029:** `EditableCurrencyCell` commit-on-blur, input bertanda `-` ditolak dengan alert; form Consumable & Direct Cost menolak nominal ≤ 0.
   - **BETA-030:** `AssetFormSheet` menolak kode aset duplikat (case-insensitive).
   - **BETA-031:** `ConsumableFormSheet` memperingatkan (`confirm`) bila nama+tanggal+nominal identik sudah ada. Tabel inline consumable belum punya cek ini.
   - **BETA-028:** `deriveCustomerInvoices` — `dueDate` tidak boleh mendahului tanggal invoice.
   - **BETA-027:** `getEventSummary(db, period, { eventBasis: true })` — kartu By Event menjumlah baris event yang sama dengan tabel; dashboard tetap basis jurnal (default tidak berubah).
   - **BETA-035:** tabel By Event menandai "Revisi setelah selesai: selisih Rp X" bila `contractValue ≠ recognizedRevenue` pada event Completed.
   - **BETA-039:** Finance Transactions & Journals difilter periode header `?period=`; dropdown "Periods" lokal dibatasi ke periode aktif.
   - **BETA-034:** cancel event otomatis menyelesaikan deposit rental `held` — status `returned` + refund penuh ke kas (idempoten). Catatan: Undo Cancel tidak membalik refund otomatis.
   - **BETA-036:** "Tandai semua kembali" membuka dialog tanggal kembali (default `teardownDate`/`eventDate`) + kondisi opsional.
   - **BETA-037:** field baru opsional `EventRecord.budgetTarget` menyimpan target budget user; `budgetBaseline` tetap = total baris (BETA-019); InfoStat menampilkan "Target …" + Alert warning bila total baris melebihi target. Event lama tanpa `budgetTarget` tidak bisa memulihkan target yang sudah tertimpa.
   - **BETA-038:** `VendorPaymentDialog` mewajibkan pilihan rekening (tanpa fallback akun pertama) + konfirmasi bila nominal melebihi saldo rekening per tanggal bayar.

4. **Perbaikan ikutan:** `postedReceiptsForEvent` mengecualikan receipt "Pengembalian deposit …" — refund deposit vendor tidak lagi menggelembungkan `totalPaid`, `paidAmount` invoice, dan `paidBefore` jurnal.

5. **Infrastruktur pendukung:** `schema-form.tsx` — `onSubmit` boleh `return false` agar dialog tetap terbuka saat validasi gagal (sebelumnya selalu tertutup).

6. **Commit & push** (permintaan user): `8173846` (perbaikan kode, 15 file, +418/−106) dan `9c393fe` (pemindahan dokumen ke `docs/obsolete/`: `IMPROVE_PLAN*.md`, `TEST_LOG*.md`, `HANDOFF_*.md`, `screenshots/`).

**Verifikasi:** `node node_modules/typescript/bin/tsc --noEmit -p .` bersih — hanya error `app/layout.tsx(39,50) LayoutProps` bawaan `.next` yang sudah ada sebelumnya. Belum diuji di browser; skenario retest U-20..U-38 ada di `docs/obsolete/IMPROVE_PLAN.md` §8.4.

**Sisa terbuka:**
- **BETA-018:** tombol Export di Reports masih `SectionAction` tanpa `onClick` (inert).
- **BETA-014/015:** cetak dokumen & CRM — tetap ditunda owner.
- **Data lama test-3** masih mengandung artefak korup (refund RO202612001 ganda, deposit RO202612008 ganda, depresiasi Okt ganda, Kas Kecil −Rp 10 jt) yang tidak sembuh sendiri; `totalPaid` dan `dueDate` invoice sudah self-heal via `prepareDb`.
- **Poin di bagian 6 yang sudah tidak berlaku:** butir 5 (jurnal otomatis) sudah dikerjakan di commit `c9727b8`; butir 8 sebagian tertutup oleh perbaikan BETA-023/024/025.

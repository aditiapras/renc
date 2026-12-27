# Catatan Kerja — Rencana Dekorasi

Tanggal catatan: 27 Desember 2026.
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
- `RentalFormSheet` dan `AssetUsageFormSheet` punya field Budget line.
- `OpnameApprovalDialog` sudah dihapus bersama modul stok. Form yang tersisa (misalnya `RentalReturnSheet`, `ReversalDialog`) menerima ID lewat prop.
- `RentalReturnSheet`, `ReversalDialog`, `OpnameApprovalDialog` (dihapus), dan lainnya menerima ID lewat prop.

### 4.3 Tab Items & Rentals di event (`components/events/event-detail.tsx`)
Tiga bagian saja:
1. **Consumable Item** — `EventConsumableTable` (`components/events/event-item-tables.tsx`), tabel editable. Kolom: tanggal, kategori (select dari master kategori barang), nama barang (bebas), qty, satuan (select dari master satuan), budget line (select), nominal. Tombol tambah ada di bagian bawah tabel.
2. **Asset Reservation & Usage** — `EventAssetTable` (`components/events/event-asset-table.tsx`), tabel editable, satu koleksi `assetUsages`. Kolom: asset, budget line, qty, status, keluar (aktual), kembali (aktual), kondisi. Rencana mulai/selesai disimpan tapi disembunyikan dari tabel. Statusnya: `reserved` → `out` → `returned`, atau `conflict`.
3. **Vendor Rentals** — `SimpleTable` dengan tombol Create Rental di header dan tombol hapus per baris (dengan konfirmasi).

### 4.4 Biaya dan HPP (`lib/event-costing.ts`)
- `budgetLineActual(line, event, assetUsages, rentalOrders)` = `line.actualAmount` (biaya langsung manual) + total consumable dengan `budgetLineId` itu + total `allocatedCost` pemakaian aset dengan `budgetLineId` itu + total rental dengan `budgetLineId` itu.
- `eventActual(...)` = jumlah dari semua budget line. Dipakai sebagai HPP.
- `actualHpp` di event diisi ulang saat tombol Complete Service ditekan (laporan membacanya).
- Tab Budget dan Actuals & COGS sudah memakai angka turunan ini.
- Tab Budget dan Actuals & COGS memakai `SimpleTable` (layout default) di kedua varian, termasuk v2.

### 4.5 Aset (`components/assets/`, `lib/dummy-data/types.ts`)
- `AssetRecord` punya `durasiPakai` (jumlah pemakaian) dan `unitPrice` (opsional).
- Biaya per pemakaian = `acquisitionCost / durasiPakai`, hanya selama jumlah pemakaian sebelumnya belum mencapai durasi. Dihitung saat `outDate` diisi, disimpan di `allocatedCost`.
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

---

## 5. Aturan bisnis yang disepakati

- **Pendapatan diakui saat jasa selesai** (`Complete Service`). DP dicatat sebagai liabilitas sampai itu.
- **PDP → HPP** saat jasa selesai. Biaya langsung event masuk PDP saat terjadi.
- **Consumable**: semua barang yang dibeli untuk event dicatat sebagai consumable (tidak ada pemisahan "habis pakai"). Sisa stok consumable belum dihitung sistem. Pilihan "B": biaya langsung dibebankan ke event saat dibeli, tanpa nilai sisa. Modul stok dihapus.
- **Aset**: ada di daftar aset (dari file CSV user). Biaya per pemakaian sampai durasi tercapai, lalu tidak masuk HPP lagi.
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
8. **Data lama**: pemakaian aset dan rental yang dibuat sebelum budget line wajib tidak punya `budgetLineId`, sehingga tidak masuk biaya. Perlu diisi ulang lewat tabel.
9. **Layout v2** masih berbeda (sidebar kiri, tombol aksi di menu titik tiga). Fitur dan tab sudah sama dengan default.
10. **Verifikasi di browser** untuk perubahan hari ini belum dilakukan oleh agent. User sedang menguji sendiri.
11. **Baris identik di CSV** aset: duplikat sudah dibuang saat impor; user menyebut 3 baris identik (Delphinium Smoke Blue, Meja Angpao, Standing Pedestal). Aset dengan nilai 0 ("Delfinum Ungu") dan durasi tidak wajar ("Payung Bali 1.25m" = 120) belum dikonfirmasi.
12. **Konstanta status rental** yang tidak dipakai masih ada di `event-item-tables.tsx`. Bisa dibersihkan.

---

## 7. Perbedaan dengan dokumen lama

- `DOKUMENTASI_FITUR.md` masih menyebut modul Inventory, mutasi stok, dan Gudang/Lapangan. Ini sudah dihapus.
- `DOKUMENTASI_FITUR.md` menyebut penyusutan tidak dialokasikan ke HPP pada rilis awal. Keputusan user sekarang: biaya aset dialokasikan per pemakaian (lihat bagian 5), penyusutan bulanan ditunda.
- `ALUR_EVENT_DARI_CUSTOMER_SAMPAI_CLOSING.md` memakai angka dan alur yang sudah berubah (misalnya persediaan consumable dan HPP dari mutasi stok).
- Dokumen proyek menyebut "moving average" untuk consumable. Keputusan user: harga beli per pembelian, dan saat ini sisa tidak dihitung (opsi B). Ini perlu dicocokkan lagi dengan kebijakan akuntansi.

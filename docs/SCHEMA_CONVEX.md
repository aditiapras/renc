# Schema Convex — Rencana Dekorasi

Tanggal: 30 Desember 2026.
File schema: `convex/schema.ts`.
Deployment: project Convex **rencana-dekorasi**, dev deployment `dapper-trout-345`
(URL di `.env.local`: `NEXT_PUBLIC_CONVEX_URL`).

> Penting: deployment ini **beda** dengan repo `C:\Proj\rencana` (SaaS Project &
> Finance), yang memakai project `rencana-saas` / `hidden-falcon-870`. Jangan
> menukar `.env.local` antar repo — tabelnya akan bertabrakan.

## 1. Gambaran besar

Schema ini adalah **cermin 1:1 dari localStorage `renc:db:v1`** yang dipakai
aplikasi sekarang (`lib/store/index.ts` + `lib/dummy-data/types.ts`): 26 tabel
Convex untuk 27 koleksi store (koleksi `users` ditunda menunggu auth, `policy`
jadi `settings`). Field-nya sama. Tujuannya: migrasi data lama bisa langsung
1:1, dan FE bisa beralih dari `useCollection` ke `useQuery` tanpa mengubah
bentuk data.

Convex menambah dua field otomatis di setiap dokumen:

- `_id` — ID internal Convex (untuk `ctx.db.get/patch/delete`).
- `_creationTime` — timestamp pembuatan (untuk ordering & pagination).

Field `id` (string) di tiap dokumen adalah **ID bisnis** yang sudah dipakai
di seluruh aplikasi: route `/events/[id]`, referensi `eventId`, `vendorId`,
dll. Semua referensi antar-tabel tetap string ID bisnis yang sama seperti di
localStorage — bukan `v.id()` Convex — supaya tidak perlu pemetaan ulang saat
migrasi.

## 2. Konvensi yang dipakai

| Aspek | Pilihan | Alasan |
| --- | --- | --- |
| ID dokumen | field `id: string` + `_id` Convex | parity dengan data & route yang ada |
| Referensi | string `id` bisnis (`eventId`, `accountId`, …) | migrasi 1:1, kode lama tetap jalan |
| Uang | `v.number()` (IDR, 2 desimal) | sama dengan `round2` di kode sekarang |
| Data turunan | tetap ada tabelnya, baris `auto:` tidak disimpan | entri manual disimpan; hasil hitung diambil dari fungsi |
| Array anak | embedded di dokumen induk (`budgetLines`, `lines`, dst.) | sama seperti localStorage; cocok untuk ukuran data app ini |
| Index | `by_appId` untuk lookup by `id` bisnis, plus index per foreign key/tanggal/status | `by_id` adalah nama reserved di Convex, makanya `by_appId` |

## 3. Peta tabel per kelompok

### 3.1 Pengaturan

| Tabel | Fungsi |
| --- | --- |
| `settings` | Singleton berisi `PolicySettings` (dulu koleksi `policy`): mata uang IDR, timezone, ambang kapitalisasi, aturan DP/penyusutan/pengakuan pendapatan. Satu dokumen saja — function membacanya sebagai satu dokumen (mis. `.first()`). |

> Tabel `users` **sengaja belum dibuat** (keputusan Bos, 30 Des): pengguna &
> peran akan menyusul bersama integrasi auth, karena bentuknya akan mengikuti
> provider auth yang dipilih.

### 3.2 Master data (relatif statis, dipakai ulang banyak tabel)

| Tabel | Fungsi |
| --- | --- |
| `customers` | Data pelanggan (nama, telepon, email, alamat, avatar). |
| `vendors` | Vendor (florist, tenda, rental, transport, crew, dst.) + `openingPayable` (utang awal). |
| `locations` | Lokasi gudang/event (`warehouse`/`event`). |
| `units` | Satuan barang (ikat, buah, roll, …) + `baseUnitId`/`conversionFactor` untuk konversi nanti. |
| `costCategories` | Kategori biaya C01–C08 dengan `group` (consumable, labor, service, rental, transport, overhead, asset). |
| `itemCategories` | Kategori barang consumable (Fresh Flower, Kain, Lakban, …). |
| `cashAccounts` | Rekening kas/bank + `openingBalance` untuk jurnal saldo awal. |
| `ledgerAccounts` | Chart of Accounts (CoA): 22 akun `1100`–`6500` dengan `type` dan `normalBalance`. ID seperti `acchpp`, `accpiutang` dipakai jurnal — jangan diubah. |

### 3.3 Event (pusat bisnis)

| Tabel | Fungsi |
| --- | --- |
| `events` | Satu baris per event pernikahan/engagement. Paling kompleks: menanam `contractVersions` (revisi kontrak + diskon), `paymentTerms` (termin DP/pelunasan), `budgetLines` (anggaran vs realisasi per kategori), `consumables` (biaya bahan per event), `directCosts` (biaya langsung), `activities` (riwayat), dan `requirements` (legacy, sudah tidak dipakai UI). Status ganda: `operationalStatus` (alur event), `costReviewStatus`, `paymentStatus`, `postingStatus`. |

Field `events` yang **diturunkan, jangan ditulis manual**:

- `totalPaid` — selalu dihitung dari `cashTransactions` (BETA-023).
- `actualHpp` — untuk event yang revenue-nya sudah diakui, selalu = total biaya aktual.
- `budgetBaseline` — selalu = total `baselineAmount` budget lines (BETA-019).
- `paymentTerms[].status` — diturunkan dari realisasi pembayaran.

### 3.4 Aset & pemakaian

| Tabel | Fungsi |
| --- | --- |
| `assets` | Aset reusable (meja, pedestal, tenda, dll.). Ada `class` (`fixed_asset`/`operational`), `tracking` (`unit`/`lot` + `serialUnits`), nilai beli, `residualValue`, `usefulLifeMonths`, dan `durasiPakai` (jumlah pakai untuk alokasi HPP per pemakaian). |
| `assetUsages` | Pemakaian aset per event (dulu `assetReservations` + record usage digabung). Status `reserved → out → returned`, plus `conflict` bila qty tumpang tindih melebihi stok. `allocatedCost` diturunkan `applyAssetUsageCosts`. |
| `maintenanceJobs` | Perawatan/perbaikan aset, bisa terkait event. |
| `depreciationEntries` | Entri penyusutan bulanan per aset per periode (jurnal `depreciation` menumpuknya per periode). |
| `recoveryTargets` | Target cost recovery per aset (tarif per pakai, progress %). **Semua angka kemajuan diturunkan dari `assetUsages`** — hanya `targetAmount`, `targetUses`, `tariffPerUse` yang diinput. Tanpa field `id`: kunci alaminya `assetId`. |

Field `assets` yang **diturunkan**: `bookValue` (= acquisitionCost − accumulatedDepreciation) dan `monthlyDepreciation`.

### 3.5 Pembelian, penerimaan, rental

| Tabel | Fungsi |
| --- | --- |
| `purchaseOrders` | PO vendor: `consumable`, `asset`, `service`, atau `direct_event`. `lines[]` embedded. |
| `receipts` | Penerimaan barang dari PO/vendor. Status `received → accrued → billed`; `billedDate` memicu reklasifikasi akrual→utang (BETA-046). |
| `rentalOrders` | Sewa vendor per event + `deposit`/`depositStatus` (held/returned/deducted/applied) dan `beforeCancel` untuk undo pembatalan. |

### 3.6 Keuangan (transaksi kas & timbal-balik)

| Tabel | Fungsi |
| --- | --- |
| `cashTransactions` | Semua mutasi kas/bank: `receipt`, `payment`, `transfer`, `capital`, `dividend`. Tabel paling sibuk — sumber kebenaran `totalPaid`, status tagihan, dan sebagian besar jurnal otomatis. |
| `customerInvoices` | Invoice/piutang customer per event yang revenue-nya diakui. `paidAmount`/`status` diturunkan dari kas. |
| `customerDeposits` | DP customer per event (`open`/`applied`/`forfeited`). |
| `vendorBills` | Utang vendor: manual + turunan dari rental, direct cost, consumable, dan receipt billed. `paidAmount`/`status` diturunkan dari kas. |
| `vendorDeposits` | Deposit/jaminan ke vendor (`held`/`returned`/`deducted`/`applied`). |
| `bankStatementLines` | Mutasi rekening koran untuk rekonsiliasi; `matchedTransactionIds` menaut ke `cashTransactions`. |

Kelima tabel `*Bills/*Deposits/*Invoices` adalah **campuran**: baris `auto:`
di localStorage adalah hasil derivasi (jangan diimpor), baris manual
(`auto` bukan true / id tidak berprefix `auto-`) adalah data sungguhan.

### 3.7 Akuntansi

| Tabel | Fungsi |
| --- | --- |
| `journalEntries` | Jurnal double-entry. `lines[]` embedded (debit/kredit per `accountId` + salinan `accountCode`/`accountName`). `sourceType`+`sourceId` menaut ke sumber (receipt, payment, service, dll.); index `by_source` untuk lookup idempoten. |
| `accountingPeriods` | Periode akuntansi `YYYY-MM` dengan status `Open`/`Closed` + checklist tutup buku. Periode Closed mengunci jurnal otomatis. |

## 4. Field "jangan ditulis manual"

Ringkasan field yang selalu dihitung ulang dari tabel lain (di localStorage
dikerjakan `prepareDb` di `lib/derive.ts`; di Convex akan dikerjakan fungsi):

- `events.totalPaid`, `events.actualHpp` (event recognized), `events.budgetBaseline`, `events.paymentTerms[].status`
- `assets.bookValue`, `assets.monthlyDepreciation`
- `assetUsages.allocatedCost`, `assetUsages.status` (normalisasi lifecycle)
- `recoveryTargets.actualUses/accumulatedRecovery/remaining/progressPercent/status`
- `vendorBills/vendorDeposits/customerInvoices/customerDeposits` baris `auto:` + `paidAmount`/`status`
- `journalEntries` baris `auto:` (dari `deriveJournalsFromTransactions`)
- `cashAccounts.openingPeriod/openingDate` (diturunkan dari aktivitas paling awal)

## 5. Yang sengaja TIDAK ada

- `consumableItems`, `inventoryMovements`, `stockOpnames`, `assetReservations` — modul stok sudah dihapus dari aplikasi (lihat `docs/CATATAN_KERJA.md`).
- `users` — ditunda sampai integrasi auth; bentuk tabelnya akan mengikuti provider auth.
- `requirements` di events tetap ada sebagai field opsional hanya untuk parity data lama; form-nya sudah dihapus.
- Tidak ada `orgId`/multi-tenant — aplikasi ini single-business.
- Tidak ada `createdAt`/`updatedAt` — model localStorage tidak punya; bisa ditambah nanti bila perlu audit.

## 6. Belum dikerjakan (langkah berikutnya)

1. **Functions** (`convex/*.ts`): query/mutation pengganti `useCollection`/`updateCollection`, plus port `lib/derive.ts` untuk data turunan.
2. **Auth**: Convex Auth + tabel `users`/profil dengan peran (`owner`, `event_admin`, `warehouse`, `finance`, `auditor`) untuk otorisasi.
3. **Migrasi data**: import `renc:db:v1` → tabel (lewati baris `auto:` turunan).
4. **FE wiring**: `ConvexProvider` di `app/layout.tsx` + `NEXT_PUBLIC_CONVEX_URL` (sudah ada).

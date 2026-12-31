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
- `budgetLines[].actualTotal` — total aktual per baris (= `actualAmount` input
  manual + `directCosts` + `consumables` + `rentalOrders` baris itu), padanan
  `budgetLineActual` di klien (BETA-057). `actualAmount` sendiri tetap input
  manual — jangan ditimpa derive.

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

- `events.totalPaid`, `events.actualHpp` (event recognized), `events.budgetBaseline`, `events.paymentTerms[].status`, `events.budgetLines[].actualTotal`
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

## 6. Functions tahap 1 (sudah ada)

Functions query/mutation untuk master data + events sudah dibuat dan ter-push
ke dev `dapper-trout-345`. Pola per koleksi: `list`, `get` (by `id` bisnis via
index `by_appId`), `create`, `update`, `remove` — dipanggil sebagai
`api.<file>.<fn>` (mis. `api.events.list`).

| File | Koleksi | Catatan |
| --- | --- | --- |
| `convex/customers.ts` | `customers` | `remove` menolak bila masih dirujuk events/invoices/deposits/kas. |
| `convex/vendors.ts` | `vendors` | `code` unik; `list` bisa filter `category`. |
| `convex/locations.ts` | `locations` | `code` unik; `list` bisa filter `type`. |
| `convex/units.ts` | `units` | `baseUnitId` divalidasi ada & bukan diri sendiri; `conversionFactor` > 0. |
| `convex/costCategories.ts` | `costCategories` | `code` unik; `list` bisa filter `group`. |
| `convex/itemCategories.ts` | `itemCategories` | `code` unik. |
| `convex/cashAccounts.ts` | `cashAccounts` | `code` unik; `openingBalance` boleh negatif. |
| `convex/ledgerAccounts.ts` | `ledgerAccounts` | `code` unik; `list` bisa filter `type`. |
| `convex/settings.ts` | `settings` | Singleton: `get` (`.first()`) + `update` (upsert). Hanya `timezone` & `capitalizationThreshold` yang bisa diubah. |
| `convex/events.ts` | `events` | Lihat catatan di bawah. |

Konvensi functions:

- `id` opsional di `create` — server generate `newId(prefix)`; untuk events
  default `id = code` (parity route `/events/[id]`).
- `code` wajib & unik untuk koleksi berkode; `id` selalu dicek unik.
- `update` = patch parsial (field yang tidak dikirim tidak berubah);
  `undefined` pada field opsional menghapus field.
- `remove` menolak (ConvexError) bila dokumen masih dirujuk lewat index FK.
  Referensi embedded (mis. `budgetLines[].categoryId`,
  `journalEntries.lines[].accountId`) belum dicek — menyusul tahap derive.
- `events.create/update` memvalidasi: customer ada, `code` unik, nominal
  (`contractValue`, amounts) ≥ 0, `paymentTerms/consumables/directCosts.amount`
  > 0, `budgetLines[].categoryId` ada di `costCategories`, `budgetLineId` child
  arrays ada di budgetLines event, `vendorId` opsional ada di `vendors`.
- `events`: `customerName` & `budgetBaseline` dihitung server; `id` di dalam
  array nested (`pt`, `cv`, `bl`, `req`, `cons`, `dc`, `act`) diisi otomatis
  bila kosong; `paymentTerms[].status` digabung dengan status lama per `id`.
- Semua functions saat ini PUBLIC (tanpa auth) — guard peran menyusul bersama
  tabel `users` di tahap auth.

## 6b. Functions tahap 2 (sudah ada)

Functions untuk aset, pembelian/rental, keuangan, dan akuntansi — sudah
ter-push ke dev `dapper-trout-345` dan lolos uji round-trip HTTP 77/77.
Konvensi sama dengan tahap 1 (`list`/`get`/`create`/`update`/`remove`,
`id` bisnis via `by_appId`, `newId(prefix)` default).

| File | Koleksi | Catatan |
| --- | --- | --- |
| `convex/assets.ts` | `assets` | `code` unik case-insensitive; `monthlyDepreciation`/`bookValue` SELALU diturunkan server; `remove` menolak bila masih dirujuk usages/maintenance/target/depreciation. |
| `convex/assetUsages.ts` | `assetUsages` | `allocatedCost` + status `conflict` dihitung server per aset (`lib/costing.ts`, port `applyAssetUsageCosts`+`markConflicts`); tiap create/update/remove memicu hitung ulang + `syncRecoveryTarget`. |
| `convex/maintenanceJobs.ts` | `maintenanceJobs` | CRUD biasa; `assetId`/`eventId` opsional divalidasi. |
| `convex/depreciation.ts` | `depreciationEntries` | `runDepreciation(period)` = DepreciationDialog: satu entri per aset per periode (idempoten), menolak periode Closed, membatasi akumulasi ≤ cost−residual. `remove` membalik `accumulatedDepreciation`/`bookValue` aset. Tidak ada create/update manual. |
| `convex/recoveryTargets.ts` | `recoveryTargets` | Satu baris per `assetId` (tanpa `id` bisnis); `upsert` menimpa; field kemajuan SELALU diturunkan dari `assetUsages` (`lib/recovery.ts`). |
| `convex/purchaseOrders.ts` | `purchaseOrders` | `number` default `PO<YYYYMM><seq>`; `lines[].total` & `total` dihitung server; `getByNumber`. |
| `convex/receipts.ts` | `receipts` | `number` default `RC<YYYYMM><seq>`; create menautkan PO (vendor harus sama, `eventId` fallback dari PO, status PO→`received` bila belum `paid`); `markBilled` = ReceiptBillDialog (receipt→billed + PO→billed). |
| `convex/rentalOrders.ts` | `rentalOrders` | `number` default `RO<YYYYMM><seq>`; create sekalian insert `cashTransactions` payment `Deposit rental {number}` bila `deposit`>0; `returnRentalOrder` = RentalReturnSheet (status→returned, depositStatus, refund kas `Pengembalian deposit rental {number}` — retur hanya boleh sekali). |
| `convex/cashTransactions.ts` | `cashTransactions` | `list` paginasi + filter index/`filter()`; transfer wajib `toAccountId` beda dari sumber + `transferFee`>0 menghasilkan baris fee terpisah; `cashFlowCategory` diturunkan dari `type`; `remove` menolak status `posted` (koreksi via status `reversed`). |
| `convex/customerInvoices.ts` | `customerInvoices` | `customerId` diturunkan dari event; `paidAmount`/`status` dikelola `financeOps.allocateCustomerPayment`; baris `auto-ci:` dilindungi. |
| `convex/customerDeposits.ts` | `customerDeposits` | `customerId` diturunkan dari event; `appliedAmount`/`status` dikelola alokasi; baris `auto-cd:` dilindungi. |
| `convex/vendorBills.ts` | `vendorBills` | `number` unik; `paidAmount`/`status` dikelola `financeOps.payVendorBill`; baris `auto-vb:` dilindungi. |
| `convex/vendorDeposits.ts` | `vendorDeposits` | CRUD manual; `rentalOrderId` opsional (vendor harus sama); baris `auto-vd:` dilindungi. |
| `convex/bankStatementLines.ts` | `bankStatementLines` | `importLines` untuk import massal (parity BankImportDialog); `matchedTransactionIds` bebas diisi. |
| `convex/journalEntries.ts` | `journalEntries` | `create` = ManualJournalSheet (`sourceType` manual/opening; baris balance wajib, `accountCode/Name` disalin dari CoA, nomor `J<YYYYMM><seq pad4>`); menolak periode Closed; `reverse` = ReversalDialog (asal→Reversed+`reversedBy`, entri baru `sourceType:"reversal"` debit/kredit tertukar, nomor `REV<YYYYMM><seq pad3>`); `remove` hanya untuk non-`auto:`. |
| `convex/accountingPeriods.ts` | `accountingPeriods` | `upsert`/`close`/`reopen`/`remove`; `close` mengisi `closedAt` + checklist done; `isClosedPeriod` (`lib/finance.ts`) mengunci `journalEntries.create` & `runDepreciation`. |
| `convex/financeOps.ts` | lintas tabel | `payVendorBill` (VendorPaymentDialog), `allocateCustomerPayment` (PaymentAllocationSheet ke invoice/deposit), `recordCustomerPayment` (DP→`events.dpReceived` / pelunasan), `recordVendorDeposit` (VendorDepositDialog). Semua atomik + idempotent via arg `id` opsional. |
| `convex/lib/finance.ts` | helper | `isPeriod`/`requirePeriod`/`periodOfDate`/`yyyymmOf`/`isClosedPeriod`/`nextSequentialNumber`/`existingNumbers`/`nextJournalNumber` — port `lib/period.ts`, `lib/journal.ts`, `nextNumber` forms. |
| `convex/lib/costing.ts` | helper | Port `applyAssetUsageCosts`+`markConflicts` per-asset (`computeUsagePatches`). |
| `convex/lib/recovery.ts` | helper | `syncRecoveryTarget` — dipanggil mutation `assetUsages` & nanti derive tahap 3. |

Catatan tahap 2:

- Field turunan yang dihitung server: `assets.monthlyDepreciation/bookValue`,
  `assetUsages.allocatedCost/status`, `recoveryTargets.*` kemajuan,
  `customerInvoices.customerId`, `customerDeposits.customerId`,
  `cashTransactions.cashFlowCategory`, `journalEntries.lines[].accountCode/Name`.
  (`vendorBills/customerInvoices` `paidAmount/status` tahap 2 hanya nilai
  sementara — sejak tahap 3 sumber kebenaran tunggal adalah `derive.sync`,
  lihat §6c.)
- `today()` (`lib/common.ts`) kini pakai zona `Asia/Jakarta` (bukan UTC) untuk
  tanggal dokumen/nomor urut.
- `remove` dokumen keuangan longgar demi parity localStorage & pembersihan data
  uji: `cashTransactions` hanya menolak `posted`; bills/invoices/deposits/jurnal
  manual boleh dihapus (baris `auto:*` tetap dilindungi). Idealnya produksi
  memakai reversal/void — dievaluasi ulang saat tahap auth.
- `journalEntries`/`accountingPeriods` dapat `remove` (parity localStorage +
  cleanup uji); jurnal `auto:` tetap tidak bisa dihapus.

## 6c. Functions tahap 3 (sudah ada)

Mesin derivasi — parity `prepareDb`/`lib/derive.ts` + `lib/event-costing.ts`.
Sudah ter-push ke dev `dapper-trout-345`; parity diverifikasi byte-identik
terhadap `lib/derive.ts` pada dataset dummy + fixture edge-case, dan uji
round-trip HTTP 37/37.

| File | Isi | Catatan |
| --- | --- | --- |
| `convex/lib/coa.ts` | `DEFAULT_LEDGER_ACCOUNTS` | Port `defaultLedgerAccounts` — CoA bawaan untuk fallback look-up & merge. |
| `convex/lib/eventCosting.ts` | helper murni | Port `lib/event-costing.ts`: `budgetLineActual`, `eventAssetCost`, `eventExtraCosts`, `eventActual`, `applyAssetUsageCosts`, `markConflicts`, `roundedEventActual`, `normalizeAssetForBooks`. |
| `convex/lib/derive.ts` | `prepareDb(db)` | Port penuh `lib/derive.ts` (1354 baris): normalisasi kas (opening→jurnal), `withPaymentState` (totalPaid/status termin BETA-023/044), budgetBaseline (BETA-019), status usage/rental, `deriveVendorBills/VendorDeposits/CustomerInvoices/CustomerDeposits/RecoveryTargets`, `deriveJournalsFromTransactions` (aturan deskripsi, periode Closed, auto Reversed, nomor `J<YYYYMM>` pad4). |
| `convex/lib/deriveSync.ts` | `syncDerived(ctx)` | Tulis-balik `prepareDb` ke database: patch field turunan materialized (events, assetUsages, assets, cashAccounts, rentalOrders, recoveryTargets), merge CoA default, rekonsiliasi baris `auto:*` (insert/patch/delete) + jurnal auto. Idempoten — sync kedua nol tulisan. |
| `convex/derive.ts` | `derive.sync` | Mutation publik tanpa arg — entrypoint untuk FE memicu hitung ulang setelah mutation yang mengubah input derive. Return `{inserted, patched, deleted}`. |
| `convex/eventActions.ts` | `stage`, `reviseContract` | Port `runStageAction` + `ContractFormSheet`. `stage`: confirm/undoConfirm/complete/undoComplete/closeReview/reopenReview/cancel/undoCancel — termasuk settle deposit rental saat cancel (snapshot `beforeCancel`, refund kas `Pengembalian deposit rental {number}`, ref `event-cancel-refund`) dan restore + reversal jurnal `REV*` saat undoCancel. `reviseContract`: versi kontrak baru (BETA-007 — setelah Completed recognizedRevenue tetap, selisih jadi aktivitas). Keduanya menjalankan `syncDerived` dalam transaksi yang sama. |

Konvensi & perubahan perilaku tahap 3:

- **Satu sumber kebenaran**: `paidAmount`/`status`/`appliedAmount` di
  vendorBills, customerInvoices, customerDeposits, vendorDeposits + baris
  `auto:*` selalu ditulis ulang `derive.sync` dari `cashTransactions` dkk.
  Patch sementara di `financeOps`/mutasi CRUD tetap ada (konsistensi langsung
  pasca-mutation) dan akan ditimpa nilai derivasi pada sync berikutnya.
- **Kontrak FE**: setelah mutation apa pun yang mengubah input derive
  (`cashTransactions`, `events`, `rentalOrders`, `receipts`, `assets`,
  `assetUsages`, `purchaseOrders`, `depreciationEntries`, `accountingPeriods`,
  `cashAccounts`, `vendorBills`, `customerInvoices`, `customerDeposits`,
  `vendorDeposits`, `ledgerAccounts`), panggil `api.derive.sync` — parity
  `prepareDb` di `updateCollection` localStorage. `eventActions` sudah sync
  internal.
- `events.update` menolak perubahan `operationalStatus` (wajib lewat
  `eventActions.stage`) dan `contractValue` saat Completed (wajib lewat
  `eventActions.reviseContract`, BETA-007).
- Guard hapus kini mengecualikan baris turunan (`isDerivedId`): `events.remove`,
  `customers.remove`, `vendors.remove`, `rentalOrders.remove` tidak lagi
  terblokir referensi `auto-vb:`/`auto-vd:`/`auto-ci:`/`auto-cd:`/`auto:` —
  barisnya hilang sendiri saat sync.
- `journalEntries.create` jatuh ke CoA default bila `ledgerAccounts` belum
  terisi (parity `lib/coa.ts`).
- Jurnal `auto:` berstatus `Reversed` tidak pernah dihapus/ditulis ulang sync
  (jejak audit, parity `manualJournals`).

## 7. Belum dikerjakan (langkah berikutnya)

1. ~~**Derive**~~: selesai tahap 3 — lihat §6c.
2. **Auth**: Convex Auth + tabel `users`/profil dengan peran (`owner`, `event_admin`, `warehouse`, `finance`, `auditor`) untuk otorisasi.
3. ~~**Migrasi data**~~: dibatalkan atas keputusan Bos — BETA uji end-to-end dengan data fresh.
4. **FE wiring**: `ConvexProvider` di `app/layout.tsx` + `NEXT_PUBLIC_CONVEX_URL` (sudah ada) + ganti `useCollection`/`updateCollection` per halaman (panggil `api.derive.sync` setelah mutation input — lihat §6c).

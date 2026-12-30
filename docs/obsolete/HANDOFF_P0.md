# Handoff P0 — Perbaikan Keuangan Rencana Dekorasi

Status per 30 Des 2026. Tidak ada commit/push. Semua perubahan ada di working tree. Tidak ada server ingest, tidak ada penyalinan/ubahan data owner (verifikasi browser read-only).

## Konteks singkat

- Data tersimpan di `localStorage` (`renc:db:v1`) lewat `lib/store/index.ts`. Store mulai dari **kosong**, jadi laporan sempat Rp 0 karena transaksi tidak menghasilkan jurnal. Sekarang setiap aksi uang memanggil `lib/journal.ts`.
- `prepareDb(db)` di `lib/derive.ts` adalah satu pintu derivasi: selain jurnal/tagihan/invoice/deposit, kini juga menormalkan status pemakaian aset, `allocatedCost`, `monthlyDepreciation`/`bookValue` aset, `budgetBaseline` event, `actualHpp` event recognized, dan `recoveryTargets`. Semua idempoten dan dihitung ulang tiap baca/tulis.
- Validasi: `node node_modules/typescript/bin/tsc --noEmit -p .` bersih (sisa error hanya `.next/types` route inventory lama, sudah ada sebelumnya). Diverifikasi di browser pada data owner (periode November 2026) — angka di bagian bawah.

## Update 30 Des 2026 — Batch BETA lanjutan (selesai ditulis)

File yang disentuh BE batch ini: `lib/derive.ts`, `lib/event-costing.ts`, `lib/dummy-data/types.ts`, `lib/dummy-data/reports.ts`, `components/forms/forms.tsx`, `components/finance/finance-sections.tsx`, `components/assets/assets-sections.tsx` (satu baris `initialValues` untuk field `unitPrice`).

### BETA-003/004/013 — Status pemakaian aset & pembatalan (inti selesai)

- `normalizeAssetUsageStatuses` (private, `lib/derive.ts`, dipanggil `prepareDb`):
  - `returnDate` terisi → `returned` (menang atas segalanya).
  - Event `Completed`/`Cancelled` → baris non-returned otomatis `returned` + `statusBeforeRelease` menyimpan status semula; `undoComplete`/`undoCancel` memulihkan status semula karena event kembali aktif.
  - `reserved` + `outDate` terisi → `out`.
- `rentalOrders` milik event `Cancelled` dinormalkan ke `returned` di `prepareDb` (pulih sendiri saat undo).
- `markConflicts` + `applyAssetUsageCosts` kini jalan global di `prepareDb` untuk semua usage, bukan hanya saat form.
- Sisa: field `forfeitedWip` dan baris laporan pembatalan belum dibuat (butuh keputusan akun beban).

### BETA-005/016 — Deposit vendor (inti selesai)

- `deriveVendorDeposits` kini menurunkan deposit dari `rentalOrders`: baris `auto-vd:rental:{orderId}` dibuat bila `deposit > 0` dan tidak ada transaksi kas `Deposit rental {nomor}` / deposit manual yang menautinya. Status mengikuti `rental.depositStatus` (held/deducted/returned/applied) → live sinkron dengan settlement.
- `VendorDepositDialog` (`forms.tsx`): field `rentalOrderId` opsional; bila dipilih, transaksi kas ditulis dengan deskripsi `Deposit rental {nomor}` agar tertaut ke order (sebelumnya `Deposit vendor {nama}` → tidak tertaut & bisa dobel). Dialog **tidak lagi** menambah `rental.deposit`/`depositStatus` — itu nilai kontraktual, bukan pembayaran.
- `RentalReturnSheet` sudah menyimpan `returnDate`, `depositDeduction`, `depositStatus`; refund deposit → kas masuk + jurnal kas/jaminan (sudah ada).
- Sisa: return per-baris/qty (`partially_returned`) belum ada.

### BETA-006 — Pembayaran, DP, piutang (inti selesai)

- `withPaymentState` (private, `lib/derive.ts`): `totalPaid`, `paymentStatus`, dan `paymentTerms[].status` selalu dihitung ulang dari `cashTransactions` receipt — status Paid/Partial tidak lagi basi.
- `deriveCustomerInvoices`: satu invoice per event recognized; `dueDate` = `dueDate` termin terakhir (`paymentTerms.at(-1)`), fallback `eventDate`. `paidAmount`/status dari kas.
- `deriveCustomerDeposits`: DP dari receipt sebelum recognizedDate.

### BETA-007 — Kontrak setelah Completed

- `EventFormSheet` edit: bila `operationalStatus === "Completed"`, `contractValue` diabaikan (nilai lama dipertahankan) dan deskripsi form menampilkan peringatan + arah ke Revise Contract.
- `ContractFormSheet`: bila event Completed, deskripsi menampilkan PERINGATAN; setelah simpan, `recognizedRevenue` tidak berubah dan selisih `netValue - recognizedRevenue` dicatat sebagai `EventActivity` "Kontrak direvisi setelah Completed".
- `ContractVersion.number?: string` ditambahkan di types (opsional, belum diisi form).

### BETA-011/012 — Master aset & rumus HPP (inti selesai)

- `assetFields`/`assetRecordFrom` (`forms.tsx`): field `durasiPakai` dan `unitPrice` (baru, opsional; kosong = `acquisitionCost/quantity`). `initialValues` edit di `assets-sections.tsx` sudah membawa `unitPrice`. `AssetImportDialog` CSV sudah membaca kolom Qty, Unit Price, Durasi Pakai, Nilai Beli.
- **Rumus final `applyAssetUsageCosts(usages, assets, options?)` (`lib/event-costing.ts`)** — kontrak untuk FE:
  - `unitCost = asset.unitPrice > 0 ? asset.unitPrice : acquisitionCost / max(quantity,1)`
  - `costPerUse = unitCost / durasiPakai` (`durasiPakai` = jumlah pakai per unit)
  - `allocatedCost = costPerUse × billableQty`, `billableQty = min(qty, sisaPakai, sisaBiaya/costPerUse)`
  - Kapasitas total = `durasiPakai × quantity` unit-pakai; alokasi tidak pernah melebihi `acquisitionCost`.
  - Usage dianggap terpakai bila: `outDate`/`returnDate` terisi, `status === "out"`, event pemilik `Completed` (`options.usedEventIds`), atau `status === "returned"` tanpa `statusBeforeRelease`. Usage yang dilepas dari event `Cancelled` tanpa tanggal aktual → biaya 0.
  - Urutan alokasi deterministik: tanggal efektif (`outDate ?? returnDate ?? startDate ?? endDate`) lalu `id`.
  - `options.usedEventIds` diisi `prepareDb`/`deriveJournalsFromTransactions` dengan id event `Completed`; pemanggil form (`saveUsages`, `AssetUsageFormSheet`) boleh memanggil tanpa options — `prepareDb` menghitung ulang dengan options yang benar sebelum disimpan.
- `monthlyDepreciation` & `bookValue` aset dinormalkan di `prepareDb`: `monthlyDepreciation = (acquisitionCost - residualValue) / usefulLifeMonths` bila `usefulLifeMonths > 0`; `bookValue = acquisitionCost - accumulatedDepreciation`.

### BETA-018 — Recovery target & penyusutan (inti selesai)

- `deriveRecoveryTargets` (private, `lib/derive.ts`): `actualUses` = jumlah baris pemakaian yang benar-benar terpakai (predikat sama dengan costing); `accumulatedRecovery = actualUses × tariffPerUse`; `remaining`, `progressPercent`, `status` (`achieved` bila ≥ target) dihitung ulang tiap baca.
- Sisa: ekspor CSV (`lib/export.ts` + handler tombol Export), penjadwalan penyusutan otomatis, dan target per event — butuh keputusan/pekerjaan FE.

### BETA-019 — Baseline & snapshot (inti selesai)

- `budgetBaseline` event selalu = `Σ budgetLines[].baselineAmount` (bila ada baris); `actualHpp` event `recognizedRevenue > 0` selalu = `roundedEventActual(...)` — sinkron tiap baca, tidak lagi basi.
- Sisa: field nomor kontrak/penawaran di UI (tipe `ContractVersion.number` sudah ada), validasi total baseline vs `budgetBaseline`.

### BETA-020 — Master vendor (sebagian)

- `VendorCategory` sudah diperluas (12 kategori, termasuk tenda/stage/lighting/karpet/kain/catering/dekorasi/rental/dll) dan `VendorFormDialog` memakainya.
- Sisa: field `taxId`, `bankAccount`, `paymentTermDays`, `creditLimit` di `Vendor` + form/detail; perlindungan hapus belum relevan (belum ada aksi hapus vendor/aset di UI).

## Aturan jatuh tempo (final, untuk FE)

- Tagihan rental (`VB-RO*`): `dueDate` = `endDate` rental order.
- Tagihan direct cost / consumable (`TAG-*`): `dueDate` = tanggal biaya (diatribusikan) **+ 30 hari** — fallback karena belum ada termin vendor per tagihan.
- Invoice customer (`INV-*`): `dueDate` = `dueDate` termin pembayaran terakhir; fallback `eventDate` lalu tanggal pengakuan.

## Catatan data owner (diverifikasi read-only 30 Des 2026)

- Vendor Deposits: **7 baris, Rp 7.800.000** (1 Deducted, 6 Held) — sebelumnya 0. Angka ini adalah deposit kontraktual rental yang tidak punya transaksi kas; deposit yang dibayar tunai tetap diturunkan dari kas.
- TAG-* bills: 18 dari 27 bills; **semua `vendorId` kosong** karena `directCosts`/`consumables` data lama memang tidak punya vendor (`null` — dicek langsung di localStorage). Kolom Vendor menampilkan "-" (bukan link rusak). Entri baru lewat `DirectCostFormSheet`/`ConsumableFormSheet` sudah punya field Vendor opsional → bill berikutnya membawa `vendorId`.
- Asset usages: 46 baris → 43 `returned` (mayoritas via `returnDate`), 3 `returned` + `statusBeforeRelease` (milik EN002 Cancelled — akan pulih ke reserved/conflict bila event di-undo). `allocatedCost` total ± Rp 6.629.444; HPP live WD004 = Rp 112.929.444.
- Neraca November 2026: Aset Rp 516.370.556 = Liabilitas Rp 143.650.000 + Ekuitas Rp 372.720.556; baris equity "39999 - Laba Kumulatif (s.d. periode)" Rp 212.720.556 (label baru, angka kumulatif tidak diubah).
- `monthlyDepreciation` non-zero kini di 12 aset (dari `usefulLifeMonths`); `recoveryTargets` masih 0 (belum pernah dibuat).

## Bukti verifikasi (30 Des 2026)

- `tsc --noEmit`: tidak ada error baru (hanya `.next/types` lama).
- Fixture Bun `prepareDb` (skrip sementara, sudah dihapus): 24/24 cek lulus — normalisasi status (returned/release/restore), `allocatedCost` per unit×qty (incl. usage event Cancelled = 0), vendorDeposits dari rental tanpa dobel, dueDate bill/invoice, `monthlyDepreciation`/`bookValue`/`budgetBaseline`, recovery target live, jurnal deposit.
- Browser (data owner, read-only): Payables & Deposits menampilkan 7 deposit + dueDate benar; neraca seimbang dengan label baru; Reports By Event HPP live tanpa selisih basi.

## Batasan yang tersisa

- `forfeitedWip` event batal belum ada; beban WIP hangus belum dipisah di laporan.
- Return rental per-baris/qty belum ada.
- Ekspor CSV, field vendor tambahan (taxId/dll), nomor kontrak di UI, validasi baseline, penjadwalan penyusutan otomatis: belum dikerjakan (sebagian butuh keputusan produk/FE).
- Usage `returned` yang di-set manual tanpa tanggal tetap dihitung terpakai untuk HPP (status returned = bukti pemakaian); usage released dari event Cancelled tanpa tanggal tidak dihitung.

---

## Kontrak P0 (batch sebelumnya, tetap berlaku)

## BETA-017 — Filter periode laporan (selesai)

- `lib/period.ts` (baru): `isPeriod`, `resolvePeriod`, `lastDayOfMonth`, `monthRange`, `periodOptions`. Periode default dari data terbaru, fallback bulan berjalan.
- `lib/dummy-data/reports.ts`: parameter periode/tanggal opsional di semua fungsi laporan; `getEventSummary(db, period)` memfilter event per bulan; proyeksi kas mengecualikan event Cancelled dan termin lunas/partial dihitung sisanya.
- `components/common/period-select.tsx` (baru): `useReportPeriod()` (`?period=YYYY-MM` via `nuqs`), `<PeriodSelect>`, `<PeriodSelectBar>`.
- Pemasangan: `app/(dashboard)/reports/page.tsx`, `finance/page.tsx`, `assets/page.tsx` (headerExtra), `components/dashboard/dashboard-content.tsx`.
- Ikut periode aktif: `components/reports/reports-sections.tsx`, `components/finance/finance-sections.tsx`, `components/assets/assets-sections.tsx`.
- Hardcode dihapus: banner "July depreciation of Rp1,000,000", label "As of Jul 31, 2026", "July 2026 period", "After July depreciation".

## BETA-001 — Auto-jurnal (selesai ditulis)

- `lib/journal.ts` (baru): `postJournal()` (idempoten per `sourceType+sourceId`, cek keseimbangan debit=kredit, tolak periode Closed, nomor `JYYYYMMxxxx`), `reverseJournalsFor()`, serta helper: `postCustomerReceipt`, `postCashPayment`, `postEventCostAccrual`, `postVendorPayment`, `postRentalDeposit`, `postServiceCompletion`, `postEventCancellation`, `postDepreciation`. ID akun mengikuti CoA seed (`accuangmuka`, `accpendapatanevent`, `accpendapatanpembatalan`, `accdepositvendor`, `accasettetap`, `accdividen`, dll).
- Dipanggil dari `components/forms/forms.tsx`:
  - `PaymentFormDialog`: kas/piutang (bila sudah diakui) atau kas/DP; update `paymentTerms` via `markPaidTerm`.
  - `ConsumableFormSheet` & `DirectCostFormSheet`: PDP / kas.
  - `runStageAction`: `complete` → piutang/pendapatan + DP/piutang + HPP/PDP; `undoComplete` → reversal; `cancel` → DP/pendapatan pembatalan; `undoCancel` → reversal.
  - `ManualJournalSheet`, `ReversalDialog`, `ClosePeriodDialog` tidak disentuh (sudah manual).
  - `TransactionFormSheet`: receipt, payment (utang vendor bila ada vendor/bill), capital, dividend, bank fee.
  - `PaymentAllocationSheet`: kas/piutang.
  - `BankFeeDialog`: beban bank / kas.
  - `DepreciationDialog`: beban penyusutan / akum. penyusutan.

## BETA-016 — Utang/pembayaran vendor + deposit (selesai ditulis)

- `RentalFormSheet`: membuat `vendorBills` (utang) + jurnal PDP/utang (idempoten per rental), `vendorDeposits` status `held` bila deposit > 0 + transaksi kas keluar + jurnal jaminan/kas.
- `RentalReturnSheet`: update status deposit, refund deposit (kas masuk + jurnal kas/jaminan), potongan deposit (PDP/jaminan), `syncEventHpp`.
- `VendorBillFormSheet`: bila ada event → jurnal PDP/utang vendor (idempoten).
- `VendorPaymentDialog` (baru di `forms.tsx`): pilih tagihan terbuka, catat kas keluar + update `paidAmount`/status bill + jurnal utang vendor/kas. Tombol "Record Vendor Payment" dipasang di tab Payables halaman Finance (`app/(dashboard)/finance/page.tsx`).

## BETA-002 — Recalc HPP (selesai sebagian)

- `lib/event-costing.ts`: `liveEventHpp(event, usages, rentals)`.
- `lib/dummy-data/reports.ts`: `getEventSummary` pakai `liveEventHpp` untuk HPP; `getEventMargin(event, liveHpp?)`.
- `components/reports/reports-sections.tsx`: kolom HPP & Margin By Event pakai `liveEventHpp`.
- `components/events/event-detail.tsx`: total HPP memakai live HPP untuk event Completed.
- `lib/event-hpp.ts` (baru): `syncEventHpp(eventId)` / `syncCompletedEventsHpp()`; dipanggil setelah consumable, direct cost, rental dibuat, return rental, asset usage, dan edit/hapus rental di event-detail.

Belum untuk BETA-002:
- Penanda selisih "HPP tercatat vs aktual" di tab Actuals & COGS dan By Event belum dibuat.
- Dashboard belum terverifikasi memakai HPP live (saat ini dashboard membaca ringkasan laporan).
- Tab Actuals/Reports/Dashboard belum diuji angka nyata di browser.

## Bukti verifikasi (29 Des 2026)

- `./node_modules/.bin/tsc --noEmit`: tidak ada error baru (hanya error lama `.next/types` route inventory yang sudah dihapus).
- Route HTTP 200: `/reports?period=2026-08`, `/finance?period=2026-08&tabs=overview`, `/dashboard?tabs=finance&period=2026-08`, `/purchasing`, `/events/WD001?tabs=costing`, `/assets?period=2026-08`.
- Uji logika `lib/journal.ts` + `reports.ts` (skrip Bun sementara, sudah dihapus):
  - Juli: DP Rp 25,5 jt + biaya Rp 10 jt → Laba Rugi Juli Revenue 0, HPP 0, Net 0.
  - Agustus: Complete Rp 85 jt + HPP Rp 22,875 jt + pelunasan Rp 59,5 jt → Revenue Rp 85.000.000, HPP Rp 22.875.000, Laba kotor Rp 62.125.000; Neraca Aset = Ekuitas = Rp 62.125.000 (balanced).
  - Jurnal idempoten: posting ulang sumber sama tidak menambah jurnal.
  - Pembatalan: jurnal service jadi `Reversed` + reversal `Posted`; cancel ulang membuat jurnal baru; semua jurnal debit = kredit.
  - Periode `Closed` menolak posting jurnal baru.
- Belum diuji: klik pemilih periode dan alur form di browser (angka nyata di localStorage owner tidak disentuh).

## Batasan yang perlu diketahui

- `TransactionFormSheet` tipe `payment` menebak akun debit (utang vendor bila ada vendor/bill, selain itu overhead); belum ada pilihan akun eksplisit di form.
- Pembatalan event belum memindahkan biaya WIP hangus ke akun `accbebanpdphangus`; jurnal pembatalan baru DP → pendapatan pembatalan (BETA-003 di luar P0 ini).

## Kontrak fungsi untuk FE (P0)

### Periode
- `lib/period.ts`: `isPeriod(value): boolean`, `currentPeriod(): "YYYY-MM"`, `periodOf(date): string | undefined`, `lastDayOfMonth(period): "YYYY-MM-DD"`, `monthRange(period): { from, to }`, `latestPeriodWithActivity(db)`, `resolvePeriod(db, requested?): string`, `periodOptions(db): string[]`.
- `components/common/period-select.tsx`: `useReportPeriod()` → `{ period, options, setPeriod }` (URL `?period=YYYY-MM` lewat `nuqs`); `<PeriodSelect period options onChange />`; `<PeriodSelectBar />` untuk header halaman.

### Laporan (semua parameter periode/tanggal opsional; default = periode data terakhir)
- `getProfitLoss(db, period?)` → `{ period, revenue, cogs, grossProfit, overhead, depreciation, netProfit, margin }`.
- `getBalanceSheet(db, asOf?)` → `{ asOf, assets: { total, lines }, liabilities: { total, lines }, equity: { total, lines }, isBalanced }`.
- `getCashFlow(db, period?)` → `{ period, openingCash, operating, investing, financing, netChange, closingCash }`.
- `getCashBalanceByAccount(db, asOf?)` → `Array<{ account, balance }>`; `getCashBalance(db, asOf?)` → `number`.
- `getCashProjection(db, asOf?)` → `{ asOf, currentCash, projectedInflows, projectedOutflows, projectedBalance, items }` (tanpa event Cancelled dan termin Paid).
- `getEventSummary(db, period?)` → `{ totalEvents, activeEvents, totalContractValue, recognizedRevenue, recognizedHpp, grossProfit, cancellationRevenue, margin }` (bila `period` diisi dan ada jurnal, angka pendapatan/HPP/pembatalan diambil dari jurnal periode itu).
- `getEventMargin(event, liveHpp?)` → string persen / `"—"`.
- `getReceivableSummary(db, asOf?)`, `getPayableSummary(db, asOf?)`, `getPeriodStatus(db, period?)`, `getDashboardSummary(db, period?, asOf?)`.
- Fallback data lama: bila `db.journalEntries` kosong, laporan memakai `deriveJournalsFromTransactions(db)` (murni, tanpa menulis store).

### Jurnal (`lib/journal.ts`)
- `ACC` — peta ID akun CoA (`lib/coa.ts`): `kas, piutang, jaminan, pdp, aset, akumPenyusutan, dp, utangVendor, akrual, modal, prive, pendapatan, pembatalan, pendapatanLain, hpp, penyusutan, overhead, bebanBank`.
- `postJournal({ date, description, sourceType, sourceId, eventId?, lines: [{ accountId, debit?, credit?, description? }] })` → `JournalEntry | undefined`. Idempoten per `sourceType + sourceId`, menolak jurnal tidak seimbang, menolak periode `Closed`, nomor `JYYYYMMxxxx`.
- `reverseJournalsFor(sourceType, sourceId, { date, reason })` → `JournalEntry | undefined`. Menandai jurnal sumber `Reversed` dan menambah jurnal reversal.
- Helper: `postCustomerReceipt({ cashId, date, amount, eventId, eventCode?, label, recognized })`, `postCashPayment({ cashId, date, amount, description, debitAccountId, creditAccountId?, eventId?, sourceType? })`, `postEventCostAccrual({ date, amount, description, sourceId, eventId, sourceType?, capitalize? })`, `postVendorPayment({ cashId, date, amount, description, eventId? })`, `postRentalDeposit({ cashId, date, amount, description, eventId? })`, `postServiceCompletion({ eventId, eventCode, date, contractValue, hpp, paidBeforeRecognition })`, `postEventCancellation({ eventId, eventCode, date, forfeitedDp })`, `postDepreciation({ period, date, amount })`.
- `deriveJournalsFromTransactions(db)` → `JournalEntry[]` untuk data lama tanpa jurnal tersimpan.

### HPP
- `lib/event-costing.ts`: `liveEventHpp(event, assetUsages, rentalOrders)` → HPP aktual untuk event berpendapatan, selain itu `event.actualHpp`.
- `lib/event-hpp.ts`: `syncEventHpp(eventId)`, `syncCompletedEventsHpp()`.

### Titik panggil di `components/forms/forms.tsx`
- `PaymentFormDialog`, `ConsumableFormSheet`, `DirectCostFormSheet`, `runStageAction` (`complete`, `undoComplete`, `cancel`, `undoCancel`), `TransactionFormSheet`, `PaymentAllocationSheet`, `VendorBillFormSheet`, `RentalFormSheet`, `RentalReturnSheet`, `BankFeeDialog`, `DepreciationDialog`, `AssetUsageFormSheet`.
- `VendorPaymentDialog` baru (props `{ trigger?, defaultVendorId?, defaultEventId? }`), dipasang di tab Payables halaman Finance.

## Hasil typecheck (Item 1 & 2)
- `node node_modules/typescript/bin/tsc --noEmit -p .`: tidak ada error dari file yang diubah. Hanya tersisa error lama `.next/types/validator.ts` terkait route inventory yang sudah dihapus sebelumnya.
- Uji logika Bun dengan fixture buatan sendiri (skrip sementara dihapus): data lama tanpa `journalEntries` (WD001 Rp 75 jt / HPP Rp 38 jt, biaya kas Rp 38 jt) menghasilkan Revenue Rp 75.000.000, HPP Rp 38.000.000, Laba Rp 37.000.000, dan Neraca seimbang.

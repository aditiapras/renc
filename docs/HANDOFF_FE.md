# Handoff FE — Penyambungan Fitur UI (Rencana Dekorasi)

Status per 30 Des 2026 (mode seri; BE sudah dikunci). Tidak ada commit. Data localStorage owner tidak di-reset.

## Status tiap item brief FE (30 Des 2026)

| # | Item | Status | Catatan |
|---|------|--------|---------|
| 1 | BETA-012 UI HPP aset per unit/qty | Selesai | `allocatedCost` per baris + **total HPP aset** di tabel Asset Reservation & Usage (WD004 39 baris, Rp 4.979.444). Actuals & COGS, By Event, Dashboard memakai `liveEventHpp`/ringkasan jurnal BE. Tidak ada rumus di komponen. |
| 2 | BETA-002 penanda selisih HPP | Selesai | Actuals & COGS: baris "HPP live" + Alert "HPP tersimpan vs aktual: selisih Rp X" + tombol **Sinkronkan HPP** (`syncEventHpp`). By Event: teks selisih di kolom HPP + tombol Sinkronkan HPP. Karena `prepareDb` sinkron otomatis, selisih wajar 0. |
| 3a | Vendor Bills TAG-* | Selesai | Kolom Vendor `-` abu-abu (bukan link kosong) di Finance dan Purchasing; nama vendor tampil bila `vendorId` ada (entri baru DirectCost/Consumable). |
| 3b | Kartu DP Receivables | Selesai | Label "Customer Deposits — belum diterapkan" + "0 DP belum diterapkan (semua status DP ada di tabel)"; angka tetap dari `getReceivableSummary` (hanya status `open`). Dashboard juga "DP belum diterapkan". |
| 3c | Label neraca | Selesai | Tidak ada teks "Laba Periode Berjalan" di UI; baris memakai `39999 - Laba Kumulatif (s.d. periode)` dari BE. |
| 3d | Tab Journals | Selesai | 75 entri seimbang Rp 1.501.558.889; filter Periods (2026-07/08/09/10/11) + Posting Status bekerja; pencarian global "EN002" menyaring baris; ringkasan total debit/kredit + status seimbang. |
| 4a | Nomor kontrak di form | Selesai | Field "No. Kontrak / Penawaran" di `ContractFormSheet` → `ContractVersion.number`; kolom "No. Kontrak" di Contract Version History. |
| 4b | Field vendor tambahan | Tidak dikerjakan | taxId/bankAccount/paymentTermDays/creditLimit tidak wajib (di luar prioritas). |
| 4c | Rencana mulai/selesai & conflict | Selesai | Kolom rencana editable sudah ada; mengisi tanggal rencana pada baris baru tidak menambah usage tersimpan (baris pending, `assetUsages` tetap 46). Opsi status Conflict tampil dengan badge rose; `markConflicts` BE menentukan status. |
| 5 | Uji klik browser | Selesai (read-only) | Lihat bagian Verifikasi. Tidak ada submit yang mengubah data owner. |
| 6 | Handoff FE | Selesai | File ini. |

## File yang disentuh FE (sesi 30 Des 2026)

- `components/events/event-asset-table.tsx`: total HPP aset + opsi status berlabel/varian conflict.
- `components/events/event-detail.tsx`: baris HPP live, Alert selisih + tombol Sinkronkan HPP, kolom No. Kontrak.
- `components/reports/reports-sections.tsx`: teks selisih "HPP tersimpan vs aktual" + tombol Sinkronkan HPP di By Event.
- `components/finance/finance-sections.tsx`: label kartu DP, kolom Vendor `-` rapi di Vendor Bills/Vendor Deposits/Unbilled Receipts/Kas Keluar.
- `components/purchasing/purchasing-sections.tsx`: kolom Vendor `-` rapi di Vendor Bills/Vendor Deposits.
- `components/dashboard/dashboard-content.tsx`: teks DP "belum diterapkan", link "View costing" ke `/reports?tabs=events` (bukan hardcode `/events/WD001`).
- `components/forms/forms.tsx`: field "No. Kontrak / Penawaran" di `ContractFormSheet` (hanya field + payload `number`).
- `components/common/editable-table.tsx`: sinkronisasi baris membandingkan isi (JSON) bukan referensi array, agar parent dengan array turunan baru tiap render tidak memicu loop `Maximum update depth` (ditemukan saat uji `/events/WD004?tabs=items`).

## Catatan kontrak BE

- `VendorDepositDialog` sudah sesuai kontrak final BE; tidak ada helper baru yang perlu ditambah.
- `applyAssetUsageCosts(usages, assets, options?)` dipanggil global di `prepareDb`; `allocatedCost` tiap baris sudah final (WD004 39 baris Rp 4.979.444; 7 baris Rp 0 karena alokasi habis).
- `syncEventHpp(eventId)` dari `lib/event-hpp.ts` dipakai untuk tombol Sinkronkan HPP.
- Tidak ada perubahan pada file backend (`lib/journal.ts`, `lib/dummy-data/reports.ts`, `lib/store/index.ts`, `lib/derive.ts`, `lib/event-costing.ts`).

## Verifikasi akhir

- `node node_modules/typescript/bin/tsc --noEmit -p .`: 4 error, semuanya `.next/types/validator.ts` (route inventory lama). Tidak ada error di `app/`, `components/`, `lib/`.
- Browser (http://localhost:3000, data owner, tanpa reset):
  - `/finance?tabs=journals`: 75 entri, total debit = kredit Rp 1.501.558.889 (seimbang); filter Periods 2026-09 menyaring; search "EN002" menemukan J2026090011/0012.
  - `/finance?tabs=receivables&period=2026-11`: kartu "Customer Deposits — belum diterapkan" Rp 0 / 0 DP; tabel 3 DP (Applied/Forfeited) tetap tampil.
  - `/finance?tabs=transactions`, `/purchasing?tabs=overview`: tombol Record Transaction, Catat Pembayaran Vendor, Catat Deposit Vendor membuka dialog dengan field lengkap.
  - `/purchasing/rentals/RO202612001`: tombol Record Return membuka dialog dengan Return Date, Item Condition, Deposit Status, Deposit Deduction.
  - `/purchasing?tabs=overview`: baris TAG-WD004-D01 Vendor "-" rapi; tombol Catat Deposit/Pembayaran Vendor ada.
  - `/events/WD004?tabs=items`: Total HPP aset Rp 4.979.444 (39 baris), kolom Rencana mulai/selesai editable, baris baru Add Asset tidak menambah `assetUsages` (tetap 46) dan default tanggal 20–22 Nov 2026.
  - `/events/WD004?tabs=costing`: HPP live Rp 112.929.444 = Actual COGS, margin 54,8%; tidak ada selisih (0).
  - `/events/WD004?tabs=contract`: dialog Revise Contract memuat field No. Kontrak / Penawaran.
  - `/reports?tabs=by-event&period=2026-09`: EN002 Cancelled, Recognized Revenue Rp 0, DP Hangus Rp 8.000.000, margin —.
  - `/reports?tabs=by-event&period=2026-11`: WD004 HPP Rp 112.929.444, margin 54,8%, tanpa penanda selisih.
  - `/reports?tabs=balance-sheet&period=2026-11`: Aset Rp 516.370.556 = Liabilitas Rp 143.650.000 + Ekuitas Rp 372.720.556 (balanced), baris "39999 - Laba Kumulatif (s.d. periode)".
  - `/assets?tabs=list`: dialog Add Asset memuat field Durasi Pakai dan Harga per Unit Pakai.
  - `/dashboard?tabs=finance&period=2026-11`: HPP Rp 112.929.444, Gross Profit Rp 137.070.556, DP belum diterapkan 0.
- Belum diuji (butuh data uji/E2E): submit mutasi Record Vendor Payment, Vendor Deposit, Rental Return, Cancel event, Payment customer, Revise Contract, Edit Asset, tambah/edit vendor. Semua tombol sudah membuka dialog yang benar; siap diuji E2E oleh BETA.

## Ringkasan perubahan UI sesi sebelumnya (tetap berlaku)

1. **Periode & Dashboard (BETA-017/010)**: ringkasan event dan laporan mengikuti periode aktif; `asOf = lastDayOfMonth(period)`; filter periode di Assets & Recovery dan tabel Finance.
2. **Finance**: Journals (kolom lengkap, total, status), Payables & Deposits (Vendor Bills, Vendor Deposits, Transaksi Kas Keluar), Receivables & DP (Customer Invoices, Customer Deposits), empty state per periode.
3. **Purchasing**: tabel Vendor Bills & Vendor Deposits, tombol Catat Pembayaran Vendor (`VendorPaymentDialog`) dan Catat Deposit Vendor (`VendorDepositDialog`).
4. **Event & aset (BETA-004/013)**: kolom rencana editable, status otomatis `reserved → out → returned`, tombol Tandai semua kembali, default tanggal event.
5. **Master aset (BETA-011)**: field Durasi Pakai dan Harga per Unit Pakai.
6. **Master vendor (BETA-020)**: 12 kategori.
7. **Validasi customer (BETA-008)**: tolak customer duplikat.

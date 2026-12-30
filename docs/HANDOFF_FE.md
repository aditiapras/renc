# Handoff FE — Perbaikan Temuan Test 4 (Rencana Dekorasi)

Status per 30 Des 2026 (mode seri; BE sudah dikunci). Tidak ada commit/push. Data test 4 di localStorage `renc:db:v1` (109.352 byte, 4 event, 86 aset, 69 jurnal) tidak di-reset; hash akhir sama dengan awal (`-1463876796`).

## Status tiap item brief

| # | Temuan | Status | Perubahan |
|---|--------|--------|-----------|
| 1 | **BETA-042** duplikat consumable inline | Selesai | `components/common/editable-table.tsx`: prop baru `validateRow(row, allRows)` + `commitWhen(row)`; baris baru (pending) tetap lokal sampai lengkap, validasi menolak duplikat dengan alert inline (`role="alert"`), tidak menulis ke parent/store. `components/events/event-item-tables.tsx`: `validateConsumable` menolak kombinasi nama+tanggal+nominal sama (case-insensitive), nominal ≤ 0, nama/tanggal kosong. |
| 2 | **BETA-043** Budget 2 tab hang | Selesai | `EditableTable`: sinkronisasi prop membandingkan isi JSON (bukan referensi), `setItems` dari prop tidak pernah memanggil `onRowsChange`, `commit` tidak menulis balik bila isi sama dengan prop. Terbukti 2 tab WD002 saling edit + tunggu 12 detik: keduanya responsif (~170 ms), hash stabil, nilai terakhir menang. |
| 3 | **BETA-018** 6 tombol Export | Selesai | `components/reports/report-export.tsx` (baru) + `components/common/export-csv.ts` (baru, Blob + `URL.createObjectURL`, tanpa dependensi); `app/(dashboard)/reports/page.tsx` memakai `ReportExportButton` untuk 6 tab. |
| 4 | **BETA-036** Tandai semua kembali | Selesai (uji klik) | Dialog `SchemaFormDialog` di `components/events/event-asset-table.tsx` sudah berfungsi: Tanggal Kembali (default teardown) + Kondisi opsional; submit mengubah baris out/reserved → returned dengan `returnDate` dan `conditionOnReturn`. |
| 5 | **BETA-037** over-baseline | Selesai (uji klik) | Alert "Baseline Budget terlampaui" ditambahkan juga di tab Budget (`components/events/event-detail.tsx`, sebelumnya hanya di Actuals & COGS). |
| 6a | `DepreciationEntry.notes` | Selesai | Kolom "Catatan" di `components/assets/assets-sections.tsx` (Depreciation) dan `components/reports/reports-sections.tsx` (Assets & Recovery). |
| 6b | `CustomerInvoice.termDueDate` | Selesai | Kolom Due Date menampilkan baris kedua "Termin asli 08 Okt 2026" bila `termDueDate !== dueDate` (Finance Receivables, Event Invoices & Payments, Reports Aging). INV-EN004 tetap due 10 Okt. |
| 6c | Status kas `reversed` | Selesai | `components/dashboard/finance-list.tsx` kini menampilkan transaksi `reversed` (sebelumnya difilter hanya `posted`); Finance Transactions sudah punya label "Reversed". |
| 6d | Label Vendor Deposits Aging | Selesai (dari BE) | `components/reports/reports-sections.tsx` memakai `payable.openDeposits.length` → "1 held"; diverifikasi tampil "Rp 300.000 / 1 held". |
| 7 | Export lain yang mati | Selesai | `Export History` (`components/events/event-detail.tsx` → `riwayat-<kode>.csv`) dan `Export Audit Trail` (`components/settings/audit-export-button.tsx` → `audit-trail.csv`) ikut diimplementasikan. |

## File yang disentuh FE

- `components/common/editable-table.tsx` — `validateRow`, `commitWhen`, sinkronisasi multi-tab anti-loop, alert validasi.
- `components/events/event-item-tables.tsx` — validasi duplikat consumable inline.
- `components/events/event-detail.tsx` — alert over-baseline di tab Budget, kolom termin asli invoice, Export History CSV.
- `components/reports/report-export.tsx` (baru), `components/common/export-csv.ts` (baru), `app/(dashboard)/reports/page.tsx` — 6 tombol Export.
- `components/reports/reports-sections.tsx` — kolom Catatan penyusutan, termin asli invoice di Aging.
- `components/finance/finance-sections.tsx` — termin asli invoice di Receivables.
- `components/assets/assets-sections.tsx` — kolom Catatan penyusutan.
- `components/dashboard/finance-list.tsx` — transaksi `reversed` tampil.
- `components/settings/settings-sections.tsx` — `buildAuditRows` diekspor; `components/settings/audit-export-button.tsx` (baru); `app/(dashboard)/settings/page.tsx`.
- Tidak ada perubahan pada `lib/derive.ts`, `lib/journal.ts`, `lib/event-costing.ts`, `lib/event-hpp.ts`, `lib/dummy-data/reports.ts`, `lib/store/index.ts`.

## Verifikasi

- `node node_modules/typescript/bin/tsc --noEmit -p .`: 4 error, semuanya `.next/types/validator.ts` route inventory lama. Tidak ada error di `app/`, `components/`, `lib/`.
- **BETA-043 (2 tab WD002)**: tab A ubah Baseline 18 jt → 19 jt, tab B otomatis 19 jt lalu ubah → 20 jt; tunggu 12 detik, kedua tab responsif (evaluate ~170 ms), hash localStorage stabil, Σ baseline = 59 jt, nilai terakhir menang. Data lalu dipulihkan ke snapshot awal.
- **BETA-042 (WD001)**: Add Consumable nama "Kain Shifon, Kawat, Lem & Lakban", 20 Nov 2026, Rp 2.850.000 → alert "Consumable ... sudah ada. Baris duplikat tidak disimpan.", `consumables` tetap 1, bill tetap 18. Ganti nama beda ("pita emas") → tersimpan (bill 19), lalu dipulihkan ke snapshot awal.
- **BETA-018 (6 Export, periode 2026-11)**:
  - `laporan-event-2026-11.csv` — baris 1: `Laporan Event,November 2026`
  - `aging-2026-11.csv` — baris 1: `Laporan Aging (Saldo Terbuka),November 2026`
  - `laba-rugi-2026-11.csv` — baris 1: `Laporan Laba Rugi,November 2026`
  - `neraca-2026-11.csv` — baris 1: `Neraca,30 Nov 2026`
  - `arus-kas-2026-11.csv` — baris 1: `Laporan Arus Kas,November 2026`
  - `laporan-aset-2026-11.csv` — baris 1: `Laporan Aset & Pemulihan Biaya,November 2026`
  - Tambahan: `riwayat-WD001.csv`, `audit-trail.csv`. Tidak ada error console.
- **BETA-036**: WD002 sementara diubah ke Preparation + 2 usage (out & reserved) → klik Tandai semua kembali → dialog default tanggal 23 Agu 2026; isi 24 Agu 2026 + kondisi Good → kedua baris `returned`, `returnDate` 2026-08-24, `conditionOnReturn` good. Data dipulihkan ke snapshot awal.
- **BETA-037**: WD001 (target 160 jt, Σ 128 jt) tambah baris Baseline 40 jt → Σ 168 jt; alert "Baseline Budget terlampaui — Total baseline budget lines Rp 168.000.000 melebihi target budget Rp 160.000.000" tampil di tab Budget dan Actuals & COGS. Data dipulihkan ke snapshot awal.
- **Field baru BE**: catatan penyusutan tampil "-" untuk entri lama (kolom ada); INV-EN004 Due Date 10 Okt 2026 + "Termin asli 08 Okt 2026"; Finance Transactions & Dashboard menampilkan badge "Reversed" pada 2 transaksi; Aging Vendor Deposits "Rp 300.000 / 1 held".
- **Angka laporan tidak berubah**: P&L Nov Revenue Rp 250.000.000, HPP Rp 82.232.944, Gross Rp 167.767.056, Overhead Rp 0, Depreciation Rp 270.833, Net Rp 167.496.222; Neraca 30 Nov Rp 338.071.639 = Rp 75.450.000 + Rp 262.621.639; 69 jurnal Dr = Cr Rp 1.366.315.055,54.
- **Data akhir**: `renc:db:v1` 109.352 byte, hash `-1463876796`, 4 event, 86 aset, 69 jurnal (identik dengan snapshot awal; file restore sementara di `public/` sudah dihapus).

## Belum diuji / catatan

- Cetak dokumen (BETA-014), CRM (BETA-015), field vendor tambahan (BETA-020) tetap di luar cakupan.
- Uji BETA-036 memakai data sementara (WD002 Preparation + 2 usage) lalu dipulihkan; data owner tidak berubah.
- Tombol Export mengunduh CSV per periode aktif di header; belum ada pilihan format lain.

---

## Test 5 — BETA-050 (Dashboard: dua angka margin)

Status per 30 Des 2026 (mode seri, hanya FE). Tidak ada commit/push. Data test 5 di localStorage `renc:db:v1` tidak direset: 102.168 byte, hash `-1548810597`, 1 event, 86 aset, 62 jurnal.

| Item | Status | Perubahan |
|---|---|---|
| BETA-050 baris "Gross margin" beda dengan badge | Selesai | `components/dashboard/dashboard-content.tsx`: `grossMarginPercent` kini dihitung dari `summary.events.recognizedRevenue` (bukan `totalContractValue`) dan baris "Gross margin" memakai `formatMargin(recognizedRevenue, recognizedHpp)` sehingga format & angka sama dengan badge ("24,2%"; "—" bila pendapatan 0, tanpa NaN). Kartu Gross Profit di tab Finance juga disamakan: label memakai `formatMargin(revenue, cogs)` (sebelumnya 24% vs badge 24,2%). Nilai Contract Value tetap Rp 80.000.000. |

Catatan pemeriksaan rasio lain di file yang sama:
- `activeContractPercent` (baris ~81) = kontrak aktif / total kontrak; label "Active event contracts" — memang rasio kontrak, dibiarkan.
- `revenuePercent` (baris ~271) = pendapatan diakui / total kontrak; label "Recognized from contracts" — memang rasio pengakuan terhadap kontrak, dibiarkan.
- `marginPercent` tab Finance (baris ~271) = laba kotor / pendapatan diakui, sudah benar; hanya formatnya disamakan.

Verifikasi:
- `tsc --noEmit -p .`: 4 error lama `.next/types/validator.ts`; tidak ada error di `app/`, `components/`, `lib/`.
- Dashboard `/dashboard?period=2026-11` sebelum: badge "Margin 24,2%", "Gross margin 23%". Sesudah: badge "Margin 24,2%", "Gross margin 24,2%", Gross Profit Rp 18.117.056, Contract Value Rp 80.000.000. Tab Finance sesudah: "Margin 24,2% / Gross margin 24,2%".
- Periode tanpa pendapatan (`/dashboard?period=2026-10`): badge "Margin —", "Gross margin —", Rp 0, tanpa NaN.
- Laporan tidak berubah: P&L Nov Revenue Rp 75.000.000, HPP Rp 56.882.944, Gross Rp 18.117.056, Depreciation Rp 270.833, Net Rp 17.846.222; Neraca 30 Nov Rp 33.425.389 = Rp 850.000 + Rp 32.575.389; 62 jurnal Dr = Cr Rp 414.857.555,54; hash data tetap `-1548810597` (102.168 byte).

---

## Test 6 — BETA-051 (dialog hapus rental berbayar)

Status per 30 Des 2026 (mode seri, hanya FE). Tidak ada commit/push. Data test 6 di localStorage `renc:db:v1` tidak direset: 103.398 byte, hash `-1962954436`, 1 event, 86 aset, 16 bill, 28 kas, 64 jurnal.

| Item | Status | Perubahan |
|---|---|---|
| BETA-051 dialog konfirmasi muncul dulu untuk rental berbayar | Selesai | `components/common/confirm-delete-dialog.tsx`: prop opsional `onBeforeOpen?: () => boolean`; bila mengembalikan `false`, dialog tidak dibuka dan `onConfirm` tidak jalan. Komponen lain tidak terpengaruh karena prop opsional. `components/events/event-detail.tsx`: logika `rentalHasPayments(id)` dipakai bersama oleh tombol (`onBeforeOpen`) dan `deleteRental` (pengaman kedua). Klik hapus pada rental berbayar langsung `window.alert("Rental sudah memiliki pembayaran (deposit/tagihan). Gunakan Record Return untuk penyelesaian, bukan hapus.")` tanpa dialog. Rental tanpa pembayaran tetap membuka dialog konfirmasi dan terhapus. |

Verifikasi:
- `tsc --noEmit -p .`: 4 error lama `.next/types/validator.ts`; tidak ada error di `app/`, `components/`, `lib/`.
- Uji browser `/events/WD001?tabs=items`: klik tombol hapus pada ketujuh rental (RO202612001–RO202612007, semuanya sudah dibayar) → masing-masing 1 alert penolakan, 0 dialog konfirmasi, rental tetap 7, bill 16, kas 28.
- Uji rental tanpa pembayaran: disisipkan sementara `RO-TEST-NOPAY` (1 baris, total Rp 100.000) → klik hapus → dialog "Hapus rental ini?" muncul, klik "Hapus" → baris terhapus, rental kembali 7, bill 16, kas 28. Data dipulihkan dari snapshot: 103.398 byte, hash `-1962954436`.
- Angka laporan tidak berubah: P&L Nov 75.000.000 / 56.882.944 / Net 17.846.222; Neraca 30 Nov 32.575.389 = 0 + 32.575.389; 64 jurnal Dr = Cr Rp 416.557.555,54.

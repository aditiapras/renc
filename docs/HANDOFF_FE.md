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

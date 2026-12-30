# IMPROVE PLAN V2 — Perbaikan P0 (Critical & High)

- Tanggal: 30 Desember 2026
- Sumber: `docs/TEST_LOG_3.md` (BETA-021 s/d BETA-039), `docs/IMPROVE_PLAN.md` §8, verifikasi langsung ke kode.
- Cakupan: **hanya 5 temuan P0** — BETA-024 (Critical), BETA-022, BETA-023, BETA-025, BETA-026 (High). Temuan P1/P2 (BETA-021, BETA-027 s/d BETA-039) tetap mengacu ke `IMPROVE_PLAN.md` §8.2; BETA-014/015 ditunda owner.
- Status kode saat rencana disusun: perbaikan test 3 sudah di-commit (`c9727b8`, sudah ter-pull). Tidak ada perubahan kode untuk rencana ini.

## Prinsip umum untuk semua perbaikan

1. **Jurnal tidak diposting imperatif.** Semua jurnal otomatis diturunkan ulang oleh `prepareDb` → `deriveJournalsFromTransactions` (`lib/derive.ts`) setiap baca/tulis. Perbaikan cukup mengubah **data sumber** (kas, event, rental, depreciationEntries); jurnal, bill, deposit, invoice, dan laporan ikut benar sendiri. Helper `lib/journal.ts` (`postServiceCompletion`, dll.) saat ini tidak dipanggil dari mana pun — jangan dipakai untuk perbaikan ini.
2. **`prepareDb` menulis balik hasil derivasi ke localStorage** (`lib/store/index.ts` `read()`/`updateCollection`). Perubahan derivasi (mis. `totalPaid` dari kas) otomatis menyembuhkan data lama yang salah saat pertama dibaca setelah deploy.
3. **Verifikasi wajib setelah tiap item:**
   - `node node_modules/typescript/bin/tsc --noEmit -p .` (satu-satunya error yang boleh tersisa: `LayoutProps` di `app/layout.tsx` — tipe generated `.next`, bukan error kode).
   - Uji di browser dengan data owner secara **read-only**; jangan Reset Data.
   - Data uji yang sudah salah di localStorage owner (mis. `totalPaid` dobel, refund dobel, penyusutan dobel) **tidak diperbaiki otomatis oleh kode** kecuali disebutkan per item; catat sebagai data lama yang perlu dibetulkan manual.
4. **Urutan pengerjaan:** BETA-024 → BETA-026 → BETA-025 → BETA-023 → BETA-022. Alasannya: 024 dan 026 paling terisolasi dan paling merusak angka kas/neraca; 025 butuh keputusan kecil soal kebijakan hapus; 023 menyentuh derivasi pembayaran (lebih luas); 022 menyentuh alur stage event (paling banyak titik UI).

---

## BETA-024 — Record Return ulang me-refund deposit (Critical)

**Masalah:** retur kedua pada rental yang sudah `returned` menimpa `depositDeduction` menjadi 0 dan mencatat refund baru sebesar deposit penuh → kas keluar lebih bayar, akun 1300 Uang Jaminan Vendor negatif.

**Akar masalah (kode saat ini):**
- `components/forms/forms.tsx:1134-1185` — `RentalReturnSheet.onSubmit` tidak memeriksa `rental.status === "returned"` atau refund yang sudah tercatat; selalu menghitung `refund = max(0, min(deposit, depositPaid) - deduction)` dan menambah receipt baru `Pengembalian deposit rental {number}`.
- `components/purchasing/purchasing-sections.tsx:632` — `<RentalReturnSheet rentalId={order.id} />` selalu dirender tanpa memandang status.
- `lib/derive.ts:740-756` — jurnal potongan deposit membaca `order.depositDeduction` yang tertimpa oleh retur kedua.

**Perubahan konkret:**

1. `components/forms/forms.tsx` — `RentalReturnSheet.onSubmit`:
   - Setelah `const rental = snapshot.rentalOrders.find(...)`, tambahkan guard:
     ```ts
     if (rental && (rental.status === "returned" || rental.returnDate)) return
     ```
     (Idealnya tampilkan pesan ke pengguna, bukan return diam-diam — lihat butir 3.)
   - Hitung refund yang **sudah pernah dibayar** agar idempoten:
     ```ts
     const alreadyRefunded = snapshot.cashTransactions
       .filter((tx) => tx.status === "posted" && tx.type === "receipt" &&
         tx.description === `Pengembalian deposit rental ${rental.number}`)
       .reduce((total, tx) => total + tx.amount, 0)
     const refund = Math.max(0, Math.min(rental.deposit, depositPaid) - deduction - alreadyRefunded)
     ```
2. `components/purchasing/purchasing-sections.tsx` — `RentalDetail`: render tombol Record Return hanya bila `order.status !== "returned"` (opsional: tetap render tapi `disabled` + tooltip "Rental sudah diretur").
3. Opsi UX: `RentalReturnSheet` menerima prop `defaultValues`/status; bila sudah returned, `SchemaFormSheet` menampilkan alert "Rental ini sudah diretur pada {returnDate}" dan menonaktifkan submit. Minimal: guard di butir 1 + tombol disembunyikan di butir 2 sudah cukup untuk mencegah kejadian.
4. Tidak perlu mengubah `lib/derive.ts`: jurnal potongan deposit (3c) dan refund (receipt `Pengembalian deposit ...` → 1100/1300) sudah benar selama retur hanya terjadi sekali.

**Edge case:**
- Rental `returned` sebelum fix ini (data lama): guard mencegah retur ulang; refund yang sudah terlanjur dobel tetap ada di kas — catat sebagai data lama (butuh koreksi manual, mis. transaksi balik).
- `depositStatus` `deducted`/`applied` tanpa `returnDate`: guard memakai `status === "returned" || returnDate`; pastikan retur selalu mengisi keduanya (sudah: `status: "returned"` + `returnDate` di baris 1146-1148).

**Kriteria penerimaan:**
- Buka `/purchasing/rentals/{id}` untuk rental `returned` → tidak ada cara record return lagi.
- Uji: buat rental deposit Rp 3 jt, bayar deposit, retur dengan deduction Rp 350 rb → refund Rp 2.650.000; coba retur lagi → ditolak/tidak ada tombol; saldo 1300 tidak negatif; kas tidak bertambah.

---

## BETA-026 — Run Depreciation dua kali periode sama (High)

**Masalah:** run kedua untuk periode yang sama menambah entri & jurnal dobel; beban, akumulasi penyusutan, laba, dan ekuitas salah saji permanen.

**Akar masalah:**
- `components/forms/forms.tsx:2118-2143` — `DepreciationDialog.onSubmit` memetakan **semua** aset dengan `monthlyDepreciation > 0`, menambah `accumulatedDepreciation`, dan push entri baru tanpa memeriksa entri periode yang sudah ada.
- `lib/derive.ts:823-843` — jurnal `dep:{period}` mengagregasi `depreciationEntries`, jadi entri dobel → jurnal dobel.
- Field `notes` di form tidak disimpan (minor; di luar scope).

**Perubahan konkret:**

1. `components/forms/forms.tsx` — `DepreciationDialog.onSubmit`:
   - Ambil snapshot: `const snapshot = getDbSnapshot()`.
   - Validasi periode: pakai `isPeriod` dari `lib/period.ts`; tolak format selain `YYYY-MM` (field sudah `required`, tapi format belum divalidasi).
   - Buat set aset yang sudah diposting untuk periode itu:
     ```ts
     const postedAssetIds = new Set(
       snapshot.depreciationEntries
         .filter((entry) => entry.period === values.period)
         .map((entry) => entry.assetId)
     )
     ```
   - Dalam `updateCollection("assets", ...)`, lewati aset yang `postedAssetIds.has(asset.id)` (return `asset` tanpa perubahan, tanpa push entri).
   - Bila `entries.length === 0` setelah mapping → jangan tulis `depreciationEntries`; tampilkan pesan "Periode {period} sudah diposting untuk semua aset" (butuh mekanisme umpan balik — lihat butir 3).
2. `components/forms/forms.tsx` — deskripsi dialog: tambahkan kalimat "Aset yang sudah diposting untuk periode ini dilewati (idempoten)."
3. Opsi UX: `SchemaFormSheet`/`SchemaFormDialog` perlu cara menampilkan hasil submit. Bila belum ada pola toast/alert, alternatif minimal: hitung `entries.length` **sebelum** `updateCollection` (snapshot sudah cukup karena `monthlyDepreciation` dan `accumulatedDepreciation` ada di snapshot) dan `window.alert`/`alert` sederhana, atau nonaktifkan tombol Run bila semua aset sudah posted (butuh data reaktif — `useCollection("depreciationEntries")` + `useCollection("assets")` di komponen dialog; `DepreciationDialog` saat ini tidak membaca koleksi, jadi tambahkan hook di atas `return`).

**Edge case:**
- Aset baru ditambahkan **setelah** periode diposting: run ulang periode yang sama akan memposting hanya aset baru (perilaku incremental yang diinginkan). Pastikan ini memang diinginkan; bila tidak, blokir total bila ada ≥1 entri untuk periode itu. **Rekomendasi:** incremental per aset (lebih aman untuk koreksi).
- `accumulatedDepreciation` sudah di-cap ke `acquisitionCost - residualValue`; entri dengan `amount = 0` tetap di-push oleh kode lama — dengan skip per aset, aset yang sudah cap tidak akan menambah entri baru (jumlahnya 0, tapi tetap tercatat; pertimbangkan `if (amount <= 0) return asset` tanpa push entri).
- Data lama test 3: periode 2026-10 punya 4 entri (dobel). Kode tidak membersihkan ini; catat sebagai data lama. Koreksi manual: hapus 2 entri dobel + jurnal `dep:2026-10` akan turun otomatis (jurnal diturunkan), lalu kurangi `accumulatedDepreciation` 2 aset sebesar 1 periode masing-masing.

**Kriteria penerimaan:**
- Run Depreciation 2026-11 dua kali → run kedua menambah 0 entri; `depreciationEntries` tetap 2; jurnal `dep:2026-11` tetap Rp 2.104.166,66; `accumulatedDepreciation` tidak berubah pada run kedua.
- P&L November: Depreciation Expense Rp 2.104.167 (bukan dobel).

---

## BETA-025 — Hapus rental meninggalkan kas/deposit/jurnal yatim (High)

**Masalah:** `deleteRental` hanya menghapus baris `rentalOrders`; transaksi kas deposit (`Deposit rental {number}`), `vendorDeposits`, dan jurnal terkait tetap ada → deposit dobel/ghost.

**Akar masalah:**
- `components/events/event-detail.tsx:201-204` — `deleteRental` = `updateCollection("rentalOrders", filter)` + `syncEventHpp`.
- `lib/derive.ts` — `vendorDeposits` auto (`auto-vd:cash:*` / `auto-vd:rental:*`) dan jurnal diturunkan dari `cashTransactions`/`rentalOrders`; menghapus order tidak menghapus kas yang sudah tercatat.

**Keputusan kebijakan yang perlu dikonfirmasi owner (rekomendasi default):**
- **Blokir hapus bila rental sudah punya pembayaran** (kas deposit atau pembayaran tagihan). Alasannya: uang sudah keluar; menghapus rental berarti menghapus bukti utang/piutang tanpa membalik kas — selalu salah. Pengguna harus memakai Record Return (BETA-024) atau retur, bukan hapus.
- Rental yang **belum dibayar sama sekali** (tidak ada kas deposit, tidak ada pembayaran tagihan) aman dihapus: bill `VB-*` dan deposit `auto-vd:rental:*` hilang otomatis karena diturunkan.

**Perubahan konkret:**

1. `components/events/event-detail.tsx` — tambah helper di dalam komponen (memakai `getDbSnapshot` atau koleksi reaktif):
   ```ts
   const rentalHasPayments = (order: RentalOrder) => {
     const db = getDbSnapshot()
     return db.cashTransactions.some((tx) =>
       tx.status === "posted" && tx.type === "payment" && (
         tx.description === `Deposit rental ${order.number}` ||
         tx.description === `Bayar tagihan VB-${order.number}` ||
         tx.billId === `auto-vb:rental:${order.id}`
       )
     )
   }
   ```
   Catatan: `deriveVendorBills` memakai id `auto-vb:rental:{order.id}` dan nomor `VB-{order.number}` (`lib/derive.ts:183-185,244-267`); `paidAmountForBill` mencocokkan `tx.billId` atau deskripsi `Bayar tagihan {number}` (`lib/derive.ts:196-207`). Cocokkan ketiga pola di atas.
2. `deleteRental`: bila `rentalHasPayments(order)` → tampilkan pesan (alert/toast) "Rental sudah memiliki pembayaran (deposit/tagihan). Gunakan Record Return untuk penyelesaian, bukan hapus." dan **abort**; bila tidak → hapus baris seperti sekarang + `syncEventHpp`.
3. UI: perbarui `description` `ConfirmDeleteDialog` (baris 452-453) menjadi "Rental tanpa pembayaran akan dihapus beserta tagihan & deposit turunannya. Rental yang sudah dibayar tidak bisa dihapus." Opsional: nonaktifkan tombol hapus per baris bila `rentalHasPayments(row)` (butuh data kas reaktif — `event-detail.tsx` sudah memakai `useDb`/`useCollection`; cek koleksi yang sudah tersedia di scope).
4. Tidak mengubah `lib/derive.ts`.

**Edge case:**
- Rental dengan deposit **kontraktual** (`order.deposit > 0`) tetapi belum dibayar via kas: `vendorDeposit` auto `auto-vd:rental:{id}` hilang bersama order — aman, tidak ada kas yatim.
- Rental yang sudah `returned` + refund: pasti punya kas → otomatis terblokir. Bagus.
- `nextNumber` untuk nomor rental baru memakai jumlah baris (`RO...`); setelah hapus rental tanpa pembayaran, nomor bisa dipakai ulang — sudah jadi perilaku yang diterima (test 3 menunjukkan RO202612008 dipakai ulang). Tidak diubah di sini.
- Data lama yatim (test 3): 2 kas deposit RO202612008 + 2 vendorDeposits + jurnal. Kode tidak membersihkan; catat sebagai data lama.

**Kriteria penerimaan:**
- Buat rental tanpa bayar deposit → hapus → tidak ada sisa kas/deposit/jurnal; nomor rental bisa dipakai ulang.
- Buat rental, bayar deposit (kas keluar) → coba hapus → diblokir dengan pesan; data utuh.
- Buat rental, bayar tagihan vendor (`Bayar tagihan VB-...`) → coba hapus → diblokir.

---

## BETA-023 — `totalPaid` dihitung dobel (High)

**Masalah:** `PaymentFormDialog` menambahkan `amount` ke `row.totalPaid` yang **sudah** diisi `withPaymentState` dari kas → `totalPaid` dobel permanen (WD001 Rp 425 jt vs kas Rp 250 jt); status/termin bisa Paid tanpa kas cukup; invoice `paidAmount` (dari kas) tidak sinkron.

**Akar masalah:**
- `components/forms/forms.tsx:447-456` — `patchEvent` menulis `totalPaid = row.totalPaid + amount`, `paymentStatus`, `paymentTerms`.
- `lib/derive.ts:1064-1086` — `withPaymentState`: `totalPaid = Math.max(event.totalPaid, fromCash)`; nilai dobel yang tersimpan menang selamanya karena `Math.max`.
- `lib/derive.ts:1057-1061` — `paidForEventRaw` = jumlah receipt posted per event (sudah benar sebagai satu-satunya sumber).
- `dpReceived` **tidak** diturunkan; hanya ditulis manual di `PaymentFormDialog` (increment untuk DP) dan dipakai `deriveCustomerDeposits` (`lib/derive.ts:418-445`) serta `cancellationRevenue` (`runStageAction` cancel). Tidak ikut dobel, jadi tidak perlu diubah.

**Perubahan konkret:**

1. `lib/derive.ts` — `withPaymentState`:
   ```ts
   const totalPaid = fromCash  // hapus Math.max(event.totalPaid, fromCash)
   ```
   Ini membuat kas satu-satunya sumber kebenaran dan **otomatis menyembuhkan** `totalPaid` yang sudah dobel di data lama (prepareDb menulis balik).
   - Pastikan `fromCash` tidak menghitung receipt non-pembayaran: `paidForEventRaw` memfilter `type === "receipt"` + `status === "posted"` + `eventId`. Receipt dari `PaymentAllocationSheet` ("Alokasi pembayaran ...", `forms.tsx:1373-1388`) ikut terhitung — itu memang kas masuk baru, jadi benar.
   - `paymentStatus`/`paymentTerms` sudah dihitung dari `totalPaid` yang baru → otomatis benar.
2. `components/forms/forms.tsx` — `PaymentFormDialog.onSubmit` (baris 447-456): hapus penulisan `totalPaid`, `paymentStatus`, `paymentTerms`; pertahankan hanya:
   ```ts
   if (isDp) {
     patchEvent(eventId, (row) => ({ ...row, dpReceived: row.dpReceived + amount }))
   }
   ```
   (atau pertahankan `patchEvent` dengan hanya `dpReceived`; `paymentStatus`/`paymentTerms`/`totalPaid` dibiarkan untuk `prepareDb`.)
   - Setelah `updateCollection("cashTransactions", ...)`, `prepareDb` langsung menghitung ulang status — UI langsung benar.
   - `markPaidTerm` (baris 171-187) menjadi tidak terpakai → hapus fungsi tersebut (cek dulu tidak dipakai di tempat lain; grep menunjukkan hanya dipakai di baris 454).
3. Cek konsumen `totalPaid`:
   - `components/events/event-detail.tsx:234` (`depositReceived` fallback) — tidak terpengaruh.
   - `lib/dummy-data/reports.ts:235` (`paidTermsTotal`) — baca `paymentTerms` hasil derivasi → benar.
   - `runStageAction` cancel: `cancellationRevenue: event.dpReceived` — tidak terpengaruh.
4. Opsional (ketelitian): `dpReceived` juga bisa diturunkan dari receipt ber-deskripsi `DP {code}` agar tahan terhadap input ganda, tetapi ini mengubah semantik data lama; **tidak disarankan** dalam batch ini — cukup pastikan `PaymentFormDialog` satu-satunya penulis `dpReceived`.

**Edge case:**
- Event dengan pembayaran yang dicatat **sebelum** fitur kas ada: tidak ada di aplikasi ini (semua pembayaran lewat `PaymentFormDialog` membuat `cashTransaction`). Verifikasi di data owner: bandingkan `totalPaid` vs jumlah receipt per event; bila ada selisih, itu data lama yang perlu dikoreksi manual.
- `paymentStatus` untuk event `Cancelled` dipertahankan dari data tersimpan (`derive.ts:1078-1079`) — tidak berubah.
- `PaymentAllocationSheet` menambah receipt → `totalPaid` naik. Itu sesuai (kas benar-benar masuk), tetapi perhatikan alur: alokasi **tidak boleh** dipakai untuk pembayaran yang sudah dicatat lewat Record Payment (akan dobel kas). Ini di luar scope BETA-023; catat sebagai risiko terpisah.

**Kriteria penerimaan:**
- Event baru: catat DP Rp 75 jt lalu pelunasan Rp 175 jt → `totalPaid` Rp 250.000.000 (bukan 425 jt); Payment Schedule DP & Pelunasan Paid; Payment Status Paid.
- Data lama: setelah perbaikan, WD001 test 3 `totalPaid` kembali Rp 250.000.000 secara otomatis (prepareDb write-back); invoice INV-WD001 `paidAmount` = Rp 250 jt sinkron.
- Kas kurang dari kontrak → status Partial, bukan Paid.

---

## BETA-022 — Tanggal pengakuan/pembatalan memakai tanggal sistem UTC (High)

**Masalah:** `runStageAction` mengisi `recognizedDate`/`cancelledDate` dengan `today()` (UTC), sehingga semua P&L Agustus–November jatuh ke Desember; tidak ada pilihan tanggal di dialog.

**Akar masalah:**
- `components/forms/forms.tsx:56` — `today()` = `new Date().toISOString().slice(0,10)` (UTC; BETA-033 terpisah, P2).
- `components/forms/forms.tsx:557` (complete → `recognizedDate: today()`), `:592` (cancel → `cancelledDate: today()`).
- Dialog stage hanya punya field Notes: `StageConfirm` (`forms.tsx:462-510`, dipakai `EventStageActions` baris 693-718) dan `EventV2ActionMenu` (`components/events/event-v2-action-menu.tsx:93-100`).
- Tanggal ini dipakai jurnal: `eventRecognizedDate`/`eventCancelledDate` (`lib/derive.ts:137-143`) dan `costAttributionDate` (`lib/derive.ts:151-163`). Perbaikan tanggal sumber → jurnal & P&L ikut benar.

**Perubahan konkret:**

1. `components/forms/forms.tsx` — ubah signature:
   ```ts
   export function runStageAction(key: StageKey, eventId: string, note: string, actionDate?: string)
   ```
   - `complete`: `recognizedDate: actionDate || event.eventDate || today()`
   - `cancel`: `cancelledDate: actionDate || event.eventDate || today()`
   - Validasi format di pemanggil (field date schema sudah `YYYY-MM-DD`); bila kosong → fallback `event.eventDate` (bukan hari ini) agar default masuk akal.
   - Opsional (konsistensi): `logActivity` untuk complete/cancel memakai `actionDate` bila ada, supaya riwayat aktivitas sejajar dengan tanggal jurnal. (`logActivity` saat ini `date: today()` untuk semua aksi — BETA-033, P2; jangan ubah perilaku aksi lain.)
2. `components/forms/forms.tsx` — `StageConfirm`: tambah prop opsional `showDate?: boolean` dan `defaultDate?: string`; bila `showDate`, tambahkan field:
   ```ts
   { name: "actionDate", label: "Tanggal Pengakuan / Pembatalan", type: "date", required: true, defaultValue: defaultDate }
   ```
   `onConfirm` meneruskan `(values.note, values.actionDate)`.
3. `components/forms/forms.tsx` — `EventStageActions` (baris 704-714): untuk `action.key === "complete" | "cancel"`, pass `showDate` + `defaultDate={event?.eventDate}`; `onConfirm={(note, actionDate) => runStageAction(action.key, eventId, note, actionDate)}`.
4. `components/events/event-v2-action-menu.tsx` — di `stageDialogs.map` (baris 84-104): untuk key complete/cancel, tambahkan field `actionDate` (date, required, default `event.eventDate` — ambil dari `events.find(...)` yang sudah ada di baris 32) dan ubah `onSubmit` menjadi `runStageAction(dialog.key, eventId, values.note ?? "", values.actionDate)`.
5. Tidak mengubah `lib/derive.ts` — `eventRecognizedDate`/`eventCancelledDate` sudah membaca field yang diisi.
6. `undoComplete`/`undoCancel` sudah mengosongkan `recognizedDate`/`cancelledDate` — tidak berubah.

**Edge case:**
- Tanggal dipilih **sebelum** tanggal event atau di periode Closed: `postJournal`/`add` di derive menolak jurnal untuk periode Closed (`isClosedPeriod`, `lib/derive.ts:90-94,484`) — jurnal tidak muncul, tetapi `recognizedRevenue` tetap tersimpan. Pertimbangkan validasi ringan: tolak tanggal sebelum `event.eventDate` (peringatan di deskripsi dialog sudah cukup untuk batch ini).
- Event yang sudah Completed/Cancelled **sebelum** fix (data lama test 3): `recognizedDate`/`cancelledDate` masih 29 Des. Kode tidak menulis ulang tanggal lama; pengguna bisa Undo Complete/Cancel lalu ulangi dengan tanggal benar, atau koreksi manual. Catat sebagai data lama.
- `costAttributionDate` meng-cap biaya yang diinput setelah pengakuan ke tanggal pengakuan — dengan tanggal yang benar, PDP/HPP jatuh di periode event yang benar.

**Kriteria penerimaan:**
- Event Agustus (WD002) → Complete Service dengan tanggal 18 Agu 2026 → P&L Agustus: Revenue Rp 85 jt, HPP Rp 39,45 jt; jurnal Service bertanggal 18 Agu.
- Event September (EN003) → Cancel dengan tanggal September → Pendapatan Pembatalan Rp 8 jt & WIP Hangus Rp 12,28 jt muncul di P&L September, bukan Desember.
- Tanpa memilih tanggal (field wajib, default `eventDate`) → tetap masuk periode event.
- By Event periode Agustus: kartu dan tabel konsisten untuk event Agustus (BETA-027 tetap P1, tapi angka periode sudah benar).

---

## Ringkasan perubahan per file

| File | Item | Perubahan |
|---|---|---|
| `components/forms/forms.tsx` | BETA-024 | Guard retur kedua + refund idempoten (`RentalReturnSheet`) |
| `components/purchasing/purchasing-sections.tsx` | BETA-024 | Sembunyikan/nonaktifkan Record Return untuk rental `returned` |
| `components/forms/forms.tsx` | BETA-026 | Skip aset yang sudah posted per periode + validasi `isPeriod` (`DepreciationDialog`) |
| `components/events/event-detail.tsx` | BETA-025 | `rentalHasPayments` + blokir `deleteRental` + teks dialog hapus |
| `lib/derive.ts` | BETA-023 | `withPaymentState`: `totalPaid = fromCash` |
| `components/forms/forms.tsx` | BETA-023 | `PaymentFormDialog` hanya tulis `dpReceived`; hapus `markPaidTerm` |
| `components/forms/forms.tsx` | BETA-022 | `runStageAction` terima `actionDate`; `StageConfirm` + `EventStageActions` field tanggal untuk complete/cancel |
| `components/events/event-v2-action-menu.tsx` | BETA-022 | Field `actionDate` untuk dialog complete/cancel |

## Verifikasi akhir (setelah semua item)

1. `node node_modules/typescript/bin/tsc --noEmit -p .` — hanya error `LayoutProps` (generated `.next`) yang boleh tersisa.
2. Browser read-only pada data owner:
   - Finance → Journals: debit = kredit; periode Agustus–November mulai terisi setelah user mengulang Complete/Cancel dengan tanggal benar (data lama tidak berubah otomatis).
   - Reports → P&L per periode: Revenue/HPP/pembatalan sesuai tanggal event.
   - Purchasing → Rentals: Record Return hilang untuk rental `returned`; hapus rental terblokir bila sudah dibayar.
   - Assets → Run Depreciation: run kedua periode sama → 0 entri baru.
3. Uji E2E singkat dengan data uji baru (jangan reset data owner): rental deposit → retur → coba retur lagi; rental → bayar deposit → coba hapus; event Agustus → complete dengan tanggal Agustus; catat DP+pelunasan → cek `totalPaid`.

## Di luar cakupan rencana ini

- BETA-021 (Reset Data lintas tab), BETA-027 s/d BETA-039 → `docs/IMPROVE_PLAN.md` §8.2 (prioritas P1/P2).
- BETA-014 (cetak dokumen) & BETA-015 (CRM) → ditunda owner.
- BETA-033 (`today()` UTC) → P2; rencana ini hanya menghindari `today()` untuk tanggal pengakuan/pembatalan, bukan mengganti helper tanggal global.
- Data lama yang sudah salah (totalPaid dobel, refund dobel, penyusutan dobel, tanggal pengakuan Des) → perlu koreksi manual atau di-undo/ulang aksi; kode tidak menulis ulang data historis selain `totalPaid` (otomatis sembuh lewat `prepareDb`).

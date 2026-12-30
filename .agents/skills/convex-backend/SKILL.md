---
name: convex-backend
description: "Backend Convex untuk Rencana Dekorasi (C:\\Proj\\renc): schema, query, mutation, auth, migrasi dari localStorage. Gunakan setiap kali bekerja di folder convex/ atau saat menyentuh data backend."
---

# Convex backend — Rencana Dekorasi

Backend Convex untuk app Rencana Dekorasi (sebelumnya semua data di localStorage
`renc:db:v1`). Baca `docs/SCHEMA_CONVEX.md` dulu untuk peta tabel dan konvensi.

## Deployment & verifikasi

- Project Convex: **rencana-dekorasi**, dev deployment `dapper-trout-345`.
  URL ada di `.env.local` (`NEXT_PUBLIC_CONVEX_URL`).
- JANGAN pakai deployment `hidden-falcon-870` — itu milik repo `C:\Proj\rencana`
  (SaaS Project & Finance). Tabelnya bertabrakan.
- `npx`/`tsc` global tidak andal di environment ini. Pakai path lokal:
  - Typecheck: `node node_modules/typescript/bin/tsc --noEmit -p .`
    (error `.next/types` soal halaman inventory yang sudah dihapus = noise lama,
    abaikan; error di file kerja harus nol).
  - Push schema/functions: `node node_modules/convex/bin/main.js dev --once`.
- Sebelum menulis fungsi Convex, baca `node_modules/convex/docs/what-to-use-when.md`
  (wajib per AGENTS.md — versi Convex bisa beda dari yang dikenal), lalu guide
  relevan di `node_modules/convex/docs/`.

## Aturan schema (sudah diputuskan, jangan dilanggar)

- `id` string = ID bisnis yang dipakai route & referensi. BUKAN `_id` Convex.
- Referensi antar-tabel = string `id` bisnis (`eventId`, `accountId`, …), bukan
  `v.id()`. Index lookup by `id` dinamai `by_appId` — `by_id` RESERVED, push gagal.
- Uang = `v.number()` IDR dengan pembulatan 2 desimal (`round2`). Jangan ubah
  ke integer tanpa keputusan PM/user.
- Field turunan (daftar lengkap di docs/SCHEMA_CONVEX.md §4) TIDAK ditulis
  manual — dihitung fungsi dari tabel sumber. Pola lama: `prepareDb`/`derive.ts`
  akan diport ke query/mutation Convex.
- Single tenant: tidak ada `orgId`. Tabel `users` BELUM ada — dibuat saat
  integrasi auth; otorisasi nanti lewat peran user + `ctx.auth.getUserIdentity()`.

## Aturan fungsi Convex

- `query`/`mutation`/`action` dari `./_generated/server`, object form dengan
  `args` validator `v` eksplisit. `api`/`internal` dari `./_generated/api`.
- Index untuk tiap pola baca (`.withIndex`), bukan `.filter()` di query DB.
- Jangan `.collect()` tanpa batas pada tabel besar (events, cashTransactions,
  journalEntries, assetUsages) — pakai `.paginate()`/`.take()`.
- Mutation yang mengubah data keuangan harus idempotent (requestId) dan menolak
  periode `Closed` (lihat `accountingPeriods`).
- Jangan hapus dokumen keuangan — pakai status void/Reversed seperti model lama.
- `"use node"` hanya untuk file action murni.
- Auth nanti: Convex Auth (@convex-dev/auth); tabel `users` + field tautan
  auth dibuat saat integrasi itu — jangan buat tabel sesi sendiri.

## Batas kerja

- Jangan deploy ke production, jangan ubah data produksi.
- Jangan menyentuh repo `C:\Proj\rencana` — backend-nya sudah jalan di
  deployment lain.
- Kontrak fungsi yang mengubah bentuk data untuk FE harus dikoordinasikan
  dulu (lihat channel).

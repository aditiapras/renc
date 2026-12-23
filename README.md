# Rencana Dekorasi

Aplikasi operasional dan keuangan untuk bisnis dekorasi wedding/engagement: event, pelanggan, inventory consumables, aset reusable, pembelian & vendor, finance, laporan, dan pengaturan.

Dokumentasi lengkap penggunaan aplikasi tersedia di:

- [docs/PANDUAN_PENGGUNAAN.md](docs/PANDUAN_PENGGUNAAN.md) — panduan singkat penggunaan
- [docs/DOKUMENTASI_FITUR.md](docs/DOKUMENTASI_FITUR.md) — penjelasan lengkap semua fitur & konsep bisnis
- [docs/ALUR_EVENT_DARI_CUSTOMER_SAMPAI_CLOSING.md](docs/ALUR_EVENT_DARI_CUSTOMER_SAMPAI_CLOSING.md) — alur lengkap event dari customer sampai costing & closing (contoh WD001)
- [plan.md](plan.md) — rencana arsitektur & kebijakan bisnis
- [business_process_dekorasi_wedding.md](business_process_dekorasi_wedding.md) — business requirements
- [task.md](task.md) — daftar task pengembangan

## Menjalankan

```bash
bun install
bun dev
```

Buka [http://localhost:3000](http://localhost:3000) — akan redirect ke `/dashboard`.

## Perintah

```bash
bun dev              # development server
bun run build        # production build
bun run start        # jalankan hasil build
bunx tsc --noEmit    # cek TypeScript
bun run lint         # eslint
```

> Status: UI MVP menggunakan dummy data terpusat di `lib/dummy-data/`. Backend Convex, autentikasi nyata, dan persistensi data belum diaktifkan.

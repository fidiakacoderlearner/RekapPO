# RekapPO

> Tempel chat WhatsApp pesanan, dapatkan rekap produksi dan tagihan dalam hitungan detik.

**IT Competition 2026 — HIMATIF Polindra · Cabang Web Development · Subtema Ekonomi dan Kewirausahaan**

## Deskripsi

RekapPO adalah aplikasi web untuk penjual sistem pre-order (PO) yang menerima pesanan lewat chat WhatsApp. Pengguna menempelkan teks chat, lalu sistem:

- Membaca pesanan (nama pelanggan, produk, jumlah) secara otomatis
- Menyediakan tabel review yang bisa diedit sebelum disimpan
- Menghasilkan rekap produksi per sesi PO
- Membuat tagihan per pelanggan dengan status bayar
- Menyimpan alias produk untuk meningkatkan akurasi parsing berikutnya

## Tech Stack

| Lapisan | Teknologi |
|---|---|
| Framework | Next.js 16 (App Router) + React 19 + TypeScript strict |
| Styling | Tailwind CSS 4 |
| Database | PostgreSQL serverless (Neon) |
| ORM | Drizzle ORM + drizzle-kit |
| Auth | Better Auth |
| Validasi | Zod |
| Package manager | pnpm |
| Hosting | Vercel |

## Prasyarat

- Node.js 20+ (LTS)
- pnpm 9+
- Database PostgreSQL (Neon / lokal)

## Instalasi Lokal

```bash
# 1. Clone repo
git clone https://github.com/fidiakacoderlearner/RekapPO.git
cd RekapPO

# 2. Install dependencies
pnpm install

# 3. Salin environment
cp .env.example .env.local
# Edit .env.local, isi DATABASE_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL

# 4. Jalankan migrasi database
pnpm db:migrate

# 5. Jalankan dev server
pnpm dev
```

Buka [http://localhost:3000](http://localhost:3000).

## Scripts

| Perintah | Fungsi |
|---|---|
| `pnpm dev` | Dev server |
| `pnpm build` | Build produksi |
| `pnpm start` | Jalankan hasil build |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | TypeScript check |
| `pnpm db:generate` | Generate migrasi Drizzle |
| `pnpm db:migrate` | Apply migrasi ke database |

## Struktur Direktori

```
src/
  app/                # App Router pages & API routes
  components/         # UI components
  config/             # Konfigurasi aplikasi
  db/                 # Drizzle schema
  lib/                # Business logic & helpers
    auth/             # Better Auth config
    data/             # Data access layer
    domain/           # Parser & domain logic
    services/         # Service functions
docs/
  PRD.md              # Product Requirements Document
  CONTRACT.md         # Technical contract
  Guidebook.md        # Guidebook lomba
design-system/
  rekappo/MASTER.md   # Design tokens & rules
```

## Data Demo

Semua data demo bersifat **fiktif** dan berlabel simulasi. Tidak ada data pelanggan asli yang disimpan di repo.

## Lisensi

Lihat `docs/LICENSES.md` (dibuat saat penambahan dependensi).

## Catatan

Proyek ini dibuat untuk **IT Competition 2026** dan tidak untuk penggunaan komersial tanpa izin.

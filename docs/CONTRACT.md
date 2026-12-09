# TECHNICAL CONTRACT — RekapPO v1.1

> Dibekukan pada 9 Desember 2026. Semua perubahan harus lewat prosedur review tim (lihat PRD.md bagian 14.3).

## 1. Konvensi Koding

- **TypeScript strict mode** — tidak ada `any` kecuali exception resmi
- **Package manager:** pnpm
- **Bahasa UI:** Indonesia
- **Penamaan DB:** snake_case | **TypeScript:** camelCase (dipetakan otomatis Drizzle)

## 2. Enum Standar

| Enum | Nilai |
|------|-------|
| `paymentStatus` | `belum`, `dp`, `lunas` |
| `matchConfidence` | `tinggi`, `sedang`, `rendah`, `tidak_dikenali` |
| `importBatchStatus` | `staged`, `approved`, `discarded` |

## 3. Skema Database

Lihat `src/db/schema.ts`. Semua tabel milik penjual memerlukan `userId` filter.

## 4. API Endpoints

| Path | Tujuan |
|------|--------|
| `/api/auth/[...all]` | Better Auth (login/register/session) |

## 5. Composables & Helpers

| Fungsi | File | Deskripsi |
|--------|------|-----------|
| `formatRupiah` | `src/lib/format.ts` | Format angka ke Rp (Intl.NumberFormat 'id-ID') |
| `requireUser` | `src/lib/data/auth.ts` | Wrapper untuk proteksi halaman |

## 6. Dependencies Utama

| Package | Versi |
|---------|-------|
| next | 16.5.1 |
| react | 19.3.1 |
| drizzle-orm | ^0.45.4 |
| better-auth | ^1.7.30 |
| zod | ^4.6.7 |
| @neondatabase/serverless | ^1.2.2 |

## 7. Environment Variables

| Variable | Komentar |
|----------|----------|
| `DATABASE_URL` | Koneksi PostgreSQL (Neon) |
| `BETTER_AUTH_SECRET` | Secret auth (32+ karakter) |
| `BETTER_AUTH_URL` | URL produksi (mis: https://rekappo.vercel.app) |

## 8. CI/CD

- GitHub Actions: `lint`, `typecheck`, `test`
- Deploy otomatis Vercel dari branch `main`
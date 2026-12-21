# Rancangan Lanjutan — RekapPO

> Dibuat: 21 Desember 2026 · Sumber kebenaran: `docs/PRD.md` v1.1
> Batas: **feature freeze 24 Des** · **pengumpulan 28 Des 2026**
> Fokus: **P0 saja.** P1 hanya jika P0 stabil (PRD bagian 4).

---

## 1. Kondisi aktual (hasil review 21 Des)

Repo `origin/main` = `ba98085`. `pnpm build` ✅ · `pnpm lint` ✅ · `pnpm test` ✅ (37 tes, 3 file).

### 1.1 Peta milestone vs kenyataan

| PRD | Milestone | Status | Catatan |
|---|---|---|---|
| A0 | Fondasi + kontrak | ✅ | schema, migrasi, auth, data layer, config, landing, docs |
| A1 | Auth, produk, alias, sesi PO, settings, dashboard | ⚠️ ~60% | auth ✅ produk ✅ alias ✅ **sesi PO ❌ settings ❌ dashboard masih stub** |
| A2 | Staging/production Vercel + seed | ❌ | belum ada `scripts/seed-products.ts` |
| A3 | Deploy final, README, LICENSES, bug bash | ❌ | `docs/LICENSES.md` ada, sisanya belum |
| B0 | Fixture, normalize, Zod schema | ✅ | `parsed-sample.json`, `catalog.json`, 37 tes hijau |
| B1 | `parseChat` | ✅ | segmentasi Android/iOS + teks bebas, item, catatan, bayar, hash, duplikat |
| B2 | `matchProduct` penuh, `stageImport`, halaman import | ⚠️ ~40% | **matcher masih stub (exact saja)** · `stageImport` ada · **halaman import ❌** |
| B3 | Korpus ≥30 chat, `parser:evaluate`, laporan | ❌ | script ada tapi **tidak ada `.txt` fixture** → `parser:evaluate` menghasilkan 0 baris |
| B4 | `docs/parser.md`, FAQ, `chat_demo.txt` | ❌ | |
| C0–C4 | Review, approve, produksi, tagihan, ringkasan | ❌ | service `orders/summary` ada **tapi tidak ada halaman maupun Server Action** |

### 1.2 Fungsi yang sudah ada tetapi belum terpasang (tersembunyi)

- `stageImport()` — belum dipanggil siapa pun (halaman import belum ada).
- `approveImport()` — transaksi DB sudah benar, belum ada halaman/action.
- `getSessionSummary()` — belum dipakai; **belum menghitung % lunas & total terbayar (FR-55)**.
- `listPoSessions()` — belum dipakai (dashboard masih "Belum ada sesi PO").

### 1.3 Cacat / risiko yang ditemukan

| # | Masalah | Dampak | Prioritas |
|---|---|---|---|
| R1 | `matchProduct` hanya exact-match (`product-matcher.ts` B1 stub) | **Fitur unggulan "ejaan berbeda" (brownis→brownies) tidak jalan** | 🔴 Tinggi |
| R2 | Tidak ada halaman `/po/[poId]/import` | Alur inti (tempel→parse) tak bisa didemokan | 🔴 Tinggi |
| R3 | Tidak ada halaman review/produksi/tagihan | G3 & G4 (tujuan produk) tak tercapai; 30% bobot fungsional | 🔴 Tinggi |
| R4 | Tidak ada CRUD sesi PO | Alur tak bisa dimulai sama sekali | 🔴 Tinggi |
| R5 | `importedMessages` tidak pernah ditulis → deteksi duplikat hanya dalam 1 tempel | FR-32a/7.7 langkah 3 gagal (impor 2× tidak terdeteksi) | 🟠 Sedang |
| R6 | `approveImport` tidak mengosongkan `rawText` | Pelanggaran privasi (PRD 7.5/7.7) | 🟠 Sedang |
| R7 | `stageImport` selalu pakai default config, `userSettings` tidak pernah dibaca | `/settings` tak berfungsi | 🟠 Sedang |
| R8 | `getSessionSummary` belum % lunas / total terbayar / top produk | FR-55 gagal | 🟠 Sedang |
| R9 | Tidak ada `proxy.ts` (lapisan pertama otorisasi) | PRD 6.5 & 8.3 keamanan | 🟠 Sedang |
| R10 | Tidak ada CI (`.github/workflows`), seed, `not-found`/`error`, layout/nav bersama | PRD 12.1 A0/A2 & 8.4 | 🟡 Rendah |
| R11 | `parser-evaluate` belum punya korpus & tidak mencetak 5 kategori hasil | PRD 10 (`salah_diam = 0`) | 🟡 Rendah |

---

## 2. Rancangan kerja (21–28 Des)

Prinsip: **satu alur utama didemokan dulu, sempurnakan kemudian.** Urutan di bawah = urutan kerja.

### Hari ini — 21 Des (Blokir kritis: buat alur jalan end-to-end)

**1. `matchProduct` fuzzy (R1)** — `src/lib/domain/parser/product-matcher.ts`
- Levenshtein DP sendiri (iterasi per code point, batasi 80 char) + rasio token terurut.
- Ambang `fuzzyUpper=0.85` / `fuzzyLower=0.65` dari `ctx.thresholds`.
- Tie-break selisih ≤ 0,02 → `rendah` + kedua kandidat di `suggestions`; urut `product_id`.
- Tes: persis, sedang, rendah, tidak dikenali, tie-break, urutan token, nonaktif tidak ikut.

**2. Sesi PO (R4)** — `src/app/(app)/po/new`, `/po/[poId]`, `/po/[poId]/edit`, `actions.ts`
- Server Action `createPoSession/updatePoSession/deletePoSession` (Zod; `deliveryOn ≥ closesOn`; hapus sesi berisi pesanan minta konfirmasi).
- `/dashboard` → daftar sesi + `<PoSummary />`/`<PoOrdersList />` placeholder + ringkasan (nama, tanggal, jumlah pesanan, total).

**3. Halaman import (R2)** — `src/app/(app)/po/[poId]/import`
- Client Component area tempel (batas `maxPasteBytes`, pesan Indonesia) + `stageImportAction` → redirect `/po/[poId]/review/[batchId]`.

**4. Layout & navigasi** — `src/app/(app)/layout.tsx`, `src/components/layout/`
- Sidebar/topbar responsif, `Badge` status, `formatRupiah` terpasang, area sentuh ≥44px.

### 22 Des — I2/I3: review, approve, produksi, tagihan (R3)

**5. Review** — `/po/[poId]/review/[batchId]` + `useReducer`
- Kartu pesanan, baris item, teks asli di samping hasil, badge confidence (teks+ikon), tab *Semua·Perlu dicek·Duplikat·Diabaikan*, chip saran, tombol Setujui aktif hanya bila valid (nama, ≥1 item, produk+qty 1–999), validasi Zod ulang di server.

**6. `approveImport` lengkap (R5, R6)**
- Tulis `importedMessages` per hash (unik `poSessionId+messageHash`; langgar → lewati & laporkan).
- Kosongkan `rawText`; set `approved`; revalidate; redirect `/po/[poId]`.
- `discardImportAction` → `discarded` + kosongkan `rawText`.

**7. Produksi & tagihan** — `/po/[poId]/production`, `/po/[poId]/billing`
- Produksi: total per produk = Σ `orderItems.qty`, rincian per pelanggan, `@media print`.
- Tagihan: total=Σ(qty×harga snapshot), sisa, aturan 3 status (`belum/dp/lunas`) divalidasi server, teks tagihan baku + tombol Salin.

**8. `getSessionSummary` (R8)** — tambah total terbayar, % lunas, top 5 produk; pasang ke `PoSummary`.

### 23 Des — B3 + A2: korpus, seed, pengaturan

**9. Korpus & evaluasi (R11)** — `tests/fixtures/chats/NN-*.txt` ≥30 (4+4 Android/iOS, 4 bebas, 6 qty, 5 typo, 4 multi-baris, 2 tanpa qty, 4 catatan/bayar, 3 sistem/media, 2 duplikat, 2 nomor, 1 produk berangka) + `.expected.json`; `parser-evaluate` cetak 5 kategori; tulis `docs/parser-evaluation.md` apa adanya.

**10. Seed & pengaturan (R7, R10)**
- `scripts/seed-products.ts` (8–10 produk fiktif + alias) dan `scripts/seed-demo.ts` (1 sesi lama terisi + 1 sesi kosong), semua `isSimulation=true`.
- `/settings`: `sellerDisplayName`, ambang (0–1, atas > bawah), daftar satuan → `userSettings`; `stageImport` baca settings (fallback config).

**11. Hardening** — `proxy.ts` (lapis 1), halaman `not-found`/`error`, `.github/workflows` (lint, typecheck, test), `docs/parser.md`, `docs/demo/chat_demo.txt`, `docs/demo/skrip.md`.

### 24 Des — Freeze & bug bash

- `pnpm lint && pnpm typecheck && pnpm test && pnpm build` hijau.
- Perbaiki bug bash; pindai repo dari secret/data asli; verifikasi `docs/LICENSES.md`.
- Deploy **staging + production** Vercel, DB Neon terpisah per lingkungan; uji dari commit akun lain (kolaborasi Hobby).

### 25–27 Des — Persiapan final

- README final (instalasi, akun demo, keputusan teknis, hasil parser, lisensi, catatan simulasi).
- Skrip demo 10 menit + video cadangan + tangkapan layar proposal.
- Latihan presentasi; **tag `v1.0-submission` 27 Des** setelah semua setuju.

### 28 Des — Pengumpulan

- Proposal PDF 6 bagian, URL live, URL repo publik; nama `WEBDEV_NAMAKELOMPOK_ASALKAMPUS`.
- Sisakan cadangan ≥1 hari.

---

## 3. Titik temu & kontrak (jangan dilanggar)

- `src/app/(app)/po/[poId]/page.tsx` (Anggota 1) memuat `<PoSummary />` + `<PoOrdersList />` dari `src/components/po/`.
- `parseChat` **murni** — tanpa DB/Next/React; `hash` diinjeksi.
- Setiap query tabel penjual **wajib** filter `userId`; setiap halaman/Server Action **wajib** `requireUser()`.
- Mutasi hanya via Server Action + validasi Zod server.
- Skema DB & migrasi hanya lewat permintaan perubahan kontrak (PRD 14.3).

## 4. Yang dipotong (disengaja)

- P1 (tautan `wa.me`, ekspor CSV/PDF, angka dalam huruf, grafik, riwayat antar-sesi) — **tunda** sampai P0 stabil & sisa waktu.
- E2E Playwright, mode webhook, multi-pengguna — tidak dikerjakan sebelum lomba.
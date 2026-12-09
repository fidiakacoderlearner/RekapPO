# PRD Lengkap — RekapPO

> **Nama kerja:** RekapPO (cek ketersediaan nama dan domain sebelum dipakai)
> **Tagline:** Tempel chat WhatsApp pesanan, dapatkan rekap produksi dan tagihan dalam hitungan detik.
> **Konteks:** IT Competition 2026 (HIMATIF Polindra) — cabang Web Development · subtema Ekonomi dan Kewirausahaan
> **Tech stack:** React (Next.js + TypeScript) · PostgreSQL serverless (Neon) · Vercel
> **Versi:** 1.1 — 9 Desember 2026 · **Batas pengumpulan karya: 28 Desember 2026**
> **Riwayat:** v1.0 memakai Laravel + MySQL. **v1.1 mengganti stack menjadi React + Vercel** (bagian 6, 7, 8, 11, 12, 15, 18 ditulis ulang). Dokumen ini menggantikan semua PRD sebelumnya; satu dokumen ini cukup untuk seluruh tim dan AI agent.

---

## 0. Cara memakai dokumen ini

### 0.1 Untuk tim

Tim terdiri dari **3 anggota** dengan peran:

| Peran | Anggota | Tanggung jawab inti | Bagian yang paling relevan |
|---|---|---|---|
| **Anggota 1 — Fondasi & Platform** (koordinator integrasi dan pengumpulan) | ________ | Repo, skema DB, auth, produk dan alias, sesi PO, layout, deploy Vercel, README | 6, 7.1–7.2, 8, 12 |
| **Anggota 2 — Parser & Impor** | ________ | Modul parser (TypeScript murni), halaman tempel chat, korpus uji, evaluasi | 6, 7.3–7.5, 10, 12 |
| **Anggota 3 — Review, Rekap & Tagihan** | ________ | Halaman review, persetujuan, rekap produksi, tagihan, ringkasan, demo | 6, 7.6–7.10, 9, 12 |

Semua anggota membaca bagian **0–6, 8.2, 12–15, 17–19**. Bagian 7 dibaca sesuai peran, tetapi **setiap anggota harus bisa menjelaskan seluruh alur** saat tanya jawab final.

### 0.2 Untuk AI agent

1. Taruh dokumen ini di repo sebagai `docs/PRD.md`. Pada hari kickoff, **salin bagian 6 (Kontrak teknis) ke `docs/CONTRACT.md`**; file itu menjadi sumber kebenaran kontrak setelahnya.
2. Agent membaca urutan: bagian 15 (aturan agent) → bagian 6 (kontrak) → bagian 7 untuk perannya.
3. Tiap anggota menjalankan agent dengan **prompt peran** di bagian 15.3 dan hanya **satu milestone per sesi**.
4. **Next.js, Better Auth, Drizzle, dan layanan Vercel berubah cepat.** Agent wajib mengikuti dokumentasi **versi paket yang terpasang di repo**, bukan API yang diingat dari pelatihan.

### 0.3 Urutan prioritas jika ada pertentangan

(1) Bagian 6 Kontrak teknis → (2) bagian 7 spesifikasi modul → (3) bagian lain.

### 0.4 Catatan tanggal

Hari ini 9 Desember 2026. Sisa waktu pengembangan efektif sekitar **2 minggu** (feature freeze 24 Des, pengumpulan 27–28 Des). Fitur P1 hanya dikerjakan jika seluruh P0 sudah stabil pada 22 Des.

---

## 1. Ringkasan produk dan constraint lomba

RekapPO adalah web untuk **penjual sistem pre-order (PO) yang menerima pesanan lewat chat WhatsApp** (kue, katering, jastip, makanan rumahan). Penjual tetap memakai chat seperti biasa. Setelah pesanan terkumpul, penjual **menempelkan teks chat** ke RekapPO. Sistem membaca pesanan, mencocokkan nama produk yang ditulis pelanggan (termasuk ejaan berbeda) dengan daftar produk penjual, lalu menghasilkan:

- **Tabel pesanan** per pelanggan yang bisa diedit sebelum disimpan
- **Rekap produksi**: total tiap produk yang harus dibuat
- **Tagihan per pelanggan** dengan status bayar dan teks tagihan siap salin
- **Ringkasan sesi PO**: jumlah pesanan, total nilai, produk terlaris, persentase lunas

### 1.1 Constraint dari guidebook lomba

| Ketentuan | Implikasi |
|---|---|
| Website live aktif di internet (hosting bebas) atau video demo YouTube | Deploy publik; siapkan video demo cadangan |
| Repo GitHub/GitLab **publik**, database disertakan, `README.md` lengkap | Migrasi database + skrip seed + panduan instalasi; **tanpa data asli** |
| Source code tidak boleh berubah setelah batas pengumpulan (28 Des 2026) | Tag `v1.0-submission`, lalu freeze |
| Final: 10 menit presentasi dan demo + 5 menit tanya jawab; harus berjalan tanpa error di lingkungan live | Skenario demo terskrip (bagian 9) |
| Proposal PDF 6 bagian | Peta ke PRD di bagian 16 |
| Bahasa/framework bebas; hormati lisensi library | Catat lisensi di README |
| Peserta harus bisa mempertanggungjawabkan kodenya di depan juri | Bagian 17 (persiapan tanya jawab) |

---

## 2. Masalah dan bukti

### 2.1 Masalah

Banyak usaha kecil menerima pesanan PO lewat WhatsApp dan merekapnya manual. Contoh dari literatur (titik awal; tambahkan bukti primer):

- Katering sehat berbasis PO: admin meminta data pelanggan lewat chat lalu **menyalin manual dari WhatsApp ke Excel**, dengan potensi kesalahan pencatatan tinggi. (https://journalng.uwks.ac.id/karsanusa/article/download/641/374/3076)
- Kedai kue: **detail pesanan hanya terekam di chat WhatsApp**, sehingga merekap menyulitkan admin. (https://digilib.esaunggul.ac.id/public/UEU-Undergraduate-26870-Bab1.Image.Marked.pdf)

### 2.2 Posisi terhadap solusi yang ada

Solusi yang ditemukan umumnya **memindahkan pelanggan** ke form/web order atau toko online, atau **menambah notifikasi WhatsApp otomatis** (https://journal.unimma.ac.id/komtika/id/article/download/15484/6862/66846 dan https://eprints.umk.ac.id/23157/2/Bab%201%20TA.pdf). RekapPO berbeda: **pelanggan tidak berpindah kanal**; penjual yang merapikan hasilnya. Pencarian awal tidak menemukan solusi dengan pendekatan "tempel chat lalu parse", tetapi pencarian itu terbatas. **Jangan menulis "belum ada solusi serupa" di proposal tanpa pengecekan lebih lanjut.**

### 2.3 Mengapa tidak memakai bot WhatsApp

- Jalur resmi (WhatsApp Business Platform, mode *coexistence*) mensyaratkan penjual memakai aplikasi WhatsApp Business dan melakukan onboarding nomornya ke Meta, ditambah server webhook publik dan tarif pesan lewat API. Chat grup lewat Groups API dibatasi maksimal 8 peserta. (https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/)
- Jalur tidak resmi (meniru WhatsApp Web) umumnya melanggar ketentuan WhatsApp dan berisiko membuat nomor diblokir (verifikasi ke ketentuan resmi).
- Tanpa penjual nyata yang mau onboarding, mode webhook tidak bernilai, dan demo live bergantung layanan eksternal.

Keputusan: **tempel chat (P0)**, dengan arsitektur yang memisahkan sumber chat dari parser agar integrasi resmi bisa menjadi **potensi pengembangan**.

### 2.4 Bukti primer yang perlu dikumpulkan

- **Survei singkat** (Google Form, 8–10 pertanyaan: jenis usaha, kanal pesanan, cara merekap, waktu yang dihabiskan, kendala) ke komunitas UMKM/jajanan kampus; target 10–15 jawaban. Bila bisa, wawancarai 1–2 penjual. Catat tanggal dan ringkasan, **anonimkan**.
- 20–30 contoh pola chat untuk korpus uji — **ditulis ulang menjadi fiktif** (bagian 10).
- Ukur waktu rekap manual vs dengan RekapPO pada satu sesi PO yang sama, laporkan apa adanya.

---

## 3. Tujuan, non-goals, persona

### 3.1 Tujuan

| ID | Tujuan | Indikator |
|---|---|---|
| G1 | Mengubah chat berantakan menjadi pesanan terstruktur | Parser mengenali produk dan jumlah; baris ambigu ditandai, bukan ditebak diam-diam |
| G2 | Penjual memegang kendali | Semua hasil parsing bisa diedit sebelum disimpan |
| G3 | Dapur tahu apa yang harus dibuat | Rekap produksi per sesi PO |
| G4 | Penagihan lebih rapi | Tagihan per pelanggan + status bayar + teks siap salin |
| G5 | Sistem makin pintar dipakai | Teks tak dikenali bisa disimpan sebagai alias produk |

### 3.2 Non-goals (jangan dibangun)

- Integrasi WhatsApp API, bot, gateway, atau pembacaan grup otomatis.
- Pembayaran online, marketplace, katalog publik untuk pelanggan, atau akun pelanggan.
- Manajemen stok bahan baku, pengiriman/kurir, akuntansi lengkap.
- AI generatif sebagai mesin parsing (boleh dibahas sebagai pengembangan).

### 3.3 Persona

| Persona | Peran | Kebutuhan |
|---|---|---|
| **Bu Sari — penjual PO rumahan** | `penjual` | Merekap puluhan chat tanpa menyalin satu per satu, tahu total produksi, menagih rapi |
| **Juri lomba** | Pengunjung | Menilai alur, fungsionalitas, dan pemahaman teknis |

Model akses MVP: **satu peran `penjual`**; data tiap penjual terisolasi (`userId`).

---

## 4. Ruang lingkup

**P0 — wajib (MVP):** autentikasi + isolasi data; master produk + alias; sesi PO; tempel chat + parser; tabel review (edit, tandai, setujui); simpan alias dari teks yang dikoreksi; rekap produksi; tagihan + status bayar + teks tagihan; ringkasan sesi; skrip seed demo, README, deploy.

**P1 — hanya jika P0 stabil:** tautan `wa.me` dengan teks terisi; ekspor CSV/Excel dan PDF rekap produksi; angka dalam huruf ("dua", "tiga"); grafik sederhana; riwayat antar-sesi; mode webhook eksperimental dengan nomor sendiri (di balik adapter).

**P2 — jangan disentuh sebelum lomba:** multi-pengguna per usaha, notifikasi, pembayaran online, AI generatif.

---

## 5. Alur sistem

### 5.1 Alur utama

```mermaid
flowchart TD
    A[Penjual login] --> B[Buat sesi PO]
    B --> C[Pelanggan memesan lewat chat WhatsApp seperti biasa]
    C --> D[Penjual salin chat dan tempel ke RekapPO]
    D --> E[Parser memproses teks]
    E --> S[Staging: importBatches status staged]
    S --> F[Tabel review pesanan]
    F --> G{Ada baris perlu dicek / tidak dikenali?}
    G -- Ya --> H[Penjual pilih produk atau koreksi]
    H --> I{Simpan sebagai alias?}
    I -- Ya --> J[Alias baru tersimpan]
    I -- Tidak --> K[Setujui]
    J --> K
    G -- Tidak --> K
    K --> L[Pesanan tersimpan di sesi PO]
    L --> M[Rekap produksi]
    L --> N[Tagihan per pelanggan]
    N --> O[Salin teks tagihan]
    N --> P[Tandai status bayar]
    L --> Q[Ringkasan sesi PO]
```

### 5.2 Pipeline parser

```mermaid
flowchart LR
    A[Teks mentah] --> B[Normalisasi]
    B --> C[Segmentasi pesan per pengirim]
    C --> D[Ekstraksi baris item]
    D --> E[Jumlah dan teks produk]
    E --> F[Pencocokan ke produk dan alias]
    F --> G[Skor keyakinan]
    G --> H[parsed_json + penanda review]
```

### 5.3 Ketergantungan antar-peran

```mermaid
flowchart LR
    A[Anggota 1: skema DB, model, auth, produk, sesi PO, layout] --> B[Anggota 2: tempel dan parse, staging]
    A --> C[Anggota 3: review, rekap, tagihan]
    B -->|importBatches.parsedJson| C
    B -.->|normalize| A
```

Pekerjaan berjalan **paralel lewat kontrak dan fixture**: Anggota 2 menyerahkan `tests/fixtures/parsed-sample.json` di hari pertama sehingga Anggota 3 bisa membangun UI tanpa menunggu parser; Anggota 1 menyerahkan migrasi dan model lebih dulu.

---

## 6. Kontrak teknis (v1.1 — dibekukan saat kickoff)

> Salin bagian ini ke `docs/CONTRACT.md`. Perubahan hanya lewat prosedur di bagian 14.3.

### 6.1 Konvensi umum

- **TypeScript mode `strict`**. Node versi LTS (catat di `.nvmrc`). Package manager: **pnpm**.
- Bahasa UI dan pesan error: **Indonesia**. Kode dan komentar teknis: konsisten per file.
- **Uang = bilangan bulat rupiah** (tanpa desimal). Tampilan lewat `formatRupiah(n: number): string` (memakai `Intl.NumberFormat('id-ID')`; milik Anggota 1).
- Waktu disimpan UTC (`timestamp with time zone`), ditampilkan di zona `Asia/Jakarta`.
- Enum (huruf kecil): `paymentStatus` ∈ `belum|dp|lunas`; `matchConfidence` ∈ `tinggi|sedang|rendah|tidak_dikenali`; `importBatchStatus` ∈ `staged|approved|discarded`.
- **Setiap akses data penjual wajib menyertakan `userId`** lewat lapisan akses data (`src/lib/data/*`). Dilarang menulis query tabel milik penjual tanpa filter `userId`.
- **Validasi semua input di server dengan Zod** (Server Action tidak boleh mempercayai klien). Skema kontrak parser juga berupa Zod schema.
- Data demo dan test **fiktif** dan berlabel simulasi. **Repo publik: dilarang commit chat, nama, nomor, atau secret asli.**
- Penamaan: kolom DB `snake_case`, properti TypeScript `camelCase` (dipetakan oleh Drizzle).

### 6.2 Skema database (PostgreSQL via Drizzle ORM; pemilik: Anggota 1)

Skema didefinisikan di `src/db/schema.ts`; migrasi di folder `drizzle/` (dibuat `drizzle-kit generate`, **di-commit ke repo**).

**Tabel auth (dibuat oleh Better Auth):** `user`, `session`, `account`, `verification`. Tabel `user` ditambah field `sellerDisplayName` (text, nullable) lewat fitur field tambahan Better Auth. **Jangan mengubah tabel auth secara manual**; hasilkan lewat CLI Better Auth dan verifikasi dengan dokumentasi versi terpasang. Primary key `user.id` bertipe **text**, sehingga semua kolom `userId` di bawah bertipe text.

| Tabel | Kolom (selain `id` integer identity, `createdAt`, `updatedAt`) |
|---|---|
| `products` | userId (FK → user, cascade), name, price (integer), unit (text, nullable), isActive (boolean, default true); unik (userId, name) |
| `productAliases` | userId, productId (FK, cascade), alias (text, **sudah dinormalisasi**); unik (userId, alias) |
| `poSessions` | userId, name, closesOn (date), deliveryOn (date, nullable), notes (text, nullable) |
| `importBatches` | userId, poSessionId (FK), rawText (text, nullable), parsedJson (jsonb), statsJson (jsonb), status (enum), approvedAt (timestamp, nullable) |
| `orders` | userId, poSessionId (FK), importBatchId (FK, nullable), customerName (text), customerPhone (text, nullable), notes (text, nullable), paymentStatus (enum, default `belum`), paidAmount (integer, default 0), isSimulation (boolean, default false) |
| `orderItems` | orderId (FK, cascade), productId (FK, nullable, onDelete set null), rawText (text), qty (integer), unitPriceSnapshot (integer), matchConfidence (enum), needsReview (boolean) |
| `importedMessages` | userId, poSessionId (FK), orderId (FK, nullable), messageHash (text); **unik (poSessionId, messageHash)** |
| `userSettings` | userId, key (text), value (jsonb); unik (userId, key) |

Default pengaturan ada di `src/config/rekappo.ts`: `fuzzyUpper=0.85`, `fuzzyLower=0.65`, `units`, `paymentKeywords`, `noteKeywords`, `systemMessagePatterns`, `maxPasteBytes=204800`.

**Aturan migrasi:** hanya Anggota 1 yang mengubah `src/db/schema.ts` dan folder `drizzle/`. Kebutuhan perubahan skema → permintaan perubahan kontrak (14.3). **Jangan menjalankan migrasi atau `drizzle-kit push` ke database production tanpa persetujuan manusia.**

**Driver dan transaksi (verifikasi di A0):** `approveImport` harus berjalan dalam **satu transaksi atomik**. Driver HTTP serverless tertentu tidak mendukung transaksi interaktif. Pilih driver yang mendukung transaksi (mis. driver WebSocket/Pool dari Neon atau `node-postgres`) atau gunakan mekanisme batch atomik yang didukung, lalu **buktikan dengan tes integrasi** bahwa kegagalan di tengah proses membatalkan seluruh perubahan.

```mermaid
erDiagram
    USER ||--o{ PRODUCTS : owns
    USER ||--o{ PO_SESSIONS : owns
    PRODUCTS ||--o{ PRODUCT_ALIASES : has
    PO_SESSIONS ||--o{ IMPORT_BATCHES : stages
    PO_SESSIONS ||--o{ ORDERS : contains
    ORDERS ||--o{ ORDER_ITEMS : has
    PRODUCTS ||--o{ ORDER_ITEMS : referenced_by
    ORDERS ||--o{ IMPORTED_MESSAGES : from
```

### 6.3 Format keluaran parser (`parsed_json`)

```json
{
  "version": "1.0",
  "messages_total": 3,
  "orders": [
    {
      "temp_id": "m1",
      "customer_name": "Rina",
      "customer_phone": null,
      "customer_key": "rina",
      "sent_at": "2026-12-06T09:15:00+07:00",
      "message_hashes": ["<sha256>"],
      "notes": ["Alamat: gg mawar no 4"],
      "payment_hint": false,
      "is_duplicate": false,
      "flags": ["needs_review"],
      "items": [
        {
          "raw_text": "2x brownis coklat",
          "name_text": "brownis coklat",
          "qty": 2,
          "product_id": 12,
          "product_name": "Brownies Coklat",
          "confidence": "sedang",
          "needs_review": true,
          "reason": "fuzzy_match",
          "suggestions": [{"product_id": 12, "score": 0.88}]
        }
      ]
    }
  ],
  "ignored": [{"text": "<Media tidak disertakan>", "reason": "system_message"}],
  "stats": {"items_total": 1, "items_tinggi": 0, "items_sedang": 1, "items_rendah": 0, "items_tidak_dikenali": 0, "orders_duplicate": 0}
}
```

Aturan:
- `needs_review` selalu `true` jika `confidence` bukan `tinggi` atau `qty` bernilai `null`.
- `qty` boleh `null` (jumlah tak ditemukan); `product_id` boleh `null` (rendah/tidak dikenali).
- `reason` ∈ `exact_alias|fuzzy_match|low_similarity|no_match|qty_missing|ambiguous_pattern`.
- `flags` ∈ `needs_review|duplicate|no_items|name_missing|name_guessed`.
- `ignored[].reason` ∈ `system_message|seller_message|media|greeting|not_item`.
- `customer_key` = nama pelanggan ternormalisasi (atau nomor bila tak ada nama); dipakai untuk menawarkan penggabungan.
- `message_hashes` = `sha256(normalize(pengirim) + "|" + (sent_at ?? "") + "|" + normalize(isi pesan))`.
- `name_text` = frasa produk hasil ekstraksi (tanpa jumlah, satuan, pengisi); inilah yang disimpan sebagai alias.

Kunci JSON memakai **snake_case** persis seperti contoh (jangan dipetakan ke camelCase); sebaliknya, properti tabel database di TypeScript memakai camelCase. Skema ini didefinisikan sebagai **Zod schema `parsedJsonSchema`** di `src/lib/domain/parser/schema.ts` (pemilik: Anggota 2); tipe TypeScript diturunkan dengan `z.infer`. `stageImport` memvalidasi keluaran parser dengan skema ini sebelum menyimpan, dan halaman review memvalidasi saat membaca.

### 6.4 Modul dan fungsi

```ts
// src/lib/domain/parser/types.ts (A2)
type ParseContext = {
  sellerDisplayName: string | null;
  catalog: { id: number; name: string; aliases: string[] }[]; // alias sudah ternormalisasi, hanya produk aktif
  thresholds: { fuzzyUpper: number; fuzzyLower: number };
  units: string[];
  noteKeywords: string[];
  paymentKeywords: string[];
  systemMessagePatterns: string[];
  existingHashes: Set<string>;
  hash: (input: string) => string; // diinjeksi (sha256 hex) agar parser tetap murni
};
```

| Modul / fungsi | Pemilik | Tanda tangan |
|---|---|---|
| `src/lib/domain/parser/normalize.ts` | Anggota 2 | `clean(s: string): string` (rapikan, pertahankan pemisah) dan `normalize(s: string): string` (huruf kecil, tanpa tanda baca dan karakter tak terlihat, spasi ringkas, huruf berulang ≥3 jadi 1) |
| `.../parser/order-parser.ts` | Anggota 2 | `parseChat(raw: string, ctx: ParseContext): ParsedJson` — **murni**: tanpa DB, tanpa import dari Next.js/React |
| `.../parser/product-matcher.ts` | Anggota 2 | `matchProduct(nameText: string, ctx: ParseContext): MatchResult` |
| `src/lib/services/import.ts` | Anggota 2 | `stageImport(userId: string, poSessionId: number, rawText: string): Promise<ImportBatch>` |
| `src/lib/services/aliases.ts` | Anggota 1 | `addAlias(userId: string, productId: number, text: string): Promise<ProductAlias>` — normalisasi lewat `normalize()`, validasi unik; melempar `AppError` berkode `ALIAS_CONFLICT` bila bentrok |
| `src/lib/services/orders.ts` | Anggota 3 | `approveImport(userId: string, batchId: number, orders: ApprovedOrderInput[]): Promise<ApproveResult>` — **satu transaksi DB** |
| `src/lib/services/summary.ts` | Anggota 3 | `getSessionSummary(userId: string, poSessionId: number): Promise<SessionSummary>` |
| `src/lib/data/*` | Anggota 1 | Fungsi akses data per entitas; semuanya menerima `userId`. `requireUser()` mengembalikan pengguna sesi atau mengalihkan ke login |
| `src/lib/format.ts` | Anggota 1 | `formatRupiah(n: number): string` |

Mutasi dilakukan lewat **Server Actions** (`actions.ts` di folder rute modul masing-masing). Route Handler hanya dipakai untuk handler Better Auth dan ekspor CSV (P1).

### 6.5 Rute (App Router) dan pemilik

| Path | Halaman | Pemilik |
|---|---|---|
| `/login`, `/register` | Autentikasi | Anggota 1 |
| `/dashboard` | Daftar sesi PO | Anggota 1 |
| `/products`, `/products/new`, `/products/[id]` | Produk dan alias | Anggota 1 |
| `/po/new`, `/po/[poId]`, `/po/[poId]/edit` | Sesi PO | Anggota 1 |
| `/settings` | Pengaturan | Anggota 1 |
| `/po/[poId]/import` | Tempel chat | Anggota 2 |
| `/po/[poId]/review/[batchId]` | Review dan persetujuan | Anggota 3 |
| `/po/[poId]/production` | Rekap produksi | Anggota 3 |
| `/po/[poId]/billing` | Tagihan | Anggota 3 |
| `/api/auth/[...all]` | Handler Better Auth | Anggota 1 |

**Otorisasi berlapis:** proteksi di proxy/middleware (di Next.js 16 `middleware` berganti nama menjadi `proxy`; ikuti dokumentasi versi terpasang) hanya sebagai **lapisan pertama**. **Setiap halaman dan Server Action wajib memanggil `requireUser()` sendiri** dan memfilter data dengan `userId`; jangan mengandalkan proxy saja.

### 6.6 Kepemilikan direktori

| Anggota | Direktori/berkas |
|---|---|
| **1** | `src/db/**`, `drizzle/**`, `drizzle.config.ts`, `src/lib/auth/**`, `src/lib/data/**`, `src/lib/services/aliases.ts`, `src/lib/format.ts`, `src/config/**`, `src/components/ui/**`, `src/components/layout/**`, `src/app/(auth)/**`, `src/app/api/auth/**`, `src/app/(app)/{dashboard,products,settings}/**`, `src/app/(app)/po/new/**`, `src/app/(app)/po/[poId]/page.tsx`, `src/app/(app)/po/[poId]/edit/**`, proxy/middleware, `package.json` dan konfigurasi (`tsconfig`, ESLint, Prettier, Tailwind), `.env.example`, `.github/workflows/**`, `scripts/seed-products.ts`, `docs/CONTRACT.md`, `README.md`, `docs/LICENSES.md` |
| **2** | `src/lib/domain/parser/**`, `src/lib/services/import.ts`, `src/app/(app)/po/[poId]/import/**`, `tests/unit/parser/**`, `tests/fixtures/**`, `scripts/parser-evaluate.ts`, `docs/parser.md`, `docs/parser-evaluation.md`, `docs/demo/chat_demo.txt` |
| **3** | `src/lib/services/{orders,billing,summary}.ts`, `src/app/(app)/po/[poId]/{review,production,billing}/**`, `src/components/po/**`, `tests/unit/{billing,summary}/**`, `tests/integration/{orders,billing,summary}/**`, `scripts/seed-demo.ts`, `docs/demo/**` (selain `chat_demo.txt`) |

**Titik temu:** `src/app/(app)/po/[poId]/page.tsx` (Anggota 1) menampilkan komponen `<PoSummary />` dan `<PoOrdersList />` dari `src/components/po/`. Anggota 1 membuat versi placeholder pada A0; Anggota 3 mengganti isinya.

**Dependensi dan `pnpm-lock.yaml`:** penambahan library dilakukan lewat PR kecil dengan catatan lisensi; setelah `git pull --rebase`, jalankan `pnpm install` agar lockfile konsisten. Perubahan konfigurasi besar (tsconfig, ESLint, Tailwind) hanya oleh Anggota 1.

---

## 7. Spesifikasi per modul

### 7.1 Akun dan isolasi data (Anggota 1)

| ID | Kebutuhan | Kriteria penerimaan |
|---|---|---|
| FR-01 | Daftar, login, logout (email + password) | Validasi email dan password; pesan error Indonesia; logout mengakhiri sesi |
| FR-02 | Isolasi data per penjual | Akses ke data penjual lain tidak mungkin (hasil kosong atau 404); **tes integrasi untuk produk, alias, sesi PO, import batch, pesanan** |

Teknis:
- Autentikasi memakai **Better Auth** dengan adapter Drizzle. (Auth.js kini berada di bawah Better Auth dan hanya menerima perbaikan keamanan; untuk proyek baru arahan resmi mengarah ke Better Auth.) Verifikasi konfigurasi hashing password dan cookie sesi di dokumentasi versi terpasang.
- `requireUser()` dipakai di setiap halaman dan Server Action; seluruh fungsi di `src/lib/data/*` menerima `userId` dan memfilter dengannya.
- Mutasi hanya lewat Server Action yang memeriksa sesi dan memvalidasi input dengan Zod. Jangan membuat endpoint mutasi tanpa pemeriksaan sesi.
- Keamanan dasar: tanpa secret di repo, `DATABASE_URL`, `BETTER_AUTH_SECRET`, dan `BETTER_AUTH_URL` hanya di variabel lingkungan Vercel dan `.env.local` (di-gitignore); batasi ukuran input sesuai `maxPasteBytes`.

### 7.2 Produk, alias, sesi PO, pengaturan (Anggota 1)

| ID | Kebutuhan | Kriteria penerimaan |
|---|---|---|
| FR-10 | CRUD produk: nama, harga, satuan, aktif | Harga integer ≥ 0; nama unik per penjual |
| FR-11 | Alias produk (banyak per produk) | Alias dinormalisasi lewat `normalize()`; unik per penjual; tidak bentrok dengan nama/alias produk lain; pesan error jelas |
| FR-12 | Produk nonaktif tidak dipakai pencocokan | Fungsi `getActiveCatalog(userId)` hanya mengembalikan produk aktif (diuji) |
| FR-20 | CRUD sesi PO: nama, tanggal tutup, tanggal kirim/ambil | `deliveryOn` tidak sebelum `closesOn`; menghapus sesi yang sudah punya pesanan butuh konfirmasi |
| FR-21 | Daftar sesi dengan ringkasan singkat | Nama, tanggal, jumlah pesanan dan total (dari `getSessionSummary`; strip sebelum tersedia) |
| — | Halaman `/settings` | Ubah `sellerDisplayName`, ambang kemiripan (0–1, atas > bawah), daftar satuan; default dari `src/config/rekappo.ts` |
| — | `/dashboard` | Daftar sesi PO + tombol buat sesi baru |

Alias disimpan **sudah dinormalisasi**; menghapus produk menghapus aliasnya (cascade), menonaktifkan tidak. Menghapus produk yang sudah ada di pesanan: `productId` menjadi null, sedangkan `rawText` dan `unitPriceSnapshot` tetap menyimpan riwayat.

---

### 7.3 Parser (Anggota 2)

Semua berupa **TypeScript murni** di `src/lib/domain/parser/` (fungsi `parseChat`; tanpa akses DB, tanpa import dari Next.js/React). **Deterministik**: input sama + konteks sama → keluaran sama. Prinsip utama: **jangan menebak diam-diam**; ragu → `needs_review`.

**Normalisasi.**
- `clean()`: samakan baris baru, ganti spasi tak terputus, buang karakter tak terlihat (penanda arah teks, BOM, zero-width), ringkas spasi; **pertahankan pemisah** (`, ; + &`, baris baru) dan tanda `:`.
- `normalize()`: huruf kecil (Unicode), buang emoji dan tanda baca selain huruf/angka/spasi, ringkas spasi, huruf sama berulang ≥3 jadi 1, trim.
- Kamus satuan dan sinonim ada di konfigurasi, bukan hard-code.

**Segmentasi pesan** — dua mode otomatis:
1. **Mode berformat** (ada ≥1 baris header): header = tanggal, jam, pengirim; baris lain adalah lanjutan pesan sebelumnya. Pola awal (sesuaikan setelah uji ekspor nyata):
   - Android: `^(\d{1,2})/(\d{1,2})/(\d{2,4}),? (\d{1,2})[.:](\d{2}) - (.+?): (.*)$`
   - iOS: `^\[(\d{1,2})/(\d{1,2})/(\d{2,4}),? (\d{1,2})[.:](\d{2})(?:[.:](\d{2}))?\] (.+?): (.*)$`
   - Urutan hari/bulan bergantung locale: **jangan** membuat logika bisnis yang bergantung padanya. `sent_at` hanya informasi bila berhasil diurai, selain itu `null`.
2. **Mode teks bebas** (tak ada header): blok dipisah baris kosong; tiap blok = satu pesanan. Nama dari baris `Nama:`/`Atas nama:`; bila tak ada, heuristik terbatas (baris pertama tanpa angka dan ≤4 kata, diikuti baris yang tampak item) dengan flag `name_guessed`; bila gagal, `customer_name = null` dan flag `name_missing`.

**Diabaikan** (masuk `ignored` dengan alasan): pesan sistem WhatsApp (pola di `systemMessagePatterns`), media tanpa teks, dan pesan dari akun penjual (`sellerDisplayName`, dicocokkan setelah normalisasi).

**Ekstraksi item.**
1. Per pesan: pecah per baris, lalu per pemisah `, ; + &` dan kata penghubung `dan`, `sama`, `sm`.
2. Buang **kata pengisi** (konfigurasi: kak, min, mau, pesan, order, po, ya, tolong, minta, makasih, sapaan, dll.). Baris yang hanya sapaan → `ignored: greeting`.
3. **Cek catatan dan pembayaran lebih dulu**: kata kunci catatan (alamat, kirim, antar, ambil, jam, tanggal, tanpa, extra, catatan) → `notes`; kata kunci bayar (tf, transfer, sudah bayar, dp, lunas, bukti) → `payment_hint = true`. Baris seperti itu bukan item.
4. **Prioritas pola item** (pada segmen yang sudah dibersihkan):
   - (a) Seluruh segmen cocok persis dengan nama/alias produk (mis. "brownies") → `qty = null`, `reason = qty_missing`, `needs_review = true`. (Melindungi nama produk yang mengandung angka.)
   - (b) Jumlah di depan: `^(?<qty>\d{1,3})\s*(?:x|<satuan>)?\s*(?<name>[a-z].*)$`
   - (c) Jumlah di belakang: `^(?<name>[a-z].*?)\s*(?:x|=|:)?\s*(?<qty>\d{1,3})\s*(?:x|<satuan>)?$`
   - `qty` valid 1–999; di luar itu → `reason = ambiguous_pattern`, `needs_review = true`.
   - Segmen yang tak cocok pola apa pun → `ignored: not_item` (tetap tampil di review).
5. `name_text` = nama setelah jumlah, satuan, dan pengisi dibuang. `raw_text` = segmen asli.

**Metadata pesanan.**
- `customer_name` = nama pengirim; bila ada "atas nama X" di pesan, pakai X.
- Pengirim berupa nomor (`^\+?[\d\s\-]{8,}$`) → `customer_phone` (hanya digit dan awalan `+`), `customer_name = null`, flag `name_missing`.
- `customer_key`, `message_hashes` sesuai 6.3. `is_duplicate = true` bila hash ada di `existingHashes` **atau** muncul lagi dalam teks yang sama (kemunculan kedua dan seterusnya).
- Pesanan tanpa item → flag `no_items`.

### 7.4 Pencocok produk — `matchProduct` (Anggota 2)

Masukan: `name_text`, katalog (produk **aktif** + alias ternormalisasi), ambang. Keluaran: `product_id|null`, `confidence`, `reason`, `score`, `suggestions` (maks 3).

1. `normalize(name_text)`.
2. **Cocok persis** dengan nama/alias → `tinggi`, `exact_alias`, skor 1.
3. Selain itu hitung kemiripan tiap kandidat: `max(rasio_biasa, rasio_token_terurut)`, `rasio = 1 − levenshtein / panjang_maks`. Rasio token terurut membandingkan token yang diurutkan alfabet agar urutan kata ("coklat brownies") tidak menjatuhkan skor.
4. Skor terbaik `s`: `s ≥ fuzzy_upper` → `sedang` (`fuzzy_match`, `needs_review`, `product_id` diisi); `fuzzy_lower ≤ s < fuzzy_upper` → `rendah` (`low_similarity`, `product_id = null`, hanya `suggestions`); `s < fuzzy_lower` → `tidak_dikenali` (`no_match`).
5. **Tie-break:** dua produk berbeda dengan skor terbaik selisih ≤ 0,02 → turunkan ke `rendah` dengan kedua kandidat di `suggestions`. Urutan kandidat stabil (urut `product_id`).

Catatan teknis: implementasikan Levenshtein sendiri (pemrograman dinamis) agar deterministik dan Unicode-aware (iterasi per code point); batasi panjang string (mis. 80 karakter) agar biaya tetap kecil; **uji dengan teks panjang dan karakter non-ASCII**.

### 7.5 Tempel chat dan staging (Anggota 2)

| ID | Kebutuhan | Kriteria penerimaan |
|---|---|---|
| FR-30 | Halaman `/po/[poId]/import`: area tempel (Client Component) + Server Action `stageImportAction` | Teks kosong ditolak; batas `maxPasteBytes` dengan pesan jelas; nyaman di HP |
| FR-31a | `stageImportAction` memanggil `stageImport` | **Tidak ada pesanan tersimpan**; hanya `importBatches` status `staged` |
| FR-32a | Deteksi duplikat | `existingHashes` dari `importedMessages` sesi tsb; duplikat ditandai `is_duplicate`, **tidak dibuang** |
| — | Redirect ke `/po/[poId]/review/[batchId]` | Setelah staging pengguna langsung melihat hasil |
| — | Privasi | `rawText` hanya di staging; dikosongkan saat approve/discard (Anggota 3). **Teks chat tidak dikirim ke layanan pihak ketiga mana pun.** |

`stageImport`: (1) panggil `requireUser` di Server Action dan pastikan sesi PO milik `userId`; (2) ambil produk aktif + alias → `catalog`; (3) ambil pengaturan pengguna (fallback `src/config/rekappo.ts`); (4) bangun `ParseContext` (termasuk `existingHashes` dan fungsi `hash` sha256); (5) panggil `parseChat`; (6) validasi hasil dengan `parsedJsonSchema`; (7) simpan `importBatches` dengan `parsedJson` dan `statsJson`; (8) kembalikan batch. **Adapter sumber chat:** `stageImport` menerima teks; sumber (tempel hari ini, webhook kelak) tidak memengaruhi parser.

### 7.6 Halaman review — `/po/[poId]/review/[batchId]` (Anggota 3)

Sumber: `importBatches.parsedJson`. Halaman dirender di server (memuat batch milik pengguna), lalu diteruskan ke **Client Component** yang mengelola state editan dengan `useReducer`. **Tidak ada data tersimpan sebelum penjual menekan Setujui.**

| ID | Kebutuhan | Kriteria penerimaan |
|---|---|---|
| FR-40 | Kartu pesanan + baris item: teks asli, hasil parsing, badge keyakinan | Baris perlu dicek bertanda jelas (**teks dan ikon, bukan hanya warna**) |
| FR-41 | Edit sebelum simpan: ganti produk, ubah jumlah, hapus baris, ubah nama, tambah item manual | Perubahan tampil langsung; total terhitung ulang |
| FR-42 | Tampilkan teks asli di samping hasil parsing | Penjual bisa membandingkan cepat |
| FR-43 | **Simpan sebagai alias** | Alias = `name_text`; lewat `addAlias`; berlaku untuk parsing berikutnya (diuji); bentrok → pesan jelas tanpa membatalkan pekerjaan |
| FR-44 | Gabung pesanan pelanggan yang sama (`customer_key`) | Item produk sama dijumlahkan; catatan dan `message_hashes` disatukan; bisa dibatalkan sebelum Setujui |

Tata letak: bilah ringkas (jumlah pesanan, baris perlu dicek, duplikat, baris diabaikan); tab **Semua · Perlu dicek · Duplikat · Diabaikan**; pilihan produk hanya produk aktif milik penjual; chip saran untuk `rendah`; **duplikat dikecualikan secara bawaan** dengan opsi "sertakan"; daftar baris diabaikan beserta alasan; responsif (di bawah breakpoint `md` tabel menjadi kartu; area sentuh ≥ 44 px); elemen formulir dapat diakses keyboard dan punya label.

**Aturan persetujuan (validasi klien dan server):** tombol Setujui aktif hanya jika untuk setiap pesanan yang disertakan: (a) nama pelanggan terisi, (b) ≥1 item, (c) tiap item punya produk dan jumlah 1–999. Server **memvalidasi ulang semuanya dengan Zod** (produk milik penjual dan aktif, rentang jumlah, ukuran daftar) dan tidak mempercayai klien.

### 7.7 Persetujuan — `approveImport` (Anggota 3)

Dipanggil dari Server Action `approveImportAction`. **Satu transaksi DB** (lihat catatan driver di 6.2):
1. Pastikan batch milik pengguna dan berstatus `staged` (selain itu tolak; idempoten).
2. Untuk tiap pesanan: buat `orders` (`paymentStatus = belum`, `paidAmount = 0`, `importBatchId`) dan `orderItems` dengan **`unitPriceSnapshot` = harga produk saat itu**, `rawText`, `matchConfidence`, `needsReview` mengikuti keadaan akhir.
3. Simpan `importedMessages` per hash, terhubung ke `orderId`. Bila pelanggaran keunikan (pesan sudah pernah diimpor), lewati pesanan itu dan laporkan jumlah yang dilewati.
4. Set batch `approved`, isi `approvedAt`, **kosongkan `rawText`**.
5. Revalidasi cache halaman sesi PO, lalu arahkan ke `/po/[poId]` dengan pesan sukses dan jumlah.

`discardImportAction`: set `discarded` dan kosongkan `rawText`.

---

### 7.8 Rekap produksi — `/po/[poId]/production` (Anggota 3)

| ID | Kebutuhan | Kriteria penerimaan |
|---|---|---|
| FR-50 | Total per produk untuk satu sesi PO | Jumlah sama dengan penjumlahan semua `orderItems.qty` per produk (diuji); rincian per pelanggan bisa dibuka; ramah cetak (`@media print`) |

### 7.9 Tagihan — `/po/[poId]/billing` (Anggota 3)

`total pesanan = Σ (qty × unitPriceSnapshot)`; `sisa = total − paidAmount` (integer rupiah).

| Status | Aturan `paidAmount` |
|---|---|
| `belum` | 0 |
| `dp` | 0 < paid < total |
| `lunas` | paid = total (diisi otomatis) |

Validasi di server. `payment_hint` dari parser hanya badge informasi; **tidak** mengubah status otomatis.

| ID | Kebutuhan | Kriteria penerimaan |
|---|---|---|
| FR-51 | Tagihan per pelanggan | Total = Σ(qty × harga snapshot) |
| FR-52 | Status bayar + jumlah dibayar | Sisa terhitung benar; aturan tiga status ditegakkan |
| FR-53 | Teks tagihan siap salin | Sesuai format baku di bawah; tombol Salin dengan cadangan |
| FR-54 *(P1)* | Tautan `wa.me` | `https://wa.me/<nomor-digit>?text=<teks-urlencode>`; hanya membuka WhatsApp, **tidak mengirim otomatis**; verifikasi format ke dokumentasi resmi |

Format baku teks tagihan:

```
Halo Kak {nama}, berikut rincian pesanan {nama_po}:
- {produk} x{qty} = Rp{subtotal}
...
Total: Rp{total}
Sudah dibayar: Rp{paid}        (baris ini hanya jika paid > 0)
Sisa: Rp{sisa}
Terima kasih 🙏
```

### 7.10 Ringkasan sesi (Anggota 3)

| ID | Kebutuhan | Kriteria penerimaan |
|---|---|---|
| FR-55 | `getSessionSummary`: jumlah pesanan, total nilai, total terbayar, **% lunas (= persentase jumlah pesanan berstatus lunas)**, produk terlaris (5 teratas menurut jumlah) | Angka konsisten dengan data (diuji dengan data uji) |

Tampil di `<PoSummary />`; daftar pesanan dengan status bayar di `<PoOrdersList />`. Grafik sederhana opsional (P1).

---

## 8. Tech stack dan non-fungsional

### 8.1 Tech stack

| Lapisan | Pilihan | Catatan |
|---|---|---|
| Framework | **Next.js (App Router) + React + TypeScript strict** | Versi stabil terbaru; ikuti dokumentasi versi terpasang. Di Next.js 16 `middleware` berganti nama menjadi `proxy` |
| Styling | Tailwind CSS; ikon dan komponen UI opsional (mis. lucide-react, shadcn/ui) | Catat lisensi tiap library di `docs/LICENSES.md` |
| Database | **PostgreSQL serverless — Neon, dipasang lewat Vercel Marketplace** | Vercel Postgres sudah tidak tersedia; Postgres kini lewat Marketplace (Neon, Prisma Postgres, Supabase, dll.) |
| ORM | **Drizzle ORM + drizzle-kit** | Alternatif: Prisma. Pilih satu dan konsisten |
| Auth | **Better Auth** (email + password) | Lihat 7.1 |
| Validasi | **Zod** | Dipakai juga untuk kontrak `parsedJson` |
| Pengujian | **Vitest** (unit parser, billing, summary, integrasi DB) | E2E Playwright untuk alur demo adalah P1 |
| Kualitas | ESLint + Prettier + `tsc --noEmit` | Dijalankan di CI |
| CI | GitHub Actions: `lint`, `typecheck`, `test` pada setiap PR | Disarankan |
| Hosting | **Vercel (plan Hobby)** + deploy otomatis dari GitHub | Lihat 8.2 |
| Ekspor (P1) | CSV via Route Handler; PDF lewat CSS cetak (`@media print`) tanpa library | |

### 8.2 Catatan platform: Vercel dan Neon (WAJIB dibaca Anggota 1; dibaca semua)

| Topik | Fakta dan keputusan | Tindakan |
|---|---|---|
| **Syarat Hobby** | Plan Hobby gratis tetapi **hanya untuk penggunaan pribadi non-komersial**; penggunaan komersial membutuhkan Pro atau Enterprise (Fair Use Guidelines Vercel). Proyek lomba mahasiswa masuk akal sebagai non-komersial. | **Jangan memakai Hobby untuk usaha nyata** setelah lomba; bila dikomersialkan, pindah ke Pro atau hosting lain. Verifikasi syarat terbaru sebelum mendaftar |
| **Batas durasi** | Fungsi di Hobby berdurasi maksimal 300 detik (default dan maksimum) | Cukup untuk parsing; jaga agar parsing tetap cepat dan ukuran tempel dibatasi |
| **Melebihi batas** | Di Hobby tidak ada tagihan tambahan, tetapi akun dapat **di-pause** bila melebihi batas penggunaan | Pantau penggunaan di dashboard, terutama menjelang penilaian dan final (Jan 2027) |
| **Kolaborasi deploy** | Di Hobby, penulis commit harus pemilik tim Hobby agar bisa deploy; **kolaborasi gratis untuk repositori publik**. Forum komunitas Vercel melaporkan deploy terblokir pada Hobby karena email commit privat GitHub (`noreply`) dan karena trailer co-author otomatis dari agent AI | **Uji di A0:** commit dari Anggota 2 dan 3 harus berhasil ter-deploy. Samakan email commit dengan akun GitHub, **matikan trailer `Co-Authored-By` otomatis dari agent** (lihat 14.1), dan siapkan **cadangan:** Anggota 1 (pemilik) men-deploy `main` lewat Vercel CLI dari komputernya |
| **Repo publik** | Repo lomba wajib publik, jadi secret **hanya** di variabel lingkungan Vercel | Tidak ada `.env` ter-commit; sediakan `.env.example` |
| **Neon (cold start)** | Pada plan gratis, compute Neon berhenti otomatis setelah ±5 menit tanpa aktivitas (sumber sekunder 2026; verifikasi), sehingga request pertama bisa lebih lambat | **Pemanasan 5–10 menit sebelum demo, penilaian, dan final**; catat di skrip demo |
| **Pilihan Supabase** | Supabase gratis dilaporkan mem-pause proyek yang tidak aktif ±1 minggu (sumber sekunder) | Tidak dipilih karena jendela penilaian panjang (29 Des–10 Jan); bila dipilih, atur pengingat agar proyek tetap aktif |
| **Lingkungan** | Siapkan database terpisah untuk **staging/preview** dan **production** (mis. proyek atau cabang Neon terpisah) | Variabel lingkungan Vercel dibedakan per lingkungan (Production/Preview) |
| **Preview deployment** | Vercel dapat membuat URL preview per cabang/PR dari integrasi Git (verifikasi di dashboard) | Gunakan untuk review silang UI sebelum merge |
| **Upload file** | MVP tidak mengunggah file | Tidak memerlukan Blob/storage tambahan |

### 8.3 Non-fungsional

| Aspek | Kebutuhan |
|---|---|
| Fungsionalitas | Seluruh P0 jalan tanpa error di lingkungan live (bobot 30%) |
| Responsif | Nyaman di HP (penjual bekerja dari HP); area tempel dan tabel review bisa dipakai dengan sentuhan |
| UX | Maks 3 langkah dari tempel chat ke rekap; pesan error Indonesia; state kosong informatif; hasil parsing selalu bisa dikoreksi; indikator loading pada aksi server |
| Keamanan | Sesi dicek di setiap halaman dan Server Action; filter `userId` di semua query; validasi Zod di server; tanpa secret di repo; batasi ukuran input |
| Privasi | Data pelanggan seminimal mungkin; `rawText` dikosongkan setelah approve/discard; **data demo fiktif** |
| Kualitas kode | Logika bisnis di `src/lib/**`, bukan di komponen; tes untuk parser, otorisasi, dan perhitungan uang |
| Dokumentasi | README: deskripsi, fitur, stack, instalasi lokal (Node, pnpm, `.env.local`, database), akun demo, keputusan teknis, hasil pengukuran parser, lisensi library, catatan data simulasi |

### 8.4 Komponen UI bersama (Anggota 1, pada A0)

Layout aplikasi responsif, navigasi, notifikasi/toast, tombol, input, tabel/kartu responsif, dan komponen `Badge` untuk status (tinggi/sedang/rendah/tidak dikenali, belum/dp/lunas) dengan **teks dan ikon**; `formatRupiah()`.

---

## 9. Data demo dan skenario final

### 9.1 Seeder (semua berlabel DATA SIMULASI, `isSimulation = true` pada pesanan)

- 1 akun penjual demo; 8–10 produk fiktif dengan alias (`scripts/seed-products.ts`, Anggota 1).
- Satu sesi PO lama berisi pesanan fiktif yang sudah disetujui (campuran status bayar) agar dasbor tak kosong, dan satu sesi baru **kosong untuk demo langsung** (`scripts/seed-demo.ts`, Anggota 3; dijalankan manusia ke DB staging/production).
- `docs/demo/chat_demo.txt` (Anggota 2): ±25 pesan fiktif yang **sengaja** memuat ejaan berbeda, pesan multi-baris, alamat di catatan, petunjuk bayar, satu pesan tanpa jumlah, dan satu pesan tak dikenali.

### 9.2 Skenario demo 10 menit

| Menit | Aksi |
|---|---|
| 0–2 | Masalah penjual PO: salin manual dari chat ke Excel (dengan hasil survei) |
| 2–3 | Tunjukkan chat berantakan yang akan direkap |
| 3–5 | Tempel chat, parser berjalan, tabel review muncul |
| 5–6 | Koreksi baris yang ditandai, simpan sebagai alias, setujui |
| 6–7 | Rekap produksi dan total per produk |
| 7–8 | Tagihan per pelanggan, ubah status bayar, salin teks tagihan |
| 8–9 | Impor teks yang sama lagi (deduplikasi); ringkasan sesi |
| 9–10 | Arsitektur singkat, keputusan teknis, batas sistem, pengembangan |

Siapkan: **pemanasan database 5–10 menit sebelumnya** (8.2), akun demo siap login, koneksi cadangan, video cadangan, satu chat "belum diproses" untuk demo langsung, dan `docs/demo/skrip.md` (waktu per langkah + "bila gagal").

---

## 10. Korpus uji dan evaluasi parser (Anggota 2)

Simpan di `tests/fixtures/chats/NN-nama.txt` dengan harapan di `NN-nama.expected.json`, memakai `tests/fixtures/catalog.json` (8–10 produk fiktif + alias). **Minimal 30 chat, semuanya fiktif.** Variasi wajib:

| Variasi | Minimal |
|---|---|
| Format header Android dan iOS | 4 + 4 |
| Teks bebas tanpa header | 4 |
| Jumlah di depan, di belakang, dengan/tanpa satuan | 6 |
| Typo dan ejaan beda (brownis, browniez, resol) | 5 |
| Pesan multi-baris dan multi-item dalam satu baris | 4 |
| Jumlah tidak ditulis | 2 |
| Alamat/catatan dan petunjuk bayar | 4 |
| Pesan sistem, media, balasan penjual | 3 |
| Duplikat (tempel dua kali, pesan sama dua kali) | 2 |
| Pengirim berupa nomor | 2 |
| Produk bernama mengandung angka | 1 |

**Dilarang** memakai chat asli di repo. Bila menyusun dari contoh asli secara pribadi, tulis ulang menjadi fiktif dan ubah semua nama/nomor.

`pnpm parser:evaluate` menjalankan korpus dan mencetak, per **item yang diharapkan**:

| Hasil | Arti |
|---|---|
| `benar_otomatis` | Produk dan jumlah benar, confidence `tinggi` |
| `benar_dengan_review` | Benar (atau saran benar), tetapi `needs_review = true` |
| `salah_ditandai` | Salah, tetapi `needs_review = true` |
| **`salah_diam`** | Salah dan `needs_review = false` — **kesalahan paling berbahaya** |
| `terlewat` | Item yang diharapkan tidak terdeteksi |

Tujuan desain: **`salah_diam` = 0.** Laporkan angka apa adanya di `docs/parser-evaluation.md`; **jangan menulis persentase yang tidak diukur** dan jangan menyetel korpus agar hasilnya tampak bagus.

---

## 11. Tes wajib per modul

Tes memakai **Vitest**. Tes yang menyentuh database memakai **database uji terpisah** (mis. Postgres lokal atau cabang/proyek Neon khusus uji); **jangan pernah menjalankan tes pada database production**.

**Anggota 1:** isolasi data lintas pengguna (produk, alias, sesi PO, import batch, pesanan); validasi produk (harga, nama unik) dan alias (unik, bentrok); `addAlias`; `getActiveCatalog`; validasi sesi PO; `formatRupiah`.

**Anggota 2:**
- Unit `normalize`/`clean` (≥10 kasus).
- Unit `parseChat`: semua contoh di bawah, tiap pola header, mode teks bebas, pesan sistem/media/penjual, duplikat dalam satu tempel, nama berupa nomor, qty di luar batas, determinisme (dua kali jalan, hasil identik).
- Unit `matchProduct`: persis, fuzzy sedang, rendah, tidak dikenali, tie-break, urutan token, produk nonaktif tidak ikut.
- Integrasi `stageImport`: membuat batch `staged`, menolak teks kosong dan terlalu besar, penjual lain tidak bisa mengimpor ke sesi orang lain, menandai duplikat dari `importedMessages`, hasil lolos `parsedJsonSchema`.
- `pnpm parser:evaluate` berjalan tanpa error.

Contoh kasus uji parser (fiktif):

| Input | Hasil yang diharapkan |
|---|---|
| `kak pesan brownies 2 ya` | brownies × 2, keyakinan tinggi |
| `2x brownis coklat, 1 box lemper` | brownies coklat × 2 (sedang bila hasil fuzzy), lemper × 1 |
| `risol mayo x3` | risol mayo × 3 |
| `mau pesan bolu pandan sama bolu keju masing2 1` | **ditandai perlu dicek** ("masing-masing" di luar MVP) |
| `Alamat: gg mawar no 4` | masuk catatan, bukan item |
| `sudah tf ya kak` | penanda petunjuk bayar; status bayar tidak berubah |
| Pesan media tanpa teks | diabaikan |
| Pesan sama diimpor dua kali | tidak menggandakan |
| `brownies` tanpa jumlah | item ditandai perlu dicek (qty belum diketahui) |
| `browniez 2` (typo berat) | rendah atau tak dikenali, wajib konfirmasi |

**Anggota 3:** integrasi `approveImport` (tanpa nama, tanpa item, produk bukan milik penjual, jumlah di luar batas, **transaksi atomik: kegagalan di tengah membatalkan semua**, snapshot harga benar, `rawText` dikosongkan, approve dua kali tidak menggandakan); deduplikasi via `importedMessages`; rekap produksi sama dengan penjumlahan item; tagihan (total, sisa, tiga status, format teks baku); ringkasan konsisten; isolasi (review/produksi/tagihan sesi orang lain); gabung pesanan menjumlahkan produk sama; satu tes komponen atau E2E untuk aturan tombol Setujui (P1 untuk E2E).

---

## 12. Pembagian tim, milestone, dan serah terima

### 12.1 Anggota 1 — Fondasi & Platform (koordinator integrasi dan pengumpulan)

| Milestone | Isi | Definition of done |
|---|---|---|
| **A0** (9–11 Des) | Repo publik + Next.js (TypeScript strict, Tailwind, ESLint/Prettier, pnpm); `docs/CONTRACT.md` dan `docs/PRD.md`; **skema Drizzle untuk semua tabel + migrasi**, tabel Better Auth; klien DB (driver yang mendukung transaksi, lihat 6.2); `requireUser()` + fungsi akses data; `formatRupiah`; `src/config/rekappo.ts`; layout dan komponen UI; placeholder `PoSummary`/`PoOrdersList`; `.env.example`; CI (lint, typecheck, test); **proyek Vercel + database Neon (staging) terhubung** | `pnpm db:migrate` sukses di DB lokal/staging; aplikasi berjalan lokal; **deploy preview berhasil dari commit Anggota 2 dan 3** (uji kolaborasi, 8.2); digabung ke `main` |
| **A1** (12–14 Des) | Auth, isolasi + tes, produk + alias + `addAlias`, sesi PO, settings, dashboard | FR-01, 02, 10, 11, 12, 20, 21 lulus. **I1: 14 Des** |
| **A2** (15–18 Des) | Lingkungan **staging** dan **production** di Vercel (variabel lingkungan per lingkungan, DB terpisah), seed akun demo + produk fiktif (`scripts/seed-products.ts`), halaman `not-found`/`error` ramah pengguna | URL staging dan production + akun demo |
| **A3** (19–24 Des) | Deploy final; `README` awal; `docs/LICENSES.md` (periksa lisensi tiap dependensi dengan alat pemeriksa lisensi; jangan menebak); bug bash; pantau penggunaan Vercel dan Neon; **feature freeze 24 Des malam** | URL live stabil |
| **A4** (25–28 Des) | README final; pindai repo dari secret/data asli; tag `v1.0-submission` (27 Des, setelah persetujuan semua); paket pengumpulan; uji tautan dari akun/peramban lain | Terkumpul, sisakan cadangan waktu ≥1 hari |

Ketergantungan masuk: `normalize()` dari Anggota 2 (11 Des). Sampai tiba, pakai implementasi sementara berlabel `// TEMP`. Pengumpulan: proposal PDF (6 bagian), URL live, URL repo publik; nama file `WEBDEV_NAMAKELOMPOK_ASALKAMPUS` (huruf kapital, underscore, tanpa spasi pada nama kelompok dan kampus).

### 12.2 Anggota 2 — Parser & Impor

| Milestone | Isi | Definition of done |
|---|---|---|
| **B0** (9–11 Des) | `tests/fixtures/parsed-sample.json` (≥8 pesanan, mencakup semua `reason`, `flags`, `ignored.reason`); `catalog.json`; `normalize.ts` + tes Vitest; `parsedJsonSchema` (Zod) | Fixture diserahkan ke Anggota 3 (hari pertama), `normalize()` ke Anggota 1 (11 Des) |
| **B1** (12–14 Des) | `parseChat` (7.3): segmentasi, abaikan sistem/media/penjual, ekstraksi, catatan, hash, duplikat; matcher boleh stub persis | Tes parser hijau |
| **B2** (15–18 Des) | `matchProduct` penuh; `stageImport`; halaman `/po/[poId]/import` + Server Action; integrasi DB; redirect ke halaman review (halaman sementara jika belum ada) | **I2 (18 Des):** tempel → staging → review end-to-end di staging |
| **B3** (19–22 Des) | Korpus ≥30 chat; `pnpm parser:evaluate`; `docs/parser-evaluation.md` | Angka evaluasi apa adanya |
| **B4** (23–27 Des) | Perbaikan dari bug bash; `docs/parser.md`; FAQ tanya jawab; `docs/demo/chat_demo.txt` | Dokumentasi siap |

### 12.3 Anggota 3 — Review, Rekap & Tagihan

| Milestone | Isi | Definition of done |
|---|---|---|
| **C0** (9–11 Des) | UI review statis dari `parsed-sample.json` (komponen React) | Dapat umpan balik tim |
| **C1** (12–18 Des) | Review interaktif (`useReducer`): ganti produk, jumlah, hapus, tambah manual, gabung, simpan alias; terhubung ke staging asli saat I2 | FR-40–44 lulus |
| **C2** (19–22 Des) | `approveImport` + Server Actions, produksi, tagihan + teks baku | **I3 (22 Des):** alur penuh di staging; tes 7.7–7.9 hijau |
| **C3** (23–25 Des) | `getSessionSummary` + `PoSummary`/`PoOrdersList`; polish responsif dan state kosong; `scripts/seed-demo.ts`; `docs/demo/skrip.md` | FR-55 lulus; uji di HP |
| **C4** (25–27 Des) | Latihan demo; video cadangan; tangkapan layar untuk proposal | Materi siap |

### 12.4 Tugas non-kode

| Tugas | Penanggung jawab |
|---|---|
| Pendaftaran lomba (Batch 2 bila belum), pengumpulan akhir | Anggota 1 |
| Proposal bagian 4 (arsitektur), bagian 6 (potensi pengembangan), README, daftar lisensi | Anggota 1 |
| Survei/wawancara penjual, bukti masalah, proposal bagian 1–2 | Anggota 2 |
| Korpus chat fiktif, laporan evaluasi, FAQ teknis parser | Anggota 2 |
| Proposal bagian 3 dan 5 (fitur, tangkapan layar, petunjuk), skrip demo, video cadangan | Anggota 3 |
| Latihan presentasi 10 menit, pembagian giliran bicara | Semua |

---

## 13. Jadwal gabungan dan titik integrasi

| Tanggal | Anggota 1 | Anggota 2 | Anggota 3 |
|---|---|---|---|
| **9 Des** | Kickoff; kontrak dibekukan → `docs/CONTRACT.md`; init repo + proyek Vercel + Neon; daftar lomba | `parsed-sample.json` + `parsedJsonSchema` (Zod) | Pelajari kontrak; mockup UI review dari fixture |
| **10–11 Des** | **A0** merge ke `main`; uji deploy dari commit anggota lain | `normalize.ts` (PR pertama) + tes | UI review statis |
| **12–14 Des** | **A1**. **I1 (14 Des)** | Parser inti | Review: edit, ganti produk, jumlah |
| **15–18 Des** | Deploy staging (15 Des); polish layout | Matcher + tempel + `stageImport`. **I2 (18 Des)** | Review terhubung data staging asli |
| **19–22 Des** | Hosting/deploy final; README awal | Korpus ≥30 + `parser:evaluate` | Approve, produksi, tagihan. **I3 (22 Des)** |
| **23–24 Des** | Bug bash bersama; **feature freeze 24 Des malam** | Perbaikan parser; laporan evaluasi | Ringkasan sesi; polish; skrip seed demo |
| **25–27 Des** | Deploy final, README final, tag rilis | `docs/parser.md`, FAQ | Skrip demo, video cadangan |
| **27–28 Des** | **Pengumpulan** | Cek tautan | Cek tautan |

**Sesi saling jelaskan (24 malam atau 25 Des):** tiap anggota menjelaskan modulnya ke dua anggota lain dalam 10 menit. Final memberi bobot besar pada tanya jawab teknis, sehingga **setiap anggota harus bisa menjawab tentang seluruh alur**.

---

## 14. Alur kerja Git, Definition of Done, perubahan kontrak

### 14.1 Git

- Cabang: `main` (dilindungi; tanpa push langsung), `feat/<anggota>-<topik>` (mis. `feat/a2-parser-core`).
- **Pull request kecil** (idealnya <400 baris) dengan deskripsi, cara uji, dan tangkapan layar untuk perubahan UI.
- **Review silang:** Anggota 2 mereview Anggota 1; Anggota 3 mereview Anggota 2; Anggota 1 mereview Anggota 3.
- PR boleh digabung bila: tes hijau, `lint`, `typecheck`, dan `test` lolos, tanpa secret, dan satu orang lain menyetujui.
- Commit: `feat:`, `fix:`, `test:`, `docs:`, `refactor:`. Sebelum PR: `git pull --rebase origin main`, lalu `pnpm install`. **Email commit harus sama dengan akun GitHub masing-masing, dan agent tidak boleh menambah trailer `Co-Authored-By`** (alasan di 8.2).
- **Feature freeze: 24 Desember malam.** Setelahnya hanya perbaikan bug, deploy, dokumentasi. **Tidak ada commit ke `main` setelah pengumpulan.**

### 14.2 Definition of Done

1. Kriteria penerimaan terpenuhi dan ada tes relevan.
2. Semua tes hijau; tidak ada error di log saat alur dipakai.
3. UI dicek di lebar HP (±375 px) dan laptop.
4. Tidak ada data asli, secret, `console.log` debug, atau `debugger` tertinggal.
5. Dokumentasi singkat diperbarui.
6. PR disetujui reviewer.

### 14.3 Perubahan kontrak

1. Anggota yang butuh perubahan membuka issue berlabel `contract` (apa, kenapa, dampak ke modul lain).
2. **Ketiga anggota menyetujui** di issue.
3. Anggota 1 memperbarui `docs/CONTRACT.md` dan menaikkan versi (v1.1, v1.2, ...) lewat PR terpisah.
4. Agent **dilarang** mengubah kontrak sendiri. Bila kontrak tak cukup, agent berhenti dan melaporkan usulan.

---

## 15. Instruksi untuk AI agent

### 15.1 Aturan untuk semua agent

1. **Urutan baca:** bagian 15 → bagian 6 (`docs/CONTRACT.md`) → bagian 7 untuk perannya.
2. **Tetap di wilayahmu.** Hanya ubah direktori peranmu (6.6). Butuh perubahan di wilayah lain? **Jangan edit**; tulis sebagai permintaan di laporan milestone.
3. **Kontrak itu keras.** Nama modul/fungsi, tanda tangan, path rute, nama tabel/kolom, dan format JSON tidak boleh diubah sepihak.
4. **Satu milestone, lalu berhenti dan laporkan.** Jangan melompat ke milestone berikutnya atau fitur P1.
5. **Bertahap dan additive.** Jangan menulis ulang berkas yang sudah berjalan tanpa alasan jelas; jelaskan di pesan commit.
6. **Tulis tes bersama kodenya** dan jangan melaporkan "selesai" tanpa menjalankan `pnpm lint`, `pnpm typecheck`, dan `pnpm test` serta menyertakan hasilnya.
7. **Ikuti dokumentasi versi paket yang terpasang** (Next.js, Better Auth, Drizzle, Zod, Tailwind). Jangan menulis API dari ingatan bila bisa dicek di `node_modules`/dokumentasi resmi; API berubah antarversi.
8. **Jangan mengarang fakta** (format ekspor WhatsApp, akurasi, batas layanan). Bila tak yakin, tandai sebagai asumsi dan minta manusia memverifikasi.
9. **Jangan integrasi WhatsApp API, bot, atau gateway.** Jangan memakai AI generatif atau layanan pihak ketiga di jalur parsing; teks chat tidak boleh keluar dari server aplikasi.
10. **Data fiktif saja.** Jangan membuat atau menyalin chat, nama, atau nomor yang tampak asli.
11. **Jangan menjalankan migrasi, `drizzle-kit push`, seed, atau perintah destruktif ke database production/staging bersama.** Tulis langkahnya di laporan; manusia yang menjalankan.
12. **Jangan menambahkan trailer `Co-Authored-By` atau atribusi otomatis lain di pesan commit** (dapat memblokir deploy Vercel Hobby; lihat 8.2). Commit memakai identitas pemilik tugas.
13. **Pahami, jangan hanya menghasilkan.** Beri komentar singkat pada logika non-trivial agar anggota tim bisa menjawab tanya jawab juri.
14. **Bila ambigu atau terblokir, berhenti dan tanya manusia.**
15. **Uang selalu integer; jangan percaya data dari klien; setiap halaman dan Server Action memanggil `requireUser()` dan memfilter `userId`; parser tidak boleh mengimpor DB, Next.js, atau React.**

### 15.2 Format Laporan Milestone

```
## Laporan Milestone <kode>
- Selesai: <daftar FR/tugas>
- Tes: <perintah dan ringkasan hasil>
- Berkas utama yang dibuat/diubah: <daftar>
- Penyimpangan dari PRD/kontrak: <tidak ada | uraian>
- Permintaan ke anggota lain: <tidak ada | uraian>
- Usulan perubahan kontrak: <tidak ada | uraian>
- Hal yang perlu diverifikasi manusia: <daftar>
- Risiko/blocker: <daftar>
```

### 15.3 Prompt pembuka per peran (tempel ke agent)

**Anggota 1:**
```
Kamu mengerjakan peran "Anggota 1 — Fondasi & Platform" untuk proyek RekapPO (Next.js + TypeScript + Drizzle + Neon + Better Auth + Vercel).
Baca docs/PRD.md bagian 15, bagian 6 (kontrak), dan bagian 7.1–7.2, 8, 12.1.
Aturan: ikuti kontrak apa adanya; hanya ubah direktori Anggota 1; ikuti dokumentasi versi paket yang terpasang;
jangan menjalankan migrasi/seed ke database bersama; tanpa trailer Co-Authored-By di commit;
kerjakan HANYA milestone yang kusebut, lalu berhenti dan tulis Laporan Milestone (15.2).
Tulis tes bersama kode dan jalankan lint, typecheck, test. Jangan memakai data asli.
Jangan mengubah kontrak; jika kurang, berhenti dan laporkan usulan.
Milestone sekarang: A0.
```

**Anggota 2:**
```
Kamu mengerjakan peran "Anggota 2 — Parser & Impor" untuk proyek RekapPO (Next.js + TypeScript).
Baca docs/PRD.md bagian 15, bagian 6 (kontrak), dan bagian 7.3–7.5, 10, 11, 12.2.
Aturan: parser berupa TypeScript murni di src/lib/domain/parser (tanpa DB/Next/React) dan deterministik;
jangan menebak diam-diam (ragu → needs_review); ikuti format parsed_json di kontrak persis (Zod schema);
hanya ubah direktori Anggota 2; tanpa trailer Co-Authored-By; kerjakan HANYA milestone yang kusebut,
lalu berhenti dan tulis Laporan Milestone (15.2). Tulis tes Vitest bersama kode dan jalankan.
Semua data fiktif. Jangan mengubah kontrak; jika kurang, berhenti dan laporkan usulan.
Milestone sekarang: B0.
```

**Anggota 3:**
```
Kamu mengerjakan peran "Anggota 3 — Review, Rekap & Tagihan" untuk proyek RekapPO (Next.js + React + TypeScript).
Baca docs/PRD.md bagian 15, bagian 6 (kontrak), dan bagian 7.6–7.10, 9, 11, 12.3.
Aturan: ikuti kontrak parsed_json dan path rute persis; uang = integer rupiah; validasi di server dengan Zod, jangan percaya klien;
setiap halaman dan Server Action memanggil requireUser(); hanya ubah direktori Anggota 3; tanpa trailer Co-Authored-By;
kerjakan HANYA milestone yang kusebut, lalu berhenti dan tulis Laporan Milestone (15.2).
Tulis tes bersama kode dan jalankan lint, typecheck, test. Data fiktif saja.
Jangan mengubah kontrak; jika kurang, berhenti dan laporkan usulan.
Milestone sekarang: C0.
```

### 15.4 Prompt per milestone

| Milestone | Prompt |
|---|---|
| **A0** | "Kerjakan A0 sesuai bagian 12.1: inisialisasi proyek, skema Drizzle semua tabel + migrasi, tabel Better Auth, klien DB yang mendukung transaksi (buktikan dengan tes), requireUser dan fungsi akses data, formatRupiah, config, layout dan komponen UI, placeholder PoSummary/PoOrdersList, .env.example, CI. Jangan menjalankan migrasi ke DB bersama; tuliskan perintahnya. Berhenti dan laporkan." |
| **A1** | "Kerjakan A1: auth (Better Auth), isolasi data dengan tes integrasi, CRUD produk + alias + addAlias, CRUD sesi PO, settings, dashboard sesuai 7.1–7.2. Berhenti dan laporkan." |
| **A2** | "Kerjakan A2: konfigurasi staging dan production (variabel lingkungan, skrip seed produk, halaman not-found/error). Jangan menjalankan perintah ke database bersama; tuliskan langkah deploy yang harus kulakukan manual. Berhenti dan laporkan." |
| **A3/A4** | "Susun README, LICENSES.md, dan daftar periksa pengumpulan. Pindai repo untuk secret dan data yang tampak asli; laporkan temuan, jangan menulis ulang riwayat sendiri." |
| **B0** | "Buat fixture parsed-sample.json, catalog.json, parsedJsonSchema (Zod), dan normalize.ts dengan tes Vitest. Fixture memuat semua reason, flags, dan ignored.reason di 6.3. Berhenti dan laporkan." |
| **B1** | "Implementasikan parseChat sesuai 7.3 (normalisasi, segmentasi dua mode, ekstraksi, metadata, hash, duplikat dalam satu tempel) sebagai fungsi murni. Matcher boleh stub persis. Tes lengkap sesuai bagian 11. Berhenti dan laporkan." |
| **B2** | "Implementasikan matchProduct (7.4), stageImport, halaman /po/[poId]/import + Server Action (7.5). Integrasikan dengan DB. Redirect ke halaman review (atau halaman sementara). Berhenti dan laporkan." |
| **B3** | "Bangun korpus ≥30 chat fiktif sesuai bagian 10, skrip pnpm parser:evaluate dengan lima kategori hasil, dan docs/parser-evaluation.md berisi angka apa adanya. Jangan menyetel korpus demi hasil bagus. Berhenti dan laporkan." |
| **B4** | "Perbaiki bug yang kulaporkan, tulis docs/parser.md dan FAQ tanya jawab, serta docs/demo/chat_demo.txt. Berhenti dan laporkan." |
| **C0** | "Buat halaman review statis dari tests/fixtures/parsed-sample.json sebagai komponen React: bilah ringkas, tab, kartu pesanan, baris item dengan badge keyakinan berisi teks dan ikon, responsif. Belum menyimpan apa pun. Berhenti dan laporkan." |
| **C1** | "Jadikan review interaktif dengan useReducer: ganti produk, ubah jumlah, hapus, tambah item manual, gabung pesanan, simpan sebagai alias lewat addAlias. Hubungkan ke importBatches bila sudah ada. Berhenti dan laporkan." |
| **C2** | "Implementasikan approveImport (transaksi atomik) dan Server Actions approve/discard, halaman production dan billing, teks tagihan baku, beserta tes bagian 11. Berhenti dan laporkan." |
| **C3** | "Implementasikan getSessionSummary dan komponen PoSummary/PoOrdersList, polish responsif dan state kosong, scripts/seed-demo.ts (jangan dijalankan ke DB bersama), dan docs/demo/skrip.md. Berhenti dan laporkan." |
| **C4** | "Bantu merapikan tangkapan layar dan skrip demo; jangan mengubah kode fitur kecuali memperbaiki bug yang kulaporkan." |

### 15.5 Yang harus dikerjakan manusia (bukan agent)

- **Anggota 1:** membuat akun Vercel dan menghubungkan repo; memasang Neon lewat Vercel Marketplace; mengisi variabel lingkungan di dashboard; **menguji deploy dari commit anggota lain**; menjalankan migrasi dan seed ke database bersama; mendaftar lomba; membuat tag rilis dan mengumpulkan karya; memverifikasi lisensi library; memantau penggunaan Vercel/Neon.
- **Anggota 2:** menguji parser dengan **ekspor WhatsApp nyata** (Android dan iOS) secara pribadi (data tidak masuk repo), menyusun dan menyebarkan survei, menilai kewajaran hasil evaluasi, memutuskan perubahan ambang.
- **Anggota 3:** menilai kenyamanan UI di HP sungguhan, latihan demo (termasuk pemanasan database), merekam video, memverifikasi format `wa.me` bila P1 dikerjakan.

### 15.6 Larangan khusus per peran

- **Anggota 1:** jangan menambah tabel/kolom di luar kontrak; jangan membuat logika parsing atau rekap/tagihan; jangan mengubah berkas milik Anggota 2 dan 3.
- **Anggota 2:** jangan menambah tabel/kolom; jangan memakai library AI/LLM atau layanan eksternal; jangan membuat halaman review/approve atau menulis ke `orders`/`orderItems`; jangan memakai chat atau nomor asli; jangan mengimpor DB/Next/React di modul parser.
- **Anggota 3:** jangan mengubah parser atau skema; jangan mengubah kontrak `parsedJson`; jangan mengubah status bayar otomatis dari `payment_hint`; jangan menyimpan chat mentah setelah approve/discard; jangan menambah dependensi berat tanpa persetujuan (catat lisensinya).

---

## 16. Pemetaan ke penilaian dan proposal

### 16.1 Matriks penilaian

| Kriteria | Bobot (penyisihan / final) | Bukti di produk |
|---|---|---|
| Kesesuaian tema dan problem solving | 20% / - | Bagian 2 + survei + korpus chat |
| Fungsionalitas | 30% / 30% | Seluruh P0 tanpa error; skenario demo |
| UI dan UX (responsif) | 20% / 20% | Alur 3 langkah, tabel review jelas, mobile-friendly |
| Kualitas kode dan implementasi | 20% / 10% | Parser murni + tes, kontrak, README, keputusan teknis |
| Kreativitas dan orisinalitas | 10% / - | Pendekatan "tempel chat", alias yang belajar |
| Presentasi dan demo | - / 20% | Skenario 10 menit |
| Tanya jawab teknis | - / 20% | Bagian 17 dipahami seluruh anggota |

### 16.2 Struktur proposal PDF (6 bagian)

1. **Pendahuluan:** bagian 2
2. **Solusi dan nilai inovasi:** bagian 1, 3
3. **Target pengguna dan fitur utama:** bagian 3.3, 4
4. **Arsitektur dan spesifikasi teknologi:** bagian 5, 6, 7.3–7.4, 8
5. **Petunjuk penggunaan dan hasil implementasi:** tangkapan layar, skenario bagian 9, hasil pengukuran parser
6. **Potensi pengembangan:** P1/P2, adapter sumber chat untuk integrasi resmi WhatsApp, multi-pengguna, AI sebagai pelengkap

---

## 17. Persiapan tanya jawab teknis (jawab tanpa membaca catatan)

**Umum / fondasi**
- Mengapa uang disimpan sebagai integer? (menghindari kesalahan pembulatan desimal)
- Bagaimana data antar penjual dipisahkan? (filter `userId` wajib di lapisan akses data + `requireUser()` + tes integrasi)
- Mengapa kontrak dan modul dipisah? (kerja paralel, mengurangi konflik)
- Produk dihapus tapi sudah ada di pesanan? (`productId` null; `rawText` dan snapshot harga tetap)
- Mengapa tidak memakai WhatsApp API? (bagian 2.3; potensi pengembangan lewat adapter)
- Mengapa Next.js + Neon + Vercel? (satu repo untuk UI dan server action, deploy otomatis, Postgres serverless lewat Marketplace; batas Hobby dan cold start sudah dipetakan di 8.2)
- Bagaimana transaksi atomik dijamin di lingkungan serverless? (driver yang mendukung transaksi + tes kegagalan di tengah proses)

**Parser**
- Mengapa rule-based, bukan AI generatif? (stabil, bisa diuji, bisa dijelaskan, tidak bergantung layanan eksternal saat demo)
- Pelanggan salah eja produk? (fuzzy Levenshtein + token terurut; ambang dapat diatur; sedang → ditandai; rendah → saran saja)
- Mengapa jangan menebak diam-diam? (kesalahan senyap lebih mahal; diukur lewat `salah_diam`)
- Menghindari pesanan ganda saat tempel ulang? (hash pesan + `importedMessages` unik per sesi)
- Batas parser? (kalimat bebas kompleks, "masing-masing 1", angka dalam huruf, format ekspor yang belum diuji)
- Akurasi? (jawab dengan angka di `docs/parser-evaluation.md`; sebutkan ukuran korpus dan bahwa korpusnya fiktif)

**Review dan tagihan**
- Mengapa ada tahap review? (parser tak sempurna; penjual tetap memegang kendali)
- Mengapa harga disimpan snapshot? (perubahan harga tidak boleh mengubah tagihan lama)
- Mengapa validasi di klien dan server? (klien kenyamanan, server keamanan)
- Mengapa `rawText` dikosongkan setelah approve/discard? (meminimalkan data pribadi pelanggan)
- Mengapa status bayar tidak berubah otomatis dari "sudah tf"? (bukti bayar harus diperiksa penjual)
- Dua pesan dari pelanggan yang sama? (ditawarkan penggabungan; jumlah produk sama dijumlahkan)

---

## 18. Asumsi dan hal yang HARUS diverifikasi

| Item | Tindakan |
|---|---|
| Format ekspor/salinan chat WhatsApp (Android/iOS, bahasa berbeda) | Uji dengan ekspor nyata; perbarui pola header di 7.3 |
| Urutan tanggal (hari/bulan) | Jangan bergantung padanya di MVP |
| Format tautan `wa.me` (P1) | Verifikasi ke dokumentasi resmi WhatsApp |
| Ketentuan, tarif, dan syarat onboarding WhatsApp Business Platform | Cek dokumentasi Meta hanya bila membahas integrasi di proposal |
| **Syarat Vercel Hobby (non-komersial) dan batasnya** | Baca Fair Use Guidelines dan halaman plan Hobby sebelum deploy; catat tanggal pengecekan |
| **Deploy dari commit anggota lain di Hobby** | Uji di A0; siapkan cadangan deploy lewat CLI oleh pemilik |
| **Cold start dan batas gratis Neon** | Verifikasi di dokumentasi Neon; lakukan pemanasan sebelum demo |
| **Driver DB dan dukungan transaksi** | Buktikan dengan tes integrasi atomik (6.2) |
| **Konfigurasi Better Auth** (hashing, cookie, field tambahan) | Verifikasi di dokumentasi versi terpasang |
| **Perubahan Next.js (mis. `middleware` → `proxy` di versi 16)** | Ikuti dokumentasi versi terpasang |
| Izin memakai contoh chat asli | Minta izin; anonimkan; **jangan masuk repo publik** |
| Hak pakai data dan merek pihak ketiga | Data fiktif, nama netral; jangan memakai merek/data komunitas lain |
| Lisensi library | Periksa dan catat di `docs/LICENSES.md` |
| Keunikan nama "RekapPO" | Cek di pencarian, media sosial, domain |
| Klaim keterbaruan | Jangan klaim "pertama/satu-satunya" tanpa pengecekan |
| Pendaftaran lomba | Konfirmasi status pendaftaran; Batch 1 ditutup 7 Des, Batch 2 8–28 Des (cek guidebook/panitia) |

---

## 19. Checklist siap kumpul

- [ ] Semua FR P0 lulus kriteria penerimaan
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test` hijau (parser ≥30 kasus, dedup, alias, isolasi, approve atomik, tagihan)
- [ ] Hasil pengukuran parser tercatat di README (apa adanya)
- [ ] URL live publik di Vercel, akun demo berfungsi, tanpa error; database sudah **dipanaskan** sebelum penilaian
- [ ] Penggunaan Vercel dan Neon dipantau; tidak ada risiko akun di-pause menjelang final
- [ ] Repo publik, README lengkap, `.env.example`, migrasi + skrip seed
- [ ] Tidak ada secret atau data asli di riwayat commit
- [ ] Semua data demo berlabel simulasi
- [ ] Proposal PDF 6 bagian, sumber tercantum
- [ ] Video demo cadangan di YouTube
- [ ] Nama file sesuai format; tautan bisa diakses panitia dan juri
- [ ] Tag `v1.0-submission` dibuat; tidak ada perubahan setelah pengumpulan
- [ ] Seluruh anggota paham alur parser, review, tagihan, dan keputusan teknis

---

## Referensi

**Bukti masalah (verifikasi ulang sebelum dipakai di proposal)**
- https://journalng.uwks.ac.id/karsanusa/article/download/641/374/3076
- https://digilib.esaunggul.ac.id/public/UEU-Undergraduate-26870-Bab1.Image.Marked.pdf
- https://journal.unimma.ac.id/komtika/id/article/download/15484/6862/66846
- https://eprints.umk.ac.id/23157/2/Bab%201%20TA.pdf
- https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/

**Platform (verifikasi saat A0; tanggal akses 9 Des 2026)**
- Vercel Hobby plan: https://vercel.com/docs/plans/hobby
- Vercel Fair Use Guidelines: https://vercel.com/docs/limits/fair-use-guidelines
- Vercel, kolaborasi proyek dan deploy: https://vercel.com/docs/deployments/troubleshoot-project-collaboration
- Vercel Marketplace Storage (Postgres via Neon dll.): https://vercel.com/docs/marketplace-storage
- Auth.js kini bagian dari Better Auth: https://authjs.dev dan ulasan https://blog.logrocket.com/best-auth-library-nextjs-2026/
- Ringkasan batas gratis database (sumber sekunder, verifikasi): https://dev.to/kondasviktor/free-vibe-coding-stack-2026-8cd

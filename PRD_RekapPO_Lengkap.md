# PRD Lengkap — RekapPO

> **Nama kerja:** RekapPO (cek ketersediaan nama dan domain sebelum dipakai)
> **Tagline:** Tempel chat WhatsApp pesanan, dapatkan rekap produksi dan tagihan dalam hitungan detik.
> **Konteks:** IT Competition 2026 (HIMATIF Polindra) — cabang Web Development · subtema Ekonomi dan Kewirausahaan
> **Versi:** 1.0 — 9 Desember 2026 · **Batas pengumpulan karya: 28 Desember 2026**
> **Dokumen ini menggantikan** `PRD_RekapPO_ITCompetition2026.md` dan ketiga PRD per-anggota sebelumnya. Satu dokumen ini cukup untuk seluruh tim dan AI agent.

---

## 0. Cara memakai dokumen ini

### 0.1 Untuk tim

Tim terdiri dari **3 anggota** dengan peran:

| Peran | Anggota | Tanggung jawab inti | Bagian yang paling relevan |
|---|---|---|---|
| **Anggota 1 — Fondasi & Platform** (koordinator integrasi dan pengumpulan) | ________ | Repo, skema DB dan model, auth, produk dan alias, sesi PO, layout, deploy, README | 6, 7.1–7.2, 8, 12 |
| **Anggota 2 — Parser & Impor** | ________ | `TextNormalizer`, `OrderParser`, `ProductMatcher`, halaman tempel chat, korpus uji, evaluasi | 6, 7.3–7.5, 10, 12 |
| **Anggota 3 — Review, Rekap & Tagihan** | ________ | Halaman review, persetujuan, rekap produksi, tagihan, ringkasan, demo | 6, 7.6–7.10, 9, 12 |

Semua anggota membaca bagian **0–6, 12–15, 17–19**. Bagian 7 dibaca sesuai peran, tetapi **setiap anggota harus bisa menjelaskan seluruh alur** saat tanya jawab final.

### 0.2 Untuk AI agent

1. Taruh dokumen ini di repo sebagai `docs/PRD.md`. Pada hari kickoff, **salin bagian 6 (Kontrak teknis) ke `docs/CONTRACT.md`**; file itu menjadi sumber kebenaran kontrak setelahnya.
2. Agent membaca urutan: bagian 15 (aturan agent) → bagian 6 (kontrak) → bagian 7 untuk perannya.
3. Tiap anggota menjalankan agent dengan **prompt peran** di bagian 15.3 dan hanya **satu milestone per sesi**.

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
| Repo GitHub/GitLab **publik**, database disertakan, `README.md` lengkap | Migration + seeder + panduan instalasi; **tanpa data asli** |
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

Model akses MVP: **satu peran `penjual`**; data tiap penjual terisolasi (`user_id`).

---

## 4. Ruang lingkup

**P0 — wajib (MVP):** autentikasi + isolasi data; master produk + alias; sesi PO; tempel chat + parser; tabel review (edit, tandai, setujui); simpan alias dari teks yang dikoreksi; rekap produksi; tagihan + status bayar + teks tagihan; ringkasan sesi; seeder demo, README, deploy.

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
    E --> S[Staging: import_batches status staged]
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
    B -->|import_batches.parsed_json| C
    B -.->|TextNormalizer| A
```

Pekerjaan berjalan **paralel lewat kontrak dan fixture**: Anggota 2 menyerahkan `tests/fixtures/parsed_sample.json` di hari pertama sehingga Anggota 3 bisa membangun UI tanpa menunggu parser; Anggota 1 menyerahkan migrasi dan model lebih dulu.

---

## 6. Kontrak teknis (v1.0 — dibekukan saat kickoff)

> Salin bagian ini ke `docs/CONTRACT.md`. Perubahan hanya lewat prosedur di bagian 14.3.

### 6.1 Konvensi umum

- Bahasa UI dan pesan error: **Indonesia**. Kode/komentar teknis: konsisten per file.
- **Uang = bilangan bulat rupiah** (tanpa desimal). Helper `rupiah(int): string` (milik Anggota 1) untuk tampilan.
- Zona waktu `Asia/Jakarta`; locale `id`.
- Enum string (huruf kecil): `payment_status` ∈ `belum|dp|lunas`; `match_confidence` ∈ `tinggi|sedang|rendah|tidak_dikenali`; `import_batches.status` ∈ `staged|approved|discarded`.
- Semua data penjual dibatasi `user_id` lewat trait `BelongsToUser` (global scope) dan policy.
- Data demo dan test **fiktif** dan berlabel simulasi. **Repo publik: dilarang commit chat, nama, atau nomor asli.**

### 6.2 Skema database (pemilik: Anggota 1)

| Tabel | Kolom (selain `id`, `created_at`, `updated_at`) |
|---|---|
| `users` | name, email (unik), password, seller_display_name (nullable) |
| `products` | user_id, name, price (unsigned int), unit (nullable), is_active (bool); unik (user_id, name) |
| `product_aliases` | user_id, product_id, alias (sudah dinormalisasi); unik (user_id, alias) |
| `po_sessions` | user_id, name, closes_on (date), delivery_on (date, nullable), notes (nullable) |
| `import_batches` | user_id, po_session_id, raw_text (longText, nullable), parsed_json (json), stats_json (json), status, approved_at (nullable) |
| `orders` | user_id, po_session_id, import_batch_id (nullable), customer_name, customer_phone (nullable), notes (text, nullable), payment_status (default `belum`), paid_amount (unsigned int, default 0), is_simulation (bool, default false) |
| `order_items` | order_id, product_id (nullable, nullOnDelete), raw_text, qty (unsigned int), unit_price_snapshot (unsigned int), match_confidence, needs_review (bool) |
| `imported_messages` | user_id, po_session_id, order_id (nullable), message_hash (string 64); **unik (po_session_id, message_hash)** |
| `user_settings` | user_id, key, value (json); unik (user_id, key) |

Default pengaturan ada di `config/rekappo.php`: `fuzzy_upper=0.85`, `fuzzy_lower=0.65`, `units`, `payment_keywords`, `note_keywords`, `system_message_patterns`, `max_paste_bytes=204800`.

**Aturan migrasi:** hanya Anggota 1 yang membuat/mengubah migrasi. Kebutuhan perubahan skema → permintaan perubahan kontrak (14.3).

Diagram relasi:

```mermaid
erDiagram
    USERS ||--o{ PRODUCTS : owns
    USERS ||--o{ PO_SESSIONS : owns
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

### 6.4 Kelas dan layanan

| Kelas / layanan | Pemilik | Tanda tangan |
|---|---|---|
| `App\Domain\Parser\TextNormalizer` | Anggota 2 | `clean(string): string` (rapikan, pertahankan pemisah) dan `normalize(string): string` (huruf kecil, tanpa tanda baca dan karakter tak terlihat, spasi ringkas, huruf berulang ≥3 jadi 1) |
| `App\Domain\Parser\OrderParser` | Anggota 2 | `parse(string $rawText, ParseContext $ctx): ParseResult` — **murni**: tanpa DB dan tanpa framework |
| `App\Domain\Parser\ProductMatcher` | Anggota 2 | `match(string $nameText, array $catalog, Thresholds $t): MatchResult` |
| `ParseContext` | Anggota 2 | `sellerDisplayName`, `catalog` (daftar `{id, name, aliases[]}`), `thresholds`, `units`, `noteKeywords`, `paymentKeywords`, `existingHashes` |
| `App\Services\Import\ImportService` | Anggota 2 | `stage(User, PoSession, string $raw): ImportBatch` |
| `App\Services\ProductAliasService` | Anggota 1 | `addAlias(User, Product, string $text): ProductAlias` — normalisasi lewat `TextNormalizer`, validasi unik, lempar `ValidationException` bila bentrok |
| `App\Services\Order\OrderApprovalService` | Anggota 3 | `approve(ImportBatch, array $orders): Collection` — satu transaksi DB |
| `App\Services\Summary\SummaryService` | Anggota 3 | `forSession(PoSession): array` |

### 6.5 Nama rute

| Nama rute | Path | Pemilik |
|---|---|---|
| `login`, `register`, `logout`, `dashboard` | `/login`, `/register`, `/logout`, `/dashboard` | Anggota 1 |
| `products.*` | `/products...` | Anggota 1 |
| `po.index/create/store/show/edit/update/destroy` | `/po...` | Anggota 1 |
| `settings.edit`, `settings.update` | `/settings` | Anggota 1 |
| `import.create`, `import.store` | `/po/{po}/import` | Anggota 2 |
| `review.show`, `review.approve`, `review.discard` | `/po/{po}/review/{batch}` | Anggota 3 |
| `production.show` | `/po/{po}/production` | Anggota 3 |
| `billing.show`, `billing.update` | `/po/{po}/billing` | Anggota 3 |

`routes/web.php` hanya memuat `routes/modules/*.php` (loader dibuat Anggota 1). Berkas modul: `auth/products/po/settings` (A1), `import` (A2), `review/production/billing` (A3).

### 6.6 Kepemilikan direktori

| Anggota | Direktori/berkas |
|---|---|
| **1** | `app/Models/**`, `database/migrations/**`, `database/factories/**`, `database/seeders/DemoProductSeeder.php`, `config/rekappo.php`, `app/Http/Controllers/{Auth,Product,PoSession,Settings}/**`, `app/Services/ProductAliasService.php`, `app/Support/**`, `resources/views/{layouts,components,products,po,settings,auth}/**` (kecuali `po/partials/**`), `docs/CONTRACT.md`, `README.md`, `docs/LICENSES.md`, `routes/modules/{auth,products,po,settings}.php` |
| **2** | `app/Domain/Parser/**`, `app/Services/Import/**`, `app/Http/Controllers/ImportController.php`, `resources/views/import/**`, `routes/modules/import.php`, `tests/Unit/Parser/**`, `tests/fixtures/**`, `app/Console/Commands/ParserEvaluate.php`, `docs/parser.md`, `docs/parser-evaluation.md`, `docs/demo/chat_demo.txt` |
| **3** | `app/Http/Controllers/{Review,Production,Billing}/**`, `app/Services/{Order,Billing,Summary}/**`, `resources/views/{review,production,billing}/**`, `resources/views/po/partials/**`, `routes/modules/{review,production,billing}.php`, `tests/Feature/{Review,Production,Billing,Summary}/**`, `database/seeders/DemoSeeder.php`, `docs/demo/**` (selain `chat_demo.txt`) |

Satu titik temu: `resources/views/po/show.blade.php` (A1) menyertakan `@include('po.partials.summary')` dan `@include('po.partials.orders')`. A1 membuat placeholder pada A0; A3 mengganti isinya.

---

## 7. Spesifikasi per modul

### 7.1 Akun dan isolasi data (Anggota 1)

| ID | Kebutuhan | Kriteria penerimaan |
|---|---|---|
| FR-01 | Daftar, login, logout | Validasi email dan password; pesan error Indonesia; logout mengakhiri sesi |
| FR-02 | Isolasi data per penjual | Akses ke data penjual lain mengembalikan 403/404; **tes otomatis untuk produk, alias, sesi PO, import batch, pesanan** |

Teknis: pakai scaffold autentikasi standar Laravel (mis. Breeze) dan verifikasi kompatibilitas versi. Trait `BelongsToUser`: global scope `user_id = auth()->id()` dan `creating` mengisi `user_id` otomatis. Policy per model; controller memakai `authorize`. Keamanan dasar: CSRF aktif, validasi server, password di-hash, `APP_DEBUG=false` di live, tidak ada secret di repo, batasi ukuran request sesuai `max_paste_bytes`.

### 7.2 Produk, alias, sesi PO, pengaturan (Anggota 1)

| ID | Kebutuhan | Kriteria penerimaan |
|---|---|---|
| FR-10 | CRUD produk: nama, harga, satuan, aktif | Harga ≥ 0 (integer); nama unik per penjual |
| FR-11 | Alias produk (banyak per produk) | Alias dinormalisasi lewat `TextNormalizer`; unik per penjual; tidak bentrok dengan nama/alias produk lain; pesan error jelas |
| FR-12 | Produk nonaktif tidak dipakai pencocokan | Sediakan scope `active()`; terjamin saat katalog dibangun (diuji) |
| FR-20 | CRUD sesi PO: nama, tanggal tutup, tanggal kirim/ambil | `delivery_on` tidak sebelum `closes_on`; menghapus sesi yang sudah punya pesanan butuh konfirmasi |
| FR-21 | Daftar sesi dengan ringkasan singkat | Nama, tanggal, jumlah pesanan dan total (dari `SummaryService`; strip sebelum tersedia) |
| — | Halaman `/settings` | Ubah `seller_display_name`, ambang kemiripan (0–1, atas > bawah), daftar satuan; default dari config |
| — | `/dashboard` | Daftar sesi PO + tombol buat sesi baru |

Alias disimpan **sudah dinormalisasi**; menghapus produk menghapus aliasnya (cascade), menonaktifkan tidak. Menghapus produk yang sudah ada di pesanan: `product_id` menjadi null, sedangkan `raw_text` dan `unit_price_snapshot` tetap menyimpan riwayat.

### 7.3 Parser (Anggota 2)

Semua murni PHP, tanpa DB dan tanpa framework di `App\Domain\Parser`. **Deterministik**: input sama + konteks sama → keluaran sama. Prinsip utama: **jangan menebak diam-diam**; ragu → `needs_review`.

**Normalisasi.**
- `clean()`: samakan baris baru, ganti spasi tak terputus, buang karakter tak terlihat (penanda arah teks, BOM, zero-width), ringkas spasi; **pertahankan pemisah** (`, ; + &`, baris baru) dan tanda `:`.
- `normalize()`: huruf kecil (multibyte), buang emoji dan tanda baca selain huruf/angka/spasi, ringkas spasi, huruf sama berulang ≥3 jadi 1, trim.
- Kamus satuan dan sinonim ada di konfigurasi, bukan hard-code.

**Segmentasi pesan** — dua mode otomatis:
1. **Mode berformat** (ada ≥1 baris header): header = tanggal, jam, pengirim; baris lain adalah lanjutan pesan sebelumnya. Pola awal (sesuaikan setelah uji ekspor nyata):
   - Android: `^(\d{1,2})/(\d{1,2})/(\d{2,4}),? (\d{1,2})[.:](\d{2}) - (.+?): (.*)$`
   - iOS: `^\[(\d{1,2})/(\d{1,2})/(\d{2,4}),? (\d{1,2})[.:](\d{2})(?:[.:](\d{2}))?\] (.+?): (.*)$`
   - Urutan hari/bulan bergantung locale: **jangan** membuat logika bisnis yang bergantung padanya. `sent_at` hanya informasi bila berhasil diurai, selain itu `null`.
2. **Mode teks bebas** (tak ada header): blok dipisah baris kosong; tiap blok = satu pesanan. Nama dari baris `Nama:`/`Atas nama:`; bila tak ada, heuristik terbatas (baris pertama tanpa angka dan ≤4 kata, diikuti baris yang tampak item) dengan flag `name_guessed`; bila gagal, `customer_name = null` dan flag `name_missing`.

**Diabaikan** (masuk `ignored` dengan alasan): pesan sistem WhatsApp (pola di `system_message_patterns`), media tanpa teks, dan pesan dari akun penjual (`seller_display_name`, dicocokkan setelah normalisasi).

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

### 7.4 Pencocok produk — `ProductMatcher` (Anggota 2)

Masukan: `name_text`, katalog (produk **aktif** + alias ternormalisasi), ambang. Keluaran: `product_id|null`, `confidence`, `reason`, `score`, `suggestions` (maks 3).

1. `normalize(name_text)`.
2. **Cocok persis** dengan nama/alias → `tinggi`, `exact_alias`, skor 1.
3. Selain itu hitung kemiripan tiap kandidat: `max(rasio_biasa, rasio_token_terurut)`, `rasio = 1 − levenshtein / panjang_maks`. Rasio token terurut membandingkan token yang diurutkan alfabet agar urutan kata ("coklat brownies") tidak menjatuhkan skor.
4. Skor terbaik `s`: `s ≥ fuzzy_upper` → `sedang` (`fuzzy_match`, `needs_review`, `product_id` diisi); `fuzzy_lower ≤ s < fuzzy_upper` → `rendah` (`low_similarity`, `product_id = null`, hanya `suggestions`); `s < fuzzy_lower` → `tidak_dikenali` (`no_match`).
5. **Tie-break:** dua produk berbeda dengan skor terbaik selisih ≤ 0,02 → turunkan ke `rendah` dengan kedua kandidat di `suggestions`. Urutan kandidat stabil (urut `product_id`).

Catatan teknis (verifikasi): `levenshtein()` bawaan PHP bekerja per byte dengan batas panjang; teks sudah dinormalisasi dan nama produk pendek sehingga cukup, tetapi **uji dengan teks panjang dan karakter non-ASCII** dan batasi panjang.

### 7.5 Tempel chat dan staging (Anggota 2)

| ID | Kebutuhan | Kriteria penerimaan |
|---|---|---|
| FR-30 | Halaman `import.create`: area tempel + sesi PO dari rute | Teks kosong ditolak; batas `max_paste_bytes` dengan pesan jelas; nyaman di HP |
| FR-31a | `import.store` memanggil `ImportService::stage` | **Tidak ada pesanan tersimpan**; hanya `import_batches` status `staged` |
| FR-32a | Deteksi duplikat | `existingHashes` dari `imported_messages` sesi tsb; duplikat ditandai `is_duplicate`, **tidak dibuang** |
| — | Redirect ke `review.show` | Setelah staging pengguna langsung melihat hasil |
| — | Privasi | `raw_text` hanya di staging; dikosongkan saat approve/discard (Anggota 3) |

`ImportService::stage`: (1) ambil produk aktif + alias → `catalog`; (2) ambil pengaturan pengguna (fallback `config/rekappo.php`); (3) bangun `ParseContext`; (4) panggil `OrderParser`; (5) simpan `ImportBatch` dengan `parsed_json` dan `stats_json`; (6) kembalikan batch. **Adapter sumber chat:** `ImportService` menerima teks; sumber (tempel hari ini, webhook kelak) tidak memengaruhi parser.

### 7.6 Halaman review — `review.show` (Anggota 3)

Sumber: `import_batches.parsed_json`. **Tidak ada data tersimpan sebelum penjual menekan Setujui.**

| ID | Kebutuhan | Kriteria penerimaan |
|---|---|---|
| FR-40 | Kartu pesanan + baris item: teks asli, hasil parsing, badge keyakinan | Baris perlu dicek bertanda jelas (**teks dan ikon, bukan hanya warna**) |
| FR-41 | Edit sebelum simpan: ganti produk, ubah jumlah, hapus baris, ubah nama, tambah item manual | Perubahan tampil langsung; total terhitung ulang |
| FR-42 | Tampilkan teks asli di samping hasil parsing | Penjual bisa membandingkan cepat |
| FR-43 | **Simpan sebagai alias** | Alias = `name_text`; lewat `ProductAliasService`; berlaku untuk parsing berikutnya (diuji); bentrok → pesan jelas tanpa membatalkan pekerjaan |
| FR-44 | Gabung pesanan pelanggan yang sama (`customer_key`) | Item produk sama dijumlahkan; catatan dan `message_hashes` disatukan; bisa dibatalkan sebelum Setujui |

Tata letak: bilah ringkas (jumlah pesanan, baris perlu dicek, duplikat, baris diabaikan); tab **Semua · Perlu dicek · Duplikat · Diabaikan**; pilihan produk hanya produk aktif milik penjual; chip saran untuk `rendah`; **duplikat dikecualikan secara bawaan** dengan opsi "sertakan"; daftar baris diabaikan beserta alasan; responsif (di bawah `md` tabel menjadi kartu; area sentuh ≥ 44 px).

**Aturan persetujuan (validasi klien dan server):** tombol Setujui aktif hanya jika untuk setiap pesanan yang disertakan: (a) nama pelanggan terisi, (b) ≥1 item, (c) tiap item punya produk dan jumlah 1–999. Server **memvalidasi ulang semuanya** (produk milik penjual dan aktif, rentang jumlah, ukuran daftar) dan tidak mempercayai klien.

### 7.7 Persetujuan — `OrderApprovalService::approve` (Anggota 3)

Satu transaksi DB:
1. Pastikan batch milik pengguna dan berstatus `staged` (selain itu tolak; idempoten).
2. Untuk tiap pesanan: buat `orders` (`payment_status = belum`, `paid_amount = 0`, `import_batch_id`) dan `order_items` dengan **`unit_price_snapshot` = harga produk saat itu**, `raw_text`, `match_confidence`, `needs_review` mengikuti keadaan akhir.
3. Simpan `imported_messages` per hash, terhubung ke `order_id`. Bila pelanggaran keunikan (pesan sudah pernah diimpor), lewati pesanan itu dan laporkan jumlah yang dilewati.
4. Set batch `approved`, isi `approved_at`, **kosongkan `raw_text`**.
5. Redirect ke `po.show` dengan pesan sukses dan jumlah.

`review.discard`: set `discarded` dan kosongkan `raw_text`.

### 7.8 Rekap produksi — `production.show` (Anggota 3)

| ID | Kebutuhan | Kriteria penerimaan |
|---|---|---|
| FR-50 | Total per produk untuk satu sesi PO | Jumlah sama dengan penjumlahan semua `order_items.qty` per produk (diuji); rincian per pelanggan bisa dibuka; ramah cetak (`@media print`) |

### 7.9 Tagihan — `billing.show` / `billing.update` (Anggota 3)

`total pesanan = Σ (qty × unit_price_snapshot)`; `sisa = total − paid_amount` (integer rupiah).

| Status | Aturan `paid_amount` |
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
| FR-55 | `SummaryService::forSession`: jumlah pesanan, total nilai, total terbayar, **% lunas (= persentase jumlah pesanan berstatus lunas)**, produk terlaris (5 teratas menurut jumlah) | Angka konsisten dengan data (diuji dengan factory) |

Tampil di `po.partials.summary`; daftar pesanan dengan status bayar di `po.partials.orders`. Grafik sederhana opsional (P1).

---

## 8. Tech stack dan non-fungsional

### 8.1 Tech stack

| Lapisan | Pilihan |
|---|---|
| Backend | Laravel (versi stabil terbaru yang didukung hosting) |
| Database | MySQL |
| Frontend | Blade + Tailwind CSS + Alpine.js |
| Parser | Kelas PHP murni `OrderParser` + `ProductMatcher` |
| PDF/ekspor (P1) | DomPDF; CSV/Excel via library berlisensi jelas |
| Pengujian | PHPUnit/Pest |
| Hosting | Bebas (publik dan stabil); **verifikasi versi PHP/MySQL, penulisan `storage`, dan HTTPS sebelum memilih** |

### 8.2 Non-fungsional

| Aspek | Kebutuhan |
|---|---|
| Fungsionalitas | Seluruh P0 jalan tanpa error di lingkungan live (bobot 30%) |
| Responsif | Nyaman di HP (penjual bekerja dari HP); area tempel dan tabel review bisa dipakai dengan sentuhan |
| UX | Maks 3 langkah dari tempel chat ke rekap; pesan error Indonesia; state kosong informatif; hasil parsing selalu bisa dikoreksi |
| Keamanan | CSRF, validasi server, policy otorisasi, password di-hash, tanpa secret di repo, batasi ukuran input |
| Privasi | Data pelanggan seminimal mungkin; `raw_text` dikosongkan setelah approve/discard; **data demo fiktif** |
| Kualitas kode | Logika bisnis di service class, bukan di view; tes untuk parser, otorisasi, dan perhitungan uang |
| Dokumentasi | README: deskripsi, fitur, stack, instalasi lokal, akun demo, keputusan teknis, hasil pengukuran parser, lisensi library, catatan data simulasi |

### 8.3 Komponen UI bersama (Anggota 1, pada A0)

Layout responsif, navigasi, notifikasi flash, tombol, input, tabel/kartu responsif, dan `<x-badge>` untuk status (tinggi/sedang/rendah/tidak dikenali, belum/dp/lunas) dengan **teks dan ikon**; helper `rupiah()`.

---

## 9. Data demo dan skenario final

### 9.1 Seeder (semua berlabel DATA SIMULASI, `is_simulation = true` pada pesanan)

- 1 akun penjual demo; 8–10 produk fiktif dengan alias (`DemoProductSeeder`, Anggota 1).
- Satu sesi PO lama berisi pesanan fiktif yang sudah disetujui (campuran status bayar) agar dasbor tak kosong, dan satu sesi baru **kosong untuk demo langsung** (`DemoSeeder`, Anggota 3).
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

Siapkan: akun demo siap login, koneksi cadangan, video cadangan, satu chat "belum diproses" untuk demo langsung, dan `docs/demo/skrip.md` (waktu per langkah + "bila gagal").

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

`php artisan parser:evaluate` menjalankan korpus dan mencetak, per **item yang diharapkan**:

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

**Anggota 1:** isolasi data (5 model); validasi produk (harga, nama unik) dan alias (unik, bentrok); `ProductAliasService`; validasi sesi PO; helper `rupiah()`.

**Anggota 2:**
- Unit `TextNormalizer` (≥10 kasus).
- Unit `OrderParser`: semua contoh di bawah, tiap pola header, mode teks bebas, pesan sistem/media/penjual, duplikat dalam satu tempel, nama berupa nomor, qty di luar batas, determinisme.
- Unit `ProductMatcher`: persis, fuzzy sedang, rendah, tidak dikenali, tie-break, urutan token, produk nonaktif tidak ikut.
- Feature `import.store`: membuat batch `staged`, menolak teks kosong dan terlalu besar, penjual lain tidak bisa mengimpor ke sesi orang lain, menandai duplikat dari `imported_messages`.
- `parser:evaluate` berjalan tanpa error.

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

**Anggota 3:** approve (tanpa nama, tanpa item, produk bukan milik penjual, jumlah di luar batas, transaksi atomik, snapshot harga benar, `raw_text` dikosongkan, approve dua kali tidak menggandakan); deduplikasi via `imported_messages`; rekap produksi sama dengan penjumlahan item; tagihan (total, sisa, tiga status, format teks baku); ringkasan konsisten; isolasi (review/produksi/tagihan sesi orang lain); gabung pesanan menjumlahkan produk sama.

---

## 12. Pembagian tim, milestone, dan serah terima

### 12.1 Anggota 1 — Fondasi & Platform (koordinator integrasi dan pengumpulan)

| Milestone | Isi | Definition of done |
|---|---|---|
| **A0** (9–11 Des) | Repo publik + Laravel; `docs/CONTRACT.md` dan `docs/PRD.md`; **semua migrasi**, model + relasi, factory, `BelongsToUser`, `config/rekappo.php`; loader rute + berkas modul kosong; layout dan komponen dasar; placeholder partial; helper `rupiah()`; `.env.example`, `.gitignore`, format kode | `migrate:fresh` sukses; factory membuat data lengkap; digabung ke `main`; Anggota 2 dan 3 bisa menjalankan proyek di lokal |
| **A1** (12–14 Des) | Auth, isolasi + tes, produk + alias + `ProductAliasService`, sesi PO, settings, dashboard | FR-01, 02, 10, 11, 12, 20, 21 lulus. **I1: 14 Des** |
| **A2** (15–18 Des) | Deploy **staging** (konfigurasi, seeder, halaman error 403/404/500) | URL staging + akun demo |
| **A3** (19–24 Des) | Deploy final; `README` awal; `docs/LICENSES.md` (periksa lisensi tiap dependensi); bug bash; **feature freeze 24 Des malam** | URL live stabil |
| **A4** (25–28 Des) | README final; pindai repo dari secret/data asli; tag `v1.0-submission` (27 Des, setelah persetujuan semua); paket pengumpulan; uji tautan dari akun/peramban lain | Terkumpul, sisakan cadangan waktu ≥1 hari |

Ketergantungan masuk: `TextNormalizer` dari Anggota 2 (11 Des). Sampai tiba, pakai implementasi sementara berlabel `// TEMP`. Pengumpulan: proposal PDF (6 bagian), URL live, URL repo publik; nama file `WEBDEV_NAMAKELOMPOK_ASALKAMPUS` (huruf kapital, underscore, tanpa spasi pada nama kelompok dan kampus).

### 12.2 Anggota 2 — Parser & Impor

| Milestone | Isi | Definition of done |
|---|---|---|
| **B0** (9–11 Des) | `tests/fixtures/parsed_sample.json` (≥8 pesanan, mencakup semua `reason`, `flags`, `ignored.reason`); `catalog.json`; `TextNormalizer` + tes | Fixture diserahkan ke Anggota 3 (hari pertama), `TextNormalizer` ke Anggota 1 (11 Des) |
| **B1** (12–14 Des) | `OrderParser` (7.3): segmentasi, abaikan sistem/media/penjual, ekstraksi, catatan, hash, duplikat; matcher boleh stub persis | Tes parser hijau |
| **B2** (15–18 Des) | `ProductMatcher` penuh; `ImportService`; `ImportController` + view tempel; integrasi model; redirect ke `review.show` (halaman sementara jika belum ada) | **I2 (18 Des):** tempel → staging → review end-to-end di staging |
| **B3** (19–22 Des) | Korpus ≥30 chat; `parser:evaluate`; `docs/parser-evaluation.md` | Angka evaluasi apa adanya |
| **B4** (23–27 Des) | Perbaikan dari bug bash; `docs/parser.md`; FAQ tanya jawab; `docs/demo/chat_demo.txt` | Dokumentasi siap |

### 12.3 Anggota 3 — Review, Rekap & Tagihan

| Milestone | Isi | Definition of done |
|---|---|---|
| **C0** (9–11 Des) | UI review statis dari `parsed_sample.json` | Dapat umpan balik tim |
| **C1** (12–18 Des) | Review interaktif (Alpine.js): ganti produk, jumlah, hapus, tambah manual, gabung, simpan alias; terhubung ke staging asli saat I2 | FR-40–44 lulus |
| **C2** (19–22 Des) | `OrderApprovalService`, `review.approve/discard`, produksi, tagihan + teks baku | **I3 (22 Des):** alur penuh di staging; tes 7.7–7.9 hijau |
| **C3** (23–25 Des) | `SummaryService` + partial; polish responsif dan state kosong; `DemoSeeder`; `docs/demo/skrip.md` | FR-55 lulus; uji di HP |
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
| **9 Des** | Kickoff; kontrak dibekukan → `docs/CONTRACT.md`; init repo; daftar lomba | `parsed_sample.json` + spesifikasi `TextNormalizer` | Pelajari kontrak; mockup UI review dari fixture |
| **10–11 Des** | **A0** merge ke `main` | `TextNormalizer` (PR pertama) + tes | UI review statis |
| **12–14 Des** | **A1**. **I1 (14 Des)** | Parser inti | Review: edit, ganti produk, jumlah |
| **15–18 Des** | Deploy staging (15 Des); polish layout | Matcher + tempel + `ImportService`. **I2 (18 Des)** | Review terhubung data staging asli |
| **19–22 Des** | Hosting/deploy final; README awal | Korpus ≥30 + `parser:evaluate` | Approve, produksi, tagihan. **I3 (22 Des)** |
| **23–24 Des** | Bug bash bersama; **feature freeze 24 Des malam** | Perbaikan parser; laporan evaluasi | Ringkasan sesi; polish; seeder demo |
| **25–27 Des** | Deploy final, README final, tag rilis | `docs/parser.md`, FAQ | Skrip demo, video cadangan |
| **27–28 Des** | **Pengumpulan** | Cek tautan | Cek tautan |

**Sesi saling jelaskan (24 malam atau 25 Des):** tiap anggota menjelaskan modulnya ke dua anggota lain dalam 10 menit. Final memberi bobot besar pada tanya jawab teknis, sehingga **setiap anggota harus bisa menjawab tentang seluruh alur**.

---

## 14. Alur kerja Git, Definition of Done, perubahan kontrak

### 14.1 Git

- Cabang: `main` (dilindungi; tanpa push langsung), `feat/<anggota>-<topik>` (mis. `feat/a2-parser-core`).
- **Pull request kecil** (idealnya <400 baris) dengan deskripsi, cara uji, dan tangkapan layar untuk perubahan UI.
- **Review silang:** Anggota 2 mereview Anggota 1; Anggota 3 mereview Anggota 2; Anggota 1 mereview Anggota 3.
- PR boleh digabung bila: tes hijau, format kode lolos (mis. Pint), tanpa secret, dan satu orang lain menyetujui.
- Commit: `feat:`, `fix:`, `test:`, `docs:`, `refactor:`. Sebelum PR: `git pull --rebase origin main`.
- **Feature freeze: 24 Desember malam.** Setelahnya hanya perbaikan bug, deploy, dokumentasi. **Tidak ada commit ke `main` setelah pengumpulan.**

### 14.2 Definition of Done

1. Kriteria penerimaan terpenuhi dan ada tes relevan.
2. Semua tes hijau; tidak ada error di log saat alur dipakai.
3. UI dicek di lebar HP (±375 px) dan laptop.
4. Tidak ada data asli, secret, `console.log`, atau `dd()` tertinggal.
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
3. **Kontrak itu keras.** Nama kelas, tanda tangan, nama rute, nama tabel/kolom, dan format JSON tidak boleh diubah sepihak.
4. **Satu milestone, lalu berhenti dan laporkan.** Jangan melompat ke milestone berikutnya atau fitur P1.
5. **Bertahap dan additive.** Jangan menulis ulang berkas yang sudah berjalan tanpa alasan jelas; jelaskan di pesan commit.
6. **Tulis tes bersama kodenya** dan jangan melaporkan "selesai" tanpa menjalankan tes dan menyertakan hasilnya.
7. **Jangan mengarang fakta** (regulasi, format ekspor WhatsApp, akurasi). Bila tak yakin, tandai sebagai asumsi dan minta manusia memverifikasi.
8. **Jangan integrasi WhatsApp API, bot, atau gateway.** Jangan memakai AI generatif di jalur parsing.
9. **Data fiktif saja.** Jangan membuat atau menyalin chat, nama, atau nomor yang tampak asli.
10. **Pahami, jangan hanya menghasilkan.** Beri komentar singkat pada logika non-trivial agar anggota tim bisa menjawab tanya jawab juri.
11. **Bila ambigu atau terblokir, berhenti dan tanya manusia.**
12. **Uang selalu integer; jangan percaya data dari klien; parser tidak boleh memanggil DB/HTTP.**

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
Kamu mengerjakan peran "Anggota 1 — Fondasi & Platform" untuk proyek RekapPO.
Baca docs/PRD.md bagian 15, bagian 6 (kontrak), dan bagian 7.1–7.2, 8, 12.1.
Aturan: ikuti kontrak apa adanya; hanya ubah direktori Anggota 1; kerjakan HANYA milestone yang kusebut,
lalu berhenti dan tulis Laporan Milestone (15.2). Tulis tes bersama kode dan jalankan.
Jangan memakai data asli. Jangan mengubah kontrak; jika kurang, berhenti dan laporkan usulan.
Milestone sekarang: A0.
```

**Anggota 2:**
```
Kamu mengerjakan peran "Anggota 2 — Parser & Impor" untuk proyek RekapPO.
Baca docs/PRD.md bagian 15, bagian 6 (kontrak), dan bagian 7.3–7.5, 10, 11, 12.2.
Aturan: parser murni PHP tanpa DB/framework dan deterministik; jangan menebak diam-diam (ragu → needs_review);
ikuti format parsed_json di kontrak persis; hanya ubah direktori Anggota 2; kerjakan HANYA milestone yang kusebut,
lalu berhenti dan tulis Laporan Milestone (15.2). Tulis tes bersama kode dan jalankan.
Semua data fiktif. Jangan mengubah kontrak; jika kurang, berhenti dan laporkan usulan.
Milestone sekarang: B0.
```

**Anggota 3:**
```
Kamu mengerjakan peran "Anggota 3 — Review, Rekap & Tagihan" untuk proyek RekapPO.
Baca docs/PRD.md bagian 15, bagian 6 (kontrak), dan bagian 7.6–7.10, 9, 11, 12.3.
Aturan: ikuti kontrak parsed_json dan nama rute persis; uang = integer rupiah; validasi di server, jangan percaya klien;
hanya ubah direktori Anggota 3; kerjakan HANYA milestone yang kusebut, lalu berhenti dan tulis Laporan Milestone (15.2).
Tulis tes bersama kode dan jalankan. Data fiktif saja. Jangan mengubah kontrak; jika kurang, berhenti dan laporkan usulan.
Milestone sekarang: C0.
```

### 15.4 Prompt per milestone

| Milestone | Prompt |
|---|---|
| **A0** | "Kerjakan A0 sesuai bagian 12.1: migrasi, model, factory, BelongsToUser, loader rute, layout, komponen, placeholder partial, helper rupiah, config. Pastikan `migrate:fresh` dan factory berfungsi. Berhenti dan laporkan." |
| **A1** | "Kerjakan A1: auth, isolasi data dengan tes, CRUD produk + alias + ProductAliasService, CRUD sesi PO, settings, dashboard sesuai 7.1–7.2. Berhenti dan laporkan." |
| **A2** | "Kerjakan A2: persiapan deploy staging (konfigurasi, seeder, halaman error). Jangan menjalankan perintah yang merusak data produksi. Berhenti dan laporkan langkah deploy yang harus kulakukan manual." |
| **A3/A4** | "Susun README, LICENSES.md, dan daftar periksa pengumpulan. Pindai repo untuk secret dan data yang tampak asli; laporkan temuan, jangan menulis ulang riwayat sendiri." |
| **B0** | "Buat fixture parsed_sample.json dan catalog.json, lalu TextNormalizer dengan tes. Fixture memuat semua reason, flags, dan ignored.reason di 6.3. Berhenti dan laporkan." |
| **B1** | "Implementasikan OrderParser sesuai 7.3 (normalisasi, segmentasi dua mode, ekstraksi, metadata, hash, duplikat dalam satu tempel). Matcher boleh stub persis. Tes lengkap sesuai bagian 11. Berhenti dan laporkan." |
| **B2** | "Implementasikan ProductMatcher (7.4), ImportService, ImportController, dan view tempel (7.5). Integrasikan dengan model Anggota 1. Redirect ke review.show (atau halaman sementara). Berhenti dan laporkan." |
| **B3** | "Bangun korpus ≥30 chat fiktif sesuai bagian 10, command parser:evaluate dengan lima kategori hasil, dan docs/parser-evaluation.md berisi angka apa adanya. Jangan menyetel korpus demi hasil bagus. Berhenti dan laporkan." |
| **B4** | "Perbaiki bug yang kulaporkan, tulis docs/parser.md dan FAQ tanya jawab, serta docs/demo/chat_demo.txt. Berhenti dan laporkan." |
| **C0** | "Buat halaman review statis dari tests/fixtures/parsed_sample.json: bilah ringkas, tab, kartu pesanan, baris item dengan badge keyakinan berisi teks dan ikon, responsif. Belum menyimpan apa pun. Berhenti dan laporkan." |
| **C1** | "Jadikan review interaktif dengan Alpine.js: ganti produk, ubah jumlah, hapus, tambah item manual, gabung pesanan, simpan sebagai alias lewat ProductAliasService. Hubungkan ke import_batches bila sudah ada. Berhenti dan laporkan." |
| **C2** | "Implementasikan OrderApprovalService, review.approve/discard, production.show, billing.show/update, teks tagihan baku, beserta tes bagian 11. Berhenti dan laporkan." |
| **C3** | "Implementasikan SummaryService dan partial po.partials.summary/orders, polish responsif dan state kosong, DemoSeeder, dan docs/demo/skrip.md. Berhenti dan laporkan." |
| **C4** | "Bantu merapikan tangkapan layar dan skrip demo; jangan mengubah kode fitur kecuali memperbaiki bug yang kulaporkan." |

### 15.5 Yang harus dikerjakan manusia (bukan agent)

- **Anggota 1:** memilih dan membeli hosting, mengatur DNS/HTTPS, memasukkan secret ke server, mendaftar lomba, membuat tag rilis dan mengumpulkan karya, memverifikasi lisensi library.
- **Anggota 2:** menguji parser dengan **ekspor WhatsApp nyata** (Android dan iOS) secara pribadi (data tidak masuk repo), menyusun dan menyebarkan survei, menilai kewajaran hasil evaluasi, memutuskan perubahan ambang.
- **Anggota 3:** menilai kenyamanan UI di HP sungguhan, latihan demo, merekam video, memverifikasi format `wa.me` bila P1 dikerjakan.

### 15.6 Larangan khusus per peran

- **Anggota 1:** jangan menambah tabel/kolom di luar kontrak; jangan membuat logika parsing atau rekap/tagihan; jangan mengubah berkas milik Anggota 2 dan 3, termasuk `routes/modules/{import,review,production,billing}.php`.
- **Anggota 2:** jangan menambah kolom/tabel; jangan memakai library AI/LLM atau layanan eksternal; jangan membuat halaman review/approve atau menulis ke `orders/order_items`; jangan memakai chat atau nomor asli.
- **Anggota 3:** jangan mengubah parser atau skema; jangan mengubah kontrak `parsed_json`; jangan mengubah status bayar otomatis dari `payment_hint`; jangan menyimpan chat mentah setelah approve/discard; jangan menambah dependensi berat tanpa persetujuan (catat lisensinya).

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
- Bagaimana data antar penjual dipisahkan? (global scope + policy + tes)
- Mengapa kontrak dan modul dipisah? (kerja paralel, mengurangi konflik)
- Produk dihapus tapi sudah ada di pesanan? (`product_id` null; `raw_text` dan snapshot harga tetap)
- Mengapa tidak memakai WhatsApp API? (bagian 2.3; potensi pengembangan lewat adapter)

**Parser**
- Mengapa rule-based, bukan AI generatif? (stabil, bisa diuji, bisa dijelaskan, tidak bergantung layanan eksternal saat demo)
- Pelanggan salah eja produk? (fuzzy Levenshtein + token terurut; ambang dapat diatur; sedang → ditandai; rendah → saran saja)
- Mengapa jangan menebak diam-diam? (kesalahan senyap lebih mahal; diukur lewat `salah_diam`)
- Menghindari pesanan ganda saat tempel ulang? (hash pesan + `imported_messages` unik per sesi)
- Batas parser? (kalimat bebas kompleks, "masing-masing 1", angka dalam huruf, format ekspor yang belum diuji)
- Akurasi? (jawab dengan angka di `docs/parser-evaluation.md`; sebutkan ukuran korpus dan bahwa korpusnya fiktif)

**Review dan tagihan**
- Mengapa ada tahap review? (parser tak sempurna; penjual tetap memegang kendali)
- Mengapa harga disimpan snapshot? (perubahan harga tidak boleh mengubah tagihan lama)
- Mengapa validasi di klien dan server? (klien kenyamanan, server keamanan)
- Mengapa `raw_text` dikosongkan setelah approve/discard? (meminimalkan data pribadi pelanggan)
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
| Izin memakai contoh chat asli | Minta izin; anonimkan; **jangan masuk repo publik** |
| Hak pakai data dan merek pihak ketiga | Data fiktif, nama netral; jangan memakai merek/data komunitas lain |
| Lisensi library | Periksa dan catat di README |
| Keunikan nama "RekapPO" | Cek di pencarian, media sosial, domain |
| Klaim keterbaruan | Jangan klaim "pertama/satu-satunya" tanpa pengecekan |
| Versi PHP/MySQL hosting | Uji sebelum memilih versi Laravel dan library |
| Pendaftaran lomba | Konfirmasi status pendaftaran; Batch 1 ditutup 7 Des, Batch 2 8–28 Des (cek guidebook/panitia) |

---

## 19. Checklist siap kumpul

- [ ] Semua FR P0 lulus kriteria penerimaan
- [ ] Tes unit dan feature (parser ≥30 kasus, dedup, alias, isolasi, approve, tagihan) hijau
- [ ] Hasil pengukuran parser tercatat di README (apa adanya)
- [ ] URL live publik, akun demo berfungsi, tanpa error
- [ ] Repo publik, README lengkap, `.env.example`, migration + seeder
- [ ] Tidak ada secret atau data asli di riwayat commit
- [ ] Semua data demo berlabel simulasi
- [ ] Proposal PDF 6 bagian, sumber tercantum
- [ ] Video demo cadangan di YouTube
- [ ] Nama file sesuai format; tautan bisa diakses panitia dan juri
- [ ] Tag `v1.0-submission` dibuat; tidak ada perubahan setelah pengumpulan
- [ ] Seluruh anggota paham alur parser, review, tagihan, dan keputusan teknis

---

## Referensi bukti masalah (verifikasi ulang sebelum dipakai di proposal)

- https://journalng.uwks.ac.id/karsanusa/article/download/641/374/3076
- https://digilib.esaunggul.ac.id/public/UEU-Undergraduate-26870-Bab1.Image.Marked.pdf
- https://journal.unimma.ac.id/komtika/id/article/download/15484/6862/66846
- https://eprints.umk.ac.id/23157/2/Bab%201%20TA.pdf
- https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/

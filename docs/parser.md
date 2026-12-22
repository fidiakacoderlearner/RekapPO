# Parser RekapPO — Dokumentasi

Dokumen ini menjelaskan cara kerja parser chat RekapPO (PRD 7.3–7.5),
batasannya, cara mengevaluasinya, dan pertanyaan teknis yang sering muncul.
Parser adalah **TypeScript murni** di `src/lib/domain/parser/`: tanpa DB,
tanpa Next.js/React, tanpa jam sistem, dan tanpa layanan pihak ketiga.

## Tujuan dan prinsip

- **Murni dan deterministik.** `parseChat(raw, ctx)` hanya bergantung pada
  teks chat dan `ParseContext`. Input sama + konteks sama → keluaran sama.
  Semua sumber luar (katalog produk, ambang, kata kunci, daftar hash) masuk
  lewat `ctx`, bukan dibaca sendiri oleh parser.
- **Tidak menebak diam-diam.** Kalau ragu, hasil ditandai `needs_review` dan
  alasan dicatat di field `reason`/`flags`. Penjual tetap bisa membandingkan
  teks asli (`raw_text`) dengan hasil parsing di halaman review.
- **Kontrak tetap.** Keluaran divalidasi dengan `parsedJsonSchema` (Zod) di
  akhir `parseChat`, jadi bentuk `parsed_json` selalu sesuai
  `docs/CONTRACT.md` (PRD 6.3). Parser tidak mengubah skema/kontrak.

## Alur parsing

```
raw chat
  │
  ├─ clean() + normalize()              (normalize.ts)
  │
  ├─ segmentasi pesan                  (order-parser.ts)
  │     Android / iOS / teks bebas
  │
  ├─ filter pesan sistem/media/penjual
  │
  ├─ ekstraksi per baris/segmen
  │     catatan → notes
  │     pembayaran → payment_hint
  │     qty + nama produk
  │
  ├─ matchProduct()                    (product-matcher.ts)
  │     exact alias → fuzzy Levenshtein + token terurut → ambang → tie-break
  │
  ├─ hash pesan + tandai duplikat
  │
  └─ validasi parsedJsonSchema
```

### 1. Clean dan normalize

- `clean(s)` menyamakan CRLF/CR dan pemisah baris Unicode menjadi `\n`,
  mengganti spasi tak terputus, membuang karakter tak terlihat (BOM,
  zero-width, penanda arah), meringkas spasi/tab, dan memangkas spasi di ujung
  baris. **Pemisah** seperti `, ; + &`, baris baru, dan `:` dipertahankan
  karena dibutuhkan segmentasi dan ekstraksi.
- `normalize(s)` menghasilkan bentuk kanonik: huruf kecil Unicode (NFC),
  membuang emoji dan tanda baca selain huruf/angka/spasi, meringkas spasi, dan
  mengubah huruf sama yang berulang ≥3 kali menjadi satu huruf
  (`browniesss` → `brownies`). Bentuk ini dipakai untuk pencocokan produk dan
  pembuatan hash.

### 2. Segmentasi pesan

Parser mendeteksi mode secara otomatis:

- **Mode berformat** bila ada minimal satu baris header. Header dikenali dalam
  dua pola:
  - Android: `DD/MM/YY, HH:MM - Pengirim: isi`
  - iOS: `[DD/MM/YY, HH:MM(:SS)] Pengirim: isi`
- **Mode teks bebas** bila tidak ada header: blok dipisah baris kosong, dan
  setiap blok dianggap satu pesan/pesanan.

`sent_at` hanya diisi bila tanggal/jam berhasil diurai menjadi ISO dengan
offset `+07:00`. Urutan hari/bulan **tidak** dipakai untuk logika bisnis; bila
ambigu atau tidak valid, `sent_at = null`.

### 3. Filter pesan sistem, media, dan penjual

Sebelum ekstraksi, pesan dapat masuk `ignored` dengan alasan:

- `system_message`: isi cocok dengan `systemMessagePatterns` (mis. pesan
  sistem WhatsApp).
- `media`: isi hanya penanda media ("media omitted", "gambar tidak
  disertakan", dst.) atau kosong setelah normalisasi.
- `seller_message`: pengirim sama dengan `sellerDisplayName` setelah
  dinormalisasi (hanya berlaku pada mode berformat).

### 4. Ekstraksi item, catatan, dan pembayaran

1. Setiap baris pesan dipecah per pemisah `, ; + &` dan kata penghubung
   `dan`, `sama`, `sm`.
2. **Catatan dan pembayaran dicek lebih dulu.** Segmen yang mengandung kata
   kunci catatan (`alamat`, `kirim`, `antar`, `ambil`, `jam`, `tanggal`,
   `tanpa`, `extra`, `catatan`, …) masuk `notes`. Segmen dengan kata kunci
   pembayaran (`tf`, `transfer`, `sudah bayar`, `dp`, `lunas`, `bukti`, …)
   membuat `payment_hint = true`. Keduanya bukan item.
3. Segmen yang hanya berisi kata pengisi/sapaan (daftar di `order-parser.ts`)
   masuk `ignored: greeting`.
4. Untuk segmen lain, pola item dicoba berurutan:
   - **(a) Seluruh segmen persis nama/alias produk** → produk dipilih, tetapi
     `qty = null`, `reason = qty_missing`, `needs_review = true`. Ini melindungi
     nama produk yang mengandung angka dan produk yang disebut tanpa jumlah.
   - **(b) Jumlah di depan**: `3 brownies coklat`, `2x bolu keju`.
   - **(c) Jumlah di belakang**: `brownies coklat 3`, `bolu keju x2`.
   - `qty` valid 1–999. Di luar itu atau pola aneh → `reason =
     ambiguous_pattern`, `qty = null`, `needs_review = true`.
   - Segmen yang tidak cocok pola apa pun masuk `ignored: not_item` (tetap
     tampil di review).

`name_text` adalah nama setelah jumlah, satuan, dan kata pengisi dibuang.
`raw_text` adalah segmen asli agar penjual bisa membandingkan.

### 5. Metadata pesanan

- `customer_name` diambil dari nama pengirim. Baris `Nama:`/`Atas nama:`
  menimpa nama pengirim.
- Pengirim berupa nomor telepon → `customer_phone` (hanya digit dan awalan
  `+`), `customer_name = null`, dan flag `name_missing`.
- Mode teks bebas tanpa `Nama:` memakai heuristik terbatas: baris pertama tanpa
  angka, ≤4 kata, diikuti baris yang tampak item → nama ditebak dan diberi
  flag `name_guessed`.
- `customer_key` = `normalize(customer_name)` atau `normalize(customer_phone)`.
- Pesan tanpa item diberi flag `no_items`.

### 6. `matchProduct` (pencocokan produk)

Masukan: `name_text` yang sudah dinormalisasi, katalog produk **aktif** beserta
alias, dan ambang `fuzzyUpper`/`fuzzyLower`.

1. **Cocok persis** dengan nama/alias → `confidence = tinggi`,
   `reason = exact_alias`, `score = 1`, `needs_review = false`.
2. Selain itu hitung kemiripan tiap kandidat:
   `max(rasio_biasa, rasio_token_terurut)` dengan
   `rasio = 1 − levenshtein / panjang_maks`. Rasio token terurut membandingkan
   token yang diurutkan alfabet agar urutan kata ("coklat brownies") tidak
   menjatuhkan skor. Levenshtein diimplementasikan sendiri (dinamis,
   Unicode-aware per code point) dan panjang dibatasi 80 code point.
3. Keputusan berdasarkan skor terbaik `s`:
   - `s ≥ fuzzyUpper` → `confidence = sedang`, `reason = fuzzy_match`,
     `product_id` diisi, `needs_review = true`.
   - `fuzzyLower ≤ s < fuzzyUpper` → `confidence = rendah`, `reason =
     low_similarity`, `product_id = null`, hanya `suggestions`.
   - `s < fuzzyLower` → `confidence = tidak_dikenali`, `reason = no_match`.
4. **Tie-break:** bila dua produk berbeda memiliki selisih skor terbaik
   ≤ 0,02, hasil diturunkan ke `rendah` dengan kedua kandidat di
   `suggestions`. Urutan kandidat stabil (skor turun, lalu `product_id`
   menaik). `suggestions` maksimal 3.

### 7. Hash dan duplikat

Hash pesan dibuat dari `normalize(sender)|sentAt|normalize(content)` memakai
fungsi `ctx.hash` (sha256 hex yang diinjeksi). Sebuah pesan ditandai
`is_duplicate = true` bila hash-nya ada di `existingHashes` (pesan yang sudah
pernah diimpor pada sesi PO tersebut) **atau** muncul lagi di teks yang sama.
Duplikat **tetap disimpan** di hasil parsing, hanya ditandai; halaman review
yang memutuskan untuk mengecualikannya secara bawaan.

### 8. Validasi

`parseChat` mengembalikan `parsedJsonSchema.parse(result)`. Skema Zod menegakkan
kontrak, termasuk:

- `needs_review` wajib `true` bila `confidence` bukan `tinggi` atau `qty`
  `null`.
- `qty = null` hanya boleh dengan `reason` `qty_missing`/`ambiguous_pattern`,
  dan sebaliknya.
- `confidence` `tinggi`/`sedang` wajib punya `product_id`.
- `suggestions` maksimal 3, hash 64 hex, `sent_at` ISO dengan offset.

Bila ada bug yang membuat hasil melanggar skema, `parseChat` akan melempar
error validasi — bukan diam-diam menyimpan hasil yang salah.

## Batasan MVP dan hal yang sengaja ditandai `needs_review`

Parser v1 sengaja tidak "menambal" keraguan. Hal berikut berakhir di review:

| Kondisi | Tanda |
|---|---|
| Jumlah tidak ditulis (`bolu keju`) | `qty = null`, `reason = qty_missing`, `needs_review` |
| Pola jumlah aneh / angka di luar 1–999 | `reason = ambiguous_pattern`, `needs_review` |
| Produk cocok fuzzy di atas ambang atas | `confidence = sedang`, `needs_review` |
| Kemiripan rendah / tie-break | `confidence = rendah`, `product_id = null`, `suggestions` |
| Produk tidak ada di katalog | `confidence = tidak_dikenali`, `reason = no_match` |
| Nama pelanggan tidak ada (pengirim nomor) | flag `name_missing`, `needs_review` |
| Nama pelanggan ditebak heuristik | flag `name_guessed` |
| Pesan duplikat | `is_duplicate = true`, flag `duplicate` (tidak dibuang) |
| Pesan tanpa item | flag `no_items` |
| Segmen tidak dikenali sebagai item | masuk `ignored: not_item` |

Hal yang **tidak** dilakukan MVP: mengirim teks ke AI/layanan pihak ketiga,
menyimpan pesanan sebelum disetujui, menebak produk di bawah ambang bawah, dan
menebak jumlah yang tidak tertulis.

## Menjalankan evaluasi

Saat ini evaluasi dijalankan dengan `tsx` langsung karena `tsx` belum menjadi
devDependency dan `package.json` berada di wilayah Anggota 1:

```bash
npx --yes tsx@latest scripts/parser-evaluate.ts
```

Skrip membaca korpus fiktif `tests/fixtures/chats/chat-001.txt` …
`chat-030.txt`, memakai katalog statis + `REKAPPO_CONFIG`, menjalankan
`parseChat`, lalu mencetak distribusi lima kategori. Hasil terakhir dicatat di
`docs/parser-evaluation.md`.

> `pnpm parser:evaluate` (PRD 10) belum tersedia sampai Anggota 1 menambahkan
> skrip npm dan `tsx` sebagai devDependency. Perintah `npx` di atas adalah
> pengganti sementara yang setara.

## Contoh input → output (fiktif)

Input (mode teks bebas):

```
Nama: Bu Sinta
2 brownies coklat
1 bolu keju
kirim ke Jl. Melati No. 5, jam 3 sore
tf ya kak
```

Keluaran ringkas (dipotong, tetap sesuai kontrak):

```json
{
  "version": "1.0",
  "messages_total": 1,
  "orders": [
    {
      "temp_id": "m1",
      "customer_name": "Bu Sinta",
      "customer_phone": null,
      "customer_key": "bu sinta",
      "sent_at": null,
      "message_hashes": ["<sha256-hex>"],
      "notes": ["kirim ke Jl. Melati No. 5", "jam 3 sore"],
      "payment_hint": true,
      "is_duplicate": false,
      "flags": [],
      "items": [
        {
          "raw_text": "2 brownies coklat",
          "name_text": "brownies coklat",
          "qty": 2,
          "product_id": 1,
          "product_name": "Brownies Coklat",
          "confidence": "tinggi",
          "needs_review": false,
          "reason": "exact_alias",
          "suggestions": [{ "product_id": 1, "score": 1 }]
        },
        {
          "raw_text": "1 bolu keju",
          "name_text": "bolu keju",
          "qty": 1,
          "product_id": 2,
          "product_name": "Bolu Keju",
          "confidence": "tinggi",
          "needs_review": false,
          "reason": "exact_alias",
          "suggestions": [{ "product_id": 2, "score": 1 }]
        }
      ]
    }
  ],
  "ignored": [],
  "stats": {
    "items_total": 2,
    "items_tinggi": 2,
    "items_sedang": 0,
    "items_rendah": 0,
    "items_tidak_dikenali": 0,
    "orders_duplicate": 0
  }
}
```

Catatan: contoh di atas mengasumsikan produk 1 dan 2 ada di katalog dengan
nama/alias tersebut. Di aplikasi nyata, katalog berasal dari produk aktif
milik penjual.

## FAQ

**Kenapa hasil ditandai perlu dicek?**

Parser sengaja tidak menebak diam-diam. Setiap keraguan (jumlah tidak ditulis,
kemiripan sedang, tie-break, nama pelanggan hilang) ditandai `needs_review`
beserta `reason`/`flags`. Penjual tetap pemegang keputusan akhir; review
menampilkan teks asli di samping hasil parsing supaya koreksi cepat dan aman.
Tujuannya menghindari pesanan salah yang tersimpan tanpa disadari.

**Kenapa duplikat tidak dibuang?**

Duplikat bisa berasal dari pesan yang diimpor ulang atau pesan yang memang
diulang pelanggan. Membuang otomatis berisiko menghilangkan pesanan yang sah,
sedangkan menyimpan diam-diam berisiko menggandakan pesanan. Karena itu parser
hanya menandai `is_duplicate` (dan flag `duplicate`); halaman review
mengecualikannya secara bawaan tetapi menyediakan opsi "sertakan". Keputusan
tetap di tangan penjual.

**Kenapa parser tidak pakai AI/layanan pihak ketiga?**

PRD 7.5 menetapkan teks chat **tidak dikirim ke layanan pihak ketiga mana pun**
(privasi data pelanggan). Parser harus murni, deterministik, dan bisa diuji
tanpa jaringan. AI juga menyulitkan reproduksi hasil dan audit. Karena itu
pencocokan memakai alias persis + Levenshtein + token terurut yang bisa diuji.

**Kenapa `sellerDisplayName`/null bisa memengaruhi filter pesan penjual?**

Filter `seller_message` mencocokkan nama pengirim dengan `sellerDisplayName`
setelah normalisasi. Selama nilai itu `null` (menunggu accessor
`userSettings` dari Anggota 1), pesan dari akun penjual **tidak** bisa
dikenali dan bisa ikut diproses sebagai pesanan. Setelah Anggota 1 mengisi
nilai per pengguna ke `ParseContext`, filter bekerja seperti yang dirancang.
Ini keterbatasan sementara, bukan perubahan kontrak.

**Bagaimana menambah alias/produk agar cocok lebih baik?**

Tambahkan lewat fitur produk/alias milik Anggota 1 (halaman produk dan
`addAlias`). Alias disimpan sudah dinormalisasi dengan `normalize()` dan
langsung dipakai parser pada staging berikutnya. Jangan mengubah kontrak atau
menyisipkan alias di dalam parser; sumber kebenaran katalog tetap data produk
penjual. Produk nonaktif tidak dipakai pencocokan (`getActiveCatalog`).

## Berkas terkait

- `src/lib/domain/parser/normalize.ts` — `clean`, `normalize`
- `src/lib/domain/parser/order-parser.ts` — `parseChat`, segmentasi, ekstraksi
- `src/lib/domain/parser/product-matcher.ts` — `matchProduct`, Levenshtein
- `src/lib/domain/parser/schema.ts` — `parsedJsonSchema` (kontrak)
- `src/lib/domain/parser/types.ts` — `ParseContext`, `MatchResult`
- `src/lib/services/import.ts` — `stageImport` (menyusun konteks + menyimpan batch)
- `tests/unit/parser/**` — tes unit parser/matcher
- `scripts/parser-evaluate.ts` + `docs/parser-evaluation.md` — evaluasi korpus
- `tests/fixtures/chats/**` — korpus chat fiktif

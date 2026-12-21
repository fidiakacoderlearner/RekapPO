# Evaluasi Parser RekapPO — B3

Laporan ini berisi angka evaluasi **apa adanya** dari menjalankan
`scripts/parser-evaluate.ts` terhadap korpus chat fiktif di
`tests/fixtures/chats/`. Tidak ada angka yang dibulatkan untuk tampak lebih
baik, dan korpus tidak disetel demi hasil tertentu.

Perintah yang dipakai (karena `tsx` belum menjadi devDependency proyek):

```bash
npx --yes tsx@latest scripts/parser-evaluate.ts
```

> Catatan PRD 10 menyebut `pnpm parser:evaluate`. Skrip npm dan `tsx`
> berada di wilayah Anggota 1, sehingga belum bisa dijalankan lewat
> `pnpm parser:evaluate`. Lihat bagian "Permintaan ke anggota lain".

## Ringkasan hasil

- Total chat diuji: **30** (`chat-001.txt` … `chat-030.txt`)
- Total pesanan terdeteksi: **29**
- Total item terdeteksi: **36**
- Pesanan duplikat terdeteksi: **0** (`existingHashes` sengaja kosong; tidak
  ada pesan identik yang diulang dalam satu korpus)
- Item dengan `needs_review = true`: **6 / 36**
- Item bukan `sangat_tinggi` tetapi `needs_review = false`: **0**

Karena field `confidence` dan `reason` berada di **item**, distribusi lima
kategori di bawah dihitung **per item**, bukan per order. Jumlah order tetap
dicantumkan supaya konteksnya jelas.

## Distribusi lima kategori

| Kategori | Jumlah item | Persentase | Arti |
|---|---:|---:|---|
| `sangat_tinggi` | 30 | 83.3% | `confidence = tinggi` dan `reason` mengandung `exact`/`exact_alias`; produk cocok persis, `needs_review = false` |
| `tinggi` | 1 | 2.8% | `confidence = tinggi` dengan alasan selain exact (misal qty belum ditulis sehingga `reason = qty_missing`) |
| `sedang` | 2 | 5.6% | `confidence = sedang`, fuzzy di atas ambang atas; tetap `needs_review = true` |
| `rendah` | 0 | 0.0% | Tidak ada item dengan `confidence = rendah` / tie-break pada korpus ini |
| `tidak_dikenali` | 3 | 8.3% | Produk tidak cocok dengan katalog; ditandai, tidak ditebak |

Contoh hasil per kategori:

- `sangat_tinggi`: `chat-001.txt` — `"2x brownis coklat"` → produk 1, qty 2,
  `needs_review = false`; `chat-002.txt` — `"1 brownies keju"` → produk 2, qty 1.
- `tinggi`: `chat-007.txt` — `"bolu keju"` → produk 4, qty `null`,
  `needs_review = true` (nama produk tepat, jumlah tidak ditulis).
- `sedang`: `chat-005.txt` — `"2 browniez coklat"` → produk 1, qty 2;
  `chat-019.txt` — `"2x lap legit"` → produk 10, qty 2.
- `rendah`: tidak ada contoh pada korpus ini.
- `tidak_dikenali`: `chat-009.txt` — `"2x pisang goreng"` → produk tidak
  dikenali, qty 2, `needs_review = true`; `chat-006.txt` —
  `"brownies keju 1 bolu pandhan 2"` → tidak ada produk terpilih.

## Observasi

1. **Tidak ada `salah_diam` proxy.** Tidak ditemukan item dengan
   `needs_review = false` selain pada kategori `sangat_tinggi`. Artinya parser
   tidak menyimpan hasil meragukan tanpa penanda untuk diperiksa manusia.
2. **Kategori `rendah` kosong.** Korpus memang tidak sengaja dibuat dengan
   nama yang memicu tie-break atau kemiripan 0.65–0.85. Ini adalah hasil
   apa adanya, bukan penyempurnaan korpus agar terlihat bagus. Pengujian
   tie-break tetap tercakup di tes unit `product-matcher.test.ts`.
3. **`tidak_dikenali` tetap aman.** Produk di luar katalog (`pisang goreng`,
   `roti bakar keju`) tidak dipetakan ke produk terdekat secara diam-diam.
4. **`qty` kosong ditandai.** Produk yang disebut tanpa jumlah (`bolu keju`)
   masuk kategori `tinggi` karena kecocokan nama persis, tetapi tetap
   `needs_review = true`.
5. **Evaluasi akurasi per item yang diharapkan (PRD 10: `benar_otomatis`,
   `benar_dengan_review`, `salah_ditandai`, `salah_diam`, `terlewat`) belum
   dihitung** karena korpus belum memiliki berkas *ground truth* yang
   memetakan setiap item chat ke produk dan qty yang diharapkan. Ini
   diusulkan sebagai perbaikan evaluasi berikutnya, bukan perubahan kontrak.

---

## Laporan Milestone B3 (format PRD 15.2)

### Selesai
- Korpus **30 chat fiktif** di `tests/fixtures/chats/chat-001.txt` …
  `chat-030.txt` (format header Android/iOS dan teks bebas, nama/nomor fiktif).
- Skrip `scripts/parser-evaluate.ts` yang membaca korpus, memakai katalog
  statis + konfigurasi `REKAPPO_CONFIG`, menjalankan `parseChat`, dan
  mencetak distribusi lima kategori hasil tanpa DB / Next.js / React.
- Tes `tests/unit/parser/parser-evaluate.test.ts` untuk menjaga konsistensi
  jumlah kategori dan output laporan.
- Dokumen `docs/parser-evaluation.md` ini dengan angka hasil jalankan skrip.

### Tes
- `npx vitest run tests/unit/parser` → **91 passed, 7 files**.
- `npm run test` → dijalankan ulang sebelum commit (lihat ringkasan akhir).
- `npm run lint` → 0 error (warning lama di file Anggota 1/3 tidak diubah).
- `npm run typecheck` → bersih.
- `npx --yes tsx@latest scripts/parser-evaluate.ts` → berjalan tanpa error.

### Berkas utama yang dibuat/diubah
- `scripts/parser-evaluate.ts`
- `docs/parser-evaluation.md`
- `tests/fixtures/chats/chat-001.txt` … `chat-030.txt`
- `tests/unit/parser/parser-evaluate.test.ts`

### Branch
`feat/a3-b3-parser-evaluate`

### Commit
Lihat commit teratas pada branch `feat/a3-b3-parser-evaluate`
(peran Anggota 2 mencantumkan hash final di Laporan Milestone sesi ini).

### Push
Ter-push ke `origin/feat/a3-b3-parser-evaluate`.

### Merge ke main
Berhasil (merge `--no-ff` dari `feat/a3-b3-parser-evaluate` ke `main`).

### Penyimpangan dari PRD/kontrak
- Perintah yang terdokumentasi memakai `npx --yes tsx@latest
  scripts/parser-evaluate.ts`, bukan `pnpm parser:evaluate`, karena
  `package.json` dan dependency `tsx` berada di luar wilayah Anggota 2.
- Distribusi kategori dihitung per **item** (`confidence`/`reason` adalah
  field item), bukan per order seperti contoh format di prompt; total order
  tetap dilaporkan.
- `sellerDisplayName` tetap `null` di konteks evaluasi, sama seperti
  `stageImport` (butuh Anggota 1 untuk nilai per-user).

### Permintaan ke anggota lain
- **Anggota 1:** tambahkan `tsx` sebagai devDependency dan skrip
  `"parser:evaluate": "tsx scripts/parser-evaluate.ts"` di `package.json`
  agar perintah sesuai PRD 10 dapat dipakai.
- **Anggota 1:** bila ingin evaluasi akurasi penuh sesuai PRD 10, sediakan
  berkas *ground truth* item yang diharapkan (atau setujui penambahannya di
  wilayah `tests/fixtures/**` oleh Anggota 2).
- **Anggota 1:** akses `userSettings.sellerDisplayName` untuk `ParseContext`.

### Usulan perubahan kontrak
Tidak ada.

### Hal yang perlu diverifikasi manusia
- Angka distribusi di atas sesuai dengan keluaran skrip di komputer tim.
- Korpus 30 chat cukup representatif untuk demo/survey (PRD 12.4).
- Apakah kategori `rendah` perlu dibuatkan kasus khusus di korpus (bukan
  untuk "menaikkan" hasil, tetapi untuk cakupan pengujian).

### Risiko/blocker
- `pnpm parser:evaluate` belum tersedia sampai Anggota 1 menambahkan skrip
  dan `tsx`.
- Korpus fiktif tidak menggantikan survei penjual sungguhan.
- Evaluasi PRD 10 berbasis *expected item* belum terukur; proxy `salah_diam`
  yang dipakai di sini hanya mengecek konsistensi `needs_review`.

# Skrip Demo & Presentasi RekapPO (10 Menit + 5 Menit Tanya Jawab)

Dokumen ini menjadi panduan praktis tim saat presentasi final IT Competition 2026 (10 menit presentasi dan demo langsung + 5 menit tanya jawab teknis). Seluruh data demo bersifat **DATA SIMULASI** (fiktif).

---

## 1. Checklist Pra-Demo (Wajib Sebelum Tampil)

### H-1 (Malam Sebelum Penilaian / Final)
- [ ] Pastikan deploy production di Vercel berjalan dari cabang rilis final tanpa error log.
- [ ] Verifikasi akun demo sudah terdaftar (simpan kredensial demo secara pribadi di luar repo publik).
- [ ] Jalankan seeder demo (`scripts/seed-demo.ts`) ke database target demo sehingga tersedia:
  - Katalog 10 produk fiktif + alias ternormalisasi.
  - Sesi `[DATA SIMULASI] PO Kue Pekan Lalu` (terisi 6 pesanan campuran status `belum`, `dp`, `lunas` agar dasbor, rekap produksi, tagihan, dan ringkasan tidak kosong).
  - Sesi `[DATA SIMULASI] PO Demo Langsung` (kosong, siap dipakai untuk demo tempel chat langsung).
- [ ] Siapkan berkas `docs/demo/chat_demo.txt` di editor/tab terpisah untuk disalin cepat.
- [ ] Pastikan tautan video demo cadangan di YouTube sudah diuji dan siap diputar (termasuk salinan lokal offline di laptop presenter).
- [ ] Siapkan hotspot HP sebagai koneksi internet cadangan.

### 10 Menit Sebelum Giliran Tampil (Pemanasan Database Neon)
Pada paket gratis Neon, compute database otomatis tidur (auto-suspend) setelah sekitar 5 menit tidak ada aktivitas (PRD 8.2). Lakukan pemanasan **5 sampai 10 menit sebelum presentasi dimulai**:
1. Buka URL aplikasi live di browser presentasi.
2. Login memakai akun penjual demo.
3. Buka `/dashboard`, `/products`, dan sesi `[DATA SIMULASI] PO Kue Pekan Lalu` agar koneksi pool & compute Neon aktif.
4. Buka tab terpisah berisi teks `docs/demo/chat_demo.txt` lalu salin teks ke clipboard.
5. Ulangi refresh ringan 2 menit sebelum giliran maju agar compute tidak kembali idle.

---

## 2. Pembagian Peran Presentasi (3 Anggota)

- **Anggota 1 (Fondasi & Platform):** pembukaan singkat konteks produk, ringkasan sesi PO, arsitektur sistem, isolasi data, dan potensi pengembangan.
- **Anggota 2 (Parser & Impor):** paparan masalah & bukti survei, demonstrasi chat berantakan, proses tempel chat ke parser, dan demo deduplikasi saat tempel ulang.
- **Anggota 3 (Review, Rekap & Tagihan):** demonstrasi koreksi tabel review, simpan alias, gabung pesanan, persetujuan atomik, rekap produksi cetak, serta tagihan & salin teks baku.

---

## 3. Rundown Skenario Demo 10 Menit (PRD 9.2)

| Menit | Penanggung Jawab | Layar / Rute | Aksi & Poin Utama yang Disampaikan |
|---|---|---|---|
| **0:00 - 2:00** | Anggota 2 | Slide masalah | Jelaskan masalah nyata penjual PO rumahan: pelanggan memesan lewat chat WhatsApp dengan format tidak seragam, penjual menyalin manual ke catatan/Excel sehingga rawan salah hitung. Sampaikan ringkasan bukti survei primer tim (`[ISI RINGKASAN SURVEI TIM]`). Tekankan posisi RekapPO: pelanggan tetap memesan lewat chat WhatsApp biasa tanpa dipaksa pindah ke form web. |
| **2:00 - 3:00** | Anggota 2 | `docs/demo/chat_demo.txt` | Tunjukkan contoh chat fiktif (`DATA SIMULASI`) yang sengaja berantakan: ejaan berbeda (`brownis`, typo), multi-item dalam satu pesan, catatan alamat, petunjuk bayar (`sudah tf`), satu pesan tanpa jumlah, dan satu baris tidak dikenali. |
| **3:00 - 5:00** | Anggota 2 -> Anggota 3 | `/po/[poId]/import` -> `/po/[poId]/review/[batchId]` | Masuk ke sesi kosong `[DATA SIMULASI] PO Demo Langsung`, tempel teks chat, lalu jalankan parser. Tunjukkan hasil staging di halaman review: bilah ringkas (pesanan terbaca, baris perlu dicek, duplikat, diabaikan), 4 tab filter, perbandingan berdampingan teks asli vs hasil parsing, badge keyakinan teks + ikon, dan penanda info petunjuk bayar yang tidak mengubah status bayar otomatis. |
| **5:00 - 6:00** | Anggota 3 | `/po/[poId]/review/[batchId]` | Koreksi baris bermasalah langsung di klien: klik chip saran produk pada item keyakinan rendah, isi jumlah yang belum terbaca, klik **Simpan sebagai alias** pada frasa typo agar parsing berikutnya langsung cocok, tunjukkan fitur gabung pesanan pelanggan sama (bila ada), lalu klik **Setujui & Simpan Pesanan**. Jelaskan bahwa penyimpanan berjalan dalam satu transaksi DB atomik dan `rawText` langsung dikosongkan. |
| **6:00 - 7:00** | Anggota 3 | `/po/[poId]/production` | Buka **Rekap produksi**. Tunjukkan total setiap produk yang harus dibuat dapur, buka **Rincian pelanggan** per produk, dan tunjukkan tombol **Cetak rekap produksi** (gaya cetak `@media print` yang menyembunyikan navigasi). |
| **7:00 - 8:00** | Anggota 3 | `/po/[poId]/billing` | Buka **Tagihan pelanggan**. Ubah satu pesanan menjadi **DP** dengan nominal sebagian dan satu pesanan menjadi **Lunas** (nominal terisi otomatis sebesar total). Klik **Salin teks tagihan** dan tampilkan pratinjau format baku siap tempel ke WhatsApp pelanggan. |
| **8:00 - 9:00** | Anggota 2 & Anggota 1 | `/po/[poId]/import` -> `/po/[poId]` | Tempel ulang sebagian chat yang sama untuk membuktikan deteksi **duplikat** (otomatis dikecualikan bawaan agar tidak menggandakan pesanan). Buka detail sesi PO (`/po/[poId]`) dan tunjukkan `PoSummary` (jumlah pesanan, total nilai, terbayar, sisa, persentase lunas berdasarkan jumlah pesanan lunas, 5 produk terlaris) serta `PoOrdersList`. |
| **9:00 - 10:00** | Anggota 1 | Slide arsitektur & penutup | Ringkas arsitektur (Next.js App Router + TypeScript strict + Drizzle ORM + PostgreSQL Neon + Better Auth), keputusan teknis utama (parser rule-based deterministik tanpa AI generatif, prinsip `salah_diam = 0`, angka evaluasi apa adanya dari `docs/parser-evaluation.md`), batas MVP, dan potensi pengembangan lewat adapter sumber chat. |

---

## 4. Rencana Cadangan ("Bila Gagal")

| Risiko Saat Demo | Tanda | Langkah Penanganan Cepat |
|---|---|---|
| **Cold start Neon / respon pertama lambat (>5 detik)** | Halaman memuat lama saat pertama kali klik | Tetap jelaskan masalah dan arsitektur selama 5-10 detik sambil menunggu koneksi terbangun; jangan klik tombol submit berulang kali (tombol sudah melindungi double-submit). |
| **Koneksi Wi-Fi venue terputus** | Permintaan jaringan gagal / halaman error muncul | Segera alihkan laptop ke hotspot HP cadangan yang sudah standby, lalu klik tombol **Coba muat ulang** di halaman error. |
| **Sesi demo langsung terlanjur terisi atau salah input** | Pesanan demo tercampur atau batch sudah disetujui | Gunakan sesi `[DATA SIMULASI] PO Kue Pekan Lalu` untuk menunjukkan halaman `/production`, `/billing`, dan ringkasan `PoSummary`/`PoOrdersList` yang sudah terisi rapi. |
| **Gangguan live server / internet mati total** | URL live tidak dapat diakses sama sekali | Putar video demo cadangan (salinan lokal di laptop atau tautan YouTube) tanpa panik sambil tetap menarasikan setiap langkah secara langsung dan menjawab tanya jawab teknis penuh. |

---

## 5. Poin Persiapan Tanya Jawab Teknis 5 Menit (Ringkasan PRD Bagian 17)

Seluruh anggota tim wajib menguasai jawaban ringkas berikut tanpa membaca teks panjang:

### Fondasi & Keamanan
- **Mengapa uang disimpan sebagai integer rupiah?** Menghindari galat pembulatan floating-point pada perhitungan total, DP, dan sisa; diformat hanya di lapisan tampilan lewat `formatRupiah()`.
- **Bagaimana data antar penjual dipisahkan?** Setiap halaman dan Server Action memanggil `requireUser()` sendiri (tidak hanya mengandalkan proxy), lalu seluruh query memfilter `userId`. Akses ke sesi/batch milik penjual lain menghasilkan `notFound()` atau kosong.
- **Bagaimana jika produk dihapus setelah masuk ke pesanan?** Foreign key `orderItems.productId` menggunakan `ON DELETE SET NULL`, sehingga riwayat `rawText`, `qty`, dan `unitPriceSnapshot` tetap utuh untuk produksi dan tagihan.
- **Mengapa tidak memakai bot WhatsApp?** Jalur resmi WhatsApp Business Platform membutuhkan onboarding nomor ke Meta, webhook publik, biaya API, dan batas grup kecil; jalur tidak resmi melanggar ketentuan layanan. Mode tempel chat bebas hambatan adopsi, namun arsitektur memisahkan parser murni dari sumber chat agar integrasi resmi bisa ditambahkan lewat adapter.
- **Bagaimana transaksi atomik dijamin di serverless?** Koneksi memakai `@neondatabase/serverless` Pool (WebSocket) dengan `db.transaction()` di `approveImport`, plus savepoint per pesanan untuk deduplikasi hash; kegagalan di tengah proses membatalkan seluruh insert dan mengembalikan status batch ke `staged`.

### Parser
- **Mengapa rule-based, bukan AI generatif?** Deterministik (input sama menghasilkan keluaran sama), mudah diuji unit, dapat dijelaskan ke juri, cepat, tanpa biaya token, dan teks chat pelanggan tidak pernah dikirim keluar dari server aplikasi.
- **Bagaimana menangani typo dan urutan kata?** Normalisasi Unicode (`normalize`), pencocokan alias persis dulu, lalu fuzzy matching Levenshtein dan rasio token terurut; skor `sedang` ditandai perlu review, skor `rendah` hanya menampilkan chip saran tanpa memilih otomatis (`salah_diam = 0`).
- **Bagaimana mencegah pesanan ganda saat tempel ulang?** Setiap pesan diberi hash SHA-256 (`pengirim|waktu|isi`) yang disimpan unik per sesi PO di `importedMessages`; duplikat ditandai dan dikecualikan secara bawaan.

### Review, Rekap & Tagihan
- **Mengapa tahap review wajib sebelum simpan?** Chat manusia tidak pernah 100% terstruktur; penjual tetap memegang kendali penuh (edit, gabung pesanan, tambah item manual, atau buang batch) sebelum data masuk ke produksi dan tagihan.
- **Mengapa harga disimpan sebagai `unitPriceSnapshot`?** Perubahan harga produk di katalog kemudian hari tidak boleh mengubah nominal tagihan pesanan yang sudah disetujui; harga snapshot diambil langsung dari database saat transaksi approve, bukan dari klien.
- **Mengapa `rawText` dikosongkan setelah approve/discard?** Prinsip minimisasi data pribadi pelanggan (privasi): setelah pesanan terstruktur tersimpan atau batch dibuang, teks chat mentah tidak lagi disimpan.
- **Mengapa status bayar tidak berubah otomatis dari kata "sudah tf"?** Klaim transfer di chat harus diverifikasi penjual terhadap mutasi/bukti bayar asli; `payment_hint` hanya ditampilkan sebagai penanda informasi.
- **Bagaimana persentase lunas dihitung?** Di `getSessionSummary`, `paidPercentage` adalah persentase **jumlah pesanan berstatus `lunas`** terhadap total pesanan sesi (`0` bila belum ada pesanan), bukan rasio rupiah terbayar, sehingga pesanan `dp` tidak dihitung lunas.

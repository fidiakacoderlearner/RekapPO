# agents.md

Dokumen ini berisi panduan untuk AI Agent yang membantu pengembangan RekapPO.

## Aturan Umum
1. **Urutan baca:** bagian 15 PRD → bagian 6 (`docs/CONTRACT.md`) → bagian 7 untuk perannya.
2. **Tetap di wilayahmu:** Hanya ubah direktori sesuai peran (lihat 6.6 PRD). Butuh perubahan di wilayah lain? Tulis permintaan di laporan milestone.
3. **Kontrak itu keras:** Nama kelas, tanda tangan, nama rute, nama tabel/kolom, dan format JSON tidak boleh diubah sepihak.
4. **Satu milestone per sesi:** Jangan melompat. Kerjakan, berhenti, tulis Laporan Milestone (15.2 PRD).
5. **Bertahap dan additive:** Jangan menulis ulang berkas tanpa alasan.
6. **Tes:** Wajib tulis tes bersama kode dan lampirkan hasil jalannya.
7. **Data:** Dilarang menggunakan data asli (chat, nama, nomor asli). Pakai data fiktif.
8. **Lingkungan:** Uang selalu integer. Parser murni, tidak boleh panggil DB/HTTP.
9. **Ambigu:** Berhenti dan tanya manusia.

## Format Laporan Milestone (15.2 PRD)
```markdown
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

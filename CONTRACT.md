# CONTRACT.md

Kontrak teknis v1.0 — RekapPO. 
Bersumber dari bagian 6 PRD_RekapPO_Lengkap.md. 
Perubahan hanya melalui prosedur formal (lihat bagian 14.3 PRD).

## 6.1 Konvensi umum
- Bahasa UI: Indonesia.
- Uang: integer rupiah (tanpa desimal). Helper `rupiah(int): string`.
- Zona waktu: `Asia/Jakarta`.
- Enum:
  - `payment_status` ∈ `belum|dp|lunas`
  - `match_confidence` ∈ `tinggi|sedang|rendah|tidak_dikenali`
  - `import_batches.status` ∈ `staged|approved|discarded`
- Isolasi data: `user_id` lewat `BelongsToUser`.
- Repo: Dilarang commit chat, nama, nomor asli.

## 6.2 Skema Database (Ringkasan)
- `users`, `products`, `product_aliases`, `po_sessions`, `import_batches`, `orders`, `order_items`, `imported_messages`, `user_settings`.

## 6.3 Format Parser JSON
Lihat spesifikasi lengkap di `PRD_RekapPO_Lengkap.md` bagian 6.3.

## 6.4 Kelas dan Layanan
- `TextNormalizer` (A2)
- `OrderParser` (A2)
- `ProductMatcher` (A2)
- `ImportService` (A2)
- `ProductAliasService` (A1)
- `OrderApprovalService` (A3)
- `SummaryService` (A3)

## 6.5 Nama Rute
Lihat tabel rute di `PRD_RekapPO_Lengkap.md` bagian 6.5.

## 6.6 Kepemilikan Direktori
Lihat tabel kepemilikan di `PRD_RekapPO_Lengkap.md` bagian 6.6.

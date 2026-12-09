export const REKAPPO_CONFIG = {
  fuzzyUpper: 0.85,
  fuzzyLower: 0.65,
  units: ["box", "pcs", "bks", "porsi", "cup", "buah", "bungkus", "loyang", "jar"],
  noteKeywords: ["alamat", "kirim", "antar", "ambil", "jam", "tanggal", "tanpa", "extra", "catatan", "tlp", "telp"],
  paymentKeywords: ["tf", "transfer", "sudah bayar", "dp", "lunas", "bukti", "notf"],
  systemMessagePatterns: [
    "pesanan dan panggilan bersifat end-to-end",
    "mengirim pesan ke chat ini",
    "mengubah nomor telepon",
    "bergabung menggunakan tautan",
  ],
  maxPasteBytes: 204800,
};

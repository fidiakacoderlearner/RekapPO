/**
 * Normalisasi teks chat.
 *
 * `clean()` mempertahankan struktur pesan (baris baru, pemisah, titik dua)
 * karena segmentasi dan ekstraksi membutuhkannya. `normalize()` menghasilkan
 * bentuk kanonik untuk perbandingan produk/alias dan pembuatan hash.
 */

// Karakter tak terlihat: penanda arah teks, BOM, zero-width, soft hyphen.
const INVISIBLE_CHARS =
  /[\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]/g;

// Spasi khusus yang tampil seperti spasi biasa.
const UNICODE_SPACES = /[\u00A0\u2007\u202F]/g;

/**
 * Rapikan teks tanpa merusak pemisah.
 *
 * - Menyamakan CRLF/CR dan pemisah baris Unicode menjadi `\n`.
 * - Mengganti spasi tak terputus dengan spasi biasa.
 * - Membuang karakter tak terlihat (BOM, zero-width, penanda arah).
 * - Meringkas spasi/tab berurutan dan memangkas spasi di ujung baris.
 * - Mempertahankan `, ; + &`, baris baru, dan `:`.
 */
export function clean(s: string): string {
  return s
    .replace(/\r\n?/g, "\n")
    .replace(/[\u2028\u2029]/g, "\n")
    .replace(UNICODE_SPACES, " ")
    .replace(INVISIBLE_CHARS, "")
    .split("\n")
    .map((line) => line.replace(/[ \t\f\v]+/g, " ").trim())
    .join("\n");
}

/**
 * Bentuk kanonik untuk pencocokan dan hash.
 *
 * - Huruf kecil Unicode (NFC agar aksen tetap satu code point).
 * - Buang emoji dan tanda baca; hanya huruf, angka, dan spasi yang tersisa.
 * - Ringkas spasi berurutan.
 * - Huruf sama berulang >= 3 kali menjadi satu huruf ("browniesss" -> "brownies").
 */
export function normalize(s: string): string {
  return clean(s)
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, "")
    .replace(/\s+/gu, " ")
    .replace(/(\p{L})\1{2,}/gu, "$1")
    .trim();
}

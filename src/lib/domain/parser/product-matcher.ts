import { normalize } from "./normalize";
import type { MatchResult, ParseContext } from "./types";

/** Batas panjang string (code point) agar biaya Levenshtein tetap kecil. */
const MAX_COMPARE_LENGTH = 80;
/** Selisih skor terbaik yang dianggap seri (tie). */
const TIE_DELTA = 0.02;

const NO_MATCH: MatchResult = {
  product_id: null,
  product_name: null,
  confidence: "tidak_dikenali",
  reason: "no_match",
  score: 0,
  needs_review: true,
  suggestions: [],
};

type ScoredProduct = {
  product_id: number;
  product_name: string;
  score: number;
};

/** Potong string ke n code point pertama (Unicode-aware). */
function takeCodePoints(value: string, max: number): string {
  if (max <= 0) return "";
  let out = "";
  let count = 0;
  for (const ch of value) {
    if (count >= max) break;
    out += ch;
    count += 1;
  }
  return out;
}

function toCodePoints(value: string): string[] {
  return Array.from(value);
}

/**
 * Jarak Levenshtein (pemrograman dinamis), Unicode-aware (per code point).
 * Kompleksitas O(m*n) waktu, O(n) memori.
 */
export function levenshtein(a: string, b: string): number {
  const aa = toCodePoints(a);
  const bb = toCodePoints(b);
  if (aa.length === 0) return bb.length;
  if (bb.length === 0) return aa.length;

  // Pastikan bb adalah yang lebih pendek untuk baris DP.
  const [longer, shorter] = aa.length >= bb.length ? [aa, bb] : [bb, aa];
  let prev = Array.from({ length: shorter.length + 1 }, (_, i) => i);

  for (let i = 1; i <= longer.length; i++) {
    const curr = new Array<number>(shorter.length + 1);
    curr[0] = i;
    for (let j = 1; j <= shorter.length; j++) {
      const cost = longer[i - 1] === shorter[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1, // hapus
        curr[j - 1] + 1, // sisip
        prev[j - 1] + cost, // ganti
      );
    }
    prev = curr;
  }

  return prev[shorter.length];
}

function ratio(a: string, b: string): number {
  if (a.length === 0 && b.length === 0) return 1;
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  const dist = levenshtein(a, b);
  const score = 1 - dist / maxLen;
  // Jaga dalam [0, 1] untuk keamanan numerik.
  return Math.max(0, Math.min(1, score));
}

function sortTokens(value: string): string {
  return value
    .split(/\s+/)
    .filter((t) => t.length > 0)
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
    .join(" ");
}

/**
 * Skor kemiripan antara dua teks yang sudah dinormalisasi:
 * max(rasio_biasa, rasio_token_terurut).
 */
function similarity(normalizedNeedle: string, normalizedCandidate: string): number {
  const a = takeCodePoints(normalizedNeedle, MAX_COMPARE_LENGTH);
  const b = takeCodePoints(normalizedCandidate, MAX_COMPARE_LENGTH);
  const direct = ratio(a, b);
  const tokenSorted = ratio(sortTokens(a), sortTokens(b));
  return Math.max(direct, tokenSorted);
}

function roundScore(value: number): number {
  // Simpan presisi wajar agar output stabil dan mudah dibaca/diuji.
  return Math.round(value * 10000) / 10000;
}

/**
 * Pencocokkan produk (PRD 7.4).
 *
 * - Normalisasi lewat `normalize()`.
 * - Cocok persis nama/alias -> tinggi, exact_alias, score 1.
 * - Selain itu fuzzy: max(rasio_biasa, rasio_token_terurut), rasio = 1 - levenshtein/panjang_maks.
 * - Ambang: >= fuzzyUpper => sedang (fuzzy_match, needs_review, product_id diisi)
 *           fuzzyLower <= s < fuzzyUpper => rendah (low_similarity, product_id null, suggestions saja)
 *           < fuzzyLower => tidak_dikenali (no_match)
 * - Tie-break: dua produk berbeda selisih skor terbaik <= 0.02 => turunkan ke rendah
 *   dengan kedua kandidat di suggestions.
 * - Suggestions max 3, urutan kandidat stabil (urut product_id saat tie skor).
 */
export function matchProduct(nameText: string, ctx: ParseContext): MatchResult {
  const needle = normalize(nameText);
  if (!needle) return { ...NO_MATCH };

  // Iterasi katalog secara stabil (id menaik) agar hasil deterministik.
  const catalog = [...ctx.catalog].sort((a, b) => a.id - b.id);

  // 1) Exact match dulu.
  for (const product of catalog) {
    const candidates = [product.name, ...product.aliases];
    for (const candidate of candidates) {
      if (normalize(candidate) === needle) {
        return {
          product_id: product.id,
          product_name: product.name,
          confidence: "tinggi",
          reason: "exact_alias",
          score: 1,
          needs_review: false,
          suggestions: [{ product_id: product.id, score: 1 }],
        };
      }
    }
  }

  // 2) Skor fuzzy per produk (ambil skor terbaik di antara nama + alias).
  const scored: ScoredProduct[] = catalog.map((product) => {
    const candidates = [product.name, ...product.aliases];
    let best = 0;
    for (const candidate of candidates) {
      const normalizedCandidate = normalize(candidate);
      if (!normalizedCandidate) continue;
      const s = similarity(needle, normalizedCandidate);
      if (s > best) best = s;
    }
    return {
      product_id: product.id,
      product_name: product.name,
      score: roundScore(best),
    };
  });

  // Urutan stabil: skor desc, lalu product_id asc.
  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.product_id - b.product_id;
  });

  const best = scored[0];
  const second = scored[1];
  const { fuzzyUpper, fuzzyLower } = ctx.thresholds;

  const suggestions = scored
    .filter((s) => s.score > 0)
    .slice(0, 3)
    .map((s) => ({ product_id: s.product_id, score: s.score }));

  if (!best || best.score < fuzzyLower) {
    return {
      ...NO_MATCH,
      score: best?.score ?? 0,
      suggestions,
    };
  }

  const isTie =
    second !== undefined &&
    best.product_id !== second.product_id &&
    best.score - second.score <= TIE_DELTA;

  // Tie di zona mana pun (skor sudah >= fuzzyLower) => turunkan ke rendah.
  if (isTie) {
    // Sertakan kandidat yang selisihnya masih dalam ambang tie (maks 3).
    const tieSuggestions = scored
      .filter((s) => best.score - s.score <= TIE_DELTA)
      .slice(0, 3)
      .map((s) => ({ product_id: s.product_id, score: s.score }));
    return {
      product_id: null,
      product_name: null,
      confidence: "rendah",
      reason: "low_similarity",
      score: best.score,
      needs_review: true,
      suggestions: tieSuggestions,
    };
  }

  if (best.score >= fuzzyUpper) {
    return {
      product_id: best.product_id,
      product_name: best.product_name,
      confidence: "sedang",
      reason: "fuzzy_match",
      score: best.score,
      needs_review: true,
      suggestions,
    };
  }

  // fuzzyLower <= score < fuzzyUpper
  return {
    product_id: null,
    product_name: null,
    confidence: "rendah",
    reason: "low_similarity",
    score: best.score,
    needs_review: true,
    suggestions,
  };
}

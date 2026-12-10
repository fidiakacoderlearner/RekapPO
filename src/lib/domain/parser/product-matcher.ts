import { normalize } from "./normalize";
import type { MatchResult, ParseContext } from "./types";

const NO_MATCH: MatchResult = {
  product_id: null,
  product_name: null,
  confidence: "tidak_dikenali",
  reason: "no_match",
  score: 0,
  needs_review: true,
  suggestions: [],
};

/**
 * Pencocokan produk tahap B1: **hanya nama/alias persis**.
 *
 * Fuzzy matching (Levenshtein + rasio token terurut) adalah pekerjaan B2.
 * Fungsi ini sudah memakai bentuk `MatchResult` final agar `parseChat` tidak
 * perlu diubah saat matcher penuh dipasang.
 */
export function matchProduct(nameText: string, ctx: ParseContext): MatchResult {
  const needle = normalize(nameText);
  if (!needle) return { ...NO_MATCH };

  // Iterasi katalog secara stabil (id menaik) agar hasil deterministik.
  const catalog = [...ctx.catalog].sort((a, b) => a.id - b.id);
  for (const product of catalog) {
    const candidates = [product.name, ...product.aliases].map(normalize);
    if (candidates.includes(needle)) {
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

  return { ...NO_MATCH };
}

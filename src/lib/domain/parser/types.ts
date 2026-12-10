import type { ItemReason, MatchConfidence } from "./schema";

/** Produk aktif penjual yang siap dipadankan; alias sudah ternormalisasi. */
export type CatalogProduct = {
  id: number;
  name: string;
  aliases: string[];
};

/**
 * Konteks parser (PRD 6.4). Sengaja tidak memuat DB/Next/React agar
 * `parseChat` tetap murni dan deterministik.
 */
export type ParseContext = {
  sellerDisplayName: string | null;
  catalog: CatalogProduct[];
  thresholds: { fuzzyUpper: number; fuzzyLower: number };
  units: string[];
  noteKeywords: string[];
  paymentKeywords: string[];
  systemMessagePatterns: string[];
  existingHashes: Set<string>;
  hash: (input: string) => string;
};

/** Alasan kecocokan produk yang hanya dihasilkan `matchProduct`. */
export type MatchReason =
  | "exact_alias"
  | "fuzzy_match"
  | "low_similarity"
  | "no_match";

/**
 * Hasil pencocokan produk. Kunci memakai snake_case agar selaras dengan
 * `parsed_json`.
 */
export type MatchResult = {
  product_id: number | null;
  product_name: string | null;
  confidence: MatchConfidence;
  reason: MatchReason;
  score: number;
  needs_review: boolean;
  suggestions: { product_id: number; score: number }[];
};

/** Alasan baris item (termasuk kasus khusus parser). */
export type ParsedItemReason = ItemReason;

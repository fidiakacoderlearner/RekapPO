import { describe, expect, it } from "vitest";
import {
  levenshtein,
  matchProduct,
} from "@/lib/domain/parser/product-matcher";
import type { CatalogProduct, ParseContext } from "@/lib/domain/parser/types";

const catalog: CatalogProduct[] = [
  { id: 1, name: "Brownies Coklat", aliases: ["brownies", "brownis coklat"] },
  { id: 2, name: "Brownies Keju", aliases: ["brownis keju"] },
  { id: 3, name: "Bolu Pandan", aliases: ["bolu pandhan"] },
  { id: 4, name: "Bolu Keju", aliases: [] },
  { id: 5, name: "Risol Mayo", aliases: ["risoles mayo", "risol"] },
];

function makeCtx(overrides: Partial<ParseContext> = {}): ParseContext {
  return {
    sellerDisplayName: null,
    catalog,
    thresholds: { fuzzyUpper: 0.85, fuzzyLower: 0.65 },
    units: [],
    noteKeywords: [],
    paymentKeywords: [],
    systemMessagePatterns: [],
    existingHashes: new Set<string>(),
    hash: (s) => s,
    ...overrides,
  };
}

describe("levenshtein", () => {
  it("menghitung jarak dasar", () => {
    expect(levenshtein("", "")).toBe(0);
    expect(levenshtein("abc", "")).toBe(3);
    expect(levenshtein("", "abc")).toBe(3);
    expect(levenshtein("kitten", "sitting")).toBe(3);
    // "brownies" -> hapus "e" = "brownis"
    expect(levenshtein("brownies", "brownis")).toBe(1);
  });

  it("Unicode-aware per code point, bukan byte", () => {
    expect(levenshtein("café", "cafe")).toBe(1);
    expect(levenshtein("😀", "😀")).toBe(0);
    expect(levenshtein("😀a", "a")).toBe(1);
  });
});

describe("matchProduct — cocok persis", () => {
  it("cocok persis nama produk", () => {
    const result = matchProduct("Brownies Coklat", makeCtx());

    expect(result).toMatchObject({
      product_id: 1,
      product_name: "Brownies Coklat",
      confidence: "tinggi",
      reason: "exact_alias",
      score: 1,
      needs_review: false,
    });
    expect(result.suggestions).toEqual([{ product_id: 1, score: 1 }]);
  });

  it("cocok persis alias", () => {
    const result = matchProduct("brownis keju", makeCtx());

    expect(result).toMatchObject({
      product_id: 2,
      confidence: "tinggi",
      reason: "exact_alias",
      score: 1,
      needs_review: false,
    });
  });

  it("normalisasi membuat beda huruf besar dan tanda baca tetap cocok persis", () => {
    const result = matchProduct("  BROWNIES!!!  ", makeCtx());

    expect(result.product_id).toBe(1);
    expect(result.reason).toBe("exact_alias");
    expect(result.confidence).toBe("tinggi");
  });
});

describe("matchProduct — fuzzy sedang", () => {
  it("typo ringan => sedang, fuzzy_match, needs_review, product_id terisi", () => {
    // "browniez" vs alias "brownies": jarak 1 dari 8 karakter = 0,875.
    const result = matchProduct("browniez", makeCtx());

    expect(result.confidence).toBe("sedang");
    expect(result.reason).toBe("fuzzy_match");
    expect(result.needs_review).toBe(true);
    expect(result.product_id).toBe(1);
    expect(result.product_name).toBe("Brownies Coklat");
    expect(result.score).toBeGreaterThanOrEqual(0.85);
    expect(result.suggestions[0].product_id).toBe(1);
  });

  it("urutan token tidak menjatuhkan skor (token diurutkan alfabet)", () => {
    // "coklat brownies" bukan string persis, tetapi token terurutnya sama
    // dengan nama "Brownies Coklat" sehingga skor = 1 lewat jalur fuzzy.
    const result = matchProduct("coklat brownies", makeCtx());

    expect(result.product_id).toBe(1);
    expect(result.reason).toBe("fuzzy_match");
    expect(result.confidence).toBe("sedang");
    expect(result.score).toBe(1);
  });
});

describe("matchProduct — rendah dan tidak dikenali", () => {
  it("kemiripan di antara ambang => rendah tanpa product_id, suggestions terisi", () => {
    // "brownis cok" vs alias "brownis coklat": jarak 3 dari 14 = 0,786.
    const result = matchProduct("brownis cok", makeCtx());

    expect(result.confidence).toBe("rendah");
    expect(result.reason).toBe("low_similarity");
    expect(result.product_id).toBeNull();
    expect(result.needs_review).toBe(true);
    expect(result.score).toBeGreaterThanOrEqual(0.65);
    expect(result.score).toBeLessThan(0.85);
    expect(result.suggestions.length).toBeGreaterThan(0);
    expect(result.suggestions[0].product_id).toBe(1);
  });

  it("teks sangat berbeda => tidak_dikenali", () => {
    const result = matchProduct("nasi goreng spesial", makeCtx());

    expect(result.confidence).toBe("tidak_dikenali");
    expect(result.reason).toBe("no_match");
    expect(result.product_id).toBeNull();
    expect(result.product_name).toBeNull();
    expect(result.needs_review).toBe(true);
  });

  it("input kosong setelah normalisasi => tidak_dikenali tanpa saran", () => {
    const result = matchProduct("!!!", makeCtx());

    expect(result.confidence).toBe("tidak_dikenali");
    expect(result.product_id).toBeNull();
    expect(result.suggestions).toEqual([]);
  });

  it("katalog kosong => tidak_dikenali", () => {
    const result = matchProduct("brownies", makeCtx({ catalog: [] }));

    expect(result.confidence).toBe("tidak_dikenali");
    expect(result.suggestions).toEqual([]);
  });
});

describe("matchProduct — tie-break", () => {
  it("dua produk skor terbaik selisih <= 0,02 => rendah dengan kedua kandidat", () => {
    const tieCatalog: CatalogProduct[] = [
      { id: 10, name: "Kue Sus", aliases: [] },
      { id: 11, name: "Kue Sos", aliases: [] },
    ];
    // "kue sis" berjarak 1 ke kedua kandidat => skor sama 6/7.
    const result = matchProduct("kue sis", makeCtx({ catalog: tieCatalog }));

    expect(result.confidence).toBe("rendah");
    expect(result.reason).toBe("low_similarity");
    expect(result.product_id).toBeNull();
    expect(result.needs_review).toBe(true);
    expect(result.suggestions.length).toBeGreaterThanOrEqual(2);
    expect(result.suggestions[0].product_id).toBe(10);
    expect(result.suggestions[1].product_id).toBe(11);
  });

  it("urutan kandidat stabil saat tie skor (urut product_id)", () => {
    const tieCatalog: CatalogProduct[] = [
      { id: 20, name: "Abcd", aliases: [] },
      { id: 10, name: "Abce", aliases: [] },
    ];
    const result = matchProduct("abcf", makeCtx({ catalog: tieCatalog }));

    expect(result.suggestions[0].product_id).toBe(10);
    expect(result.suggestions[1].product_id).toBe(20);
  });

  it("tie di atas fuzzy_upper tetap diturunkan ke rendah", () => {
    // Kedua kandidat sangat mirip dengan input; tanpa tie-break ini akan
    // menjadi "sedang", tetapi ambiguitas harus ditandai.
    const tieCatalog: CatalogProduct[] = [
      { id: 1, name: "Lapis Legit", aliases: [] },
      { id: 2, name: "Lapis Legiy", aliases: [] },
    ];
    // Keduanya berjarak 1 dari "lapis legix" => skor sama 10/11.
    const result = matchProduct("lapis legix", makeCtx({ catalog: tieCatalog }));

    expect(result.confidence).toBe("rendah");
    expect(result.product_id).toBeNull();
    expect(result.suggestions.length).toBeGreaterThanOrEqual(2);
  });
});

describe("matchProduct — batasan dan determinisme", () => {
  it("produk nonaktif tidak ikut karena hanya catalog aktif yang masuk", () => {
    const activeOnly: CatalogProduct[] = [
      { id: 1, name: "Brownies Coklat", aliases: ["brownies"] },
    ];
    // id 99 (nonaktif) sengaja tidak ada di catalog input.
    const result = matchProduct("produk nonaktif", makeCtx({ catalog: activeOnly }));

    expect(result.product_id).not.toBe(99);
    expect(result.confidence).toBe("tidak_dikenali");
  });

  it("teks panjang dipotong aman dan tetap deterministik", () => {
    const longName = "brownies coklat ".repeat(30);
    const first = matchProduct(longName, makeCtx());
    const second = matchProduct(longName, makeCtx());

    expect(first).toEqual(second);
    expect(first.score).toBeGreaterThanOrEqual(0);
    expect(first.score).toBeLessThanOrEqual(1);
  });

  it("karakter non-ASCII (Unicode) ditangani aman", () => {
    const unicodeCatalog: CatalogProduct[] = [
      { id: 1, name: "Kue Dadar Gulung", aliases: ["dadàr"] },
      { id: 2, name: "Café Latte", aliases: ["cafe latte"] },
    ];

    const exactAlias = matchProduct("cafe latte", makeCtx({ catalog: unicodeCatalog }));
    expect(exactAlias.product_id).toBe(2);
    expect(exactAlias.confidence).toBe("tinggi");

    const exactAccent = matchProduct("dadàr", makeCtx({ catalog: unicodeCatalog }));
    expect(exactAccent.product_id).toBe(1);
    expect(exactAccent.confidence).toBe("tinggi");

    const fuzzyAccent = matchProduct("dadar", makeCtx({ catalog: unicodeCatalog }));
    expect(fuzzyAccent.confidence).toBe("rendah");
    expect(fuzzyAccent.product_id).toBeNull();
  });

  it("deterministik: pemanggilan berulang menghasilkan objek identik", () => {
    const ctx = makeCtx();
    const inputs = [
      "brownis coklat",
      "browniez",
      "xyz tidak ada",
      "bolu pandan",
      "coklat brownies",
    ];

    for (const input of inputs) {
      expect(matchProduct(input, ctx)).toEqual(matchProduct(input, ctx));
    }
  });

  it("suggestions maksimal 3", () => {
    const many: CatalogProduct[] = Array.from({ length: 10 }, (_, index) => ({
      id: index + 1,
      name: `Brownies Varian ${index + 1}`,
      aliases: [],
    }));
    const result = matchProduct("brownies varian", makeCtx({ catalog: many }));

    expect(result.suggestions.length).toBeLessThanOrEqual(3);
  });
});

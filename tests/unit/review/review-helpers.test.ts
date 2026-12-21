import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ignoredReasonSchema,
  itemReasonSchema,
  matchConfidenceSchema,
  orderFlagSchema,
  parsedJsonSchema,
} from "@/lib/domain/parser/schema";
import {
  CONFIDENCE_LABELS,
  IGNORED_REASON_LABELS,
  ITEM_REASON_LABELS,
  ORDER_FLAG_LABELS,
  buildCatalogMap,
  calculateItemSubtotal,
  calculateOrderTotal,
  computeReviewSummary,
  filterOrdersByTab,
  formatSentAtWib,
  orderNeedsReview,
  resolveItemSuggestions,
  reviewCatalogSchema,
} from "@/components/po/review-helpers";

const parsedSampleRaw = JSON.parse(
  readFileSync(
    new URL("../../fixtures/parsed-sample.json", import.meta.url),
    "utf8",
  ),
) as unknown;

const catalogRaw = JSON.parse(
  readFileSync(
    new URL("../../fixtures/catalog.json", import.meta.url),
    "utf8",
  ),
) as unknown;

const sample = parsedJsonSchema.parse(parsedSampleRaw);
const catalog = reviewCatalogSchema.parse(catalogRaw);
const catalogMap = buildCatalogMap(catalog.products);

describe("reviewCatalogSchema", () => {
  it("memvalidasi fixture catalog.json dengan harga integer rupiah", () => {
    expect(catalog.products).toHaveLength(10);
    expect(catalogMap.get(1)?.name).toBe("Brownies Coklat");
    expect(catalogMap.get(1)?.price).toBe(45000);
  });

  it("menolak harga negatif atau pecahan", () => {
    const invalid = {
      products: [
        { id: 1, name: "Brownies", price: 12.5, unit: "box", aliases: [] },
      ],
    };
    expect(reviewCatalogSchema.safeParse(invalid).success).toBe(false);
  });
});

describe("orderNeedsReview", () => {
  it("mengembalikan false untuk pesanan cocok penuh tanpa flag", () => {
    const rina = sample.orders.find((o) => o.temp_id === "m1");
    expect(rina).toBeDefined();
    expect(orderNeedsReview(rina!)).toBe(false);
  });

  it("mengembalikan false untuk pesanan duplikat yang itemnya sudah yakin", () => {
    const gita = sample.orders.find((o) => o.temp_id === "m7");
    expect(gita).toBeDefined();
    expect(orderNeedsReview(gita!)).toBe(false);
  });

  it("mengembalikan true untuk confidence tinggi dengan qty null", () => {
    const eka = sample.orders.find((o) => o.temp_id === "m5");
    const fajar = sample.orders.find((o) => o.temp_id === "m6");
    expect(orderNeedsReview(eka!)).toBe(true);
    expect(orderNeedsReview(fajar!)).toBe(true);
  });

  it("mengembalikan true untuk pesanan tanpa item atau nama ditebak", () => {
    const noItems = sample.orders.find((o) => o.temp_id === "m8");
    const guessed = sample.orders.find((o) => o.temp_id === "m9");
    expect(orderNeedsReview(noItems!)).toBe(true);
    expect(orderNeedsReview(guessed!)).toBe(true);
  });
});

describe("computeReviewSummary", () => {
  it("menghitung ringkasan bawaan dengan duplikat dikecualikan", () => {
    const summary = computeReviewSummary(sample, new Set());

    expect(summary).toEqual({
      ordersTotal: 10,
      ordersIncluded: 9,
      ordersExcludedDuplicates: 1,
      ordersIncludedDuplicates: 0,
      itemsNeedsReview: 6,
      ordersNeedsReview: 8,
      ordersDuplicate: 1,
      ignoredTotal: 5,
      messagesTotal: 16,
    });
  });

  it("memperbarui jumlah pesanan disertakan saat duplikat diaktifkan", () => {
    const summary = computeReviewSummary(sample, new Set(["m7"]));

    expect(summary.ordersIncluded).toBe(10);
    expect(summary.ordersExcludedDuplicates).toBe(0);
    expect(summary.ordersIncludedDuplicates).toBe(1);
  });

  it("mengabaikan id duplikat yang tidak ada di daftar pesanan", () => {
    const summary = computeReviewSummary(sample, new Set(["tidak-ada"]));

    expect(summary.ordersIncluded).toBe(9);
    expect(summary.ordersIncludedDuplicates).toBe(0);
  });
});

describe("filterOrdersByTab", () => {
  it("memfilter pesanan sesuai tab semua, perlu dicek, dan duplikat", () => {
    expect(filterOrdersByTab(sample.orders, "all")).toHaveLength(10);
    expect(
      filterOrdersByTab(sample.orders, "needs_review").map((o) => o.temp_id),
    ).toEqual(["m2", "m3", "m4", "m5", "m6", "m8", "m9", "m10"]);
    expect(
      filterOrdersByTab(sample.orders, "duplicate").map((o) => o.temp_id),
    ).toEqual(["m7"]);
  });
});

describe("calculateItemSubtotal & calculateOrderTotal", () => {
  it("menghitung subtotal integer untuk item dengan produk dan qty valid", () => {
    const item = sample.orders[0].items[0];
    expect(calculateItemSubtotal(item, catalogMap)).toEqual({
      unitPrice: 45000,
      unit: "box",
      subtotal: 90000,
    });
  });

  it("mengembalikan subtotal null bila qty null meski confidence tinggi", () => {
    const ekaItem = sample.orders.find((o) => o.temp_id === "m5")!.items[0];
    expect(calculateItemSubtotal(ekaItem, catalogMap)).toEqual({
      unitPrice: 45000,
      unit: "box",
      subtotal: null,
    });
  });

  it("mengembalikan unitPrice dan subtotal null bila product_id null", () => {
    const dediItem = sample.orders.find((o) => o.temp_id === "m4")!.items[0];
    expect(calculateItemSubtotal(dediItem, catalogMap)).toEqual({
      unitPrice: null,
      unit: null,
      subtotal: null,
    });
  });

  it("menjumlahkan total pesanan multi-item secara akurat", () => {
    const joko = sample.orders.find((o) => o.temp_id === "m10")!;
    // 1 x Bolu Pandan (60000) + 2 x Es Teh Manis (5000) = 70000
    expect(calculateOrderTotal(joko, catalogMap)).toEqual({
      subtotal: 70000,
      resolvedCount: 2,
      unresolvedCount: 0,
    });
  });

  it("melaporkan jumlah item belum lengkap pada pesanan dengan qty null", () => {
    const eka = sample.orders.find((o) => o.temp_id === "m5")!;
    expect(calculateOrderTotal(eka, catalogMap)).toEqual({
      subtotal: 0,
      resolvedCount: 0,
      unresolvedCount: 1,
    });
  });
});

describe("resolveItemSuggestions", () => {
  it("memetakan saran produk lengkap dengan nama, skor persen, dan harga katalog", () => {
    const sariItem = sample.orders.find((o) => o.temp_id === "m3")!.items[0];
    expect(resolveItemSuggestions(sariItem, catalogMap)).toEqual([
      {
        productId: 7,
        name: "Pisang Bakar Coklat",
        price: 15000,
        unit: "porsi",
        scorePercent: 71,
      },
      {
        productId: 8,
        name: "Bolu 3 Rasa",
        price: 70000,
        unit: "loyang",
        scorePercent: 67,
      },
    ]);
  });
});

describe("formatSentAtWib", () => {
  it("memformat waktu ISO offset +07:00 ke zona Asia/Jakarta (WIB)", () => {
    expect(formatSentAtWib("2026-12-06T09:15:00+07:00")).toBe(
      "6 Des 2026, 09:15 WIB",
    );
  });

  it("mengonversi waktu UTC ke WIB (+7 jam)", () => {
    expect(formatSentAtWib("2026-12-06T18:30:00Z")).toBe(
      "7 Des 2026, 01:30 WIB",
    );
  });

  it("memformat tengah malam WIB sebagai 00:xx bukan 24:xx", () => {
    expect(formatSentAtWib("2026-12-06T17:05:00Z")).toBe(
      "7 Des 2026, 00:05 WIB",
    );
  });

  it("mengembalikan null untuk nilai null atau tanggal tidak valid", () => {
    expect(formatSentAtWib(null)).toBeNull();
    expect(formatSentAtWib("bukan-tanggal")).toBeNull();
  });
});

describe("peta label Bahasa Indonesia", () => {
  it("mencakup seluruh nilai enum kontrak tanpa karakter em dash", () => {
    for (const key of matchConfidenceSchema.options) {
      expect(CONFIDENCE_LABELS[key]).toBeTruthy();
      expect(CONFIDENCE_LABELS[key]).not.toContain("\u2014");
    }
    for (const key of itemReasonSchema.options) {
      expect(ITEM_REASON_LABELS[key]).toBeTruthy();
      expect(ITEM_REASON_LABELS[key]).not.toContain("\u2014");
    }
    for (const key of orderFlagSchema.options) {
      expect(ORDER_FLAG_LABELS[key]).toBeTruthy();
      expect(ORDER_FLAG_LABELS[key]).not.toContain("\u2014");
    }
    for (const key of ignoredReasonSchema.options) {
      expect(IGNORED_REASON_LABELS[key]).toBeTruthy();
      expect(IGNORED_REASON_LABELS[key]).not.toContain("\u2014");
    }
  });
});

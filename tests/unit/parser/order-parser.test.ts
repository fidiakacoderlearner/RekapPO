import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseChat } from "@/lib/domain/parser/order-parser";
import type { ParsedJson } from "@/lib/domain/parser/schema";
import type { CatalogProduct, ParseContext } from "@/lib/domain/parser/types";

const fixtureCatalog = JSON.parse(
  readFileSync(new URL("../../fixtures/catalog.json", import.meta.url), "utf8"),
) as { products: (CatalogProduct & { price: number; unit: string | null })[] };

const catalog: CatalogProduct[] = fixtureCatalog.products.map((product) => ({
  id: product.id,
  name: product.name,
  aliases: product.aliases,
}));

function sha256(input: string): string {
  return createHash("sha256").update(input).digest("hex");
}

function makeContext(overrides: Partial<ParseContext> = {}): ParseContext {
  return {
    sellerDisplayName: "Dapur Bu Sari",
    catalog,
    thresholds: { fuzzyUpper: 0.85, fuzzyLower: 0.65 },
    units: ["box", "pcs", "bks", "porsi", "cup", "buah", "bungkus", "loyang", "jar"],
    noteKeywords: ["alamat", "kirim", "antar", "ambil", "jam", "tanggal", "tanpa", "extra", "catatan"],
    paymentKeywords: ["tf", "transfer", "sudah bayar", "dp", "lunas", "bukti", "notf"],
    systemMessagePatterns: [
      "pesan dan panggilan bersifat end-to-end",
      "mengirim pesan ke chat ini",
      "mengubah nomor telepon",
    ],
    existingHashes: new Set<string>(),
    hash: sha256,
    ...overrides,
  };
}

function firstOrder(raw: string, context = makeContext()): ParsedJson["orders"][number] {
  const parsed = parseChat(raw, context);
  expect(parsed.orders.length).toBeGreaterThan(0);
  return parsed.orders[0];
}

describe("parseChat — segmentasi dan ekstraksi", () => {
  it("membaca header Android dan memisahkan item dari catatan", () => {
    const order = firstOrder(
      "12/06/2026, 09:15 - Rina: 2x brownis coklat\nAlamat: gg mawar no 4",
    );

    expect(order.customer_name).toBe("Rina");
    expect(order.sent_at).toBe("2026-06-12T09:15:00+07:00");
    expect(order.items).toHaveLength(1);
    expect(order.items[0]).toMatchObject({
      qty: 2,
      product_id: 1,
      product_name: "Brownies Coklat",
      confidence: "tinggi",
      needs_review: false,
      reason: "exact_alias",
    });
    expect(order.notes).toEqual(["Alamat: gg mawar no 4"]);
  });

  it("membaca header iOS termasuk detik", () => {
    const order = firstOrder(
      "[12/06/2026, 09:16:30] Budi: 1 box brownis keju",
    );

    expect(order.customer_name).toBe("Budi");
    expect(order.sent_at).toBe("2026-06-12T09:16:30+07:00");
    expect(order.items[0]).toMatchObject({
      qty: 1,
      product_id: 2,
      product_name: "Brownies Keju",
      confidence: "tinggi",
    });
  });

  it("memecah beberapa item dalam satu baris", () => {
    const order = firstOrder(
      "12/06/2026, 09:17 - Sari: 2x brownis coklat, 1 box lemper",
    );

    expect(order.items.map((item) => item.qty)).toEqual([2, 1]);
    expect(order.items.map((item) => item.product_id)).toEqual([1, 6]);
  });

  it("membaca jumlah di belakang dengan x", () => {
    const order = firstOrder("12/06/2026, 09:18 - Dedi: risol mayo x3");

    expect(order.items[0]).toMatchObject({
      qty: 3,
      name_text: "risol mayo",
      product_id: 5,
      confidence: "tinggi",
    });
  });

  it("menganggap item tanpa jumlah perlu dicek", () => {
    const order = firstOrder("12/06/2026, 09:19 - Eka: brownies");

    expect(order.items[0]).toMatchObject({
      qty: null,
      product_id: 1,
      needs_review: true,
      reason: "qty_missing",
    });
    expect(order.flags).toContain("needs_review");
  });

  it("menandai pola jumlah di luar batas sebagai ambiguous_pattern", () => {
    const order = firstOrder(
      "12/06/2026, 09:20 - Fajar: brownies 1000",
    );

    expect(order.items[0]).toMatchObject({
      qty: null,
      needs_review: true,
      reason: "ambiguous_pattern",
    });
    expect(order.items[0].product_id).toBe(1);
  });

  it("menandai 'masing-masing' tanpa menebak diam-diam", () => {
    const order = firstOrder(
      "12/06/2026, 09:21 - Hana: mau pesan bolu pandan sama bolu keju masing2 1",
    );

    expect(order.items.length).toBeGreaterThanOrEqual(2);
    expect(order.items.every((item) => item.needs_review)).toBe(true);
  });
});

describe("parseChat — catatan, pembayaran, dan pesan diabaikan", () => {
  it("mengisi notes dan payment_hint tanpa menjadikannya item", () => {
    const parsed = parseChat(
      "12/06/2026, 09:27 - Gita: 2 risol mayo\nsudah tf ya kak",
      makeContext(),
    );
    const order = parsed.orders[0];

    expect(order.items).toHaveLength(1);
    expect(order.payment_hint).toBe(true);
    expect(order.items[0].qty).toBe(2);
  });

  it("mengabaikan pesan penjual, sistem, media, sapaan, dan bukan item", () => {
    const parsed = parseChat(
      [
        "12/06/2026, 09:30 - Dapur Bu Sari: Pesanan sudah dicatat",
        "12/06/2026, 09:31 - WhatsApp: Pesan dan panggilan bersifat end-to-end terenkripsi",
        "12/06/2026, 09:32 - Rina: <Media tidak disertakan>",
        "12/06/2026, 09:33 - Rina: Halo kak",
        "12/06/2026, 09:34 - Rina: wkwk",
      ].join("\n"),
      makeContext(),
    );

    expect(parsed.orders).toHaveLength(2); // Halo kak + wkwk tetap jadi pesanan kosong
    expect(parsed.ignored.map((entry) => entry.reason)).toEqual([
      "seller_message",
      "system_message",
      "media",
      "greeting",
      "not_item",
    ]);
  });
});

describe("parseChat — mode teks bebas", () => {
  it("membaca nama eksplisit 'Nama:'", () => {
    const order = firstOrder("Nama: Eka\nbrownies");

    expect(order.customer_name).toBe("Eka");
    expect(order.customer_key).toBe("eka");
    expect(order.items[0].reason).toBe("qty_missing");
  });

  it("menebak nama dari baris pertama dan memberi flag name_guessed", () => {
    const order = firstOrder("Irfan\n3 lemper");

    expect(order.customer_name).toBe("Irfan");
    expect(order.flags).toContain("name_guessed");
    expect(order.items[0]).toMatchObject({
      qty: 3,
      product_id: 6,
      confidence: "tinggi",
    });
  });
});

describe("parseChat — metadata, hash, dan duplikat", () => {
  it("memisahkan nomor pengirim menjadi customer_phone", () => {
    const order = firstOrder(
      "12/06/2026, 09:40 - +62 812-3456-7890: 2 brownies",
    );

    expect(order.customer_name).toBeNull();
    expect(order.customer_phone).toBe("+6281234567890");
    expect(order.customer_key).toBe("6281234567890");
    expect(order.flags).toEqual(
      expect.arrayContaining(["name_missing", "needs_review"]),
    );
  });

  it("menandai kemunculan kedua dalam satu tempelan sebagai duplikat", () => {
    const parsed = parseChat(
      "Rina\n2x brownies\n\nRina\n2x brownies",
      makeContext(),
    );

    expect(parsed.orders).toHaveLength(2);
    expect(parsed.orders[0].is_duplicate).toBe(false);
    expect(parsed.orders[1].is_duplicate).toBe(true);
    expect(parsed.orders[1].flags).toContain("duplicate");
    expect(parsed.stats.orders_duplicate).toBe(1);
  });

  it("menandai duplikat dari existingHashes", () => {
    const raw = "12/06/2026, 09:45 - Rina: 2 brownies";
    const first = parseChat(raw, makeContext());
    const existingHashes = new Set(first.orders[0].message_hashes);

    const second = parseChat(raw, makeContext({ existingHashes }));

    expect(second.orders[0].is_duplicate).toBe(true);
    expect(second.orders[0].flags).toContain("duplicate");
  });

  it("deterministik untuk input dan konteks yang sama", () => {
    const raw = [
      "12/06/2026, 09:50 - Rina: 2x brownis coklat",
      "12/06/2026, 09:51 - Budi: 1 box brownis keju",
    ].join("\n");

    expect(parseChat(raw, makeContext())).toEqual(
      parseChat(raw, makeContext()),
    );
  });
});

describe("parseChat — dampak matchProduct ke hasil item", () => {
  it("fuzzy sedang: item ditandai perlu dicek dengan product_id terisi", () => {
    const parsed = parseChat(
      "12/06/2026, 10:00 - Rina: 2 browniez",
      makeContext(),
    );
    const item = parsed.orders[0].items[0];

    expect(item).toMatchObject({
      qty: 2,
      name_text: "browniez",
      product_id: 1,
      product_name: "Brownies Coklat",
      confidence: "sedang",
      needs_review: true,
      reason: "fuzzy_match",
    });
    expect(parsed.orders[0].flags).toContain("needs_review");
    expect(parsed.stats.items_sedang).toBe(1);
    expect(parsed.stats.items_tinggi).toBe(0);
  });

  it("urutan token: 'coklat brownies' tetap cocok ke Brownies Coklat", () => {
    const order = firstOrder("12/06/2026, 10:01 - Budi: 2 coklat brownies");

    expect(order.items[0]).toMatchObject({
      qty: 2,
      name_text: "coklat brownies",
      product_id: 1,
      confidence: "sedang",
      needs_review: true,
      reason: "fuzzy_match",
    });
  });

  it("rendah: product_id null, hanya suggestions yang diisi", () => {
    const parsed = parseChat(
      "12/06/2026, 10:02 - Sari: 2 brownis cok",
      makeContext(),
    );
    const item = parsed.orders[0].items[0];

    expect(item).toMatchObject({
      qty: 2,
      name_text: "brownis cok",
      product_id: null,
      product_name: null,
      confidence: "rendah",
      needs_review: true,
      reason: "low_similarity",
    });
    expect(item.suggestions.length).toBeGreaterThan(0);
    expect(parsed.stats.items_rendah).toBe(1);
  });

  it("tidak dikenali: product_id null dan tidak ada saran", () => {
    const parsed = parseChat(
      "12/06/2026, 10:03 - Dedi: 2 nasi goreng spesial",
      makeContext(),
    );
    const item = parsed.orders[0].items[0];

    expect(item).toMatchObject({
      qty: 2,
      product_id: null,
      confidence: "tidak_dikenali",
      needs_review: true,
      reason: "no_match",
    });
    expect(parsed.stats.items_tidak_dikenali).toBe(1);
  });

  it("tie-break: dua produk dekat diturunkan ke rendah lewat parser", () => {
    const tieCatalog: CatalogProduct[] = [
      { id: 10, name: "Kue Sus", aliases: [] },
      { id: 11, name: "Kue Sos", aliases: [] },
    ];
    const parsed = parseChat(
      "12/06/2026, 10:04 - Eka: 2 kue sis",
      makeContext({ catalog: tieCatalog }),
    );
    const item = parsed.orders[0].items[0];

    expect(item).toMatchObject({
      qty: 2,
      product_id: null,
      confidence: "rendah",
      needs_review: true,
      reason: "low_similarity",
    });
    expect(item.suggestions.length).toBeGreaterThanOrEqual(2);
    expect(item.suggestions[0].product_id).toBe(10);
  });

  it("item tanpa jumlah yang cocok persis tetap berada di jalur qty_missing", () => {
    const parsed = parseChat(
      "12/06/2026, 10:05 - Hana: risol mayo",
      makeContext(),
    );
    const item = parsed.orders[0].items[0];

    expect(item).toMatchObject({
      qty: null,
      product_id: 5,
      confidence: "tinggi",
      needs_review: true,
      reason: "qty_missing",
    });
  });

  it("determinisme terjaga dengan matcher penuh", () => {
    const raw = [
      "12/06/2026, 10:10 - Rina: 2 browniez, 3 kue sis, 1 nasi goreng spesial",
    ].join("\n");

    expect(parseChat(raw, makeContext())).toEqual(
      parseChat(raw, makeContext()),
    );
  });
});

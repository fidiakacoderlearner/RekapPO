import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/errors";
import {
  aggregateProductionRecap,
  buildWhatsAppBillingUrl,
  calculateOrderBillingTotal,
  calculateRemainingAmount,
  filterBillingOrders,
  formatBillingText,
  normalizeWhatsAppNumber,
  resolveOrderPaymentHints,
  resolveValidatedPayment,
  type BillingOrderView,
  type ProductionOrderItemRow,
} from "@/lib/services/billing";

describe("perhitungan total dan sisa tagihan (FR-51)", () => {
  it("menghitung total pesanan dari penjumlahan qty kali unitPriceSnapshot", () => {
    const total = calculateOrderBillingTotal([
      { qty: 2, unitPriceSnapshot: 45000 },
      { qty: 3, unitPriceSnapshot: 8000 },
    ]);
    expect(total).toBe(114000);
    expect(calculateRemainingAmount(total, 50000)).toBe(64000);
    expect(calculateRemainingAmount(total, 114000)).toBe(0);
  });

  it("mengembalikan nol untuk daftar item kosong", () => {
    expect(calculateOrderBillingTotal([])).toBe(0);
  });
});

describe("aturan tiga status pembayaran (FR-52)", () => {
  it("mengatur paidAmount = 0 untuk status belum", () => {
    expect(resolveValidatedPayment("belum", 0, 100000)).toEqual({
      paymentStatus: "belum",
      paidAmount: 0,
    });
    expect(resolveValidatedPayment("belum", undefined, 100000)).toEqual({
      paymentStatus: "belum",
      paidAmount: 0,
    });
  });

  it("menolak status belum jika paidAmount bukan 0", () => {
    expect(() => resolveValidatedPayment("belum", 10000, 100000)).toThrow(
      AppError,
    );
  });

  it("menerima status dp jika 0 < paidAmount < total", () => {
    expect(resolveValidatedPayment("dp", 35000, 100000)).toEqual({
      paymentStatus: "dp",
      paidAmount: 35000,
    });
  });

  it("menolak status dp jika paidAmount <= 0 atau >= total atau tidak diisi", () => {
    expect(() => resolveValidatedPayment("dp", 0, 100000)).toThrow(AppError);
    expect(() => resolveValidatedPayment("dp", -5000, 100000)).toThrow(
      AppError,
    );
    expect(() => resolveValidatedPayment("dp", 100000, 100000)).toThrow(
      AppError,
    );
    expect(() => resolveValidatedPayment("dp", 120000, 100000)).toThrow(
      AppError,
    );
    expect(() => resolveValidatedPayment("dp", undefined, 100000)).toThrow(
      AppError,
    );
  });

  it("mengisi paidAmount otomatis sebesar total untuk status lunas", () => {
    expect(resolveValidatedPayment("lunas", undefined, 114000)).toEqual({
      paymentStatus: "lunas",
      paidAmount: 114000,
    });
    expect(resolveValidatedPayment("lunas", 0, 114000)).toEqual({
      paymentStatus: "lunas",
      paidAmount: 114000,
    });
  });
});

describe("format teks tagihan baku PRD 7.9 (FR-53)", () => {
  const sampleItems = [
    { productName: "Brownies Coklat", qty: 2, unitPriceSnapshot: 45000 },
    { productName: "Risol Mayo", qty: 3, unitPriceSnapshot: 8000 },
  ];

  it("menghilangkan baris Sudah dibayar ketika paidAmount = 0", () => {
    const text = formatBillingText({
      customerName: "Rina",
      poSessionName: "PO Kue Pekan 1",
      items: sampleItems,
      total: 114000,
      paidAmount: 0,
    });

    expect(text).toBe(
      [
        "Halo Kak Rina, berikut rincian pesanan PO Kue Pekan 1:",
        "- Brownies Coklat x2 = Rp90.000",
        "- Risol Mayo x3 = Rp24.000",
        "Total: Rp114.000",
        "Sisa: Rp114.000",
        "Terima kasih 🙏",
      ].join("\n"),
    );
  });

  it("menyertakan baris Sudah dibayar ketika paidAmount > 0 (dp dan lunas)", () => {
    const dpText = formatBillingText({
      customerName: "Budi",
      poSessionName: "PO Kue Pekan 1",
      items: sampleItems,
      total: 114000,
      paidAmount: 50000,
    });

    expect(dpText).toBe(
      [
        "Halo Kak Budi, berikut rincian pesanan PO Kue Pekan 1:",
        "- Brownies Coklat x2 = Rp90.000",
        "- Risol Mayo x3 = Rp24.000",
        "Total: Rp114.000",
        "Sudah dibayar: Rp50.000",
        "Sisa: Rp64.000",
        "Terima kasih 🙏",
      ].join("\n"),
    );

    const paidText = formatBillingText({
      customerName: "Budi",
      poSessionName: "PO Kue Pekan 1",
      items: sampleItems,
      total: 114000,
      paidAmount: 114000,
    });
    expect(paidText).toContain("Sudah dibayar: Rp114.000");
    expect(paidText).toContain("Sisa: Rp0");
  });
});

describe("agregasi rekap produksi (FR-50)", () => {
  it("menjumlahkan qty per produk sama persis dengan penjumlahan semua item dan menangani produk terhapus", () => {
    const rows: ProductionOrderItemRow[] = [
      {
        orderId: 10,
        customerName: "Rina",
        productId: 1,
        productName: "Brownies Coklat",
        productUnit: "box",
        rawText: "2x brownis coklat",
        qty: 2,
      },
      {
        orderId: 11,
        customerName: "Budi",
        productId: 1,
        productName: "Brownies Coklat",
        productUnit: "box",
        rawText: "3 brownies coklat",
        qty: 3,
      },
      {
        orderId: 10,
        customerName: "Rina",
        productId: 1,
        productName: "Brownies Coklat",
        productUnit: "box",
        rawText: "1 brownies coklat tambahan",
        qty: 1,
      },
      {
        orderId: 12,
        customerName: "Sari",
        productId: 5,
        productName: "Risol Mayo",
        productUnit: "pcs",
        rawText: "4 risol mayo",
        qty: 4,
      },
      {
        orderId: 13,
        customerName: "Dedi",
        productId: null,
        productName: null,
        productUnit: null,
        rawText: "kue sus lama",
        qty: 2,
      },
    ];

    const recap = aggregateProductionRecap(rows);
    const expectedTotalUnits = rows.reduce((sum, r) => sum + r.qty, 0);

    expect(recap.totalUnits).toBe(expectedTotalUnits);
    expect(recap.totalOrders).toBe(4);
    expect(recap.products).toHaveLength(3);

    // Diurutkan dari total qty terbesar: Brownies (6), Risol (4), produk dihapus (2)
    expect(recap.products[0]).toMatchObject({
      productId: 1,
      productName: "Brownies Coklat",
      unit: "box",
      totalQty: 6,
      isDeletedProduct: false,
    });
    expect(recap.products[0].customers).toEqual([
      { orderId: 11, customerName: "Budi", qty: 3 },
      { orderId: 10, customerName: "Rina", qty: 3 },
    ]);

    expect(recap.products[1]).toMatchObject({
      productId: 5,
      productName: "Risol Mayo",
      totalQty: 4,
    });

    expect(recap.products[2]).toMatchObject({
      productId: null,
      productName: "kue sus lama",
      totalQty: 2,
      isDeletedProduct: true,
    });
  });
});

describe("normalisasi nomor dan tautan WhatsApp wa.me (FR-54)", () => {
  it("menormalisasi nomor HP ke digit internasional resmi tanpa +, spasi, tanda hubung, atau nol di depan", () => {
    expect(normalizeWhatsAppNumber("0812-3456-7890")).toBe("6281234567890");
    expect(normalizeWhatsAppNumber("+62 812 3456 7890")).toBe("6281234567890");
    expect(normalizeWhatsAppNumber("6281234567890")).toBe("6281234567890");
    expect(normalizeWhatsAppNumber("(0812) 3456 7890")).toBe("6281234567890");
    expect(normalizeWhatsAppNumber("0062 812-3456-7890")).toBe(
      "6281234567890",
    );
    expect(normalizeWhatsAppNumber("+65 9123 4567")).toBe("6591234567");
  });

  it("mengembalikan null untuk nomor kosong, tidak valid, terlalu pendek, atau terlalu panjang", () => {
    expect(normalizeWhatsAppNumber(null)).toBeNull();
    expect(normalizeWhatsAppNumber("")).toBeNull();
    expect(normalizeWhatsAppNumber("   ")).toBeNull();
    expect(normalizeWhatsAppNumber("abc-def")).toBeNull();
    expect(normalizeWhatsAppNumber("08123")).toBeNull();
    expect(normalizeWhatsAppNumber("1234567")).toBeNull();
    expect(normalizeWhatsAppNumber("6281234567890123")).toBeNull();
    expect(normalizeWhatsAppNumber("0000000000")).toBeNull();
  });

  it("membangun URL wa.me dengan teks tagihan baku ter-encode dan null bila nomor tidak valid", () => {
    const billingText = formatBillingText({
      customerName: "Rina",
      poSessionName: "PO Kue Pekan 1",
      items: [
        { productName: "Brownies Coklat", qty: 2, unitPriceSnapshot: 45000 },
      ],
      total: 90000,
      paidAmount: 0,
    });

    const url = buildWhatsAppBillingUrl("0812-3456-7890", billingText);
    expect(url).toBe(
      `https://wa.me/6281234567890?text=${encodeURIComponent(billingText)}`,
    );
    expect(buildWhatsAppBillingUrl(null, billingText)).toBeNull();
    expect(buildWhatsAppBillingUrl("123", billingText)).toBeNull();
  });
});

describe("deteksi badge info payment_hint dari batch impor (PRD 7.9 & 15.6)", () => {
  const sha = (text: string) =>
    createHash("sha256").update(text, "utf8").digest("hex");

  it("mendeteksi orderId yang memiliki pesan sumber ber-payment_hint true tanpa mengubah status bayar", () => {
    const hintedHash = sha("rina-sudah-tf");
    const normalHash = sha("budi-pesan");

    const parsedBatch = {
      version: "1.0" as const,
      messages_total: 2,
      orders: [
        {
          temp_id: "m1",
          customer_name: "Rina",
          customer_phone: null,
          customer_key: "rina",
          sent_at: null,
          message_hashes: [hintedHash],
          items: [],
          notes: [],
          payment_hint: true,
          is_duplicate: false,
          flags: [],
        },
        {
          temp_id: "m2",
          customer_name: "Budi",
          customer_phone: null,
          customer_key: "budi",
          sent_at: null,
          message_hashes: [normalHash],
          items: [],
          notes: [],
          payment_hint: false,
          is_duplicate: false,
          flags: [],
        },
      ],
      ignored: [],
      stats: {
        items_total: 0,
        items_tinggi: 0,
        items_sedang: 0,
        items_rendah: 0,
        items_tidak_dikenali: 0,
        orders_duplicate: 0,
      },
    };

    const hintedOrders = resolveOrderPaymentHints({
      importedMessages: [
        { orderId: 101, messageHash: hintedHash },
        { orderId: 102, messageHash: normalHash },
      ],
      batchParsedJsons: [parsedBatch, { invalid: true }],
    });

    expect(hintedOrders.has(101)).toBe(true);
    expect(hintedOrders.has(102)).toBe(false);
    expect(hintedOrders.has(999)).toBe(false);
  });
});

describe("pencarian dan filter pelanggan tagihan", () => {
  const orders: Pick<
    BillingOrderView,
    "id" | "customerName" | "customerPhone" | "paymentStatus"
  >[] = [
    {
      id: 1,
      customerName: "Rina Kusuma",
      customerPhone: "+6281234567890",
      paymentStatus: "belum",
    },
    {
      id: 2,
      customerName: "Budi Santoso",
      customerPhone: "0856-9876-5432",
      paymentStatus: "dp",
    },
    {
      id: 3,
      customerName: "Sari Dewi",
      customerPhone: null,
      paymentStatus: "lunas",
    },
  ];

  it("menyaring berdasarkan nama pelanggan tanpa peka huruf besar-kecil", () => {
    expect(filterBillingOrders(orders, "all", "RINA").map((o) => o.id)).toEqual(
      [1],
    );
    expect(
      filterBillingOrders(orders, "all", "santoso").map((o) => o.id),
    ).toEqual([2]);
  });

  it("menyaring berdasarkan nomor HP (termasuk format 08... vs +628...) dan selaras dengan tab status", () => {
    expect(
      filterBillingOrders(orders, "all", "0812-3456").map((o) => o.id),
    ).toEqual([1]);
    expect(
      filterBillingOrders(orders, "all", "628569876").map((o) => o.id),
    ).toEqual([2]);
    expect(
      filterBillingOrders(orders, "dp", "budi").map((o) => o.id),
    ).toEqual([2]);
    expect(
      filterBillingOrders(orders, "lunas", "budi").map((o) => o.id),
    ).toEqual([]);
    expect(
      filterBillingOrders(orders, "all", "tidak-ada").map((o) => o.id),
    ).toEqual([]);
    expect(
      filterBillingOrders(orders, "all", "sari 2").map((o) => o.id),
    ).toEqual([]);
  });
});

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PoOrdersList } from "@/components/po/po-orders-list";
import { PoSummary } from "@/components/po/po-summary";
import { resolveValidatedPayment } from "@/lib/services/billing";
import {
  type SummaryQueryRow,
  computeSessionSummary,
} from "@/lib/services/summary";
import { buildDemoSeedPlan } from "../../../scripts/seed-demo";

describe("computeSessionSummary (FR-55)", () => {
  it("mengembalikan ringkasan nol yang aman saat sesi tidak memiliki pesanan", () => {
    const summary = computeSessionSummary(42, []);

    expect(summary).toEqual({
      poSessionId: 42,
      ordersCount: 0,
      itemsCount: 0,
      totalRevenue: 0,
      totalPaid: 0,
      totalRemaining: 0,
      paidOrdersCount: 0,
      dpOrdersCount: 0,
      unpaidOrdersCount: 0,
      paidPercentage: 0,
      orderList: [],
      production: [],
      topProducts: [],
    });
  });

  it("menghitung paidPercentage dari jumlah pesanan lunas bukan rasio rupiah (DP tidak dihitung lunas)", () => {
    // Pesanan 1: lunas Rp10.000; Pesanan 2: dp Rp90.000 sudah bayar Rp85.000.
    // Rasio rupiah = 95%, namun jumlah pesanan lunas = 1 dari 2 -> 50%.
    const rows: SummaryQueryRow[] = [
      {
        orderId: 1,
        customerName: "Rina",
        customerPhone: null,
        paymentStatus: "lunas",
        paidAmount: 10000,
        isSimulation: false,
        productId: 1,
        productName: "Es Teh Manis",
        productUnit: "cup",
        rawText: "2 es teh",
        qty: 2,
        price: 5000,
        needsReview: false,
      },
      {
        orderId: 2,
        customerName: "Budi",
        customerPhone: "+6281234567890",
        paymentStatus: "dp",
        paidAmount: 85000,
        isSimulation: false,
        productId: 2,
        productName: "Brownies Coklat",
        productUnit: "box",
        rawText: "2 brownies",
        qty: 2,
        price: 45000,
        needsReview: true,
      },
    ];

    const summary = computeSessionSummary(7, rows);

    expect(summary.ordersCount).toBe(2);
    expect(summary.totalRevenue).toBe(100000);
    expect(summary.totalPaid).toBe(95000);
    expect(summary.totalRemaining).toBe(5000);
    expect(summary.paidOrdersCount).toBe(1);
    expect(summary.dpOrdersCount).toBe(1);
    expect(summary.unpaidOrdersCount).toBe(0);
    expect(summary.paidPercentage).toBe(50);
    expect(summary.orderList.find((o) => o.id === 2)).toMatchObject({
      total: 90000,
      paidAmount: 85000,
      remaining: 5000,
      needsReview: true,
    });
  });

  it("tidak menggandakan paidAmount pada pesanan multi-item dan memotong topProducts maksimal 5 urut qty menurun", () => {
    const rows: SummaryQueryRow[] = [
      // Pesanan 1 memiliki 2 baris item, paidAmount = 50000 harus dihitung sekali
      {
        orderId: 1,
        customerName: "Ayu",
        customerPhone: null,
        paymentStatus: "dp",
        paidAmount: 50000,
        isSimulation: true,
        productId: 1,
        productName: "Produk A",
        productUnit: "box",
        rawText: "5 produk a",
        qty: 5,
        price: 10000,
        needsReview: false,
      },
      {
        orderId: 1,
        customerName: "Ayu",
        customerPhone: null,
        paymentStatus: "dp",
        paidAmount: 50000,
        isSimulation: true,
        productId: 2,
        productName: "Produk B",
        productUnit: "pcs",
        rawText: "10 produk b",
        qty: 10,
        price: 5000,
        needsReview: false,
      },
      // Produk tambahan (total 6 produk unik termasuk 1 produk terhapus)
      {
        orderId: 2,
        customerName: "Candra",
        customerPhone: null,
        paymentStatus: "lunas",
        paidAmount: 60000,
        isSimulation: true,
        productId: 3,
        productName: "Produk C",
        productUnit: "pcs",
        rawText: "8 produk c",
        qty: 8,
        price: 5000,
        needsReview: false,
      },
      {
        orderId: 2,
        customerName: "Candra",
        customerPhone: null,
        paymentStatus: "lunas",
        paidAmount: 60000,
        isSimulation: true,
        productId: 4,
        productName: "Produk D",
        productUnit: "cup",
        rawText: "4 produk d",
        qty: 4,
        price: 5000,
        needsReview: false,
      },
      {
        orderId: 3,
        customerName: "Dina",
        customerPhone: null,
        paymentStatus: "belum",
        paidAmount: 0,
        isSimulation: true,
        productId: 5,
        productName: "Produk E",
        productUnit: "loyang",
        rawText: "2 produk e",
        qty: 2,
        price: 30000,
        needsReview: false,
      },
      {
        orderId: 3,
        customerName: "Dina",
        customerPhone: null,
        paymentStatus: "belum",
        paidAmount: 0,
        isSimulation: true,
        productId: null,
        productName: null,
        productUnit: null,
        rawText: "kue lama terhapus",
        qty: 6,
        price: 10000,
        needsReview: false,
      },
    ];

    const summary = computeSessionSummary(10, rows);

    expect(summary.ordersCount).toBe(3);
    expect(summary.itemsCount).toBe(6);
    expect(summary.totalPaid).toBe(110000);
    expect(summary.totalRevenue).toBe(280000);
    expect(summary.totalRemaining).toBe(170000);
    // 1 dari 3 pesanan lunas -> 33%
    expect(summary.paidPercentage).toBe(33);

    // Top 5 menurut qty menurun: B(10), C(8), kue lama(6), A(5), D(4); E(2) terpotong
    expect(summary.topProducts).toHaveLength(5);
    expect(summary.topProducts.map((p) => p.productName)).toEqual([
      "Produk B",
      "Produk C",
      "kue lama terhapus",
      "Produk A",
      "Produk D",
    ]);
    expect(summary.topProducts[2]).toMatchObject({
      productId: null,
      totalQty: 6,
      totalRevenue: 60000,
      isDeletedProduct: true,
    });
  });
});

describe("buildDemoSeedPlan (scripts/seed-demo.ts PRD 9.1)", () => {
  it("menghasilkan 1 sesi terisi berlabel DATA SIMULASI dengan campuran 3 status bayar valid dan 1 sesi kosong", () => {
    const plan = buildDemoSeedPlan();

    expect(plan.catalogProducts.length).toBeGreaterThanOrEqual(8);
    expect(plan.populatedSession.name).toContain("DATA SIMULASI");
    expect(plan.emptySession.name).toContain("DATA SIMULASI");
    expect(plan.populatedOrders.length).toBeGreaterThanOrEqual(3);

    const statuses = new Set(plan.populatedOrders.map((o) => o.paymentStatus));
    expect(statuses.has("belum")).toBe(true);
    expect(statuses.has("dp")).toBe(true);
    expect(statuses.has("lunas")).toBe(true);

    const priceByName = new Map(
      plan.catalogProducts.map((p) => [p.name, p.price]),
    );

    for (const order of plan.populatedOrders) {
      expect(order.isSimulation).toBe(true);
      expect(order.items.length).toBeGreaterThanOrEqual(1);
      const orderTotal = order.items.reduce((sum, item) => {
        const price = priceByName.get(item.productName);
        expect(price).toBeDefined();
        return sum + item.qty * price!;
      }, 0);

      // Pastikan aturan 3 status bayar PRD 7.9 terpenuhi untuk setiap pesanan demo
      expect(() =>
        resolveValidatedPayment(
          order.paymentStatus,
          order.paidAmount,
          orderTotal,
        ),
      ).not.toThrow();
    }
  });
});

describe("render SSR komponen titik temu PoSummary dan PoOrdersList", () => {
  it("merender empty state PoSummary dan PoOrdersList secara informatif tanpa em dash", () => {
    const empty = computeSessionSummary(12, []);
    const summaryHtml = renderToStaticMarkup(
      createElement(PoSummary, { summary: empty }),
    );
    const ordersHtml = renderToStaticMarkup(
      createElement(PoOrdersList, { poSessionId: 12, orders: empty.orderList }),
    );

    expect(summaryHtml).toContain("Belum ada pesanan pada sesi PO ini");
    expect(summaryHtml).toContain('href="/po/12/production"');
    expect(summaryHtml).toContain('href="/po/12/billing"');
    expect(summaryHtml).not.toContain("\u2014");

    expect(ordersHtml).toContain("Belum ada pesanan tersimpan");
    expect(ordersHtml).not.toContain("\u2014");
  });

  it("merender metrik FR-55, progressbar lunas, 5 produk terlaris, dan status bayar teks + ikon", () => {
    const populated = computeSessionSummary(15, [
      {
        orderId: 1,
        customerName: "Rina (Simulasi)",
        customerPhone: null,
        paymentStatus: "lunas",
        paidAmount: 90000,
        isSimulation: true,
        productId: 1,
        productName: "Brownies Coklat",
        productUnit: "box",
        rawText: "2 brownies coklat",
        qty: 2,
        price: 45000,
        needsReview: false,
      },
      {
        orderId: 2,
        customerName: "Budi (Simulasi)",
        customerPhone: null,
        paymentStatus: "dp",
        paidAmount: 20000,
        isSimulation: true,
        productId: 2,
        productName: "Risol Mayo",
        productUnit: "pcs",
        rawText: "5 risol mayo",
        qty: 5,
        price: 8000,
        needsReview: true,
      },
    ]);

    const summaryHtml = renderToStaticMarkup(
      createElement(PoSummary, { summary: populated }),
    );
    const ordersHtml = renderToStaticMarkup(
      createElement(PoOrdersList, {
        poSessionId: 15,
        orders: populated.orderList,
      }),
    );

    expect(summaryHtml).toContain("50%");
    expect(summaryHtml).toContain("1 dari 2 pesanan lunas");
    expect(summaryHtml).toContain('role="progressbar"');
    expect(summaryHtml).toContain("Risol Mayo");
    expect(summaryHtml).toContain("Brownies Coklat");
    expect(summaryHtml).not.toContain("\u2014");

    expect(ordersHtml).toContain("Rina (Simulasi)");
    expect(ordersHtml).toContain("Budi (Simulasi)");
    expect(ordersHtml).toContain("Lunas");
    expect(ordersHtml).toContain("DP");
    expect(ordersHtml).toContain("Ada item perlu cek");
    expect(ordersHtml).toContain("Data simulasi");
    expect(ordersHtml).toContain('scope="col"');
    expect(ordersHtml).not.toContain("\u2014");
  });
});

import { describe, expect, it } from "vitest";
import {
  type BillingStore,
  getProductionRecap,
  getSessionBilling,
  updateOrderPayment,
} from "@/lib/services/billing";

function createMemoryBillingStore() {
  const sessions = [
    {
      id: 10,
      userId: "seller-1",
      name: "PO Kue Pekan 1",
      closesOn: "2026-12-20",
      deliveryOn: "2026-12-22",
    },
  ];

  const orders = [
    {
      id: 1,
      userId: "seller-1",
      poSessionId: 10,
      customerName: "Rina",
      customerPhone: "+6281234567890",
      notes: "Alamat: gg mawar no 4",
      paymentStatus: "belum" as "belum" | "dp" | "lunas",
      paidAmount: 0,
      paymentHint: true,
    },
  ];

  const items = [
    {
      orderId: 1,
      productId: 1,
      productName: "Brownies Coklat",
      productUnit: "box",
      rawText: "2x brownis coklat",
      qty: 2,
      unitPriceSnapshot: 45000,
    },
  ];

  const store: BillingStore = {
    async findPoSession(userId, poSessionId) {
      return (
        sessions.find((s) => s.userId === userId && s.id === poSessionId) ??
        null
      );
    },
    async listProductionItemRows(userId, poSessionId) {
      const ownedOrderIds = new Map(
        orders
          .filter((o) => o.userId === userId && o.poSessionId === poSessionId)
          .map((o) => [o.id, o]),
      );
      return items
        .filter((it) => ownedOrderIds.has(it.orderId))
        .map((it) => ({
          orderId: it.orderId,
          customerName: ownedOrderIds.get(it.orderId)!.customerName,
          productId: it.productId,
          productName: it.productName,
          productUnit: it.productUnit,
          rawText: it.rawText,
          qty: it.qty,
        }));
    },
    async listSessionOrdersWithItems(userId, poSessionId) {
      return orders
        .filter((o) => o.userId === userId && o.poSessionId === poSessionId)
        .map((o) => ({
          ...o,
          items: items.filter((it) => it.orderId === o.id),
        }));
    },
    async findOrderWithItems(userId, poSessionId, orderId) {
      const order = orders.find(
        (o) =>
          o.userId === userId &&
          o.poSessionId === poSessionId &&
          o.id === orderId,
      );
      if (!order) return null;
      return {
        ...order,
        items: items.filter((it) => it.orderId === order.id),
      };
    },
    async saveOrderPayment(userId, orderId, paymentStatus, paidAmount) {
      const order = orders.find(
        (o) => o.userId === userId && o.id === orderId,
      );
      if (order) {
        order.paymentStatus = paymentStatus;
        order.paidAmount = paidAmount;
      }
    },
  };

  return { store, orders };
}

describe("isolasi data dan pembaruan status bayar lintas pengguna (FR-02, FR-50..53)", () => {
  it("mengembalikan null untuk penjual lain pada rekap produksi dan tagihan", async () => {
    const { store } = createMemoryBillingStore();

    expect(await getProductionRecap("seller-2", 10, store)).toBeNull();
    expect(await getSessionBilling("seller-2", 10, store)).toBeNull();
  });

  it("menolak updateOrderPayment dari penjual lain", async () => {
    const { store } = createMemoryBillingStore();

    await expect(
      updateOrderPayment(
        "seller-2",
        10,
        { orderId: 1, paymentStatus: "lunas" },
        store,
      ),
    ).rejects.toMatchObject({ code: "ORDER_NOT_FOUND" });
  });

  it("menyertakan whatsAppUrl dan badge info paymentHint tanpa mengubah paymentStatus otomatis", async () => {
    const { store } = createMemoryBillingStore();

    const billing = await getSessionBilling("seller-1", 10, store);
    expect(billing).not.toBeNull();
    expect(billing!.orders[0].paymentHint).toBe(true);
    expect(billing!.orders[0].paymentStatus).toBe("belum");
    expect(billing!.orders[0].paidAmount).toBe(0);
    expect(billing!.orders[0].whatsAppUrl).toBe(
      `https://wa.me/6281234567890?text=${encodeURIComponent(billing!.orders[0].billingText)}`,
    );
  });

  it("memperbarui status dp dan lunas dengan total dihitung dari DB", async () => {
    const { store } = createMemoryBillingStore();

    // DP valid (0 < 40000 < 90000)
    const dpRes = await updateOrderPayment(
      "seller-1",
      10,
      { orderId: 1, paymentStatus: "dp", paidAmount: 40000 },
      store,
    );
    expect(dpRes).toEqual({
      orderId: 1,
      paymentStatus: "dp",
      paidAmount: 40000,
      total: 90000,
      remaining: 50000,
    });

    // DP >= total ditolak
    await expect(
      updateOrderPayment(
        "seller-1",
        10,
        { orderId: 1, paymentStatus: "dp", paidAmount: 90000 },
        store,
      ),
    ).rejects.toMatchObject({ code: "INVALID_PAYMENT" });

    // Lunas otomatis mengisi paidAmount = total (90000)
    const paidRes = await updateOrderPayment(
      "seller-1",
      10,
      { orderId: 1, paymentStatus: "lunas" },
      store,
    );
    expect(paidRes).toEqual({
      orderId: 1,
      paymentStatus: "lunas",
      paidAmount: 90000,
      total: 90000,
      remaining: 0,
    });

    const billing = await getSessionBilling("seller-1", 10, store);
    expect(billing?.orders[0].billingText).toContain("Sudah dibayar: Rp90.000");
    expect(billing?.orders[0].billingText).toContain("Sisa: Rp0");
  });
});

import { describe, expect, it } from "vitest";
import {
  type SummaryQueryRow,
  type SummaryStore,
  getSessionSummary,
} from "@/lib/services/summary";

function createMemorySummaryStore() {
  const sessions = [{ id: 10, userId: "seller-1" }];
  const rowsBySession = new Map<string, SummaryQueryRow[]>([
    [
      "seller-1:10",
      [
        {
          orderId: 1,
          customerName: "Rina",
          customerPhone: null,
          paymentStatus: "lunas",
          paidAmount: 90000,
          isSimulation: false,
          productId: 1,
          productName: "Brownies Coklat",
          productUnit: "box",
          rawText: "2 brownies coklat",
          qty: 2,
          price: 45000,
          needsReview: false,
        },
      ],
    ],
  ]);

  const store: SummaryStore = {
    async hasPoSession(userId, poSessionId) {
      return sessions.some(
        (s) => s.userId === userId && s.id === poSessionId,
      );
    },
    async listSummaryRows(userId, poSessionId) {
      return rowsBySession.get(`${userId}:${poSessionId}`) ?? [];
    },
  };

  return store;
}

describe("isolasi getSessionSummary lintas pengguna (FR-02, FR-55)", () => {
  it("mengembalikan ringkasan penuh hanya untuk pemilik sesi PO", async () => {
    const store = createMemorySummaryStore();
    const owned = await getSessionSummary("seller-1", 10, store);

    expect(owned.ordersCount).toBe(1);
    expect(owned.totalRevenue).toBe(90000);
    expect(owned.totalPaid).toBe(90000);
    expect(owned.totalRemaining).toBe(0);
    expect(owned.paidPercentage).toBe(100);
    expect(owned.topProducts).toHaveLength(1);
  });

  it("mengembalikan ringkasan kosong untuk penjual lain dan tidak membocorkan pesanan", async () => {
    const store = createMemorySummaryStore();
    const foreign = await getSessionSummary("seller-2", 10, store);

    expect(foreign.poSessionId).toBe(10);
    expect(foreign.ordersCount).toBe(0);
    expect(foreign.itemsCount).toBe(0);
    expect(foreign.totalRevenue).toBe(0);
    expect(foreign.totalPaid).toBe(0);
    expect(foreign.totalRemaining).toBe(0);
    expect(foreign.paidPercentage).toBe(0);
    expect(foreign.orderList).toEqual([]);
    expect(foreign.topProducts).toEqual([]);
  });
});

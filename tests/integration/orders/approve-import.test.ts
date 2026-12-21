import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/errors";
import {
  type ApprovedOrderInput,
  type OrdersRunner,
  type OrdersTx,
  approveImport,
  discardImport,
} from "@/lib/services/orders";

const sha256 = (s: string) =>
  createHash("sha256").update(s, "utf8").digest("hex");

type MemoryDbState = {
  batches: {
    id: number;
    userId: string;
    poSessionId: number;
    status: "staged" | "approved" | "discarded";
    rawText: string | null;
    approvedAt: Date | null;
  }[];
  products: {
    id: number;
    userId: string;
    price: number;
    isActive: boolean;
  }[];
  orders: {
    id: number;
    userId: string;
    poSessionId: number;
    importBatchId: number;
    customerName: string;
    customerPhone: string | null;
    notes: string | null;
    paymentStatus: "belum";
    paidAmount: number;
  }[];
  orderItems: {
    orderId: number;
    productId: number;
    rawText: string;
    qty: number;
    unitPriceSnapshot: number;
    matchConfidence: "tinggi" | "sedang" | "rendah" | "tidak_dikenali";
    needsReview: boolean;
  }[];
  importedMessages: {
    userId: string;
    poSessionId: number;
    orderId: number;
    messageHash: string;
  }[];
  nextOrderId: number;
};

function createMemoryOrdersRunner(
  initial: Partial<MemoryDbState> = {},
  options: { failOnInsertItemCall?: number } = {},
) {
  let state: MemoryDbState = {
    batches: [
      {
        id: 100,
        userId: "seller-1",
        poSessionId: 10,
        status: "staged",
        rawText: "06/12/26, 09:15 - Rina: 2x brownies coklat",
        approvedAt: null,
      },
    ],
    products: [
      { id: 1, userId: "seller-1", price: 45000, isActive: true },
      { id: 2, userId: "seller-1", price: 50000, isActive: false },
      { id: 3, userId: "seller-2", price: 70000, isActive: true },
    ],
    orders: [],
    orderItems: [],
    importedMessages: [],
    nextOrderId: 1,
    ...initial,
  };

  let insertItemCalls = 0;

  const runner: OrdersRunner = {
    async transaction<T>(fn: (tx: OrdersTx) => Promise<T>): Promise<T> {
      // Snapshot penuh sebelum transaksi agar rollback membatalkan seluruh perubahan secara atomik.
      const snapshot = structuredClone(state);
      const tx: OrdersTx = {
        async findBatch(userId, batchId) {
          const found = state.batches.find(
            (b) => b.userId === userId && b.id === batchId,
          );
          return found ? { ...found } : null;
        },
        async listActiveProducts(userId) {
          return state.products
            .filter((p) => p.userId === userId && p.isActive)
            .map((p) => ({ id: p.id, price: p.price }));
        },
        async findExistingHashes(poSessionId, hashes) {
          const wanted = new Set(hashes);
          return new Set(
            state.importedMessages
              .filter(
                (m) =>
                  m.poSessionId === poSessionId && wanted.has(m.messageHash),
              )
              .map((m) => m.messageHash),
          );
        },
        async withOrderSavepoint<R>(
          inner: (spTx: OrdersTx) => Promise<R>,
        ): Promise<R> {
          const sp = structuredClone(state);
          try {
            return await inner(tx);
          } catch (error) {
            state = sp;
            throw error;
          }
        },
        async insertOrder(values) {
          const id = state.nextOrderId++;
          state.orders.push({
            id,
            ...values,
            paymentStatus: "belum",
            paidAmount: 0,
          });
          return { id };
        },
        async insertOrderItems(rows) {
          insertItemCalls += 1;
          if (
            options.failOnInsertItemCall !== undefined &&
            insertItemCalls === options.failOnInsertItemCall
          ) {
            throw new Error("SIMULATED_DB_FAILURE_MID_TRANSACTION");
          }
          state.orderItems.push(...rows);
        },
        async insertImportedMessages(rows) {
          for (const row of rows) {
            const exists = state.importedMessages.some(
              (m) =>
                m.poSessionId === row.poSessionId &&
                m.messageHash === row.messageHash,
            );
            if (exists) {
              throw new AppError(
                "DUPLICATE_MESSAGE_HASH",
                "Hash pesan sudah terdaftar pada sesi PO.",
              );
            }
          }
          state.importedMessages.push(...rows);
        },
        async updateBatchStatus(batchId, status, approvedAt) {
          const target = state.batches.find((b) => b.id === batchId);
          if (target) {
            target.status = status;
            target.approvedAt = approvedAt;
            target.rawText = null;
          }
        },
      };

      try {
        return await fn(tx);
      } catch (error) {
        state = snapshot;
        throw error;
      }
    },
  };

  return { runner, getState: () => state };
}

function validOrder(overrides: Partial<ApprovedOrderInput> = {}): ApprovedOrderInput {
  return {
    customerName: "Rina",
    customerPhone: null,
    notes: ["Alamat: gg mawar no 4"],
    messageHashes: [sha256("rina|msg-1")],
    items: [
      {
        productId: 1,
        rawText: "2x brownies coklat",
        qty: 2,
        matchConfidence: "tinggi",
        needsReview: false,
      },
    ],
    ...overrides,
  };
}

describe("approveImport & discardImport (PRD 7.7 & Bagian 11)", () => {
  it("menolak pesanan tanpa nama pelanggan, tanpa item, atau qty di luar 1-999", async () => {
    const { runner } = createMemoryOrdersRunner();

    await expect(
      approveImport("seller-1", 100, [validOrder({ customerName: "   " })], {
        runner,
      }),
    ).rejects.toThrow(AppError);

    await expect(
      approveImport("seller-1", 100, [validOrder({ items: [] })], { runner }),
    ).rejects.toThrow(AppError);

    await expect(
      approveImport(
        "seller-1",
        100,
        [
          validOrder({
            items: [
              {
                productId: 1,
                rawText: "brownies 1000",
                qty: 1000,
                matchConfidence: "tinggi",
                needsReview: false,
              },
            ],
          }),
        ],
        { runner },
      ),
    ).rejects.toThrow(AppError);
  });

  it("menolak produk nonaktif dan produk milik penjual lain", async () => {
    const { runner } = createMemoryOrdersRunner();

    // Produk id 2 milik seller-1 tetapi isActive = false
    await expect(
      approveImport(
        "seller-1",
        100,
        [
          validOrder({
            items: [
              {
                productId: 2,
                rawText: "1 brownies keju",
                qty: 1,
                matchConfidence: "tinggi",
                needsReview: false,
              },
            ],
          }),
        ],
        { runner },
      ),
    ).rejects.toMatchObject({ code: "PRODUCT_NOT_AVAILABLE" });

    // Produk id 3 milik seller-2
    await expect(
      approveImport(
        "seller-1",
        100,
        [
          validOrder({
            items: [
              {
                productId: 3,
                rawText: "1 bolu",
                qty: 1,
                matchConfidence: "tinggi",
                needsReview: false,
              },
            ],
          }),
        ],
        { runner },
      ),
    ).rejects.toMatchObject({ code: "PRODUCT_NOT_AVAILABLE" });
  });

  it("menolak akses batch milik penjual lain (isolasi userId)", async () => {
    const { runner } = createMemoryOrdersRunner();

    await expect(
      approveImport("seller-2", 100, [validOrder()], { runner }),
    ).rejects.toMatchObject({ code: "BATCH_NOT_FOUND" });
  });

  it("menyimpan pesanan dengan snapshot harga dari DB, mengosongkan rawText, dan menolak approve dua kali", async () => {
    const { runner, getState } = createMemoryOrdersRunner();

    const result = await approveImport("seller-1", 100, [validOrder()], {
      runner,
    });

    expect(result).toEqual({
      ordersCreated: 1,
      itemsCreated: 1,
      ordersSkippedDuplicate: 0,
      poSessionId: 10,
    });

    const dbState = getState();
    expect(dbState.orders).toHaveLength(1);
    expect(dbState.orders[0]).toMatchObject({
      userId: "seller-1",
      poSessionId: 10,
      importBatchId: 100,
      customerName: "Rina",
      paymentStatus: "belum",
      paidAmount: 0,
    });
    // Harga diambil dari DB (45000), bukan input klien
    expect(dbState.orderItems[0].unitPriceSnapshot).toBe(45000);
    expect(dbState.importedMessages).toHaveLength(1);
    expect(dbState.batches[0].status).toBe("approved");
    expect(dbState.batches[0].approvedAt).toBeInstanceOf(Date);
    expect(dbState.batches[0].rawText).toBeNull();

    // Approve kedua kali pada batch sama ditolak (idempoten, tidak menggandakan)
    await expect(
      approveImport("seller-1", 100, [validOrder()], { runner }),
    ).rejects.toMatchObject({ code: "BATCH_NOT_STAGED" });
    expect(getState().orders).toHaveLength(1);
  });

  it("melewati pesanan duplikat via importedMessages dan melaporkan ordersSkippedDuplicate", async () => {
    const dupHash = sha256("rina|sudah-pernah");
    const freshHash = sha256("budi|baru");

    const { runner, getState } = createMemoryOrdersRunner({
      importedMessages: [
        {
          userId: "seller-1",
          poSessionId: 10,
          orderId: 99,
          messageHash: dupHash,
        },
      ],
    });

    const result = await approveImport(
      "seller-1",
      100,
      [
        validOrder({ customerName: "Rina Lama", messageHashes: [dupHash] }),
        validOrder({ customerName: "Budi Baru", messageHashes: [freshHash] }),
        validOrder({ customerName: "Budi Ganda", messageHashes: [freshHash] }),
      ],
      { runner },
    );

    expect(result).toEqual({
      ordersCreated: 1,
      itemsCreated: 1,
      ordersSkippedDuplicate: 2,
      poSessionId: 10,
    });
    expect(getState().orders.map((o) => o.customerName)).toEqual(["Budi Baru"]);
  });

  it("membatalkan seluruh transaksi secara atomik bila terjadi kegagalan di tengah proses", async () => {
    const { runner, getState } = createMemoryOrdersRunner(
      {},
      { failOnInsertItemCall: 2 },
    );

    await expect(
      approveImport(
        "seller-1",
        100,
        [
          validOrder({
            customerName: "Pesanan 1",
            messageHashes: [sha256("p1")],
          }),
          validOrder({
            customerName: "Pesanan 2",
            messageHashes: [sha256("p2")],
          }),
        ],
        { runner },
      ),
    ).rejects.toThrow("SIMULATED_DB_FAILURE_MID_TRANSACTION");

    // Seluruh insert pesanan 1, item, hash, dan update batch harus ikut dibatalkan
    const dbState = getState();
    expect(dbState.orders).toHaveLength(0);
    expect(dbState.orderItems).toHaveLength(0);
    expect(dbState.importedMessages).toHaveLength(0);
    expect(dbState.batches[0].status).toBe("staged");
    expect(dbState.batches[0].rawText).not.toBeNull();
  });

  it("discardImport mengubah status ke discarded dan mengosongkan rawText", async () => {
    const { runner, getState } = createMemoryOrdersRunner();

    const result = await discardImport("seller-1", 100, { runner });
    expect(result).toEqual({ batchId: 100, poSessionId: 10 });
    expect(getState().batches[0].status).toBe("discarded");
    expect(getState().batches[0].rawText).toBeNull();

    // Discard ulang ditolak
    await expect(
      discardImport("seller-1", 100, { runner }),
    ).rejects.toMatchObject({ code: "BATCH_NOT_STAGED" });
  });
});

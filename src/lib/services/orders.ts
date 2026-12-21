import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import {
  importBatches,
  importedMessages,
  orderItems,
  orders,
  products,
} from "@/db/schema";
import { db } from "@/lib/db";
import {
  type MatchConfidence,
  matchConfidenceSchema,
} from "@/lib/domain/parser/schema";
import { AppError } from "@/lib/errors";

const sha256Hex = /^[a-f0-9]{64}$/;

export const approvedOrderItemInputSchema = z.object({
  productId: z.number().int().positive("Produk aktif wajib dipilih."),
  rawText: z.string().trim().min(1, "Teks asli item wajib diisi.").max(500),
  qty: z
    .number()
    .int("Jumlah item harus bilangan bulat.")
    .min(1, "Jumlah minimal 1.")
    .max(999, "Jumlah maksimal 999."),
  matchConfidence: matchConfidenceSchema,
  needsReview: z.boolean(),
});

export const approvedOrderInputSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(1, "Nama pelanggan wajib diisi.")
    .max(200),
  customerPhone: z
    .string()
    .trim()
    .min(1)
    .max(40)
    .nullable()
    .optional()
    .transform((value) => value ?? null),
  notes: z
    .array(z.string().trim().min(1).max(500))
    .max(50)
    .optional()
    .default([]),
  messageHashes: z
    .array(
      z
        .string()
        .regex(sha256Hex, "Hash pesan harus berupa SHA-256 heksadesimal."),
    )
    .min(1, "Minimal 1 hash pesan wajib tersedia."),
  items: z
    .array(approvedOrderItemInputSchema)
    .min(1, "Pesanan wajib memiliki minimal 1 item.")
    .max(200),
});

export const approvedOrdersPayloadSchema = z
  .array(approvedOrderInputSchema)
  .min(1, "Minimal 1 pesanan wajib disertakan untuk disetujui.")
  .max(500);

export type ApprovedOrderInput = z.input<typeof approvedOrderInputSchema>;

export type ApproveResult = {
  ordersCreated: number;
  itemsCreated: number;
  ordersSkippedDuplicate: number;
  poSessionId: number;
};

export type DiscardResult = {
  batchId: number;
  poSessionId: number;
};

export type OrdersBatchRow = {
  id: number;
  poSessionId: number;
  status: "staged" | "approved" | "discarded";
  rawText: string | null;
};

export type OrdersTx = {
  findBatch: (userId: string, batchId: number) => Promise<OrdersBatchRow | null>;
  listActiveProducts: (
    userId: string,
  ) => Promise<{ id: number; price: number }[]>;
  findExistingHashes: (
    poSessionId: number,
    hashes: string[],
  ) => Promise<Set<string>>;
  withOrderSavepoint: <R>(fn: (spTx: OrdersTx) => Promise<R>) => Promise<R>;
  insertOrder: (values: {
    userId: string;
    poSessionId: number;
    importBatchId: number;
    customerName: string;
    customerPhone: string | null;
    notes: string | null;
  }) => Promise<{ id: number }>;
  insertOrderItems: (
    rows: {
      orderId: number;
      productId: number;
      rawText: string;
      qty: number;
      unitPriceSnapshot: number;
      matchConfidence: MatchConfidence;
      needsReview: boolean;
    }[],
  ) => Promise<void>;
  insertImportedMessages: (
    rows: {
      userId: string;
      poSessionId: number;
      orderId: number;
      messageHash: string;
    }[],
  ) => Promise<void>;
  updateBatchStatus: (
    batchId: number,
    status: "approved" | "discarded",
    approvedAt: Date | null,
  ) => Promise<void>;
};

export type OrdersRunner = {
  transaction: <T>(fn: (tx: OrdersTx) => Promise<T>) => Promise<T>;
};

type DrizzleTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

function isPgUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }
  const rec = error as { code?: unknown; cause?: { code?: unknown } };
  return rec.code === "23505" || rec.cause?.code === "23505";
}

function createDrizzleOrdersTx(tx: DrizzleTransaction): OrdersTx {
  return {
    async findBatch(userId, batchId) {
      const [batch] = await tx
        .select({
          id: importBatches.id,
          poSessionId: importBatches.poSessionId,
          status: importBatches.status,
          rawText: importBatches.rawText,
        })
        .from(importBatches)
        .where(
          and(eq(importBatches.userId, userId), eq(importBatches.id, batchId)),
        );
      return batch ?? null;
    },

    async listActiveProducts(userId) {
      return tx
        .select({
          id: products.id,
          price: products.price,
        })
        .from(products)
        .where(and(eq(products.userId, userId), eq(products.isActive, true)));
    },

    async findExistingHashes(poSessionId, hashes) {
      if (hashes.length === 0) {
        return new Set();
      }
      const rows = await tx
        .select({ messageHash: importedMessages.messageHash })
        .from(importedMessages)
        .where(
          and(
            eq(importedMessages.poSessionId, poSessionId),
            inArray(importedMessages.messageHash, hashes),
          ),
        );
      return new Set(rows.map((row) => row.messageHash));
    },

    // Savepoint PostgreSQL agar bentrok unik satu pesanan tidak membatalkan seluruh batch.
    async withOrderSavepoint(fn) {
      return tx.transaction(async (sp) => fn(createDrizzleOrdersTx(sp)));
    },

    async insertOrder(values) {
      const [created] = await tx
        .insert(orders)
        .values({
          userId: values.userId,
          poSessionId: values.poSessionId,
          importBatchId: values.importBatchId,
          customerName: values.customerName,
          customerPhone: values.customerPhone,
          notes: values.notes,
          paymentStatus: "belum",
          paidAmount: 0,
        })
        .returning({ id: orders.id });
      return created;
    },

    async insertOrderItems(rows) {
      if (rows.length === 0) {
        return;
      }
      await tx.insert(orderItems).values(rows);
    },

    async insertImportedMessages(rows) {
      if (rows.length === 0) {
        return;
      }
      try {
        await tx.insert(importedMessages).values(rows);
      } catch (error) {
        if (isPgUniqueViolation(error)) {
          throw new AppError(
            "DUPLICATE_MESSAGE_HASH",
            "Hash pesan sudah terdaftar pada sesi PO ini.",
          );
        }
        throw error;
      }
    },

    async updateBatchStatus(batchId, status, approvedAt) {
      await tx
        .update(importBatches)
        .set({
          status,
          approvedAt,
          rawText: null,
          updatedAt: new Date(),
        })
        .where(eq(importBatches.id, batchId));
    },
  };
}

export const drizzleOrdersRunner: OrdersRunner = {
  async transaction(fn) {
    return db.transaction(async (tx) => fn(createDrizzleOrdersTx(tx)));
  },
};

export async function approveImport(
  userId: string,
  batchId: number,
  ordersInput: ApprovedOrderInput[],
  options: { expectedPoSessionId?: number; runner?: OrdersRunner } = {},
): Promise<ApproveResult> {
  if (!Number.isInteger(batchId) || batchId <= 0) {
    throw new AppError("INVALID_INPUT", "ID batch tidak valid.");
  }

  const parsed = approvedOrdersPayloadSchema.safeParse(ordersInput);
  if (!parsed.success) {
    throw new AppError(
      "INVALID_INPUT",
      parsed.error.issues[0]?.message ?? "Data pesanan persetujuan tidak valid.",
    );
  }

  const runner = options.runner ?? drizzleOrdersRunner;

  return runner.transaction(async (tx) => {
    const batch = await tx.findBatch(userId, batchId);
    if (
      !batch ||
      (options.expectedPoSessionId !== undefined &&
        batch.poSessionId !== options.expectedPoSessionId)
    ) {
      throw new AppError("BATCH_NOT_FOUND", "Batch impor tidak ditemukan.");
    }
    if (batch.status !== "staged") {
      throw new AppError(
        "BATCH_NOT_STAGED",
        "Batch impor ini sudah diproses sebelumnya.",
      );
    }

    const activeProducts = await tx.listActiveProducts(userId);
    const activePriceById = new Map(
      activeProducts.map((product) => [product.id, product.price]),
    );

    for (const order of parsed.data) {
      for (const item of order.items) {
        if (!activePriceById.has(item.productId)) {
          throw new AppError(
            "PRODUCT_NOT_AVAILABLE",
            "Ada produk yang tidak ditemukan atau sedang nonaktif di katalog Anda.",
          );
        }
      }
    }

    const allHashes = Array.from(
      new Set(parsed.data.flatMap((order) => order.messageHashes)),
    );
    const existingHashes = await tx.findExistingHashes(
      batch.poSessionId,
      allHashes,
    );
    const seenHashes = new Set<string>(existingHashes);

    let ordersCreated = 0;
    let itemsCreated = 0;
    let ordersSkippedDuplicate = 0;

    for (const order of parsed.data) {
      const uniqueHashes = Array.from(new Set(order.messageHashes));
      if (uniqueHashes.some((hash) => seenHashes.has(hash))) {
        ordersSkippedDuplicate += 1;
        continue;
      }

      try {
        await tx.withOrderSavepoint(async (spTx) => {
          const createdOrder = await spTx.insertOrder({
            userId,
            poSessionId: batch.poSessionId,
            importBatchId: batch.id,
            customerName: order.customerName,
            customerPhone: order.customerPhone,
            notes: order.notes.length > 0 ? order.notes.join("\n") : null,
          });

          // Harga snapshot diambil dari DB saat transaksi berjalan, tidak dari klien.
          const itemRows = order.items.map((item) => ({
            orderId: createdOrder.id,
            productId: item.productId,
            rawText: item.rawText,
            qty: item.qty,
            unitPriceSnapshot: activePriceById.get(item.productId)!,
            matchConfidence: item.matchConfidence,
            needsReview: item.needsReview,
          }));
          await spTx.insertOrderItems(itemRows);

          await spTx.insertImportedMessages(
            uniqueHashes.map((messageHash) => ({
              userId,
              poSessionId: batch.poSessionId,
              orderId: createdOrder.id,
              messageHash,
            })),
          );
        });

        for (const hash of uniqueHashes) {
          seenHashes.add(hash);
        }
        ordersCreated += 1;
        itemsCreated += order.items.length;
      } catch (error) {
        if (error instanceof AppError && error.code === "DUPLICATE_MESSAGE_HASH") {
          ordersSkippedDuplicate += 1;
          continue;
        }
        throw error;
      }
    }

    await tx.updateBatchStatus(batch.id, "approved", new Date());

    return {
      ordersCreated,
      itemsCreated,
      ordersSkippedDuplicate,
      poSessionId: batch.poSessionId,
    };
  });
}

export async function discardImport(
  userId: string,
  batchId: number,
  options: { expectedPoSessionId?: number; runner?: OrdersRunner } = {},
): Promise<DiscardResult> {
  if (!Number.isInteger(batchId) || batchId <= 0) {
    throw new AppError("INVALID_INPUT", "ID batch tidak valid.");
  }

  const runner = options.runner ?? drizzleOrdersRunner;

  return runner.transaction(async (tx) => {
    const batch = await tx.findBatch(userId, batchId);
    if (
      !batch ||
      (options.expectedPoSessionId !== undefined &&
        batch.poSessionId !== options.expectedPoSessionId)
    ) {
      throw new AppError("BATCH_NOT_FOUND", "Batch impor tidak ditemukan.");
    }
    if (batch.status !== "staged") {
      throw new AppError(
        "BATCH_NOT_STAGED",
        "Batch impor ini sudah diproses sebelumnya.",
      );
    }

    await tx.updateBatchStatus(batch.id, "discarded", null);

    return {
      batchId: batch.id,
      poSessionId: batch.poSessionId,
    };
  });
}

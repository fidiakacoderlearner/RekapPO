import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  orders,
  orderItems,
  importBatches,
  importedMessages,
} from "@/db/schema";
import { AppError } from "@/lib/errors";
import { ApprovedOrderInputSchema, ApprovedOrderInput } from "@/lib/domain/parser/helper";

export type ApproveResult = { ordersCreated: number; itemsCreated: number };

export async function approveImport(
  userId: string,
  batchId: number,
  input: ApprovedOrderInput[],
): Promise<ApproveResult> {
  return db.transaction(async (tx) => {
    const [batch] = await tx
      .select()
      .from(importBatches)
      .where(and(eq(importBatches.userId, userId), eq(importBatches.id, batchId)));
    if (!batch) throw new AppError("BATCH_NOT_FOUND", "Batch import tidak ditemukan.");
    if (batch.status !== "staged")
      throw new AppError("BATCH_NOT_STAGED", "Batch sudah diproses.");

    let ordersCreated = 0;
    let itemsCreated = 0;

    for (const o of input) {
      const [order] = await tx
        .insert(orders)
        .values({
          userId,
          poSessionId: batch.poSessionId,
          importBatchId: batch.id,
          customerName: o.customerName,
          customerPhone: o.customerPhone,
          notes: o.notes?.join("\n") ?? null,
        })
        .returning({ id: orders.id });

      ordersCreated++;
      for (const it of o.items) {
        await tx.insert(orderItems).values({
          orderId: order.id,
          productId: it.productId,
          rawText: it.rawText,
          qty: it.qty,
          unitPriceSnapshot: it.unitPriceSnapshot,
          matchConfidence: it.matchConfidence,
          needsReview: it.needsReview,
        });
        itemsCreated++;
      }
    }

    await tx
      .update(importBatches)
      .set({ status: "approved", approvedAt: new Date() })
      .where(eq(importBatches.id, batch.id));

    return { ordersCreated, itemsCreated };
  });
}

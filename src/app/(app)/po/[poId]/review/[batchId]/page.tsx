import { and, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { parsePositiveIntParam } from "@/components/po/review-reducer";
import { ReviewWorkspace } from "@/components/po/review-workspace";
import { importBatches } from "@/db/schema";
import { requireUser } from "@/lib/data/auth";
import { getPoSession } from "@/lib/data/po-sessions";
import { listProducts } from "@/lib/data/products";
import { db } from "@/lib/db";
import { parsedJsonSchema } from "@/lib/domain/parser/schema";
import {
  approveImportAction,
  discardImportAction,
  saveAliasAction,
} from "./actions";

export const metadata: Metadata = {
  title: "Review Pesanan | RekapPO",
  description:
    "Periksa dan koreksi hasil parsing chat WhatsApp sebelum pesanan disetujui dan disimpan ke sesi PO.",
};

export default async function PoReviewBatchPage({
  params,
}: {
  params: Promise<{ poId: string; batchId: string }>;
}) {
  const user = await requireUser();
  const { poId, batchId } = await params;

  const poSessionId = parsePositiveIntParam(poId);
  const batchIdNum = parsePositiveIntParam(batchId);
  if (poSessionId === null || batchIdNum === null) {
    notFound();
  }

  const [[batch], poSession, allProducts] = await Promise.all([
    db
      .select({
        id: importBatches.id,
        poSessionId: importBatches.poSessionId,
        parsedJson: importBatches.parsedJson,
        status: importBatches.status,
        approvedAt: importBatches.approvedAt,
      })
      .from(importBatches)
      .where(
        and(
          eq(importBatches.userId, user.id),
          eq(importBatches.poSessionId, poSessionId),
          eq(importBatches.id, batchIdNum),
        ),
      ),
    getPoSession(user.id, poSessionId),
    listProducts(user.id),
  ]);

  if (!batch) {
    notFound();
  }

  const parsedData = parsedJsonSchema.parse(batch.parsedJson);
  const activeProducts = allProducts
    .filter((product) => product.isActive)
    .map((product) => ({
      id: product.id,
      name: product.name,
      price: product.price,
      unit: product.unit,
    }));

  return (
    <ReviewWorkspace
      poId={poSessionId}
      poSessionName={poSession?.name ?? null}
      batchId={batch.id}
      batchStatus={batch.status}
      approvedAtIso={batch.approvedAt ? batch.approvedAt.toISOString() : null}
      sellerName={user.name}
      data={parsedData}
      catalog={activeProducts}
      onSaveAlias={saveAliasAction}
      onApproveImport={approveImportAction}
      onDiscardImport={discardImportAction}
    />
  );
}

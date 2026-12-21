import type { Metadata } from "next";
import { ReviewWorkspace } from "@/components/po/review-workspace";
import { reviewCatalogSchema } from "@/components/po/review-helpers";
import { requireUser } from "@/lib/data/auth";
import { parsedJsonSchema } from "@/lib/domain/parser/schema";
import catalogFixtureRaw from "../../../../../../../tests/fixtures/catalog.json";
import parsedSampleFixtureRaw from "../../../../../../../tests/fixtures/parsed-sample.json";

export const metadata: Metadata = {
  title: "Review Pesanan | RekapPO",
  description:
    "Periksa hasil parsing chat WhatsApp sebelum pesanan disetujui dan disimpan ke sesi PO.",
};

export default async function PoReviewBatchPage({
  params,
}: {
  params: Promise<{ poId: string; batchId: string }>;
}) {
  const user = await requireUser();
  const { poId, batchId } = await params;

  // TODO(C1): muat importBatches.parsedJson dan katalog produk aktif milik user.id dari database.
  const parsedData = parsedJsonSchema.parse(parsedSampleFixtureRaw);
  const catalogData = reviewCatalogSchema.parse(catalogFixtureRaw);

  return (
    <ReviewWorkspace
      poId={poId}
      batchId={batchId}
      sellerName={user.name}
      data={parsedData}
      catalog={catalogData.products}
    />
  );
}

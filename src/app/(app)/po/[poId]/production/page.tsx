import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductionRecapView } from "@/components/po/production-recap";
import { parsePositiveIntParam } from "@/components/po/review-reducer";
import { requireUser } from "@/lib/data/auth";
import { getProductionRecap } from "@/lib/services/billing";

export const metadata: Metadata = {
  title: "Rekap Produksi | RekapPO",
  description:
    "Total jumlah setiap produk yang harus disiapkan dapur pada sesi PO.",
};

export default async function PoProductionPage({
  params,
}: {
  params: Promise<{ poId: string }>;
}) {
  const user = await requireUser();
  const { poId } = await params;

  const poSessionId = parsePositiveIntParam(poId);
  if (poSessionId === null) {
    notFound();
  }

  const data = await getProductionRecap(user.id, poSessionId);
  if (!data) {
    notFound();
  }

  return (
    <ProductionRecapView
      session={data.session}
      recap={data.recap}
      sellerName={user.name}
    />
  );
}

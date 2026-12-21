import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BillingWorkspace } from "@/components/po/billing-workspace";
import { parsePositiveIntParam } from "@/components/po/review-reducer";
import { requireUser } from "@/lib/data/auth";
import { getSessionBilling } from "@/lib/services/billing";
import { updatePaymentAction } from "./actions";

export const metadata: Metadata = {
  title: "Tagihan Pelanggan | RekapPO",
  description:
    "Kelola status bayar dan salin teks tagihan pesanan per pelanggan pada sesi PO.",
};

export default async function PoBillingPage({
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

  const data = await getSessionBilling(user.id, poSessionId);
  if (!data) {
    notFound();
  }

  return (
    <BillingWorkspace
      session={data.session}
      initialOrders={data.orders}
      sellerName={user.name}
      onUpdatePayment={updatePaymentAction}
    />
  );
}

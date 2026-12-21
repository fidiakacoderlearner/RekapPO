import { AlertCircle, CheckCircle2, Clock } from "lucide-react";
import type { PaymentStatus } from "@/lib/services/billing";

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  belum: "Belum bayar",
  dp: "DP",
  lunas: "Lunas",
};

const PAYMENT_STATUS_STYLES: Record<PaymentStatus, string> = {
  belum: "border-[#DC2626] bg-[#FEE2E2] text-[#991B1B]",
  dp: "border-[#B45309] bg-[#FEF3C7] text-[#92400E]",
  lunas: "border-[#0F766E] bg-[#CCFBF1] text-[#115E59]",
};

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold leading-none ${PAYMENT_STATUS_STYLES[status]}`}
    >
      {status === "lunas" ? (
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : status === "dp" ? (
        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{PAYMENT_STATUS_LABELS[status]}</span>
    </span>
  );
}

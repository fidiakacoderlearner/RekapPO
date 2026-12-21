import {
  AlertCircle,
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Copy,
  HelpCircle,
  ImageOff,
  Info,
  MessageSquare,
  MinusCircle,
  User,
  UserX,
  XCircle,
} from "lucide-react";
import type {
  IgnoredReason,
  ItemReason,
  MatchConfidence,
  OrderFlag,
} from "@/lib/domain/parser/schema";
import {
  CONFIDENCE_LABELS,
  IGNORED_REASON_LABELS,
  ORDER_FLAG_LABELS,
} from "./review-helpers";

const CONFIDENCE_STYLES: Record<MatchConfidence, string> = {
  tinggi: "bg-[#CCFBF1] text-[#115E59] border-[#0F766E]",
  sedang: "bg-[#FEF3C7] text-[#92400E] border-[#B45309]",
  rendah: "bg-[#FFEDD5] text-[#9A3412] border-[#EA580C]",
  tidak_dikenali: "bg-[#FEE2E2] text-[#991B1B] border-[#DC2626]",
};

export function ConfidenceBadge({
  confidence,
}: {
  confidence: MatchConfidence;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold leading-none ${CONFIDENCE_STYLES[confidence]}`}
    >
      {confidence === "tinggi" ? (
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : confidence === "sedang" ? (
        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : confidence === "rendah" ? (
        <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{CONFIDENCE_LABELS[confidence]}</span>
    </span>
  );
}

// Menandai kasus confidence tinggi tetapi qty null agar tidak dianggap siap simpan.
export function QtyWarningBadge({ reason }: { reason: ItemReason }) {
  const label =
    reason === "qty_missing"
      ? "Jumlah kosong"
      : reason === "ambiguous_pattern"
        ? "Jumlah meragukan"
        : "Periksa jumlah";

  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-[#EA580C] bg-[#FFF7ED] px-2.5 py-1 text-xs font-semibold leading-none text-[#9A3412]">
      <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function OrderFlagBadge({ flag }: { flag: OrderFlag }) {
  const isCritical = flag === "no_items" || flag === "name_missing";
  const style = isCritical
    ? "border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]"
    : flag === "duplicate"
      ? "border-[#64748B] bg-muted text-[#134E4A]"
      : "border-[#B45309] bg-[#FFFBEB] text-[#92400E]";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-semibold ${style}`}
    >
      {flag === "duplicate" ? (
        <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : flag === "name_missing" ? (
        <UserX className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : flag === "name_guessed" ? (
        <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{ORDER_FLAG_LABELS[flag]}</span>
    </span>
  );
}

export function PaymentHintStrip() {
  return (
    <div className="flex items-start gap-2.5 border-b border-border bg-[#F0FDFA] px-4 py-2.5 text-xs text-[#115E59] sm:px-5 sm:text-sm">
      <Banknote className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <p>
        <span className="font-semibold">Info petunjuk bayar:</span> pesan
        memuat kata pembayaran. Status bayar tetap belum lunas dan tidak berubah
        otomatis.
      </p>
    </div>
  );
}

export function IgnoredReasonBadge({ reason }: { reason: IgnoredReason }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-[#64748B] bg-muted px-2.5 py-1 text-xs font-semibold text-[#134E4A]">
      {reason === "system_message" ? (
        <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : reason === "seller_message" ? (
        <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : reason === "media" ? (
        <ImageOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : reason === "greeting" ? (
        <MessageSquare className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <MinusCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{IGNORED_REASON_LABELS[reason]}</span>
    </span>
  );
}

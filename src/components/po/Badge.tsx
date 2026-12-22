import { CheckCircle, AlertTriangle, XCircle, HelpCircle, Clock, Banknote } from "lucide-react";

type PaymentStatus = "belum" | "dp" | "lunas";
type MatchConfidence = "tinggi" | "sedang" | "rendah" | "tidak_dikenali";

type Props =
  | { kind: "payment"; value: PaymentStatus }
  | { kind: "confidence"; value: MatchConfidence };

const config: Record<string, { label: string; className: string; Icon: typeof CheckCircle }> = {
  belum: { label: "Belum", className: "bg-red-50/85 text-red-800 border-red-200/80", Icon: Clock },
  dp: { label: "DP", className: "bg-amber-50/85 text-amber-800 border-amber-200/80", Icon: Banknote },
  lunas: { label: "Lunas", className: "bg-emerald-50/85 text-emerald-800 border-emerald-200/80", Icon: CheckCircle },
  tinggi: { label: "Tinggi", className: "bg-emerald-50/85 text-emerald-800 border-emerald-200/80", Icon: CheckCircle },
  sedang: { label: "Sedang", className: "bg-amber-50/85 text-amber-800 border-amber-200/80", Icon: AlertTriangle },
  rendah: { label: "Rendah", className: "bg-orange-50/85 text-orange-800 border-orange-200/80", Icon: AlertTriangle },
  tidak_dikenali: { label: "Tidak dikenali", className: "bg-slate-100/85 text-slate-700 border-slate-300/80", Icon: HelpCircle },
};

export function Badge({ kind, value }: Props) {
  const { label, className, Icon } = config[value] ?? {
    label: value,
    className: "bg-slate-100/85 text-slate-700 border-slate-300/80",
    Icon: kind === "payment" ? XCircle : HelpCircle,
  };

  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full border backdrop-blur-sm ${className}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      {label}
    </span>
  );
}

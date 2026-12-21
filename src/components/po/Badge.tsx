import { CheckCircle, AlertTriangle, XCircle, HelpCircle, Clock, Banknote } from "lucide-react";

type PaymentStatus = "belum" | "dp" | "lunas";
type MatchConfidence = "tinggi" | "sedang" | "rendah" | "tidak_dikenali";

type Props =
  | { kind: "payment"; value: PaymentStatus }
  | { kind: "confidence"; value: MatchConfidence };

const config: Record<string, { label: string; className: string; Icon: typeof CheckCircle }> = {
  belum: { label: "Belum", className: "bg-red-50 text-red-700", Icon: Clock },
  dp: { label: "DP", className: "bg-amber-50 text-amber-700", Icon: Banknote },
  lunas: { label: "Lunas", className: "bg-green-50 text-green-700", Icon: CheckCircle },
  tinggi: { label: "Tinggi", className: "bg-green-50 text-green-700", Icon: CheckCircle },
  sedang: { label: "Sedang", className: "bg-amber-50 text-amber-700", Icon: AlertTriangle },
  rendah: { label: "Rendah", className: "bg-orange-50 text-orange-700", Icon: AlertTriangle },
  tidak_dikenali: { label: "Tidak dikenali", className: "bg-gray-100 text-gray-600", Icon: HelpCircle },
};

export function Badge({ kind, value }: Props) {
  const { label, className, Icon } = config[value] ?? {
    label: value,
    className: "bg-gray-100 text-gray-600",
    Icon: kind === "payment" ? XCircle : HelpCircle,
  };

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full ${className}`}>
      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
      {label}
    </span>
  );
}

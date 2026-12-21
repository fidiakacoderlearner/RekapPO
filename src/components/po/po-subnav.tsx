import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export type PoSubnavActive =
  | "detail"
  | "import"
  | "review"
  | "production"
  | "billing";

type PoSubnavProps = {
  poId: number;
  active: PoSubnavActive;
};

export function PoSubnav({ poId, active }: PoSubnavProps) {
  const links: {
    id: Exclude<PoSubnavActive, "review">;
    label: string;
    href: string;
  }[] = [
    { id: "detail", label: "Detail PO", href: `/po/${poId}` },
    { id: "import", label: "Impor Chat", href: `/po/${poId}/import` },
    { id: "production", label: "Rekap Produksi", href: `/po/${poId}/production` },
    { id: "billing", label: "Tagihan", href: `/po/${poId}/billing` },
  ];

  return (
    <nav
      aria-label="Navigasi sesi PO"
      className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between print:hidden"
    >
      <Link
        href={`/po/${poId}`}
        className="inline-flex min-h-[44px] w-fit cursor-pointer touch-manipulation items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-semibold text-[#0F766E] hover:bg-[#CCFBF1]/60 hover:text-[#115E59] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none"
      >
        <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Kembali ke Detail PO</span>
      </Link>

      <ul className="flex flex-wrap items-center gap-2">
        {links.map((item) => {
          const isActive = item.id === active;
          return (
            <li key={item.id}>
              <Link
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center rounded-lg px-3.5 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none ${
                  isActive
                    ? "border-2 border-[#0F766E] bg-[#0F766E] font-bold text-white"
                    : "border border-[#64748B] bg-card font-semibold text-foreground hover:border-[#0D9488] hover:bg-[#F0FDFA]"
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

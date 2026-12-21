import { AlertTriangle, ClipboardList, Receipt } from "lucide-react";
import Link from "next/link";
import { formatRupiah } from "@/lib/format";
import type { SessionSummary } from "@/lib/services/summary";

export type PoSummaryProps = {
  summary: SessionSummary;
};

export function PoSummary({ summary }: PoSummaryProps) {
  const productionHref = `/po/${summary.poSessionId}/production`;
  const billingHref = `/po/${summary.poSessionId}/billing`;

  return (
    <section aria-labelledby="po-summary-heading" className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2
          id="po-summary-heading"
          className="text-lg font-bold text-foreground sm:text-xl"
        >
          Ringkasan sesi PO
        </h2>

        <div className="flex flex-wrap gap-2">
          <Link
            href={productionHref}
            className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center gap-2 rounded-lg border-2 border-[#0D9488] bg-card px-4 py-2 text-sm font-semibold text-[#134E4A] hover:bg-[#F0FDFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none"
          >
            <ClipboardList className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Rekap produksi</span>
          </Link>
          <Link
            href={billingHref}
            className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#115E59] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none"
          >
            <Receipt className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Tagihan pelanggan</span>
          </Link>
        </div>
      </div>

      {summary.ordersCount === 0 ? (
        <div className="rounded-xl border border-border bg-card p-6 text-center sm:p-8">
          <h3 className="text-base font-bold text-foreground">
            Belum ada pesanan pada sesi PO ini
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Ringkasan nilai pesanan, persentase lunas, dan 5 produk terlaris
            akan muncul otomatis setelah Anda menyetujui hasil impor chat pada
            sesi PO ini.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-xs font-semibold text-muted-foreground">
                Jumlah pesanan
              </p>
              <p className="mt-1.5 text-2xl font-bold text-foreground tabular-nums sm:text-3xl">
                {summary.ordersCount}
              </p>
              <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                {summary.itemsCount} baris item tercatat
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-xs font-semibold text-muted-foreground">
                Total nilai pesanan
              </p>
              <p className="mt-1.5 text-xl font-bold text-foreground tabular-nums sm:text-2xl">
                {formatRupiah(summary.totalRevenue)}
              </p>
              <p className="mt-1 text-xs text-[#115E59] tabular-nums">
                Terbayar: {formatRupiah(summary.totalPaid)}
              </p>
            </div>

            <div
              className={`rounded-xl border p-4 ${
                summary.totalRemaining > 0
                  ? "border-[#EA580C]/70 bg-[#FFF7ED]/70"
                  : "border-border bg-card"
              }`}
            >
              <p
                className={`text-xs font-semibold ${
                  summary.totalRemaining > 0
                    ? "text-[#9A3412]"
                    : "text-muted-foreground"
                }`}
              >
                Sisa belum tertagih
              </p>
              <p
                className={`mt-1.5 text-xl font-bold tabular-nums sm:text-2xl ${
                  summary.totalRemaining > 0
                    ? "text-[#9A3412]"
                    : "text-foreground"
                }`}
              >
                {formatRupiah(summary.totalRemaining)}
              </p>
              <p
                className={`mt-1 text-xs tabular-nums ${
                  summary.totalRemaining > 0
                    ? "text-[#9A3412]"
                    : "text-muted-foreground"
                }`}
              >
                {summary.unpaidOrdersCount} belum bayar, {summary.dpOrdersCount}{" "}
                DP
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-xs font-semibold text-muted-foreground">
                Persentase lunas
              </p>
              <p className="mt-1.5 text-2xl font-bold text-[#115E59] tabular-nums sm:text-3xl">
                {summary.paidPercentage}%
              </p>
              <div
                role="progressbar"
                aria-label="Persentase pesanan berstatus lunas"
                aria-valuenow={summary.paidPercentage}
                aria-valuemin={0}
                aria-valuemax={100}
                className="mt-2 h-2 w-full overflow-hidden rounded-md bg-muted"
              >
                <div
                  className="h-full bg-[#0F766E]"
                  style={{ width: `${summary.paidPercentage}%` }}
                />
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">
                {summary.paidOrdersCount} dari {summary.ordersCount} pesanan
                lunas
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <div className="border-b border-border bg-[#F0FDFA] px-4 py-3 sm:px-5">
              <h3 className="text-sm font-bold text-foreground">
                Produk terlaris (maksimal 5 teratas menurut jumlah)
              </h3>
            </div>

            {summary.topProducts.length === 0 ? (
              <p className="px-4 py-5 text-sm text-muted-foreground sm:px-5">
                Belum ada item produk yang dapat dirangkum pada sesi ini.
              </p>
            ) : (
              <ol className="divide-y divide-border">
                {summary.topProducts.map((product, index) => (
                  <li
                    key={`${product.productId ?? "deleted"}-${product.productName}-${index}`}
                    className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-bold text-foreground tabular-nums">
                        {index + 1}
                      </span>
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-foreground break-words">
                            {product.productName}
                          </p>
                          {product.isDeletedProduct ? (
                            <span className="inline-flex items-center gap-1 rounded-md border border-[#B45309] bg-[#FEF3C7] px-2 py-0.5 text-xs font-semibold text-[#92400E]">
                              <AlertTriangle
                                className="h-3 w-3 shrink-0"
                                aria-hidden="true"
                              />
                              <span>Produk dihapus</span>
                            </span>
                          ) : null}
                        </div>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          Total nilai: {formatRupiah(product.totalRevenue)}
                        </p>
                      </div>
                    </div>

                    <p className="shrink-0 pl-9 text-sm font-bold text-foreground tabular-nums sm:pl-0">
                      {product.totalQty}
                      {product.unit ? ` ${product.unit}` : " unit"}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

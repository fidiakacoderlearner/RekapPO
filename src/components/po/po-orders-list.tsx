import { AlertTriangle, Receipt } from "lucide-react";
import Link from "next/link";
import { formatRupiah } from "@/lib/format";
import type { SessionSummaryOrder } from "@/lib/services/summary";
import { PaymentStatusBadge } from "./payment-status-badge";

export type PoOrdersListProps = {
  poSessionId: number;
  orders: readonly SessionSummaryOrder[];
};

export function PoOrdersList({ poSessionId, orders }: PoOrdersListProps) {
  const billingHref = `/po/${poSessionId}/billing`;

  return (
    <section aria-labelledby="po-orders-heading" className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2
          id="po-orders-heading"
          className="text-lg font-bold text-foreground tabular-nums sm:text-xl"
        >
          Daftar pesanan ({orders.length})
        </h2>

        {orders.length > 0 ? (
          <Link
            href={billingHref}
            className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center gap-2 self-start rounded-lg border border-[#0F766E] bg-[#F0FDFA] px-4 py-2 text-sm font-semibold text-[#115E59] hover:bg-[#CCFBF1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none sm:self-auto"
          >
            <Receipt className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Ubah status bayar &amp; tagih</span>
          </Link>
        ) : null}
      </div>

      {orders.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-6 text-center sm:p-8">
          <h3 className="text-base font-bold text-foreground">
            Belum ada pesanan tersimpan
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Daftar pesanan pelanggan akan tampil di sini setelah Anda menempel
            chat WhatsApp dan menyetujui hasil review.
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {orders.map((order) => (
              <article
                key={order.id}
                className="space-y-3 rounded-xl border border-border bg-card p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <h3 className="text-base font-bold text-foreground break-words">
                      {order.customerName}
                    </h3>
                    {order.customerPhone ? (
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {order.customerPhone}
                      </p>
                    ) : null}
                  </div>
                  <PaymentStatusBadge status={order.paymentStatus} />
                </div>

                {order.needsReview || order.isSimulation ? (
                  <div className="flex flex-wrap gap-1.5">
                    {order.needsReview ? (
                      <span className="inline-flex items-center gap-1 rounded-md border border-[#EA580C] bg-[#FFF7ED] px-2 py-0.5 text-xs font-semibold text-[#9A3412]">
                        <AlertTriangle
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>Ada item perlu cek</span>
                      </span>
                    ) : null}
                    {order.isSimulation ? (
                      <span className="inline-flex items-center rounded-md border border-[#64748B] bg-muted px-2 py-0.5 text-xs font-semibold text-[#134E4A]">
                        Data simulasi
                      </span>
                    ) : null}
                  </div>
                ) : null}

                <dl className="grid grid-cols-3 gap-2 border-t border-border pt-3 text-xs">
                  <div>
                    <dt className="text-muted-foreground">Total</dt>
                    <dd className="mt-0.5 font-bold text-foreground tabular-nums">
                      {formatRupiah(order.total)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Terbayar</dt>
                    <dd className="mt-0.5 font-bold text-[#115E59] tabular-nums">
                      {formatRupiah(order.paidAmount)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Sisa</dt>
                    <dd
                      className={`mt-0.5 font-bold tabular-nums ${
                        order.remaining > 0 ? "text-[#9A3412]" : "text-[#115E59]"
                      }`}
                    >
                      {formatRupiah(order.remaining)}
                    </dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>

          <div className="hidden overflow-x-auto rounded-xl border border-border bg-card md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-[#F0FDFA] text-xs font-semibold text-muted-foreground">
                  <th scope="col" className="px-5 py-3">
                    Pelanggan
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Status bayar
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Total
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Terbayar
                  </th>
                  <th scope="col" className="px-5 py-3 text-right">
                    Sisa
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {orders.map((order) => (
                  <tr key={order.id} className="align-top">
                    <td className="px-5 py-3.5">
                      <div className="space-y-1">
                        <p className="font-semibold text-foreground break-words">
                          {order.customerName}
                        </p>
                        {order.customerPhone ? (
                          <p className="text-xs text-muted-foreground tabular-nums">
                            {order.customerPhone}
                          </p>
                        ) : null}
                        {order.needsReview || order.isSimulation ? (
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {order.needsReview ? (
                              <span className="inline-flex items-center gap-1 rounded-md border border-[#EA580C] bg-[#FFF7ED] px-2 py-0.5 text-xs font-semibold text-[#9A3412]">
                                <AlertTriangle
                                  className="h-3.5 w-3.5 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>Ada item perlu cek</span>
                              </span>
                            ) : null}
                            {order.isSimulation ? (
                              <span className="inline-flex items-center rounded-md border border-[#64748B] bg-muted px-2 py-0.5 text-xs font-semibold text-[#134E4A]">
                                Data simulasi
                              </span>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <PaymentStatusBadge status={order.paymentStatus} />
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold text-foreground tabular-nums">
                      {formatRupiah(order.total)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold text-[#115E59] tabular-nums">
                      {formatRupiah(order.paidAmount)}
                    </td>
                    <td
                      className={`px-5 py-3.5 text-right font-bold tabular-nums ${
                        order.remaining > 0 ? "text-[#9A3412]" : "text-[#115E59]"
                      }`}
                    >
                      {formatRupiah(order.remaining)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

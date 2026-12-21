import type { ParsedOrder } from "@/lib/domain/parser/schema";
import { formatRupiah } from "@/lib/format";
import {
  ConfidenceBadge,
  OrderFlagBadge,
  PaymentHintStrip,
  QtyWarningBadge,
} from "./review-badges";
import {
  ITEM_REASON_LABELS,
  type ReviewCatalogProduct,
  calculateItemSubtotal,
  calculateOrderTotal,
  formatSentAtWib,
  orderNeedsReview,
  resolveItemSuggestions,
} from "./review-helpers";

type ReviewOrderCardProps = {
  order: ParsedOrder;
  catalogMap: ReadonlyMap<number, ReviewCatalogProduct>;
  isDuplicateIncluded: boolean;
  onToggleDuplicate: (tempId: string, customerLabel: string) => void;
};

export function ReviewOrderCard({
  order,
  catalogMap,
  isDuplicateIncluded,
  onToggleDuplicate,
}: ReviewOrderCardProps) {
  const isExcludedDuplicate = order.is_duplicate && !isDuplicateIncluded;
  const needsCheck = orderNeedsReview(order);
  const sentAtWib = formatSentAtWib(order.sent_at);
  const pricing = calculateOrderTotal(order, catalogMap);
  const customerLabel = order.customer_name ?? "Nama pelanggan belum ada";
  const headingId = `order-heading-${order.temp_id}`;

  const cardTone = isExcludedDuplicate
    ? "border-[#64748B] bg-[#E8F1F4]/60"
    : order.is_duplicate && isDuplicateIncluded
      ? "border-2 border-[#0D9488] bg-card"
      : needsCheck
        ? "border-[#EA580C]/70 bg-card"
        : "border-border bg-card";

  // Flag duplicate ditangani tombol status khusus, dan needs_review tampil pada baris item.
  const visibleFlags = order.flags.filter(
    (flag) => flag !== "duplicate" && flag !== "needs_review",
  );

  return (
    <article
      aria-labelledby={headingId}
      className={`overflow-hidden rounded-xl border ${cardTone}`}
    >
      <header className="flex flex-col gap-3 border-b border-border px-4 py-3.5 sm:flex-row sm:items-start sm:justify-between sm:px-5 sm:py-4">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3
              id={headingId}
              className="text-base font-bold text-foreground break-words"
            >
              {customerLabel}
            </h3>
            {order.is_duplicate ? (
              <span
                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${
                  isDuplicateIncluded
                    ? "border-[#0F766E] bg-[#CCFBF1] text-[#115E59]"
                    : "border-[#64748B] bg-card text-[#134E4A]"
                }`}
              >
                {isDuplicateIncluded
                  ? "Duplikat: disertakan di pratinjau"
                  : "Duplikat: dikecualikan bawaan"}
              </span>
            ) : null}
            {visibleFlags.map((flag) => (
              <OrderFlagBadge key={flag} flag={flag} />
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span>Kode pesan: {order.temp_id}</span>
            {order.customer_phone ? (
              <span className="tabular-nums">Nomor: {order.customer_phone}</span>
            ) : null}
            {sentAtWib ? <span className="tabular-nums">{sentAtWib}</span> : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 sm:flex-col sm:items-end">
          <div className="text-left sm:text-right">
            <p className="text-xs font-medium text-muted-foreground">
              Estimasi subtotal
            </p>
            {order.items.length === 0 ? (
              <p className="text-sm font-semibold text-[#991B1B]">
                Tidak ada item
              </p>
            ) : pricing.resolvedCount === 0 ? (
              <p className="text-sm font-semibold text-[#9A3412]">
                Menunggu koreksi
              </p>
            ) : (
              <div>
                <p className="text-base font-bold text-foreground tabular-nums">
                  {formatRupiah(pricing.subtotal)}
                </p>
                {pricing.unresolvedCount > 0 ? (
                  <p className="text-xs font-medium text-[#9A3412]">
                    Belum termasuk {pricing.unresolvedCount} item
                  </p>
                ) : null}
              </div>
            )}
          </div>

          {order.is_duplicate ? (
            <button
              type="button"
              aria-pressed={isDuplicateIncluded}
              onClick={() => onToggleDuplicate(order.temp_id, customerLabel)}
              className={`min-h-[44px] cursor-pointer touch-manipulation rounded-lg px-4 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none ${
                isDuplicateIncluded
                  ? "border-2 border-[#0D9488] bg-card text-[#134E4A] hover:bg-[#F0FDFA] active:bg-[#CCFBF1]"
                  : "bg-[#0F766E] text-white hover:bg-[#115E59] active:bg-[#134E4A]"
              }`}
            >
              {isDuplicateIncluded ? "Kecualikan duplikat" : "Sertakan pesanan"}
            </button>
          ) : null}
        </div>
      </header>

      {order.payment_hint ? <PaymentHintStrip /> : null}

      {order.notes.length > 0 ? (
        <div className="border-b border-border bg-card px-4 py-2.5 text-sm text-foreground sm:px-5">
          <span className="font-semibold">Catatan pelanggan: </span>
          <span className="break-words text-muted-foreground">
            {order.notes.join("; ")}
          </span>
        </div>
      ) : null}

      {order.items.length === 0 ? (
        <div className="px-4 py-5 text-sm text-muted-foreground sm:px-5">
          Tidak ada baris produk yang terbaca dari pesan ini. Penjual dapat
          memeriksa catatan di atas atau menambahkan item manual saat fitur edit
          C1 tersedia.
        </div>
      ) : (
        <div>
          <div className="hidden border-b border-border bg-[#F0FDFA] px-5 py-2 text-xs font-semibold text-muted-foreground lg:grid lg:grid-cols-12 lg:gap-4">
            <div className="lg:col-span-4">Teks asli chat</div>
            <div className="lg:col-span-4">Hasil parsing dan jumlah</div>
            <div className="lg:col-span-2">Keyakinan</div>
            <div className="lg:col-span-2 lg:text-right">Estimasi</div>
          </div>

          <ul className="divide-y divide-border">
            {order.items.map((item, idx) => {
              const itemPricing = calculateItemSubtotal(item, catalogMap);
              const suggestions =
                item.confidence === "rendah"
                  ? resolveItemSuggestions(item, catalogMap)
                  : [];
              const highlightRow = item.needs_review && !isExcludedDuplicate;
              const isHighWithMissingQty =
                item.confidence === "tinggi" && item.qty === null;

              return (
                <li
                  key={`${order.temp_id}-item-${idx}`}
                  className={`px-4 py-3.5 sm:px-5 sm:py-4 ${
                    highlightRow ? "bg-[#FFF7ED]/55" : "bg-transparent"
                  }`}
                >
                  <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-12 lg:gap-4">
                    <div className="min-w-0 md:col-span-5 lg:col-span-4">
                      <p className="mb-1 text-xs font-semibold text-muted-foreground lg:hidden">
                        Teks asli chat
                      </p>
                      <p className="text-sm font-medium text-foreground break-words">
                        &ldquo;{item.raw_text}&rdquo;
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground break-words">
                        Frasa produk:{" "}
                        <span className="font-medium text-foreground">
                          {item.name_text}
                        </span>
                      </p>
                    </div>

                    <div className="min-w-0 md:col-span-7 lg:col-span-4">
                      <p className="mb-1 text-xs font-semibold text-muted-foreground lg:hidden">
                        Hasil parsing dan jumlah
                      </p>
                      {item.product_name ? (
                        <p className="text-sm font-semibold text-foreground break-words">
                          {item.product_name}
                        </p>
                      ) : (
                        <p className="text-sm font-semibold text-[#991B1B]">
                          Belum cocok ke produk katalog
                        </p>
                      )}

                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm tabular-nums">
                        {item.qty !== null ? (
                          <span className="text-foreground">
                            Jumlah:{" "}
                            <strong className="font-semibold">
                              {item.qty}
                            </strong>
                            {itemPricing.unit ? ` ${itemPricing.unit}` : ""}
                          </span>
                        ) : (
                          <span className="font-semibold text-[#9A3412]">
                            Jumlah: belum terbaca
                          </span>
                        )}

                        {itemPricing.unitPrice !== null ? (
                          <span className="text-xs text-muted-foreground">
                            ({formatRupiah(itemPricing.unitPrice)}
                            {itemPricing.unit ? `/${itemPricing.unit}` : ""})
                          </span>
                        ) : null}
                      </div>

                      <p className="mt-1 text-xs text-muted-foreground">
                        {ITEM_REASON_LABELS[item.reason]}
                      </p>
                    </div>

                    <div className="min-w-0 md:col-span-7 lg:col-span-2">
                      <p className="mb-1 text-xs font-semibold text-muted-foreground lg:hidden">
                        Keyakinan
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        <ConfidenceBadge confidence={item.confidence} />
                        {item.qty === null ? (
                          <QtyWarningBadge reason={item.reason} />
                        ) : null}
                      </div>
                      {isHighWithMissingQty ? (
                        <p className="mt-1.5 text-xs font-medium text-[#9A3412]">
                          Nama produk cocok, tetapi jumlah wajib diisi.
                        </p>
                      ) : null}
                    </div>

                    <div className="min-w-0 md:col-span-5 md:text-right lg:col-span-2">
                      <p className="mb-1 text-xs font-semibold text-muted-foreground lg:hidden">
                        Estimasi
                      </p>
                      {itemPricing.subtotal !== null ? (
                        <p className="text-sm font-bold text-foreground tabular-nums">
                          {formatRupiah(itemPricing.subtotal)}
                        </p>
                      ) : (
                        <p className="text-xs font-medium text-muted-foreground">
                          Belum dapat dihitung
                        </p>
                      )}
                    </div>
                  </div>

                  {suggestions.length > 0 ? (
                    <div className="mt-3 border-t border-dashed border-border pt-3">
                      <p className="mb-2 text-xs font-semibold text-foreground">
                        Saran produk dari katalog (pemilihan aktif di C1):
                      </p>
                      <ul className="flex flex-wrap gap-2">
                        {suggestions.map((suggestion) => (
                          <li
                            key={suggestion.productId}
                            className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded-lg border border-[#EA580C] bg-[#FFF7ED] px-3 py-1.5 text-xs text-foreground"
                          >
                            <span className="font-semibold">
                              {suggestion.name}
                            </span>
                            <span className="font-semibold text-[#9A3412] tabular-nums">
                              Skor {suggestion.scorePercent}%
                            </span>
                            <span className="text-muted-foreground tabular-nums">
                              {formatRupiah(suggestion.price)}
                              {suggestion.unit ? `/${suggestion.unit}` : ""}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </article>
  );
}

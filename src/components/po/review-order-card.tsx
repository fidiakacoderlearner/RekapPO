import {
  Ban,
  CheckCircle2,
  Merge,
  Plus,
  RotateCcw,
  Tag,
  Trash2,
  Undo2,
} from "lucide-react";
import { formatRupiah } from "@/lib/format";
import {
  ConfidenceBadge,
  OrderFlagBadge,
  PaymentHintStrip,
  QtyWarningBadge,
} from "./review-badges";
import {
  ITEM_REASON_LABELS,
  type ReviewProductOption,
  calculateItemSubtotal,
  calculateOrderTotal,
  formatSentAtWib,
  resolveItemSuggestions,
} from "./review-helpers";
import {
  type EditableOrder,
  editableOrderNeedsReview,
} from "./review-reducer";

export type AliasRowState =
  | { status: "saving" }
  | { status: "saved"; alias: string }
  | { status: "error"; message: string };

type ReviewOrderCardProps = {
  order: EditableOrder;
  catalog: readonly ReviewProductOption[];
  catalogMap: ReadonlyMap<number, ReviewProductOption>;
  readOnly: boolean;
  aliasFeedbackByItemId: Readonly<Record<string, AliasRowState | undefined>>;
  onCustomerNameChange: (tempId: string, name: string) => void;
  onCustomerPhoneChange: (tempId: string, phone: string) => void;
  onProductChange: (
    tempId: string,
    itemId: string,
    productId: number | null,
  ) => void;
  onQtyChange: (tempId: string, itemId: string, qtyInput: string) => void;
  onRemoveItem: (tempId: string, itemId: string) => void;
  onAddItem: (tempId: string) => void;
  onToggleInclude: (tempId: string, customerLabel: string) => void;
  onUnmergeOrder: (tempId: string, customerLabel: string) => void;
  onSaveAlias: (itemId: string, productId: number, aliasText: string) => void;
};

export function ReviewOrderCard({
  order,
  catalog,
  catalogMap,
  readOnly,
  aliasFeedbackByItemId,
  onCustomerNameChange,
  onCustomerPhoneChange,
  onProductChange,
  onQtyChange,
  onRemoveItem,
  onAddItem,
  onToggleInclude,
  onUnmergeOrder,
  onSaveAlias,
}: ReviewOrderCardProps) {
  const isExcluded = !order.included;
  const isExcludedManual = !order.is_duplicate && isExcluded;
  const needsCheck = editableOrderNeedsReview(order);
  const sentAtWib = formatSentAtWib(order.sent_at);
  const pricing = calculateOrderTotal(order, catalogMap);
  const trimmedName = order.customer_name.trim();
  const customerLabel = trimmedName || "Nama pelanggan belum ada";
  const headingId = `order-heading-${order.temp_id}`;
  const nameInputId = `customer-name-${order.temp_id}`;
  const nameErrorId = `customer-name-error-${order.temp_id}`;
  const phoneInputId = `customer-phone-${order.temp_id}`;
  const isNameMissing = trimmedName.length === 0;

  const cardTone = isExcluded
    ? "border-[#64748B] bg-[#E8F1F4]/60"
    : order.mergedFrom !== null || (order.is_duplicate && order.included)
      ? "border-2 border-[#0D9488] bg-card"
      : needsCheck
        ? "border-[#EA580C]/70 bg-card"
        : "border-border bg-card";

  // Flag duplicate ditangani tombol status khusus, dan saat dikecualikan peringatan pemblokir disembunyikan.
  const visibleFlags = isExcluded
    ? []
    : order.flags.filter(
        (flag) => flag !== "duplicate" && flag !== "needs_review",
      );

  return (
    <article
      aria-labelledby={headingId}
      className={`overflow-hidden rounded-xl border ${cardTone}`}
    >
      <div className="space-y-3 border-b border-border px-4 py-3.5 sm:px-5 sm:py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3
                id={headingId}
                className="text-base font-bold text-foreground break-words"
              >
                {customerLabel}
              </h3>

              {order.mergedFrom !== null ? (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-[#0F766E] bg-[#CCFBF1] px-2 py-0.5 text-xs font-semibold text-[#115E59]">
                  <Merge className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Gabungan ({order.mergedFrom.length} pesanan)</span>
                </span>
              ) : null}

              {order.is_duplicate ? (
                <span
                  className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${
                    order.included
                      ? "border-[#0F766E] bg-[#CCFBF1] text-[#115E59]"
                      : "border-[#64748B] bg-card text-[#134E4A]"
                  }`}
                >
                  {order.included
                    ? "Duplikat: disertakan"
                    : "Duplikat: dikecualikan bawaan"}
                </span>
              ) : isExcludedManual ? (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-[#64748B] bg-card px-2 py-0.5 text-xs font-semibold text-[#134E4A]">
                  <Ban className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Dikecualikan dari batch</span>
                </span>
              ) : null}

              {visibleFlags.map((flag) => (
                <OrderFlagBadge key={flag} flag={flag} />
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span>Kode pesan: {order.temp_id}</span>
              {order.customer_phone ? (
                <span className="tabular-nums">
                  Nomor: {order.customer_phone}
                </span>
              ) : null}
              {sentAtWib ? (
                <span className="tabular-nums">{sentAtWib}</span>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 sm:flex-col sm:items-end">
            <div className="text-left sm:text-right">
              <p className="text-xs font-medium text-muted-foreground">
                Estimasi subtotal
              </p>
              {isExcluded ? (
                <p className="text-sm font-semibold text-muted-foreground">
                  Dikecualikan
                </p>
              ) : order.items.length === 0 ? (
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

            <div className="flex flex-wrap items-center justify-end gap-2">
              {!readOnly && order.is_duplicate ? (
                <button
                  type="button"
                  aria-pressed={order.included}
                  onClick={() => onToggleInclude(order.temp_id, customerLabel)}
                  className={`min-h-[44px] cursor-pointer touch-manipulation rounded-lg px-4 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none ${
                    order.included
                      ? "border-2 border-[#0D9488] bg-card text-[#134E4A] hover:bg-[#F0FDFA] active:bg-[#CCFBF1]"
                      : "bg-[#0F766E] text-white hover:bg-[#115E59] active:bg-[#134E4A]"
                  }`}
                >
                  {order.included ? "Kecualikan duplikat" : "Sertakan pesanan"}
                </button>
              ) : null}

              {!readOnly && !order.is_duplicate ? (
                <button
                  type="button"
                  aria-pressed={!order.included}
                  aria-label={
                    order.included
                      ? `Kecualikan pesanan ${customerLabel}`
                      : `Sertakan kembali pesanan ${customerLabel}`
                  }
                  onClick={() => onToggleInclude(order.temp_id, customerLabel)}
                  className={`inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none ${
                    order.included
                      ? "border border-[#64748B] bg-card text-foreground hover:border-[#DC2626] hover:bg-[#FEF2F2] hover:text-[#991B1B]"
                      : "bg-[#0F766E] text-white hover:bg-[#115E59] active:bg-[#134E4A]"
                  }`}
                >
                  {order.included ? (
                    <>
                      <Ban className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Kecualikan pesanan</span>
                    </>
                  ) : (
                    <>
                      <RotateCcw
                        className="h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>Sertakan kembali</span>
                    </>
                  )}
                </button>
              ) : null}

              {!readOnly && order.mergedFrom !== null ? (
                <button
                  type="button"
                  onClick={() => onUnmergeOrder(order.temp_id, customerLabel)}
                  className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center gap-2 rounded-lg border-2 border-[#0D9488] bg-card px-4 py-2 text-sm font-semibold text-[#134E4A] hover:bg-[#F0FDFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none"
                >
                  <Undo2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Batalkan penggabungan</span>
                </button>
              ) : null}
            </div>
          </div>
        </div>

        {!readOnly ? (
          <div className="grid max-w-2xl grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label
                htmlFor={nameInputId}
                className="block text-xs font-semibold text-foreground"
              >
                Nama pelanggan
              </label>
              <input
                id={nameInputId}
                name={`customer-name-${order.temp_id}`}
                type="text"
                autoComplete="off"
                value={order.customer_name}
                onChange={(event) =>
                  onCustomerNameChange(order.temp_id, event.target.value)
                }
                placeholder="Contoh: Rina…"
                aria-invalid={order.included && isNameMissing}
                aria-describedby={
                  order.included && isNameMissing ? nameErrorId : undefined
                }
                className={`min-h-[44px] w-full rounded-lg border bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-1 ${
                  order.included && isNameMissing
                    ? "border-[#DC2626]"
                    : "border-[#64748B]"
                }`}
              />
              {order.included && isNameMissing ? (
                <p
                  id={nameErrorId}
                  role="alert"
                  className="text-xs font-medium text-[#991B1B]"
                >
                  Nama pelanggan wajib diisi sebelum pesanan disetujui.
                </p>
              ) : null}
            </div>

            <div className="space-y-1">
              <label
                htmlFor={phoneInputId}
                className="block text-xs font-semibold text-foreground"
              >
                Nomor WhatsApp (opsional)
              </label>
              <input
                id={phoneInputId}
                name={`customer-phone-${order.temp_id}`}
                type="tel"
                inputMode="tel"
                autoComplete="off"
                maxLength={40}
                value={order.customer_phone ?? ""}
                onChange={(event) =>
                  onCustomerPhoneChange(order.temp_id, event.target.value)
                }
                placeholder="Contoh: 0812... atau +62812..."
                className="min-h-[44px] w-full rounded-lg border border-[#64748B] bg-card px-3 py-2 text-sm text-foreground tabular-nums placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-1"
              />
            </div>
          </div>
        ) : null}
      </div>

      {isExcludedManual ? (
        <div
          role="status"
          className="flex items-start gap-2 border-b border-border bg-muted px-4 py-2.5 text-xs font-medium text-[#134E4A] sm:px-5"
        >
          <Ban className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            Pesanan ini dikecualikan dari batch dan tidak akan disimpan saat
            Anda menekan Setujui. Gunakan tombol Sertakan kembali bila berubah
            pikiran.
          </p>
        </div>
      ) : null}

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
          {isExcluded
            ? "Pesanan ini dikecualikan dari batch. Klik Sertakan kembali jika Anda ingin melengkapi item dan menyimpannya."
            : readOnly
              ? "Tidak ada baris produk yang tercatat pada pesanan ini."
              : "Belum ada baris produk pada pesanan ini. Gunakan tombol Tambah item manual di bawah, atau klik Kecualikan pesanan bila pesan ini bukan pesanan."}
        </div>
      ) : (
        <div>
          <div className="hidden border-b border-border bg-[#F0FDFA] px-5 py-2 text-xs font-semibold text-muted-foreground lg:grid lg:grid-cols-12 lg:gap-4">
            <div className="lg:col-span-3">Teks asli chat</div>
            <div className="lg:col-span-5">Produk aktif dan jumlah</div>
            <div className="lg:col-span-2">Keyakinan</div>
            <div className="lg:col-span-2 lg:text-right">Estimasi</div>
          </div>

          <ul className="divide-y divide-border">
            {order.items.map((item) => {
              const itemPricing = calculateItemSubtotal(item, catalogMap);
              const suggestions =
                item.confidence === "rendah"
                  ? resolveItemSuggestions(item, catalogMap)
                  : [];
              const hasActiveProduct =
                item.product_id !== null && catalogMap.has(item.product_id);
              const isInactiveOriginal =
                item.product_id !== null && !catalogMap.has(item.product_id);
              const isQtyInvalid = item.qty === null;
              const highlightRow =
                !isExcluded &&
                (item.needs_review || isInactiveOriginal || isQtyInvalid);
              const isHighWithMissingQty =
                item.confidence === "tinggi" && item.qty === null;

              const productSelectId = `product-${order.temp_id}-${item.id}`;
              const qtyInputId = `qty-${order.temp_id}-${item.id}`;
              const qtyErrorId = `qty-error-${order.temp_id}-${item.id}`;
              const aliasState = aliasFeedbackByItemId[item.id];
              const canSaveAlias =
                !readOnly &&
                !item.isManual &&
                item.name_text.trim().length > 0 &&
                hasActiveProduct &&
                item.product_id !== null;
              const selectedProductName =
                item.product_id !== null
                  ? catalogMap.get(item.product_id)?.name ?? item.product_name
                  : null;

              return (
                <li
                  key={item.id}
                  className={`px-4 py-3.5 sm:px-5 sm:py-4 ${
                    highlightRow ? "bg-[#FFF7ED]/55" : "bg-transparent"
                  }`}
                >
                  <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-12 lg:gap-4">
                    <div className="min-w-0 md:col-span-5 lg:col-span-3">
                      <p className="mb-1 text-xs font-semibold text-muted-foreground lg:hidden">
                        Teks asli chat
                      </p>
                      <p className="text-sm font-medium text-foreground break-words">
                        {item.isManual ? (
                          <span className="text-muted-foreground">
                            Item ditambahkan manual
                          </span>
                        ) : (
                          <>&ldquo;{item.raw_text}&rdquo;</>
                        )}
                      </p>
                      {item.name_text ? (
                        <p className="mt-1 text-xs text-muted-foreground break-words">
                          Frasa produk:{" "}
                          <span className="font-medium text-foreground">
                            {item.name_text}
                          </span>
                        </p>
                      ) : null}
                    </div>

                    <div className="min-w-0 space-y-2 md:col-span-7 lg:col-span-5">
                      {readOnly ? (
                        <div>
                          <p className="mb-1 text-xs font-semibold text-muted-foreground lg:hidden">
                            Produk dan jumlah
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
                        </div>
                      ) : (
                        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start">
                          <div className="min-w-0 flex-1 space-y-1">
                            <label
                              htmlFor={productSelectId}
                              className="block text-xs font-semibold text-foreground"
                            >
                              Produk aktif
                            </label>
                            <select
                              id={productSelectId}
                              name={productSelectId}
                              value={
                                hasActiveProduct && item.product_id !== null
                                  ? String(item.product_id)
                                  : ""
                              }
                              onChange={(event) => {
                                const rawVal = event.target.value;
                                onProductChange(
                                  order.temp_id,
                                  item.id,
                                  rawVal ? Number(rawVal) : null,
                                );
                              }}
                              aria-invalid={!isExcluded && !hasActiveProduct}
                              className={`min-h-[44px] w-full cursor-pointer rounded-lg border bg-card px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-1 ${
                                !isExcluded && !hasActiveProduct
                                  ? "border-[#DC2626]"
                                  : "border-[#64748B]"
                              }`}
                            >
                              <option value="">Pilih produk aktif…</option>
                              {catalog.map((product) => (
                                <option key={product.id} value={product.id}>
                                  {product.name} ({formatRupiah(product.price)}
                                  {product.unit ? `/${product.unit}` : ""})
                                </option>
                              ))}
                            </select>
                            {!isExcluded && isInactiveOriginal ? (
                              <p
                                role="alert"
                                className="text-xs font-medium text-[#991B1B]"
                              >
                                Produk awal (
                                {item.product_name ?? `#${item.product_id}`})
                                tidak aktif di katalog. Pilih produk aktif
                                pengganti.
                              </p>
                            ) : null}
                          </div>

                          <div className="w-full space-y-1 sm:w-28 sm:shrink-0">
                            <label
                              htmlFor={qtyInputId}
                              className="block text-xs font-semibold text-foreground"
                            >
                              Jumlah
                            </label>
                            <input
                              id={qtyInputId}
                              name={qtyInputId}
                              type="text"
                              inputMode="numeric"
                              autoComplete="off"
                              value={item.qtyInput}
                              onChange={(event) =>
                                onQtyChange(
                                  order.temp_id,
                                  item.id,
                                  event.target.value,
                                )
                              }
                              placeholder="1-999"
                              aria-invalid={!isExcluded && isQtyInvalid}
                              aria-describedby={
                                !isExcluded && isQtyInvalid
                                  ? qtyErrorId
                                  : undefined
                              }
                              className={`min-h-[44px] w-full rounded-lg border bg-card px-3 py-2 text-sm text-foreground tabular-nums placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-1 ${
                                !isExcluded && isQtyInvalid
                                  ? "border-[#DC2626]"
                                  : "border-[#64748B]"
                              }`}
                            />
                            {!isExcluded && isQtyInvalid ? (
                              <p
                                id={qtyErrorId}
                                role="alert"
                                className="text-xs font-medium text-[#991B1B]"
                              >
                                Isi bulat 1 sampai 999.
                              </p>
                            ) : null}
                          </div>
                        </div>
                      )}

                      {!item.isManual ? (
                        <p className="text-xs text-muted-foreground">
                          {ITEM_REASON_LABELS[item.reason]}
                        </p>
                      ) : null}
                    </div>

                    <div className="min-w-0 md:col-span-7 lg:col-span-2">
                      <p className="mb-1 text-xs font-semibold text-muted-foreground lg:hidden">
                        Keyakinan
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {item.isManual ? (
                          <span className="inline-flex items-center rounded-md border border-[#64748B] bg-muted px-2.5 py-1 text-xs font-semibold leading-none text-[#134E4A]">
                            Input manual
                          </span>
                        ) : (
                          <ConfidenceBadge confidence={item.confidence} />
                        )}
                        {item.qty === null ? (
                          <QtyWarningBadge reason={item.reason} />
                        ) : null}
                        {!item.isManual &&
                        item.isEdited &&
                        !item.needs_review &&
                        hasActiveProduct ? (
                          <span className="inline-flex items-center gap-1 rounded-md border border-[#0F766E] bg-[#F0FDFA] px-2 py-1 text-xs font-semibold leading-none text-[#115E59]">
                            <CheckCircle2
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>Dikoreksi</span>
                          </span>
                        ) : null}
                      </div>
                      {!isExcluded && isHighWithMissingQty ? (
                        <p className="mt-1.5 text-xs font-medium text-[#9A3412]">
                          Nama produk cocok, tetapi jumlah wajib diisi.
                        </p>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 md:col-span-5 md:flex-col md:items-end lg:col-span-2">
                      <div className="text-left md:text-right">
                        <p className="mb-0.5 text-xs font-semibold text-muted-foreground lg:hidden">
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

                      {!readOnly ? (
                        <button
                          type="button"
                          onClick={() => onRemoveItem(order.temp_id, item.id)}
                          aria-label={`Hapus item ${selectedProductName ?? item.raw_text}`}
                          className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center gap-1.5 rounded-lg border border-[#DC2626] bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#991B1B] hover:bg-[#FEE2E2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none"
                        >
                          <Trash2
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>Hapus</span>
                        </button>
                      ) : null}
                    </div>
                  </div>

                  {suggestions.length > 0 ? (
                    <div className="mt-3 border-t border-dashed border-border pt-3">
                      <p className="mb-2 text-xs font-semibold text-foreground">
                        {readOnly
                          ? "Saran produk dari katalog:"
                          : "Saran produk katalog (klik untuk memilih):"}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {suggestions.map((suggestion) => {
                          const isChosen =
                            item.product_id === suggestion.productId;
                          if (readOnly) {
                            return (
                              <span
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
                              </span>
                            );
                          }

                          return (
                            <button
                              key={suggestion.productId}
                              type="button"
                              aria-pressed={isChosen}
                              onClick={() =>
                                onProductChange(
                                  order.temp_id,
                                  item.id,
                                  suggestion.productId,
                                )
                              }
                              className={`inline-flex min-h-[44px] cursor-pointer touch-manipulation flex-wrap items-center gap-x-2 gap-y-0.5 rounded-lg border px-3 py-2 text-left text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none ${
                                isChosen
                                  ? "border-2 border-[#0F766E] bg-[#CCFBF1] text-[#115E59]"
                                  : "border-[#EA580C] bg-[#FFF7ED] text-foreground hover:bg-[#FFEDD5]"
                              }`}
                            >
                              <span className="font-semibold">
                                {suggestion.name}
                              </span>
                              <span
                                className={`font-semibold tabular-nums ${
                                  isChosen ? "text-[#115E59]" : "text-[#9A3412]"
                                }`}
                              >
                                Skor {suggestion.scorePercent}%
                              </span>
                              <span className="text-muted-foreground tabular-nums">
                                {formatRupiah(suggestion.price)}
                                {suggestion.unit ? `/${suggestion.unit}` : ""}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}

                  {canSaveAlias ? (
                    <div className="mt-3 flex flex-col gap-2 border-t border-dashed border-border pt-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-xs text-muted-foreground break-words">
                          Simpan frasa{" "}
                          <span className="font-semibold text-foreground">
                            &ldquo;{item.name_text}&rdquo;
                          </span>{" "}
                          sebagai alias untuk{" "}
                          <span className="font-semibold text-foreground">
                            {selectedProductName}
                          </span>
                          .
                        </p>
                        {aliasState?.status === "saved" ? (
                          <p
                            role="status"
                            className="text-xs font-medium text-[#115E59]"
                          >
                            Alias &ldquo;{aliasState.alias}&rdquo; tersimpan dan
                            akan cocok otomatis pada parsing berikutnya.
                          </p>
                        ) : aliasState?.status === "error" ? (
                          <p
                            role="alert"
                            className="text-xs font-medium text-[#991B1B]"
                          >
                            {aliasState.message}
                          </p>
                        ) : null}
                      </div>

                      <button
                        type="button"
                        disabled={
                          aliasState?.status === "saving" ||
                          aliasState?.status === "saved"
                        }
                        onClick={() =>
                          onSaveAlias(item.id, item.product_id!, item.name_text)
                        }
                        aria-label={`Simpan frasa ${item.name_text} sebagai alias untuk ${selectedProductName ?? "produk"}`}
                        className="inline-flex min-h-[44px] shrink-0 cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-lg border border-[#0F766E] bg-[#F0FDFA] px-3.5 py-2 text-xs font-semibold text-[#115E59] hover:bg-[#CCFBF1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:border-[#64748B] disabled:bg-muted disabled:text-[#475569] motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none"
                      >
                        <Tag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {aliasState?.status === "saving"
                            ? "Menyimpan alias…"
                            : aliasState?.status === "saved"
                              ? "Alias tersimpan"
                              : "Simpan sebagai alias"}
                        </span>
                      </button>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {!readOnly && !isExcluded ? (
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-[#F0FDFA]/60 px-4 py-3 sm:px-5">
          <button
            type="button"
            onClick={() => onAddItem(order.temp_id)}
            className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center gap-2 rounded-lg border-2 border-[#0D9488] bg-card px-4 py-2 text-sm font-semibold text-[#134E4A] hover:bg-[#F0FDFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Tambah item manual</span>
          </button>
          <p className="text-xs text-muted-foreground tabular-nums">
            Total baris item: {order.items.length}
          </p>
        </footer>
      ) : null}
    </article>
  );
}

import { z } from "zod";
import type {
  IgnoredReason,
  ItemReason,
  MatchConfidence,
  OrderFlag,
  ParsedItem,
  ParsedJson,
  ParsedOrder,
} from "@/lib/domain/parser/schema";

export type ReviewTabId = "all" | "needs_review" | "duplicate" | "ignored";

export const reviewCatalogProductSchema = z.strictObject({
  id: z.number().int().positive(),
  name: z.string().min(1),
  price: z.number().int().nonnegative(),
  unit: z.string().min(1).nullable(),
  aliases: z.array(z.string()),
});

export const reviewCatalogSchema = z.strictObject({
  products: z.array(reviewCatalogProductSchema),
});

export type ReviewProductOption = {
  id: number;
  name: string;
  price: number;
  unit: string | null;
};

export type ReviewCatalogProduct = z.infer<typeof reviewCatalogProductSchema>;

export type ReviewSummary = {
  ordersTotal: number;
  ordersIncluded: number;
  ordersExcludedDuplicates: number;
  ordersIncludedDuplicates: number;
  itemsNeedsReview: number;
  ordersNeedsReview: number;
  ordersDuplicate: number;
  ignoredTotal: number;
  messagesTotal: number;
};

export type ResolvedSuggestion = {
  productId: number;
  name: string;
  price: number;
  unit: string | null;
  scorePercent: number;
};

export type ItemPricing = {
  unitPrice: number | null;
  unit: string | null;
  subtotal: number | null;
};

export type OrderPricing = {
  subtotal: number;
  resolvedCount: number;
  unresolvedCount: number;
};

export const CONFIDENCE_LABELS: Record<MatchConfidence, string> = {
  tinggi: "Tinggi",
  sedang: "Sedang",
  rendah: "Rendah",
  tidak_dikenali: "Tidak dikenali",
};

export const ITEM_REASON_LABELS: Record<ItemReason, string> = {
  exact_alias: "Cocok persis dengan nama atau alias katalog",
  fuzzy_match: "Cocok mendekati katalog, perlu konfirmasi penjual",
  low_similarity: "Kemiripan rendah, periksa saran produk di bawah",
  no_match: "Tidak ada produk yang cocok di katalog aktif",
  qty_missing: "Jumlah belum tertulis di pesan pelanggan",
  ambiguous_pattern: "Pola jumlah meragukan (harus 1 sampai 999)",
};

export const ORDER_FLAG_LABELS: Record<OrderFlag, string> = {
  needs_review: "Perlu dicek",
  duplicate: "Duplikat",
  no_items: "Tanpa item",
  name_missing: "Nama belum ada",
  name_guessed: "Nama ditebak",
};

export const IGNORED_REASON_LABELS: Record<IgnoredReason, string> = {
  system_message: "Pesan sistem",
  seller_message: "Pesan penjual",
  media: "Media tanpa teks",
  greeting: "Sapaan",
  not_item: "Bukan item",
};

const WIB_FORMATTER = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const REVIEW_ORDER_FLAGS: ReadonlySet<OrderFlag> = new Set([
  "needs_review",
  "no_items",
  "name_missing",
  "name_guessed",
]);

export function buildCatalogMap<T extends ReviewProductOption>(
  products: readonly T[],
): Map<number, T> {
  return new Map(products.map((product) => [product.id, product]));
}

// Pesanan butuh pengecekan jika ada item needs_review, item kosong, nama kosong,
// atau flag perhatian selain duplikat murni.
export function orderNeedsReview(order: ParsedOrder): boolean {
  if (order.customer_name === null || order.items.length === 0) {
    return true;
  }
  if (order.items.some((item) => item.needs_review)) {
    return true;
  }
  return order.flags.some((flag) => REVIEW_ORDER_FLAGS.has(flag));
}

export function computeReviewSummary(
  data: ParsedJson,
  includedDuplicateIds: ReadonlySet<string>,
): ReviewSummary {
  let ordersIncluded = 0;
  let ordersExcludedDuplicates = 0;
  let ordersIncludedDuplicates = 0;
  let itemsNeedsReview = 0;
  let ordersNeedsReview = 0;
  let ordersDuplicate = 0;

  for (const order of data.orders) {
    if (order.is_duplicate) {
      ordersDuplicate += 1;
      if (includedDuplicateIds.has(order.temp_id)) {
        ordersIncluded += 1;
        ordersIncludedDuplicates += 1;
      } else {
        ordersExcludedDuplicates += 1;
      }
    } else {
      ordersIncluded += 1;
    }

    if (orderNeedsReview(order)) {
      ordersNeedsReview += 1;
    }

    for (const item of order.items) {
      if (item.needs_review) {
        itemsNeedsReview += 1;
      }
    }
  }

  return {
    ordersTotal: data.orders.length,
    ordersIncluded,
    ordersExcludedDuplicates,
    ordersIncludedDuplicates,
    itemsNeedsReview,
    ordersNeedsReview,
    ordersDuplicate,
    ignoredTotal: data.ignored.length,
    messagesTotal: data.messages_total,
  };
}

export function filterOrdersByTab(
  orders: readonly ParsedOrder[],
  tab: Exclude<ReviewTabId, "ignored">,
): ParsedOrder[] {
  if (tab === "all") {
    return [...orders];
  }
  if (tab === "duplicate") {
    return orders.filter((order) => order.is_duplicate);
  }
  return orders.filter((order) => orderNeedsReview(order));
}

export function calculateItemSubtotal(
  item: Pick<ParsedItem, "product_id" | "qty">,
  catalogMap: ReadonlyMap<number, ReviewProductOption>,
): ItemPricing {
  if (item.product_id === null) {
    return { unitPrice: null, unit: null, subtotal: null };
  }
  const product = catalogMap.get(item.product_id);
  if (!product) {
    return { unitPrice: null, unit: null, subtotal: null };
  }
  return {
    unitPrice: product.price,
    unit: product.unit,
    subtotal: item.qty === null ? null : item.qty * product.price,
  };
}

export function calculateOrderTotal(
  order: { items: readonly Pick<ParsedItem, "product_id" | "qty">[] },
  catalogMap: ReadonlyMap<number, ReviewProductOption>,
): OrderPricing {
  let subtotal = 0;
  let resolvedCount = 0;
  let unresolvedCount = 0;

  for (const item of order.items) {
    const pricing = calculateItemSubtotal(item, catalogMap);
    if (pricing.subtotal === null) {
      unresolvedCount += 1;
    } else {
      subtotal += pricing.subtotal;
      resolvedCount += 1;
    }
  }

  return { subtotal, resolvedCount, unresolvedCount };
}

export function resolveItemSuggestions(
  item: Pick<ParsedItem, "suggestions">,
  catalogMap: ReadonlyMap<number, ReviewProductOption>,
): ResolvedSuggestion[] {
  const resolved: ResolvedSuggestion[] = [];
  for (const suggestion of item.suggestions) {
    const product = catalogMap.get(suggestion.product_id);
    if (!product) {
      continue;
    }
    resolved.push({
      productId: product.id,
      name: product.name,
      price: product.price,
      unit: product.unit,
      scorePercent: Math.round(suggestion.score * 100),
    });
  }
  return resolved;
}

// Memakai formatToParts agar keluaran WIB identik di SSR Node dan browser klien.
export function formatSentAtWib(iso: string | null): string | null {
  if (!iso) {
    return null;
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  const parts = WIB_FORMATTER.formatToParts(date);
  const pick = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${pick("day")} ${pick("month")} ${pick("year")}, ${pick("hour")}:${pick("minute")} WIB`;
}

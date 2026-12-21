import { z } from "zod";
import { normalize } from "@/lib/domain/parser/normalize";
import type {
  ItemReason,
  MatchConfidence,
  OrderFlag,
  ParsedJson,
  ParsedOrder,
} from "@/lib/domain/parser/schema";
import { AppError } from "@/lib/errors";
import type {
  ReviewProductOption,
  ReviewSummary,
  ReviewTabId,
} from "./review-helpers";
import type { ApprovedOrderInput } from "@/lib/services/orders";

export type EditableItem = {
  id: string;
  raw_text: string;
  name_text: string;
  qty: number | null;
  qtyInput: string;
  product_id: number | null;
  product_name: string | null;
  confidence: MatchConfidence;
  productConfirmed: boolean;
  needs_review: boolean;
  reason: ItemReason;
  suggestions: { product_id: number; score: number }[];
  isManual: boolean;
  isEdited: boolean;
};

export type EditableOrder = {
  temp_id: string;
  customer_name: string;
  customer_phone: string | null;
  customer_key: string | null;
  sent_at: string | null;
  message_hashes: string[];
  notes: string[];
  payment_hint: boolean;
  is_duplicate: boolean;
  included: boolean;
  flags: OrderFlag[];
  items: EditableItem[];
  mergedFrom: EditableOrder[] | null;
};

export type ReviewState = {
  orders: EditableOrder[];
  ignored: ParsedJson["ignored"];
  messagesTotal: number;
  nextManualSeq: number;
  nextMergeSeq: number;
};

export type ReviewAction =
  | { type: "SET_CUSTOMER_NAME"; tempId: string; name: string }
  | { type: "SET_CUSTOMER_PHONE"; tempId: string; phone: string }
  | {
      type: "SET_ITEM_PRODUCT";
      tempId: string;
      itemId: string;
      productId: number | null;
      productName: string | null;
    }
  | {
      type: "SET_ITEM_QTY";
      tempId: string;
      itemId: string;
      qtyInput: string;
    }
  | { type: "REMOVE_ITEM"; tempId: string; itemId: string }
  | {
      type: "ADD_MANUAL_ITEM";
      tempId: string;
      productId?: number | null;
      productName?: string | null;
      qty?: number;
    }
  | { type: "TOGGLE_ORDER_INCLUDE"; tempId: string }
  | { type: "TOGGLE_DUPLICATE_INCLUDE"; tempId: string }
  | { type: "MERGE_CUSTOMER_ORDERS"; customerKey: string }
  | { type: "UNMERGE_ORDER"; tempId: string };

export type EditableReviewSummary = ReviewSummary & {
  ordersExcluded: number;
  ordersExcludedManual: number;
};

export type MergeableCustomerGroup = {
  customerKey: string;
  displayName: string;
  orderTempIds: string[];
  orderCount: number;
  itemCount: number;
};

export type ApprovalBlocker = {
  orderTempId: string;
  orderLabel: string;
  reason: string;
};

export type ApprovalReadiness = {
  canApprove: boolean;
  includedOrdersCount: number;
  blockers: ApprovalBlocker[];
};

export type SaveAliasActionResult =
  | { ok: true; alias: string; productId: number }
  | { ok: false; code: string; message: string };

export const saveAliasInputSchema = z.object({
  productId: z.number().int().positive("Produk aktif wajib dipilih."),
  aliasText: z
    .string()
    .trim()
    .min(1, "Teks alias tidak boleh kosong.")
    .max(120, "Teks alias terlalu panjang (maksimal 120 karakter)."),
});

const CONFIDENCE_RANK: Record<MatchConfidence, number> = {
  tidak_dikenali: 0,
  rendah: 1,
  sedang: 2,
  tinggi: 3,
};

const REVIEW_ORDER_FLAGS: ReadonlySet<OrderFlag> = new Set([
  "needs_review",
  "no_items",
  "name_missing",
  "name_guessed",
]);

export function parsePositiveIntParam(raw: string): number | null {
  if (!/^[1-9]\d*$/.test(raw)) {
    return null;
  }
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export function mapSaveAliasError(
  error: unknown,
): Extract<SaveAliasActionResult, { ok: false }> {
  if (error instanceof AppError) {
    if (error.code === "ALIAS_CONFLICT") {
      return {
        ok: false,
        code: "ALIAS_CONFLICT",
        message:
          "Alias sudah dipakai produk lain. Editan Anda di halaman ini tetap aman.",
      };
    }
    return {
      ok: false,
      code: error.code,
      message: error.message,
    };
  }
  return {
    ok: false,
    code: "SAVE_ALIAS_FAILED",
    message: "Gagal menyimpan alias ke server. Silakan coba lagi.",
  };
}

function parseQtyInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) {
    return null;
  }
  const value = Number(trimmed);
  return Number.isInteger(value) && value >= 1 && value <= 999 ? value : null;
}

function computeCustomerKey(
  customerName: string,
  customerPhone: string | null,
): string | null {
  const normalizedName = normalize(customerName);
  if (normalizedName) {
    return normalizedName;
  }
  if (customerPhone) {
    const normalizedPhone = normalize(customerPhone);
    return normalizedPhone || null;
  }
  return null;
}

function syncOrderFlags(order: EditableOrder): OrderFlag[] {
  const flagSet = new Set<OrderFlag>(order.flags);
  if (order.customer_name.trim().length > 0) {
    flagSet.delete("name_missing");
  } else {
    flagSet.add("name_missing");
  }
  if (order.items.length === 0) {
    flagSet.add("no_items");
  } else {
    flagSet.delete("no_items");
  }
  if (
    order.items.some((item) => item.needs_review) ||
    order.customer_name.trim().length === 0 ||
    order.items.length === 0
  ) {
    flagSet.add("needs_review");
  } else {
    flagSet.delete("needs_review");
  }
  if (order.is_duplicate) {
    flagSet.add("duplicate");
  } else {
    flagSet.delete("duplicate");
  }
  return (
    [
      "needs_review",
      "duplicate",
      "no_items",
      "name_missing",
      "name_guessed",
    ] as const
  ).filter((flag) => flagSet.has(flag));
}

function toEditableOrder(order: ParsedOrder): EditableOrder {
  return {
    temp_id: order.temp_id,
    customer_name: order.customer_name ?? "",
    customer_phone: order.customer_phone,
    customer_key: order.customer_key,
    sent_at: order.sent_at,
    message_hashes: [...order.message_hashes],
    notes: [...order.notes],
    payment_hint: order.payment_hint,
    is_duplicate: order.is_duplicate,
    included: !order.is_duplicate,
    flags: [...order.flags],
    mergedFrom: null,
    items: order.items.map((item, idx) => ({
      id: `${order.temp_id}-item-${idx}`,
      raw_text: item.raw_text,
      name_text: item.name_text,
      qty: item.qty,
      qtyInput: item.qty === null ? "" : String(item.qty),
      product_id: item.product_id,
      product_name: item.product_name,
      confidence: item.confidence,
      productConfirmed: item.confidence === "tinggi" && item.product_id !== null,
      needs_review: item.needs_review,
      reason: item.reason,
      suggestions: item.suggestions.map((s) => ({ ...s })),
      isManual: false,
      isEdited: false,
    })),
  };
}

export function createInitialReviewState(data: ParsedJson): ReviewState {
  return {
    orders: data.orders.map(toEditableOrder),
    ignored: data.ignored.map((entry) => ({ ...entry })),
    messagesTotal: data.messages_total,
    nextManualSeq: 1,
    nextMergeSeq: 1,
  };
}

export function editableOrderNeedsReview(order: EditableOrder): boolean {
  if (!order.included) {
    return false;
  }
  if (order.customer_name.trim().length === 0 || order.items.length === 0) {
    return true;
  }
  if (order.items.some((item) => item.needs_review)) {
    return true;
  }
  return order.flags.some((flag) => REVIEW_ORDER_FLAGS.has(flag));
}

export function computeEditableSummary(
  state: ReviewState,
): EditableReviewSummary {
  let ordersIncluded = 0;
  let ordersExcluded = 0;
  let ordersExcludedManual = 0;
  let ordersExcludedDuplicates = 0;
  let ordersIncludedDuplicates = 0;
  let itemsNeedsReview = 0;
  let ordersNeedsReview = 0;
  let ordersDuplicate = 0;

  for (const order of state.orders) {
    if (order.is_duplicate) {
      ordersDuplicate += 1;
      if (order.included) {
        ordersIncluded += 1;
        ordersIncludedDuplicates += 1;
      } else {
        ordersExcluded += 1;
        ordersExcludedDuplicates += 1;
      }
    } else if (order.included) {
      ordersIncluded += 1;
    } else {
      ordersExcluded += 1;
      ordersExcludedManual += 1;
    }

    if (editableOrderNeedsReview(order)) {
      ordersNeedsReview += 1;
    }

    if (order.included) {
      for (const item of order.items) {
        if (item.needs_review) {
          itemsNeedsReview += 1;
        }
      }
    }
  }

  return {
    ordersTotal: state.orders.length,
    ordersIncluded,
    ordersExcluded,
    ordersExcludedManual,
    ordersExcludedDuplicates,
    ordersIncludedDuplicates,
    itemsNeedsReview,
    ordersNeedsReview,
    ordersDuplicate,
    ignoredTotal: state.ignored.length,
    messagesTotal: state.messagesTotal,
  };
}

export function filterEditableOrdersByTab(
  orders: readonly EditableOrder[],
  tab: Exclude<ReviewTabId, "ignored">,
): EditableOrder[] {
  if (tab === "all") {
    return [...orders];
  }
  if (tab === "duplicate") {
    return orders.filter((order) => order.is_duplicate);
  }
  return orders.filter((order) => editableOrderNeedsReview(order));
}

export function findMergeableCustomerGroups(
  orders: readonly EditableOrder[],
): MergeableCustomerGroup[] {
  const grouped = new Map<string, EditableOrder[]>();

  for (const order of orders) {
    if (!order.included || !order.customer_key) {
      continue;
    }
    const existing = grouped.get(order.customer_key);
    if (existing) {
      existing.push(order);
    } else {
      grouped.set(order.customer_key, [order]);
    }
  }

  const result: MergeableCustomerGroup[] = [];
  for (const [customerKey, group] of grouped) {
    if (group.length < 2) {
      continue;
    }
    const displayName =
      group.find((o) => o.customer_name.trim().length > 0)?.customer_name.trim() ??
      group.find((o) => o.customer_phone)?.customer_phone ??
      customerKey;
    result.push({
      customerKey,
      displayName,
      orderTempIds: group.map((o) => o.temp_id),
      orderCount: group.length,
      itemCount: group.reduce((acc, o) => acc + o.items.length, 0),
    });
  }
  return result;
}

function mergeItemsForCustomer(orders: readonly EditableOrder[]): EditableItem[] {
  const merged: EditableItem[] = [];

  for (const order of orders) {
    for (const item of order.items) {
      if (item.product_id !== null && item.qty !== null) {
        const matchIndex = merged.findIndex(
          (candidate) =>
            candidate.product_id === item.product_id && candidate.qty !== null,
        );
        if (matchIndex >= 0) {
          const existing = merged[matchIndex];
          const combinedQty = (existing.qty ?? 0) + item.qty;
          const validCombined = combinedQty >= 1 && combinedQty <= 999;
          const lowerConfidence =
            CONFIDENCE_RANK[item.confidence] <
            CONFIDENCE_RANK[existing.confidence]
              ? item.confidence
              : existing.confidence;
          const combinedRaw =
            existing.raw_text === item.raw_text
              ? existing.raw_text
              : `${existing.raw_text} + ${item.raw_text}`;
          const productConfirmed =
            existing.productConfirmed && item.productConfirmed;

          merged[matchIndex] = {
            ...existing,
            raw_text: combinedRaw,
            qty: validCombined ? combinedQty : null,
            qtyInput: String(combinedQty),
            confidence: lowerConfidence,
            productConfirmed,
            needs_review: !productConfirmed || !validCombined,
            isEdited: existing.isEdited || item.isEdited,
          };
          continue;
        }
      }
      merged.push({
        ...item,
        suggestions: item.suggestions.map((s) => ({ ...s })),
      });
    }
  }

  return merged;
}

function mergeOrderGroup(
  group: readonly EditableOrder[],
  mergeSeq: number,
): EditableOrder {
  const customerName =
    group.find((o) => o.customer_name.trim().length > 0)?.customer_name.trim() ??
    "";
  const customerPhone =
    group.find((o) => o.customer_phone !== null)?.customer_phone ?? null;
  const customerKey = group[0].customer_key;

  const sentTimestamps = group
    .map((o) => o.sent_at)
    .filter((value): value is string => value !== null)
    .sort((a, b) => new Date(a).getTime() - new Date(b).getTime());

  const seenNotes = new Set<string>();
  const notes: string[] = [];
  for (const order of group) {
    for (const note of order.notes) {
      const trimmed = note.trim();
      if (trimmed && !seenNotes.has(trimmed)) {
        seenNotes.add(trimmed);
        notes.push(trimmed);
      }
    }
  }

  const messageHashes = Array.from(
    new Set(group.flatMap((o) => o.message_hashes)),
  );
  const paymentHint = group.some((o) => o.payment_hint);
  const items = mergeItemsForCustomer(group);

  // Simpan snapshot asli (mendukung unmerge penuh meski digabung bertahap).
  const originals = group.flatMap((o) => (o.mergedFrom ? o.mergedFrom : [o]));

  const draft: EditableOrder = {
    temp_id: `merged-${mergeSeq}`,
    customer_name: customerName,
    customer_phone: customerPhone,
    customer_key: customerKey,
    sent_at: sentTimestamps[0] ?? null,
    message_hashes: messageHashes,
    notes,
    payment_hint: paymentHint,
    is_duplicate: false,
    included: true,
    flags: [],
    items,
    mergedFrom: originals,
  };

  return {
    ...draft,
    flags: syncOrderFlags(draft),
  };
}

export function reviewReducer(
  state: ReviewState,
  action: ReviewAction,
): ReviewState {
  switch (action.type) {
    case "SET_CUSTOMER_NAME": {
      const orders = state.orders.map((order) => {
        if (order.temp_id !== action.tempId) {
          return order;
        }
        const updated: EditableOrder = {
          ...order,
          customer_name: action.name,
          customer_key: computeCustomerKey(action.name, order.customer_phone),
          flags: order.flags.filter((flag) => flag !== "name_guessed"),
        };
        return { ...updated, flags: syncOrderFlags(updated) };
      });
      return { ...state, orders };
    }

    case "SET_CUSTOMER_PHONE": {
      const nextPhone = action.phone.trim().length > 0 ? action.phone : null;
      const orders = state.orders.map((order) => {
        if (order.temp_id !== action.tempId) {
          return order;
        }
        return {
          ...order,
          customer_phone: nextPhone,
          customer_key: computeCustomerKey(order.customer_name, nextPhone),
        };
      });
      return { ...state, orders };
    }

    case "SET_ITEM_PRODUCT": {
      const orders = state.orders.map((order) => {
        if (order.temp_id !== action.tempId) {
          return order;
        }
        const items = order.items.map((item) => {
          if (item.id !== action.itemId) {
            return item;
          }
          const productConfirmed = action.productId !== null;
          return {
            ...item,
            product_id: action.productId,
            product_name: action.productName,
            productConfirmed,
            needs_review: !productConfirmed || item.qty === null,
            isEdited: true,
          };
        });
        const updated = { ...order, items };
        return { ...updated, flags: syncOrderFlags(updated) };
      });
      return { ...state, orders };
    }

    case "SET_ITEM_QTY": {
      const parsedQty = parseQtyInput(action.qtyInput);
      const orders = state.orders.map((order) => {
        if (order.temp_id !== action.tempId) {
          return order;
        }
        const items = order.items.map((item) => {
          if (item.id !== action.itemId) {
            return item;
          }
          return {
            ...item,
            qty: parsedQty,
            qtyInput: action.qtyInput,
            needs_review: !item.productConfirmed || parsedQty === null,
            isEdited: true,
          };
        });
        const updated = { ...order, items };
        return { ...updated, flags: syncOrderFlags(updated) };
      });
      return { ...state, orders };
    }

    case "REMOVE_ITEM": {
      const orders = state.orders.map((order) => {
        if (order.temp_id !== action.tempId) {
          return order;
        }
        const items = order.items.filter((item) => item.id !== action.itemId);
        const updated = { ...order, items };
        return { ...updated, flags: syncOrderFlags(updated) };
      });
      return { ...state, orders };
    }

    case "ADD_MANUAL_ITEM": {
      const productId = action.productId ?? null;
      const productName = action.productName ?? null;
      const qty =
        action.qty !== undefined && action.qty >= 1 && action.qty <= 999
          ? action.qty
          : 1;
      const productConfirmed = productId !== null;
      const newItem: EditableItem = {
        id: `manual-${state.nextManualSeq}`,
        raw_text: "Ditambahkan manual",
        name_text: "",
        qty,
        qtyInput: String(qty),
        product_id: productId,
        product_name: productName,
        confidence: productConfirmed ? "tinggi" : "tidak_dikenali",
        productConfirmed,
        needs_review: !productConfirmed,
        reason: productConfirmed ? "exact_alias" : "no_match",
        suggestions: [],
        isManual: true,
        isEdited: true,
      };

      const orders = state.orders.map((order) => {
        if (order.temp_id !== action.tempId) {
          return order;
        }
        const updated = { ...order, items: [...order.items, newItem] };
        return { ...updated, flags: syncOrderFlags(updated) };
      });

      return {
        ...state,
        orders,
        nextManualSeq: state.nextManualSeq + 1,
      };
    }

    case "TOGGLE_ORDER_INCLUDE": {
      const orders = state.orders.map((order) => {
        if (order.temp_id !== action.tempId) {
          return order;
        }
        return { ...order, included: !order.included };
      });
      return { ...state, orders };
    }

    case "TOGGLE_DUPLICATE_INCLUDE": {
      const orders = state.orders.map((order) => {
        if (order.temp_id !== action.tempId || !order.is_duplicate) {
          return order;
        }
        return { ...order, included: !order.included };
      });
      return { ...state, orders };
    }

    case "MERGE_CUSTOMER_ORDERS": {
      const matching = state.orders.filter(
        (order) => order.included && order.customer_key === action.customerKey,
      );
      if (matching.length < 2) {
        return state;
      }

      const matchingIds = new Set(matching.map((o) => o.temp_id));
      const mergedOrder = mergeOrderGroup(matching, state.nextMergeSeq);
      const nextOrders: EditableOrder[] = [];
      let inserted = false;

      for (const order of state.orders) {
        if (matchingIds.has(order.temp_id)) {
          if (!inserted) {
            nextOrders.push(mergedOrder);
            inserted = true;
          }
          continue;
        }
        nextOrders.push(order);
      }

      return {
        ...state,
        orders: nextOrders,
        nextMergeSeq: state.nextMergeSeq + 1,
      };
    }

    case "UNMERGE_ORDER": {
      const targetIndex = state.orders.findIndex(
        (order) => order.temp_id === action.tempId && order.mergedFrom !== null,
      );
      if (targetIndex < 0) {
        return state;
      }
      const originals = state.orders[targetIndex].mergedFrom!;
      const nextOrders = [
        ...state.orders.slice(0, targetIndex),
        ...originals,
        ...state.orders.slice(targetIndex + 1),
      ];
      return { ...state, orders: nextOrders };
    }
  }
}

export function evaluateApprovalReadiness(
  orders: readonly EditableOrder[],
  activeCatalogMap: ReadonlyMap<number, ReviewProductOption>,
): ApprovalReadiness {
  const includedOrders = orders.filter((order) => order.included);
  const blockers: ApprovalBlocker[] = [];

  if (includedOrders.length === 0) {
    blockers.push({
      orderTempId: "batch",
      orderLabel: "Batch impor",
      reason: "Minimal 1 pesanan harus disertakan untuk disetujui.",
    });
    return {
      canApprove: false,
      includedOrdersCount: 0,
      blockers,
    };
  }

  for (const order of includedOrders) {
    const orderLabel =
      order.customer_name.trim() ||
      order.customer_phone ||
      `Pesanan ${order.temp_id}`;

    if (order.customer_name.trim().length === 0) {
      blockers.push({
        orderTempId: order.temp_id,
        orderLabel,
        reason: "Nama pelanggan wajib diisi.",
      });
    }

    if (order.items.length === 0) {
      blockers.push({
        orderTempId: order.temp_id,
        orderLabel,
        reason: "Minimal 1 item produk wajib ada pada pesanan.",
      });
      continue;
    }

    for (const item of order.items) {
      const itemLabel = item.product_name || item.raw_text;
      if (item.product_id === null || !activeCatalogMap.has(item.product_id)) {
        blockers.push({
          orderTempId: order.temp_id,
          orderLabel,
          reason: `Item "${itemLabel}" wajib memilih produk aktif dari katalog.`,
        });
      }
      if (
        item.qty === null ||
        !Number.isInteger(item.qty) ||
        item.qty < 1 ||
        item.qty > 999
      ) {
        blockers.push({
          orderTempId: order.temp_id,
          orderLabel,
          reason: `Jumlah item "${itemLabel}" harus bilangan bulat 1 sampai 999.`,
        });
      }
    }
  }

  return {
    canApprove: blockers.length === 0,
    includedOrdersCount: includedOrders.length,
    blockers,
  };
}

export function buildApprovedOrdersPayload(
  orders: readonly EditableOrder[],
): ApprovedOrderInput[] {
  return orders
    .filter((order) => order.included)
    .map((order) => {
      const trimmedPhone = order.customer_phone?.trim();
      return {
        customerName: order.customer_name.trim(),
        customerPhone: trimmedPhone ? trimmedPhone : null,
        notes: order.notes,
        messageHashes: order.message_hashes,
        items: order.items
          .filter((item) => item.product_id !== null && item.qty !== null)
          .map((item) => ({
            productId: item.product_id!,
            rawText: item.raw_text,
            qty: item.qty!,
            matchConfidence: item.confidence,
            needsReview: item.needs_review,
          })),
      };
    });
}

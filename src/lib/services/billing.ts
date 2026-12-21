import { and, asc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import {
  importBatches,
  importedMessages,
  orderItems,
  orders,
  poSessions,
  products,
} from "@/db/schema";
import { db } from "@/lib/db";
import { parsedJsonSchema } from "@/lib/domain/parser/schema";
import { AppError } from "@/lib/errors";
import { formatRupiah } from "@/lib/format";

export const paymentStatusSchema = z.enum(["belum", "dp", "lunas"]);
export type PaymentStatus = z.infer<typeof paymentStatusSchema>;

export const updatePaymentInputSchema = z.object({
  orderId: z.number().int().positive("ID pesanan tidak valid."),
  paymentStatus: paymentStatusSchema,
  paidAmount: z
    .number()
    .int("Jumlah dibayar harus bilangan bulat rupiah.")
    .min(0, "Jumlah dibayar tidak boleh negatif.")
    .optional(),
});

export type UpdatePaymentInput = z.infer<typeof updatePaymentInputSchema>;

export type BillingSessionInfo = {
  id: number;
  name: string;
  closesOn: string;
  deliveryOn: string | null;
};

export type ProductionOrderItemRow = {
  orderId: number;
  customerName: string;
  productId: number | null;
  productName: string | null;
  productUnit: string | null;
  rawText: string;
  qty: number;
};

export type ProductionProductGroup = {
  key: string;
  productId: number | null;
  productName: string;
  unit: string | null;
  totalQty: number;
  isDeletedProduct: boolean;
  customers: {
    orderId: number;
    customerName: string;
    qty: number;
  }[];
};

export type ProductionRecap = {
  products: ProductionProductGroup[];
  totalOrders: number;
  totalUnits: number;
};

export type BillingOrderItemRecord = {
  orderId: number;
  productId: number | null;
  productName: string | null;
  productUnit: string | null;
  rawText: string;
  qty: number;
  unitPriceSnapshot: number;
};

export type BillingOrderRecord = {
  id: number;
  customerName: string;
  customerPhone: string | null;
  notes: string | null;
  paymentStatus: PaymentStatus;
  paidAmount: number;
  paymentHint: boolean;
  items: BillingOrderItemRecord[];
};

export type BillingOrderView = {
  id: number;
  customerName: string;
  customerPhone: string | null;
  notes: string | null;
  paymentStatus: PaymentStatus;
  paidAmount: number;
  total: number;
  remaining: number;
  billingText: string;
  whatsAppUrl: string | null;
  paymentHint: boolean;
  items: {
    productName: string;
    unit: string | null;
    qty: number;
    unitPriceSnapshot: number;
    subtotal: number;
    isDeletedProduct: boolean;
  }[];
};

export type SessionBillingData = {
  session: BillingSessionInfo;
  orders: BillingOrderView[];
  summary: {
    ordersTotal: number;
    grandTotal: number;
    totalPaid: number;
    totalRemaining: number;
    unpaidCount: number;
    dpCount: number;
    paidCount: number;
  };
};

export type UpdatePaymentResult = {
  orderId: number;
  paymentStatus: PaymentStatus;
  paidAmount: number;
  total: number;
  remaining: number;
};

export type BillingStore = {
  findPoSession: (
    userId: string,
    poSessionId: number,
  ) => Promise<BillingSessionInfo | null>;
  listProductionItemRows: (
    userId: string,
    poSessionId: number,
  ) => Promise<ProductionOrderItemRow[]>;
  listSessionOrdersWithItems: (
    userId: string,
    poSessionId: number,
  ) => Promise<BillingOrderRecord[]>;
  findOrderWithItems: (
    userId: string,
    poSessionId: number,
    orderId: number,
  ) => Promise<BillingOrderRecord | null>;
  saveOrderPayment: (
    userId: string,
    orderId: number,
    paymentStatus: PaymentStatus,
    paidAmount: number,
  ) => Promise<void>;
};

export function calculateOrderBillingTotal(
  items: readonly { qty: number; unitPriceSnapshot: number }[],
): number {
  let total = 0;
  for (const item of items) {
    total += item.qty * item.unitPriceSnapshot;
  }
  return total;
}

export function calculateRemainingAmount(
  total: number,
  paidAmount: number,
): number {
  return total - paidAmount;
}

export function resolveValidatedPayment(
  status: PaymentStatus,
  paidAmountInput: number | undefined,
  orderTotal: number,
): { paymentStatus: PaymentStatus; paidAmount: number } {
  if (status === "belum") {
    if (paidAmountInput !== undefined && paidAmountInput !== 0) {
      throw new AppError(
        "INVALID_PAYMENT",
        "Status belum bayar wajib memiliki jumlah dibayar Rp 0.",
      );
    }
    return { paymentStatus: "belum", paidAmount: 0 };
  }

  if (status === "lunas") {
    return { paymentStatus: "lunas", paidAmount: orderTotal };
  }

  if (
    paidAmountInput === undefined ||
    !Number.isInteger(paidAmountInput) ||
    paidAmountInput <= 0 ||
    paidAmountInput >= orderTotal
  ) {
    throw new AppError(
      "INVALID_PAYMENT",
      `Status DP wajib memiliki jumlah dibayar lebih dari Rp 0 dan kurang dari total pesanan (${formatRupiah(orderTotal)}).`,
    );
  }

  return { paymentStatus: "dp", paidAmount: paidAmountInput };
}

function formatRupiahCompact(amount: number): string {
  return formatRupiah(amount).replace(/\s+/gu, "");
}

// Mengikuti format baku teks tagihan PRD 7.9 persis, termasuk penutup kontrak.
export function formatBillingText(input: {
  customerName: string;
  poSessionName: string;
  items: readonly {
    productName: string;
    qty: number;
    unitPriceSnapshot: number;
  }[];
  total: number;
  paidAmount: number;
}): string {
  const lines: string[] = [
    `Halo Kak ${input.customerName}, berikut rincian pesanan ${input.poSessionName}:`,
  ];

  for (const item of input.items) {
    const subtotal = item.qty * item.unitPriceSnapshot;
    lines.push(
      `- ${item.productName} x${item.qty} = ${formatRupiahCompact(subtotal)}`,
    );
  }

  lines.push(`Total: ${formatRupiahCompact(input.total)}`);

  if (input.paidAmount > 0) {
    lines.push(`Sudah dibayar: ${formatRupiahCompact(input.paidAmount)}`);
  }

  const remaining = calculateRemainingAmount(input.total, input.paidAmount);
  lines.push(`Sisa: ${formatRupiahCompact(remaining)}`);
  lines.push("Terima kasih 🙏");

  return lines.join("\n");
}

// Normalisasi nomor sesuai format resmi WhatsApp Click to Chat (digit internasional 8-15 digit).
export function normalizeWhatsAppNumber(phone: string | null): string | null {
  if (!phone) {
    return null;
  }
  let digits = phone.replace(/\D+/g, "");
  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  } else if (digits.startsWith("0")) {
    digits = `62${digits.slice(1)}`;
  }
  if (digits.startsWith("0") || digits.length < 8 || digits.length > 15) {
    return null;
  }
  return digits;
}

export function buildWhatsAppBillingUrl(
  phone: string | null,
  billingText: string,
): string | null {
  const digits = normalizeWhatsAppNumber(phone);
  if (!digits) {
    return null;
  }
  return `https://wa.me/${digits}?text=${encodeURIComponent(billingText)}`;
}

// Ekstrak hash pesan yang membawa payment_hint = true secara baca-saja (tidak mengubah status bayar).
export function extractPaymentHintHashes(parsedJson: unknown): Set<string> {
  const parsed = parsedJsonSchema.safeParse(parsedJson);
  if (!parsed.success) {
    return new Set();
  }
  const hintedHashes = new Set<string>();
  for (const order of parsed.data.orders) {
    if (!order.payment_hint) {
      continue;
    }
    for (const hash of order.message_hashes) {
      hintedHashes.add(hash);
    }
  }
  return hintedHashes;
}

export function resolveOrderPaymentHints(input: {
  importedMessages: readonly { orderId: number | null; messageHash: string }[];
  batchParsedJsons: readonly unknown[];
}): Set<number> {
  const hintedHashes = new Set<string>();
  for (const parsedJson of input.batchParsedJsons) {
    for (const hash of extractPaymentHintHashes(parsedJson)) {
      hintedHashes.add(hash);
    }
  }

  const hintedOrderIds = new Set<number>();
  if (hintedHashes.size === 0) {
    return hintedOrderIds;
  }

  for (const msg of input.importedMessages) {
    if (msg.orderId !== null && hintedHashes.has(msg.messageHash)) {
      hintedOrderIds.add(msg.orderId);
    }
  }
  return hintedOrderIds;
}

export function filterBillingOrders<
  T extends Pick<
    BillingOrderView,
    "customerName" | "customerPhone" | "paymentStatus"
  >,
>(
  ordersList: readonly T[],
  filterStatus: "all" | PaymentStatus,
  searchQuery: string,
): T[] {
  const query = searchQuery.trim().toLowerCase();
  const isPhoneLikeQuery = query.length > 0 && /^[\d+\s().-]+$/.test(query);
  const queryDigits = isPhoneLikeQuery ? query.replace(/\D+/g, "") : "";
  const queryIndoDigits = queryDigits.startsWith("0")
    ? `62${queryDigits.slice(1)}`
    : null;

  return ordersList.filter((order) => {
    if (filterStatus !== "all" && order.paymentStatus !== filterStatus) {
      return false;
    }
    if (!query) {
      return true;
    }
    if (order.customerName.toLowerCase().includes(query)) {
      return true;
    }
    if (!order.customerPhone) {
      return false;
    }
    if (order.customerPhone.toLowerCase().includes(query)) {
      return true;
    }
    if (queryDigits.length > 0) {
      const phoneDigits = order.customerPhone.replace(/\D+/g, "");
      const normalizedPhone = normalizeWhatsAppNumber(order.customerPhone);
      if (
        phoneDigits.includes(queryDigits) ||
        (normalizedPhone !== null && normalizedPhone.includes(queryDigits)) ||
        (queryIndoDigits !== null &&
          (phoneDigits.includes(queryIndoDigits) ||
            (normalizedPhone !== null &&
              normalizedPhone.includes(queryIndoDigits))))
      ) {
        return true;
      }
    }
    return false;
  });
}

export function aggregateProductionRecap(
  rows: readonly ProductionOrderItemRow[],
): ProductionRecap {
  const uniqueOrders = new Set<number>();
  const productGroups = new Map<
    string,
    {
      key: string;
      productId: number | null;
      productName: string;
      unit: string | null;
      totalQty: number;
      isDeletedProduct: boolean;
      customersByOrderId: Map<
        number,
        { orderId: number; customerName: string; qty: number }
      >;
    }
  >();

  let totalUnits = 0;

  for (const row of rows) {
    uniqueOrders.add(row.orderId);
    totalUnits += row.qty;

    const isDeletedProduct = row.productId === null || row.productName === null;
    const displayName = isDeletedProduct
      ? row.rawText.trim() || "Produk dihapus"
      : row.productName!;
    const key =
      row.productId !== null
        ? `product:${row.productId}`
        : `deleted:${displayName.toLowerCase()}`;

    let group = productGroups.get(key);
    if (!group) {
      group = {
        key,
        productId: row.productId,
        productName: displayName,
        unit: row.productUnit,
        totalQty: 0,
        isDeletedProduct,
        customersByOrderId: new Map(),
      };
      productGroups.set(key, group);
    }

    group.totalQty += row.qty;

    const existingCustomer = group.customersByOrderId.get(row.orderId);
    if (existingCustomer) {
      existingCustomer.qty += row.qty;
    } else {
      group.customersByOrderId.set(row.orderId, {
        orderId: row.orderId,
        customerName: row.customerName,
        qty: row.qty,
      });
    }
  }

  const sortedProducts: ProductionProductGroup[] = Array.from(
    productGroups.values(),
  )
    .map((group) => ({
      key: group.key,
      productId: group.productId,
      productName: group.productName,
      unit: group.unit,
      totalQty: group.totalQty,
      isDeletedProduct: group.isDeletedProduct,
      customers: Array.from(group.customersByOrderId.values()).sort((a, b) => {
        const nameCmp = a.customerName.localeCompare(b.customerName, "id-ID");
        return nameCmp !== 0 ? nameCmp : a.orderId - b.orderId;
      }),
    }))
    .sort((a, b) => {
      if (b.totalQty !== a.totalQty) {
        return b.totalQty - a.totalQty;
      }
      return a.productName.localeCompare(b.productName, "id-ID");
    });

  return {
    products: sortedProducts,
    totalOrders: uniqueOrders.size,
    totalUnits,
  };
}

export const drizzleBillingStore: BillingStore = {
  async findPoSession(userId, poSessionId) {
    const [row] = await db
      .select({
        id: poSessions.id,
        name: poSessions.name,
        closesOn: poSessions.closesOn,
        deliveryOn: poSessions.deliveryOn,
      })
      .from(poSessions)
      .where(
        and(eq(poSessions.userId, userId), eq(poSessions.id, poSessionId)),
      );
    return row ?? null;
  },

  async listProductionItemRows(userId, poSessionId) {
    return db
      .select({
        orderId: orders.id,
        customerName: orders.customerName,
        productId: orderItems.productId,
        productName: products.name,
        productUnit: products.unit,
        rawText: orderItems.rawText,
        qty: orderItems.qty,
      })
      .from(orders)
      .innerJoin(orderItems, eq(orderItems.orderId, orders.id))
      .leftJoin(products, eq(products.id, orderItems.productId))
      .where(
        and(eq(orders.userId, userId), eq(orders.poSessionId, poSessionId)),
      );
  },

  async listSessionOrdersWithItems(userId, poSessionId) {
    const orderRows = await db
      .select({
        id: orders.id,
        customerName: orders.customerName,
        customerPhone: orders.customerPhone,
        notes: orders.notes,
        paymentStatus: orders.paymentStatus,
        paidAmount: orders.paidAmount,
      })
      .from(orders)
      .where(
        and(eq(orders.userId, userId), eq(orders.poSessionId, poSessionId)),
      )
      .orderBy(asc(orders.customerName), asc(orders.id));

    if (orderRows.length === 0) {
      return [];
    }

    const orderIds = orderRows.map((row) => row.id);
    const [itemRows, messageRows, batchRows] = await Promise.all([
      db
        .select({
          orderId: orderItems.orderId,
          productId: orderItems.productId,
          productName: products.name,
          productUnit: products.unit,
          rawText: orderItems.rawText,
          qty: orderItems.qty,
          unitPriceSnapshot: orderItems.unitPriceSnapshot,
        })
        .from(orderItems)
        .leftJoin(products, eq(products.id, orderItems.productId))
        .where(inArray(orderItems.orderId, orderIds))
        .orderBy(asc(orderItems.id)),
      db
        .select({
          orderId: importedMessages.orderId,
          messageHash: importedMessages.messageHash,
        })
        .from(importedMessages)
        .where(
          and(
            eq(importedMessages.userId, userId),
            eq(importedMessages.poSessionId, poSessionId),
            inArray(importedMessages.orderId, orderIds),
          ),
        ),
      db
        .select({
          parsedJson: importBatches.parsedJson,
        })
        .from(importBatches)
        .where(
          and(
            eq(importBatches.userId, userId),
            eq(importBatches.poSessionId, poSessionId),
          ),
        ),
    ]);

    const hintedOrderIds = resolveOrderPaymentHints({
      importedMessages: messageRows,
      batchParsedJsons: batchRows.map((batch) => batch.parsedJson),
    });

    const itemsByOrderId = new Map<number, BillingOrderItemRecord[]>();
    for (const item of itemRows) {
      const existing = itemsByOrderId.get(item.orderId);
      if (existing) {
        existing.push(item);
      } else {
        itemsByOrderId.set(item.orderId, [item]);
      }
    }

    return orderRows.map((order) => ({
      ...order,
      paymentHint: hintedOrderIds.has(order.id),
      items: itemsByOrderId.get(order.id) ?? [],
    }));
  },

  async findOrderWithItems(userId, poSessionId, orderId) {
    const [order] = await db
      .select({
        id: orders.id,
        customerName: orders.customerName,
        customerPhone: orders.customerPhone,
        notes: orders.notes,
        paymentStatus: orders.paymentStatus,
        paidAmount: orders.paidAmount,
      })
      .from(orders)
      .where(
        and(
          eq(orders.userId, userId),
          eq(orders.poSessionId, poSessionId),
          eq(orders.id, orderId),
        ),
      );

    if (!order) {
      return null;
    }

    const itemRows = await db
      .select({
        orderId: orderItems.orderId,
        productId: orderItems.productId,
        productName: products.name,
        productUnit: products.unit,
        rawText: orderItems.rawText,
        qty: orderItems.qty,
        unitPriceSnapshot: orderItems.unitPriceSnapshot,
      })
      .from(orderItems)
      .leftJoin(products, eq(products.id, orderItems.productId))
      .where(eq(orderItems.orderId, order.id))
      .orderBy(asc(orderItems.id));

    return {
      ...order,
      paymentHint: false,
      items: itemRows,
    };
  },

  async saveOrderPayment(userId, orderId, paymentStatus, paidAmount) {
    await db
      .update(orders)
      .set({
        paymentStatus,
        paidAmount,
        updatedAt: new Date(),
      })
      .where(and(eq(orders.userId, userId), eq(orders.id, orderId)));
  },
};

export async function getProductionRecap(
  userId: string,
  poSessionId: number,
  store: BillingStore = drizzleBillingStore,
): Promise<{ session: BillingSessionInfo; recap: ProductionRecap } | null> {
  const session = await store.findPoSession(userId, poSessionId);
  if (!session) {
    return null;
  }

  const rows = await store.listProductionItemRows(userId, poSessionId);
  return {
    session,
    recap: aggregateProductionRecap(rows),
  };
}

export async function getSessionBilling(
  userId: string,
  poSessionId: number,
  store: BillingStore = drizzleBillingStore,
): Promise<SessionBillingData | null> {
  const session = await store.findPoSession(userId, poSessionId);
  if (!session) {
    return null;
  }

  const records = await store.listSessionOrdersWithItems(userId, poSessionId);
  let grandTotal = 0;
  let totalPaid = 0;
  let unpaidCount = 0;
  let dpCount = 0;
  let paidCount = 0;

  const billingOrders: BillingOrderView[] = records.map((order) => {
    const items = order.items.map((item) => {
      const isDeletedProduct =
        item.productId === null || item.productName === null;
      const productName = isDeletedProduct
        ? item.rawText.trim() || "Produk dihapus"
        : item.productName!;
      return {
        productName,
        unit: item.productUnit,
        qty: item.qty,
        unitPriceSnapshot: item.unitPriceSnapshot,
        subtotal: item.qty * item.unitPriceSnapshot,
        isDeletedProduct,
      };
    });

    const total = calculateOrderBillingTotal(items);
    const remaining = calculateRemainingAmount(total, order.paidAmount);

    grandTotal += total;
    totalPaid += order.paidAmount;
    if (order.paymentStatus === "lunas") {
      paidCount += 1;
    } else if (order.paymentStatus === "dp") {
      dpCount += 1;
    } else {
      unpaidCount += 1;
    }

    const billingText = formatBillingText({
      customerName: order.customerName,
      poSessionName: session.name,
      items,
      total,
      paidAmount: order.paidAmount,
    });

    return {
      id: order.id,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      notes: order.notes,
      paymentStatus: order.paymentStatus,
      paidAmount: order.paidAmount,
      total,
      remaining,
      billingText,
      whatsAppUrl: buildWhatsAppBillingUrl(order.customerPhone, billingText),
      paymentHint: Boolean(order.paymentHint),
      items,
    };
  });

  return {
    session,
    orders: billingOrders,
    summary: {
      ordersTotal: billingOrders.length,
      grandTotal,
      totalPaid,
      totalRemaining: calculateRemainingAmount(grandTotal, totalPaid),
      unpaidCount,
      dpCount,
      paidCount,
    },
  };
}

export async function updateOrderPayment(
  userId: string,
  poSessionId: number,
  rawInput: UpdatePaymentInput,
  store: BillingStore = drizzleBillingStore,
): Promise<UpdatePaymentResult> {
  const parsed = updatePaymentInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppError(
      "INVALID_PAYMENT",
      parsed.error.issues[0]?.message ?? "Data pembayaran tidak valid.",
    );
  }

  const order = await store.findOrderWithItems(
    userId,
    poSessionId,
    parsed.data.orderId,
  );
  if (!order) {
    throw new AppError("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.");
  }

  const total = calculateOrderBillingTotal(order.items);
  const validated = resolveValidatedPayment(
    parsed.data.paymentStatus,
    parsed.data.paidAmount,
    total,
  );

  await store.saveOrderPayment(
    userId,
    order.id,
    validated.paymentStatus,
    validated.paidAmount,
  );

  return {
    orderId: order.id,
    paymentStatus: validated.paymentStatus,
    paidAmount: validated.paidAmount,
    total,
    remaining: calculateRemainingAmount(total, validated.paidAmount),
  };
}

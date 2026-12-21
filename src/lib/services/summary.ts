import { and, eq } from "drizzle-orm";
import { orderItems, orders, poSessions, products } from "@/db/schema";
import { db } from "@/lib/db";

export type SessionSummaryOrder = {
  id: number;
  customerName: string;
  customerPhone: string | null;
  paymentStatus: "belum" | "dp" | "lunas";
  paidAmount: number;
  total: number;
  remaining: number;
  needsReview: boolean;
  isSimulation: boolean;
};

export type SessionSummaryTopProduct = {
  productId: number | null;
  productName: string;
  unit: string | null;
  totalQty: number;
  totalRevenue: number;
  isDeletedProduct: boolean;
};

export type SessionSummary = {
  poSessionId: number;
  ordersCount: number;
  itemsCount: number;
  totalRevenue: number;
  totalPaid: number;
  totalRemaining: number;
  paidOrdersCount: number;
  dpOrdersCount: number;
  unpaidOrdersCount: number;
  paidPercentage: number;
  orderList: SessionSummaryOrder[];
  production: {
    productName: string;
    qty: number;
    unit: string | null;
  }[];
  topProducts: SessionSummaryTopProduct[];
};

export type SummaryQueryRow = {
  orderId: number;
  customerName: string;
  customerPhone: string | null;
  paymentStatus: "belum" | "dp" | "lunas";
  paidAmount: number;
  isSimulation: boolean;
  productId: number | null;
  productName: string | null;
  productUnit: string | null;
  rawText: string | null;
  qty: number | null;
  price: number | null;
  needsReview: boolean | null;
};

export type SummaryStore = {
  hasPoSession: (userId: string, poSessionId: number) => Promise<boolean>;
  listSummaryRows: (
    userId: string,
    poSessionId: number,
  ) => Promise<SummaryQueryRow[]>;
};

export function emptySessionSummary(poSessionId: number): SessionSummary {
  return {
    poSessionId,
    ordersCount: 0,
    itemsCount: 0,
    totalRevenue: 0,
    totalPaid: 0,
    totalRemaining: 0,
    paidOrdersCount: 0,
    dpOrdersCount: 0,
    unpaidOrdersCount: 0,
    paidPercentage: 0,
    orderList: [],
    production: [],
    topProducts: [],
  };
}

export function computeSessionSummary(
  poSessionId: number,
  rows: readonly SummaryQueryRow[],
): SessionSummary {
  if (rows.length === 0) {
    return emptySessionSummary(poSessionId);
  }

  const orderMap = new Map<number, SessionSummaryOrder>();
  const productMap = new Map<string, SessionSummaryTopProduct>();

  let itemsCount = 0;
  let totalRevenue = 0;

  for (const row of rows) {
    if (!orderMap.has(row.orderId)) {
      orderMap.set(row.orderId, {
        id: row.orderId,
        customerName: row.customerName,
        customerPhone: row.customerPhone,
        paymentStatus: row.paymentStatus,
        paidAmount: row.paidAmount,
        total: 0,
        remaining: 0,
        needsReview: false,
        isSimulation: row.isSimulation,
      });
    }

    if (row.qty !== null && row.price !== null) {
      itemsCount += 1;
      const lineTotal = row.qty * row.price;
      totalRevenue += lineTotal;

      const order = orderMap.get(row.orderId)!;
      order.total += lineTotal;
      if (row.needsReview) {
        order.needsReview = true;
      }

      const isDeletedProduct =
        row.productId === null || row.productName === null;
      const productName = isDeletedProduct
        ? (row.rawText?.trim() || "Produk dihapus")
        : row.productName!;
      const key =
        row.productId !== null
          ? `product:${row.productId}`
          : `deleted:${productName.toLowerCase()}`;

      const existingProduct = productMap.get(key);
      if (existingProduct) {
        existingProduct.totalQty += row.qty;
        existingProduct.totalRevenue += lineTotal;
      } else {
        productMap.set(key, {
          productId: row.productId,
          productName,
          unit: row.productUnit,
          totalQty: row.qty,
          totalRevenue: lineTotal,
          isDeletedProduct,
        });
      }
    }
  }

  let totalPaid = 0;
  let paidOrdersCount = 0;
  let dpOrdersCount = 0;
  let unpaidOrdersCount = 0;

  const orderList: SessionSummaryOrder[] = [];
  for (const order of orderMap.values()) {
    order.remaining = order.total - order.paidAmount;
    totalPaid += order.paidAmount;

    if (order.paymentStatus === "lunas") {
      paidOrdersCount += 1;
    } else if (order.paymentStatus === "dp") {
      dpOrdersCount += 1;
    } else {
      unpaidOrdersCount += 1;
    }

    orderList.push(order);
  }

  orderList.sort((a, b) => {
    const cmp = a.customerName.localeCompare(b.customerName, "id-ID");
    return cmp !== 0 ? cmp : a.id - b.id;
  });

  const ordersCount = orderList.length;
  const totalRemaining = totalRevenue - totalPaid;
  // FR-55: % lunas dihitung dari jumlah pesanan berstatus lunas, bukan rasio rupiah.
  const paidPercentage =
    ordersCount === 0 ? 0 : Math.round((paidOrdersCount / ordersCount) * 100);

  const allProducts = Array.from(productMap.values());
  const topProducts = [...allProducts]
    .sort((a, b) => {
      if (b.totalQty !== a.totalQty) {
        return b.totalQty - a.totalQty;
      }
      return a.productName.localeCompare(b.productName, "id-ID");
    })
    .slice(0, 5);

  const production = [...allProducts]
    .map((product) => ({
      productName: product.productName,
      qty: product.totalQty,
      unit: product.unit,
    }))
    .sort((a, b) => a.productName.localeCompare(b.productName, "id-ID"));

  return {
    poSessionId,
    ordersCount,
    itemsCount,
    totalRevenue,
    totalPaid,
    totalRemaining,
    paidOrdersCount,
    dpOrdersCount,
    unpaidOrdersCount,
    paidPercentage,
    orderList,
    production,
    topProducts,
  };
}

export const drizzleSummaryStore: SummaryStore = {
  async hasPoSession(userId, poSessionId) {
    const [session] = await db
      .select({ id: poSessions.id })
      .from(poSessions)
      .where(
        and(eq(poSessions.userId, userId), eq(poSessions.id, poSessionId)),
      );
    return Boolean(session);
  },

  async listSummaryRows(userId, poSessionId) {
    return db
      .select({
        orderId: orders.id,
        customerName: orders.customerName,
        customerPhone: orders.customerPhone,
        paymentStatus: orders.paymentStatus,
        paidAmount: orders.paidAmount,
        isSimulation: orders.isSimulation,
        productId: orderItems.productId,
        productName: products.name,
        productUnit: products.unit,
        rawText: orderItems.rawText,
        qty: orderItems.qty,
        price: orderItems.unitPriceSnapshot,
        needsReview: orderItems.needsReview,
      })
      .from(orders)
      .leftJoin(orderItems, eq(orderItems.orderId, orders.id))
      .leftJoin(products, eq(products.id, orderItems.productId))
      .where(
        and(eq(orders.userId, userId), eq(orders.poSessionId, poSessionId)),
      );
  },
};

export async function getSessionSummary(
  userId: string,
  poSessionId: number,
  store: SummaryStore = drizzleSummaryStore,
): Promise<SessionSummary> {
  const exists = await store.hasPoSession(userId, poSessionId);
  if (!exists) {
    return emptySessionSummary(poSessionId);
  }

  const rows = await store.listSummaryRows(userId, poSessionId);
  return computeSessionSummary(poSessionId, rows);
}

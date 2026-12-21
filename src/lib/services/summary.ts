import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { orders, orderItems, poSessions, products } from "@/db/schema";

export type SessionSummary = {
  poSessionId: number;
  ordersCount: number;
  itemsCount: number;
  totalRevenue: number;
  orderList: {
    id: number;
    customerName: string;
    paymentStatus: "belum" | "dp" | "lunas";
    paidAmount: number;
    total: number;
    needsReview: boolean;
  }[];
  production: {
    productName: string;
    qty: number;
    unit: string | null;
  }[];
};

export async function getSessionSummary(
  userId: string,
  poSessionId: number,
): Promise<SessionSummary> {
  // Pastikan sesi milik user
  const [session] = await db
    .select({ id: poSessions.id })
    .from(poSessions)
    .where(and(eq(poSessions.userId, userId), eq(poSessions.id, poSessionId)));
  if (!session) {
    return {
      poSessionId,
      ordersCount: 0,
      itemsCount: 0,
      totalRevenue: 0,
      orderList: [],
      production: [],
    };
  }

  const rows = await db
    .select({
      orderId: orders.id,
      customerName: orders.customerName,
      paymentStatus: orders.paymentStatus,
      paidAmount: orders.paidAmount,
      productName: products.name,
      productUnit: products.unit,
      qty: orderItems.qty,
      price: orderItems.unitPriceSnapshot,
      needsReview: orderItems.needsReview,
    })
    .from(orders)
    .leftJoin(orderItems, eq(orderItems.orderId, orders.id))
    .leftJoin(products, eq(products.id, orderItems.productId))
    .where(and(eq(orders.userId, userId), eq(orders.poSessionId, poSessionId)));

  const orderMap = new Map<number, SessionSummary["orderList"][number]>();
  const prodMap = new Map<string, number>();
  let itemsCount = 0;
  let totalRevenue = 0;

  for (const r of rows) {
    if (!orderMap.has(r.orderId)) {
      orderMap.set(r.orderId, {
        id: r.orderId,
        customerName: r.customerName,
        paymentStatus: r.paymentStatus,
        paidAmount: r.paidAmount,
        total: 0,
        needsReview: false,
      });
    }
    if (r.qty != null && r.price != null) {
      itemsCount++;
      const lineTotal = r.qty * r.price;
      totalRevenue += lineTotal;
      const o = orderMap.get(r.orderId)!;
      o.total += lineTotal;
      if (r.needsReview) o.needsReview = true;

      const pname = r.productName ?? "(produk dihapus)";
      const key = `${pname}|${r.productUnit ?? ""}`;
      prodMap.set(key, (prodMap.get(key) ?? 0) + r.qty);
    }
  }

  const production = [...prodMap.entries()]
    .map(([key, qty]) => {
      const [productName, unit] = key.split("|");
      return { productName, qty, unit: unit || null };
    })
    .sort((a, b) => a.productName.localeCompare(b.productName));

  return {
    poSessionId,
    ordersCount: orderMap.size,
    itemsCount,
    totalRevenue,
    orderList: [...orderMap.values()].sort((a, b) =>
      a.customerName.localeCompare(b.customerName),
    ),
    production,
  };
}

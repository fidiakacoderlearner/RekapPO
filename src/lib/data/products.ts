import { and, asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { products, productAliases } from "@/db/schema";

export type ProductRow = {
  id: number;
  name: string;
  price: number;
  unit: string | null;
  isActive: boolean;
};

export async function listProducts(userId: string): Promise<ProductRow[]> {
  return db
    .select({
      id: products.id,
      name: products.name,
      price: products.price,
      unit: products.unit,
      isActive: products.isActive,
    })
    .from(products)
    .where(eq(products.userId, userId))
    .orderBy(asc(products.name));
}

export async function getProduct(userId: string, id: number) {
  const [row] = await db
    .select()
    .from(products)
    .where(and(eq(products.userId, userId), eq(products.id, id)));
  return row ?? null;
}

export async function getActiveCatalog(
  userId: string,
): Promise<{ id: number; name: string; aliases: string[] }[]> {
  const rows = await db
    .select({
      id: products.id,
      name: products.name,
      alias: productAliases.alias,
    })
    .from(products)
    .leftJoin(productAliases, eq(productAliases.productId, products.id))
    .where(and(eq(products.userId, userId), eq(products.isActive, true)))
    .orderBy(asc(products.name));

  const map = new Map<number, { id: number; name: string; aliases: string[] }>();
  for (const r of rows) {
    if (!map.has(r.id)) map.set(r.id, { id: r.id, name: r.name, aliases: [] });
    if (r.alias) map.get(r.id)!.aliases.push(r.alias);
  }
  return [...map.values()];
}

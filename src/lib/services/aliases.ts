import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { products, productAliases } from "@/db/schema";
import { AppError } from "@/lib/errors";
import { normalize } from "@/lib/domain/parser/normalize";

export async function addAlias(userId: string, productId: number, text: string) {
  const alias = normalize(text);
  if (!alias) throw new AppError("ALIAS_EMPTY", "Alias tidak boleh kosong.");

  const [product] = await db
    .select({ id: products.id })
    .from(products)
    .where(and(eq(products.userId, userId), eq(products.id, productId)));
  if (!product) throw new AppError("PRODUCT_NOT_FOUND", "Produk tidak ditemukan.");

  const [conflict] = await db
    .select({ id: productAliases.id })
    .from(productAliases)
    .where(and(eq(productAliases.userId, userId), eq(productAliases.alias, alias)));
  if (conflict) throw new AppError("ALIAS_CONFLICT", "Alias sudah dipakai produk lain.");

  const [row] = await db
    .insert(productAliases)
    .values({ userId, productId, alias })
    .returning();
  return row;
}

export async function listAliases(userId: string, productId: number) {
  return db
    .select()
    .from(productAliases)
    .where(and(eq(productAliases.userId, userId), eq(productAliases.productId, productId)));
}

export async function deleteAlias(userId: string, aliasId: number) {
  await db
    .delete(productAliases)
    .where(and(eq(productAliases.userId, userId), eq(productAliases.id, aliasId)));
}

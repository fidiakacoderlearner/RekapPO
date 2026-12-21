"use server";

import {
  type SaveAliasActionResult,
  mapSaveAliasError,
  saveAliasInputSchema,
} from "@/components/po/review-reducer";
import { requireUser } from "@/lib/data/auth";
import { getProduct } from "@/lib/data/products";
import { addAlias } from "@/lib/services/aliases";

export async function saveAliasAction(input: {
  productId: number;
  aliasText: string;
}): Promise<SaveAliasActionResult> {
  const user = await requireUser();

  const parsed = saveAliasInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "INVALID_INPUT",
      message:
        parsed.error.issues[0]?.message ?? "Data alias yang dikirim tidak valid.",
    };
  }

  const product = await getProduct(user.id, parsed.data.productId);
  if (!product || !product.isActive) {
    return {
      ok: false,
      code: "PRODUCT_INACTIVE",
      message:
        "Produk tidak ditemukan atau sedang nonaktif. Pilih produk aktif terlebih dahulu.",
    };
  }

  try {
    const created = await addAlias(
      user.id,
      parsed.data.productId,
      parsed.data.aliasText,
    );
    return {
      ok: true,
      alias: created.alias,
      productId: created.productId,
    };
  } catch (error) {
    return mapSaveAliasError(error);
  }
}

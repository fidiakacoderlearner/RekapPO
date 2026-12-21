"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  type SaveAliasActionResult,
  mapSaveAliasError,
  saveAliasInputSchema,
} from "@/components/po/review-reducer";
import { requireUser } from "@/lib/data/auth";
import { getProduct } from "@/lib/data/products";
import { AppError } from "@/lib/errors";
import { addAlias } from "@/lib/services/aliases";
import {
  type ApprovedOrderInput,
  approveImport,
  approvedOrdersPayloadSchema,
  discardImport,
} from "@/lib/services/orders";

export type BatchActionErrorResult = {
  ok: false;
  code: string;
  message: string;
};

const batchIdsSchema = z.object({
  poId: z.number().int().positive("ID sesi PO tidak valid."),
  batchId: z.number().int().positive("ID batch impor tidak valid."),
});

const approveImportActionSchema = batchIdsSchema.extend({
  orders: approvedOrdersPayloadSchema,
});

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

export async function approveImportAction(input: {
  poId: number;
  batchId: number;
  orders: ApprovedOrderInput[];
}): Promise<BatchActionErrorResult | never> {
  const user = await requireUser();

  const parsed = approveImportActionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "INVALID_INPUT",
      message:
        parsed.error.issues[0]?.message ??
        "Data pesanan persetujuan belum lengkap atau tidak valid.",
    };
  }

  let result: Awaited<ReturnType<typeof approveImport>>;
  try {
    result = await approveImport(
      user.id,
      parsed.data.batchId,
      parsed.data.orders,
      { expectedPoSessionId: parsed.data.poId },
    );
  } catch (error) {
    if (error instanceof AppError) {
      return { ok: false, code: error.code, message: error.message };
    }
    return {
      ok: false,
      code: "APPROVE_FAILED",
      message:
        "Gagal menyimpan pesanan ke database. Editan Anda tetap aman, silakan coba lagi.",
    };
  }

  revalidatePath("/dashboard");
  revalidatePath(`/po/${result.poSessionId}`);
  revalidatePath(`/po/${result.poSessionId}/production`);
  revalidatePath(`/po/${result.poSessionId}/billing`);
  revalidatePath(`/po/${result.poSessionId}/review/${parsed.data.batchId}`);

  redirect(
    `/po/${result.poSessionId}?approved=${result.ordersCreated}&skipped=${result.ordersSkippedDuplicate}`,
  );
}

export async function discardImportAction(input: {
  poId: number;
  batchId: number;
}): Promise<BatchActionErrorResult | never> {
  const user = await requireUser();

  const parsed = batchIdsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "INVALID_INPUT",
      message:
        parsed.error.issues[0]?.message ?? "Parameter batch tidak valid.",
    };
  }

  let result: Awaited<ReturnType<typeof discardImport>>;
  try {
    result = await discardImport(user.id, parsed.data.batchId, {
      expectedPoSessionId: parsed.data.poId,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return { ok: false, code: error.code, message: error.message };
    }
    return {
      ok: false,
      code: "DISCARD_FAILED",
      message: "Gagal membuang batch impor. Silakan coba lagi.",
    };
  }

  revalidatePath("/dashboard");
  revalidatePath(`/po/${result.poSessionId}`);
  revalidatePath(`/po/${result.poSessionId}/review/${parsed.data.batchId}`);

  redirect(`/po/${result.poSessionId}?discarded=1`);
}

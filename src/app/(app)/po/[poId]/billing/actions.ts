"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/data/auth";
import { AppError } from "@/lib/errors";
import {
  type PaymentStatus,
  type UpdatePaymentResult,
  updateOrderPayment,
  updatePaymentInputSchema,
} from "@/lib/services/billing";

export type UpdatePaymentActionResult =
  | { ok: true; data: UpdatePaymentResult }
  | { ok: false; code: string; message: string };

const updatePaymentActionSchema = updatePaymentInputSchema.extend({
  poId: z.number().int().positive("ID sesi PO tidak valid."),
});

export async function updatePaymentAction(input: {
  poId: number;
  orderId: number;
  paymentStatus: PaymentStatus;
  paidAmount?: number;
}): Promise<UpdatePaymentActionResult> {
  const user = await requireUser();

  const parsed = updatePaymentActionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "INVALID_PAYMENT",
      message:
        parsed.error.issues[0]?.message ?? "Data pembayaran tidak valid.",
    };
  }

  try {
    const result = await updateOrderPayment(user.id, parsed.data.poId, {
      orderId: parsed.data.orderId,
      paymentStatus: parsed.data.paymentStatus,
      paidAmount: parsed.data.paidAmount,
    });

    revalidatePath(`/po/${parsed.data.poId}/billing`);
    revalidatePath(`/po/${parsed.data.poId}`);
    revalidatePath("/dashboard");

    return { ok: true, data: result };
  } catch (error) {
    if (error instanceof AppError) {
      return { ok: false, code: error.code, message: error.message };
    }
    return {
      ok: false,
      code: "UPDATE_PAYMENT_FAILED",
      message: "Gagal memperbarui status pembayaran. Silakan coba lagi.",
    };
  }
}

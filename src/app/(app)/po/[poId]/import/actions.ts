"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/data/auth";
import { AppError } from "@/lib/errors";
import { stageImport } from "@/lib/services/import";
import {
  stageImportInputSchema,
  type StageImportActionState,
} from "./schema";

/**
 * Server Action untuk halaman `/po/[poId]/import`.
 *
 * Urutan penting: autentikasi → validasi Zod → panggil `stageImport` →
 * revalidasi → redirect ke halaman review. `stageImport` hanya membuat batch
 * `staged`; tidak ada pesanan yang tersimpan sebelum penjual menyetujui.
 */
export async function stageImportAction(
  _prevState: StageImportActionState,
  formData: FormData,
): Promise<StageImportActionState> {
  const user = await requireUser();

  const parsed = stageImportInputSchema.safeParse({
    poId: formData.get("poId") ?? "",
    rawText: formData.get("rawText") ?? "",
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Input chat tidak valid.",
    };
  }

  const { poId, rawText } = parsed.data;
  let batchId: number;
  try {
    const batch = await stageImport(user.id, poId, rawText);
    batchId = batch.id;
  } catch (error) {
    if (error instanceof AppError) {
      return { ok: false, message: error.message };
    }
    return {
      ok: false,
      message: "Gagal memproses chat. Silakan coba lagi.",
    };
  }

  revalidatePath(`/po/${poId}`);
  redirect(`/po/${poId}/review/${batchId}`);
}

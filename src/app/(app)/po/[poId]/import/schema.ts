import { REKAPPO_CONFIG } from "@/config/rekappo";
import { z } from "zod";

/**
 * Skema input Server Action `stageImportAction`.
 *
 * File ini sengaja dipisah dari `actions.ts`: berkas bertanda `"use server"`
 * hanya boleh mengekspor fungsi async, sedangkan skema ini juga dipakai tes
 * dan (jika diperlukan) komponen klien.
 */
export const stageImportInputSchema = z.object({
  poId: z
    .string({ error: "ID sesi PO tidak valid." })
    .trim()
    .regex(/^\d{1,9}$/, "ID sesi PO tidak valid.")
    .transform((value) => Number.parseInt(value, 10))
    .refine(
      (value) => Number.isSafeInteger(value) && value > 0,
      "ID sesi PO tidak valid.",
    ),
  rawText: z
    .string()
    .trim()
    .min(1, "Teks chat belum diisi.")
    .refine(
      (value) =>
        new TextEncoder().encode(value).length <= REKAPPO_CONFIG.maxPasteBytes,
      `Teks terlalu besar. Maksimal ${Math.round(REKAPPO_CONFIG.maxPasteBytes / 1024)} KB.`,
    ),
});

/** State yang dikembalikan action ke `useActionState`. */
export type StageImportActionState = {
  ok: boolean;
  message: string | null;
};

export const initialStageImportState: StageImportActionState = {
  ok: true,
  message: null,
};

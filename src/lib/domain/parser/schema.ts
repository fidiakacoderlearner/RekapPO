import { z } from "zod";

/**
 * Kontrak `parsed_json` parser (PRD 6.3). Kunci JSON memakai snake_case
 * persis; jangan dipetakan ke camelCase.
 */

export const matchConfidenceSchema = z.enum([
  "tinggi",
  "sedang",
  "rendah",
  "tidak_dikenali",
]);

export const itemReasonSchema = z.enum([
  "exact_alias",
  "fuzzy_match",
  "low_similarity",
  "no_match",
  "qty_missing",
  "ambiguous_pattern",
]);

export const orderFlagSchema = z.enum([
  "needs_review",
  "duplicate",
  "no_items",
  "name_missing",
  "name_guessed",
]);

export const ignoredReasonSchema = z.enum([
  "system_message",
  "seller_message",
  "media",
  "greeting",
  "not_item",
]);

const sha256Hex = /^[a-f0-9]{64}$/;

export const suggestionSchema = z.strictObject({
  product_id: z.number().int().positive(),
  score: z.number().min(0).max(1),
});

export const parsedItemSchema = z
  .strictObject({
    raw_text: z.string().min(1),
    name_text: z.string().min(1),
    qty: z.number().int().min(1).max(999).nullable(),
    product_id: z.number().int().positive().nullable(),
    product_name: z.string().min(1).nullable(),
    confidence: matchConfidenceSchema,
    needs_review: z.boolean(),
    reason: itemReasonSchema,
    suggestions: z.array(suggestionSchema).max(3),
  })
  .superRefine((item, ctx) => {
    // Aturan kontrak: needs_review selalu true bila confidence bukan tinggi
    // atau qty tidak diketahui.
    if (
      (item.confidence !== "tinggi" || item.qty === null) &&
      !item.needs_review
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["needs_review"],
        message: "needs_review harus true bila confidence bukan tinggi atau qty null",
      });
    }

    if (item.qty === null && item.reason !== "qty_missing" && item.reason !== "ambiguous_pattern") {
      ctx.addIssue({
        code: "custom",
        path: ["reason"],
        message: "qty null hanya boleh dengan reason qty_missing atau ambiguous_pattern",
      });
    }

    if (item.qty !== null && (item.reason === "qty_missing" || item.reason === "ambiguous_pattern")) {
      ctx.addIssue({
        code: "custom",
        path: ["qty"],
        message: "reason qty_missing/ambiguous_pattern memerlukan qty null",
      });
    }

    // confidence rendah/tidak_dikenali tidak memiliki produk terpilih.
    if (
      item.product_id === null &&
      (item.confidence === "tinggi" || item.confidence === "sedang")
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["product_id"],
        message: "confidence tinggi/sedang wajib memiliki product_id",
      });
    }

    if (item.product_id !== null && item.product_name === null) {
      ctx.addIssue({
        code: "custom",
        path: ["product_name"],
        message: "product_name wajib diisi bila product_id terisi",
      });
    }
  });

export const parsedOrderSchema = z.strictObject({
  temp_id: z.string().min(1),
  customer_name: z.string().min(1).nullable(),
  customer_phone: z.string().min(1).nullable(),
  customer_key: z.string().min(1).nullable(),
  sent_at: z.iso.datetime({ offset: true }).nullable(),
  message_hashes: z.array(z.string().regex(sha256Hex)).min(1),
  notes: z.array(z.string().min(1)),
  payment_hint: z.boolean(),
  is_duplicate: z.boolean(),
  flags: z.array(orderFlagSchema),
  items: z.array(parsedItemSchema),
});

export const ignoredEntrySchema = z.strictObject({
  text: z.string(),
  reason: ignoredReasonSchema,
});

export const parsedStatsSchema = z.strictObject({
  items_total: z.number().int().nonnegative(),
  items_tinggi: z.number().int().nonnegative(),
  items_sedang: z.number().int().nonnegative(),
  items_rendah: z.number().int().nonnegative(),
  items_tidak_dikenali: z.number().int().nonnegative(),
  orders_duplicate: z.number().int().nonnegative(),
});

export const parsedJsonSchema = z.strictObject({
  version: z.literal("1.0"),
  messages_total: z.number().int().nonnegative(),
  orders: z.array(parsedOrderSchema),
  ignored: z.array(ignoredEntrySchema),
  stats: parsedStatsSchema,
});

/** Tipe TypeScript keluaran parser (PRD 6.3). */
export type ParsedJson = z.infer<typeof parsedJsonSchema>;
export type ParsedOrder = z.infer<typeof parsedOrderSchema>;
export type ParsedItem = z.infer<typeof parsedItemSchema>;
export type MatchConfidence = z.infer<typeof matchConfidenceSchema>;
export type ItemReason = z.infer<typeof itemReasonSchema>;
export type OrderFlag = z.infer<typeof orderFlagSchema>;
export type IgnoredReason = z.infer<typeof ignoredReasonSchema>;

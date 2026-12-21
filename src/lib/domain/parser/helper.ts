import { createHash } from "crypto";
import { z } from "zod";
import { matchConfidenceSchema } from "./schema";

export function hash(input: string): string {
  return createHash("sha256").update(input).digest("hex");
}

export const ApprovedOrderInputSchema = z.object({
  customerName: z.string().min(1),
  customerPhone: z.string().nullable(),
  notes: z.array(z.string()).optional(),
  items: z.array(
    z.object({
      rawText: z.string(),
      productId: z.number().nullable(),
      qty: z.number().int().positive().max(999),
      unitPriceSnapshot: z.number().int().nonnegative(),
      matchConfidence: matchConfidenceSchema,
      needsReview: z.boolean(),
    }),
  ).min(1),
});

export type ApprovedOrderInput = z.infer<typeof ApprovedOrderInputSchema>;

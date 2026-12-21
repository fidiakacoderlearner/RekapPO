import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { importBatches, importedMessages, poSessions } from "@/db/schema";
import { AppError } from "@/lib/errors";
import { REKAPPO_CONFIG } from "@/config/rekappo";
import { parseChat } from "@/lib/domain/parser/order-parser";
import { hash } from "@/lib/domain/parser/helper";
import { getActiveCatalog } from "@/lib/data/products";

export async function stageImport(userId: string, poSessionId: number, rawText: string) {
  if (Buffer.byteLength(rawText, "utf8") > REKAPPO_CONFIG.maxPasteBytes)
    throw new AppError("PASTE_TOO_LARGE", "Teks terlalu besar.");

  const [session] = await db
    .select({ id: poSessions.id })
    .from(poSessions)
    .where(and(eq(poSessions.userId, userId), eq(poSessions.id, poSessionId)));
  if (!session) throw new AppError("SESSION_NOT_FOUND", "Sesi PO tidak ditemukan.");

  const catalog = await getActiveCatalog(userId);
  const existing = await db
    .select({ messageHash: importedMessages.messageHash })
    .from(importedMessages)
    .where(
      and(
        eq(importedMessages.userId, userId),
        eq(importedMessages.poSessionId, poSessionId),
      ),
    );

  const parsed = await parseChat(rawText, {
    sellerDisplayName: null,
    catalog,
    thresholds: {
      fuzzyUpper: REKAPPO_CONFIG.fuzzyUpper,
      fuzzyLower: REKAPPO_CONFIG.fuzzyLower,
    },
    units: REKAPPO_CONFIG.units,
    noteKeywords: REKAPPO_CONFIG.noteKeywords,
    paymentKeywords: REKAPPO_CONFIG.paymentKeywords,
    systemMessagePatterns: REKAPPO_CONFIG.systemMessagePatterns,
    existingHashes: new Set(existing.map((e) => e.messageHash)),
    hash,
  });

  const [batch] = await db
    .insert(importBatches)
    .values({
      userId,
      poSessionId,
      rawText,
      parsedJson: parsed,
      statsJson: parsed.stats,
      status: "staged",
    })
    .returning();

  return batch;
}

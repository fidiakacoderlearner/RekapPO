import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { importBatches, importedMessages } from "@/db/schema";
import { AppError } from "@/lib/errors";
import { REKAPPO_CONFIG } from "@/config/rekappo";
import { parseChat } from "@/lib/domain/parser/order-parser";
import { hash } from "@/lib/domain/parser/helper";
import { parsedJsonSchema } from "@/lib/domain/parser/schema";
import { getActiveCatalog } from "@/lib/data/products";
import { getPoSession } from "@/lib/data/po-sessions";

const MAX_KB = Math.round(REKAPPO_CONFIG.maxPasteBytes / 1024);

/**
 * Menyimpan hasil parsing chat sebagai batch `staged`.
 *
 * Catatan penting: fungsi ini TIDAK menulis `orders`/`orderItems`. Semua
 * pesanan baru dibuat setelah penjual menyetujui di halaman review (milik
 * Anggota 3). `rawText` sengaja disimpan hanya di sini dan dikosongkan saat
 * approve/discard.
 */
export async function stageImport(
  userId: string,
  poSessionId: number,
  rawText: string,
) {
  // Validasi server: jangan percaya input klien (FR-30).
  if (typeof rawText !== "string" || rawText.trim().length === 0) {
    throw new AppError("PASTE_EMPTY", "Teks chat kosong. Tempel pesan terlebih dahulu.");
  }
  if (Buffer.byteLength(rawText, "utf8") > REKAPPO_CONFIG.maxPasteBytes) {
    throw new AppError(
      "PASTE_TOO_LARGE",
      `Teks terlalu besar. Maksimal ${MAX_KB} KB.`,
    );
  }

  // Otorisasi: sesi PO harus milik penjual yang sedang login.
  const session = await getPoSession(userId, poSessionId);
  if (!session) {
    throw new AppError("SESSION_NOT_FOUND", "Sesi PO tidak ditemukan.");
  }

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

  // `ParseContext` murni: parser tetap deterministik karena seluruh input
  // datang dari katalog, konfigurasi, dan hash yang diinjeksikan.
  const parsed = parseChat(rawText, {
    // Belum ada pengaturan `sellerDisplayName` per penjual; pakai null.
    // TODO(permintaan ke Anggota 1): accessor userSettings untuk nilai per-user.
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
    existingHashes: new Set(existing.map((entry) => entry.messageHash)),
    hash,
  });

  // `parseChat` sudah memvalidasi dengan schema; parse ulang di sini sebagai
  // pagar kontrak sebelum data jsonb disimpan.
  const validated = parsedJsonSchema.parse(parsed);

  const [batch] = await db
    .insert(importBatches)
    .values({
      userId,
      poSessionId,
      rawText,
      parsedJson: validated,
      statsJson: validated.stats,
      status: "staged",
    })
    .returning();

  return batch;
}

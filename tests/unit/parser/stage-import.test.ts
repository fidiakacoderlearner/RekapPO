import { beforeEach, describe, expect, it, vi } from "vitest";
import { REKAPPO_CONFIG } from "@/config/rekappo";
import { stageImportInputSchema } from "@/app/(app)/po/[poId]/import/schema";
import { hash } from "@/lib/domain/parser/helper";
import { normalize } from "@/lib/domain/parser/normalize";
import { parsedJsonSchema } from "@/lib/domain/parser/schema";
import { AppError } from "@/lib/errors";

type SessionRow = {
  id: number;
  name: string;
  closesOn: string;
  deliveryOn: string | null;
  notes: string | null;
};

type InsertedBatch = {
  id: number;
  userId: string;
  poSessionId: number;
  rawText: string | null;
  parsedJson: unknown;
  statsJson: unknown;
  status: string;
};

const h = vi.hoisted(() => ({
  session: null as SessionRow | null,
  catalog: [] as { id: number; name: string; aliases: string[] }[],
  importedHashes: [] as { messageHash: string }[],
  inserted: [] as InsertedBatch[],
  nextBatchId: 1,
}));

// Data layer Anggota 1 dan DB ditiru: tes ini tidak menyentuh database bersama.
vi.mock("@/lib/data/po-sessions", () => ({
  getPoSession: async () => h.session,
}));

vi.mock("@/lib/data/products", () => ({
  getActiveCatalog: async () => h.catalog,
}));

vi.mock("@/lib/db", () => ({
  db: {
    select: () => ({
      from: () => ({
        where: async () => h.importedHashes,
      }),
    }),
    insert: () => ({
      values: (values: Omit<InsertedBatch, "id">) => ({
        returning: async () => {
          const row: InsertedBatch = { id: h.nextBatchId++, ...values };
          h.inserted.push(row);
          return [row];
        },
      }),
    }),
  },
}));

import { stageImport } from "@/lib/services/import";

const RAW_CHAT = "06/12/2026, 09:15 - Rina: 2x brownis coklat";
const USER_ID = "seller-1";
const PO_ID = 10;

beforeEach(() => {
  h.session = {
    id: PO_ID,
    name: "PO Uji",
    closesOn: "2026-12-20",
    deliveryOn: null,
    notes: null,
  };
  h.catalog = [
    {
      id: 1,
      name: "Brownies Coklat",
      aliases: ["brownies", "brownis coklat"],
    },
  ];
  h.importedHashes = [];
  h.inserted = [];
  h.nextBatchId = 1;
});

describe("stageImportInputSchema (validasi Server Action tanpa DB)", () => {
  it("menerima poId dari FormData berupa string", () => {
    const result = stageImportInputSchema.safeParse({
      poId: "10",
      rawText: "2 brownies",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({ poId: 10, rawText: "2 brownies" });
    }
  });

  it.each(["0", "-1", "abc", ""])("menolak poId %j", (poId) => {
    const result = stageImportInputSchema.safeParse({
      poId,
      rawText: "2 brownies",
    });

    expect(result.success).toBe(false);
  });

  it.each(["", "   \n\t"])("menolak teks kosong %j", (rawText) => {
    const result = stageImportInputSchema.safeParse({
      poId: "10",
      rawText,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toContain("belum diisi");
    }
  });

  it("menolak teks melebihi batas byte", () => {
    const result = stageImportInputSchema.safeParse({
      poId: "10",
      rawText: "a".repeat(REKAPPO_CONFIG.maxPasteBytes + 1),
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toContain("terlalu besar");
    }
  });
});

describe("stageImport (dengan data layer tiruan)", () => {
  it("menolak teks kosong sebelum mengakses data apa pun", async () => {
    await expect(stageImport(USER_ID, PO_ID, "   ")).rejects.toMatchObject({
      code: "PASTE_EMPTY",
    });
    expect(h.inserted).toHaveLength(0);
  });

  it("menolak teks terlalu besar", async () => {
    await expect(
      stageImport(USER_ID, PO_ID, "a".repeat(REKAPPO_CONFIG.maxPasteBytes + 1)),
    ).rejects.toMatchObject({ code: "PASTE_TOO_LARGE" });
    expect(h.inserted).toHaveLength(0);
  });

  it("menolak sesi PO yang bukan milik penjual", async () => {
    h.session = null;

    await expect(stageImport(USER_ID, PO_ID, RAW_CHAT)).rejects.toMatchObject({
      code: "SESSION_NOT_FOUND",
    });
    expect(h.inserted).toHaveLength(0);
  });

  it("membuat satu batch staged dan tidak menulis pesanan", async () => {
    const batch = await stageImport(USER_ID, PO_ID, RAW_CHAT);

    expect(batch).toMatchObject({
      id: 1,
      userId: USER_ID,
      poSessionId: PO_ID,
      rawText: RAW_CHAT,
      status: "staged",
    });
    expect(h.inserted).toHaveLength(1);

    const parsed = parsedJsonSchema.parse(h.inserted[0].parsedJson);
    expect(parsed.orders).toHaveLength(1);
    expect(parsed.orders[0].items[0]).toMatchObject({
      qty: 2,
      name_text: "brownis coklat",
      product_id: 1,
      confidence: "tinggi",
      reason: "exact_alias",
      needs_review: false,
    });
    expect(h.inserted[0].statsJson).toEqual(parsed.stats);
    expect(parsedJsonSchema.safeParse(h.inserted[0].parsedJson).success).toBe(
      true,
    );
  });

  it("memakai hash yang diinjeksikan dan menandai duplikat tanpa membuangnya", async () => {
    await stageImport(USER_ID, PO_ID, RAW_CHAT);
    const first = parsedJsonSchema.parse(h.inserted[0].parsedJson);
    const expectedHash = hash(
      `${normalize("Rina")}|2026-12-06T09:15:00+07:00|${normalize("2x brownis coklat")}`,
    );
    expect(first.orders[0].message_hashes[0]).toBe(expectedHash);

    h.importedHashes = [
      { messageHash: first.orders[0].message_hashes[0] ?? "" },
    ];
    await stageImport(USER_ID, PO_ID, RAW_CHAT);
    const second = parsedJsonSchema.parse(h.inserted[1].parsedJson);

    expect(second.orders).toHaveLength(1);
    expect(second.orders[0].is_duplicate).toBe(true);
    expect(second.orders[0].flags).toContain("duplicate");
    expect(second.stats.orders_duplicate).toBe(1);
  });

  it("deterministik untuk input dan konteks yang sama", async () => {
    await stageImport(USER_ID, PO_ID, RAW_CHAT);
    await stageImport(USER_ID, PO_ID, RAW_CHAT);

    expect(h.inserted[0].parsedJson).toEqual(h.inserted[1].parsedJson);
    expect(h.inserted[0].statsJson).toEqual(h.inserted[1].statsJson);
  });

  it("sellerDisplayName masih null: pesan dari nama penjual belum difilter", async () => {
    // Dokumentasi batas saat ini: wallpaper penjual belum diambil dari
    // userSettings (milik Anggota 1), jadi pesan tersebut tetap masuk order.
    await stageImport(USER_ID, PO_ID, "06/12/2026, 09:16 - Bu Sari: 2 brownies");
    const parsed = parsedJsonSchema.parse(h.inserted[0].parsedJson);

    expect(parsed.orders).toHaveLength(1);
  });

  it("melempar AppError, bukan Error biasa, untuk input invalid", async () => {
    const promise = stageImport(USER_ID, PO_ID, "");
    await expect(promise).rejects.toBeInstanceOf(AppError);
  });
});

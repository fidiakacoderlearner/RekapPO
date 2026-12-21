import { beforeEach, describe, expect, it, vi } from "vitest";
import { REKAPPO_CONFIG } from "@/config/rekappo";
import { AppError } from "@/lib/errors";

const h = vi.hoisted(() => ({
  redirects: [] as string[],
  revalidatedPaths: [] as string[],
  stageImportCalls: [] as { userId: string; poId: number; rawText: string }[],
  stageImportError: null as Error | null,
  batchId: 77,
}));

class MockRedirect extends Error {
  constructor(public readonly url: string) {
    super("MOCK_REDIRECT");
    this.name = "MockRedirect";
  }
}

// Tiruan: tes ini tidak memanggil Next.js runtime maupun database.
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    h.redirects.push(url);
    throw new MockRedirect(url);
  },
}));

vi.mock("next/cache", () => ({
  revalidatePath: (path: string) => {
    h.revalidatedPaths.push(path);
  },
}));

vi.mock("@/lib/data/auth", () => ({
  requireUser: async () => ({ id: "seller-1", name: "Bu Sari" }),
}));

vi.mock("@/lib/services/import", () => ({
  stageImport: async (
    userId: string,
    poId: number,
    rawText: string,
  ): Promise<{ id: number }> => {
    h.stageImportCalls.push({ userId, poId, rawText });
    if (h.stageImportError) throw h.stageImportError;
    return { id: h.batchId };
  },
}));

import { stageImportAction } from "@/app/(app)/po/[poId]/import/actions";

function makeFormData(values: Record<string, string>): FormData {
  const formData = new FormData();
  for (const [key, value] of Object.entries(values)) {
    formData.set(key, value);
  }
  return formData;
}

const initial = { ok: true, message: null };

beforeEach(() => {
  h.redirects = [];
  h.revalidatedPaths = [];
  h.stageImportCalls = [];
  h.stageImportError = null;
  h.batchId = 77;
});

describe("stageImportAction", () => {
  it("memvalidasi input, memanggil stageImport, lalu mengarahkan ke review", async () => {
    const formData = makeFormData({ poId: "10", rawText: "2 brownies" });

    await expect(stageImportAction(initial, formData)).rejects.toThrow(
      "MOCK_REDIRECT",
    );

    expect(h.stageImportCalls).toEqual([
      { userId: "seller-1", poId: 10, rawText: "2 brownies" },
    ]);
    expect(h.redirects).toEqual(["/po/10/review/77"]);
    expect(h.revalidatedPaths).toContain("/po/10");
  });

  it("menolak teks kosong dengan pesan Indonesia", async () => {
    const formData = makeFormData({ poId: "10", rawText: "   " });

    const state = await stageImportAction(initial, formData);

    expect(state.ok).toBe(false);
    expect(state.message).toContain("belum diisi");
    expect(h.stageImportCalls).toHaveLength(0);
    expect(h.redirects).toHaveLength(0);
  });

  it("menolak teks terlalu besar dengan pesan Indonesia", async () => {
    const formData = makeFormData({
      poId: "10",
      rawText: "a".repeat(REKAPPO_CONFIG.maxPasteBytes + 1),
    });

    const state = await stageImportAction(initial, formData);

    expect(state.ok).toBe(false);
    expect(state.message).toContain("terlalu besar");
    expect(h.stageImportCalls).toHaveLength(0);
  });

  it.each(["0", "-1", "abc"])(
    "menolak poId %j tanpa menyentuh stageImport",
    async (poId) => {
      const formData = makeFormData({ poId, rawText: "2 brownies" });

      const state = await stageImportAction(initial, formData);

      expect(state.ok).toBe(false);
      expect(state.message).toContain("ID sesi PO");
      expect(h.stageImportCalls).toHaveLength(0);
    },
  );

  it("meneruskan pesan AppError ke bentuk UI", async () => {
    h.stageImportError = new AppError(
      "SESSION_NOT_FOUND",
      "Sesi PO tidak ditemukan.",
    );
    const formData = makeFormData({ poId: "10", rawText: "2 brownies" });

    const state = await stageImportAction(initial, formData);

    expect(state).toEqual({
      ok: false,
      message: "Sesi PO tidak ditemukan.",
    });
    expect(h.redirects).toHaveLength(0);
  });

  it("menangani error tak terduga tanpa membocorkan detail internal", async () => {
    h.stageImportError = new Error("Connection timed out");
    const formData = makeFormData({ poId: "10", rawText: "2 brownies" });

    const state = await stageImportAction(initial, formData);

    expect(state.ok).toBe(false);
    expect(state.message).toBe("Gagal memproses chat. Silakan coba lagi.");
    expect(state.message).not.toContain("Connection timed out");
    expect(h.redirects).toHaveLength(0);
  });
});

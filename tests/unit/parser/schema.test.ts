import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ignoredReasonSchema,
  itemReasonSchema,
  orderFlagSchema,
  parsedJsonSchema,
} from "@/lib/domain/parser/schema";

const fixture = JSON.parse(
  readFileSync(
    new URL("../../fixtures/parsed-sample.json", import.meta.url),
    "utf8",
  ),
) as unknown;

describe("parsedJsonSchema", () => {
  it("menerima fixture parsed-sample.json", () => {
    const result = parsedJsonSchema.safeParse(fixture);

    if (!result.success) {
      throw new Error(result.error.message);
    }

    expect(result.data.version).toBe("1.0");
    expect(result.data.orders).toHaveLength(10);
    expect(result.data.stats.items_total).toBe(10);
  });

  it("mencakup semua reason item", () => {
    const data = parsedJsonSchema.parse(fixture);
    const reasons = new Set(
      data.orders.flatMap((order) => order.items.map((item) => item.reason)),
    );

    for (const reason of itemReasonSchema.options) {
      expect(reasons.has(reason)).toBe(true);
    }
  });

  it("mencakup semua flags pesanan", () => {
    const data = parsedJsonSchema.parse(fixture);
    const flags = new Set(data.orders.flatMap((order) => order.flags));

    for (const flag of orderFlagSchema.options) {
      expect(flags.has(flag)).toBe(true);
    }
  });

  it("mencakup semua reason baris diabaikan", () => {
    const data = parsedJsonSchema.parse(fixture);
    const reasons = new Set(data.ignored.map((entry) => entry.reason));

    for (const reason of ignoredReasonSchema.options) {
      expect(reasons.has(reason)).toBe(true);
    }
  });

  it("menolak needs_review false saat qty null", () => {
    const data = parsedJsonSchema.parse(fixture);
    const invalid = structuredClone(data);
    invalid.orders[0].items[0].qty = null;
    invalid.orders[0].items[0].needs_review = false;
    invalid.orders[0].items[0].reason = "qty_missing";

    expect(parsedJsonSchema.safeParse(invalid).success).toBe(false);
  });

  it("menolak hash yang bukan sha256 heksadesimal", () => {
    const data = parsedJsonSchema.parse(fixture);
    const invalid = structuredClone(data);
    invalid.orders[0].message_hashes = ["bukan-hash"];

    expect(parsedJsonSchema.safeParse(invalid).success).toBe(false);
  });
});

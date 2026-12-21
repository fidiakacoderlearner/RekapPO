import { describe, expect, it } from "vitest";
import {
  evaluateChats,
  formatReport,
} from "../../../scripts/parser-evaluate";

describe("parser-evaluate", () => {
  it("membaca minimal 30 chat fiktif", () => {
    const result = evaluateChats();
    expect(result.files.length).toBeGreaterThanOrEqual(30);
    expect(result.files.every((file) => file.endsWith(".txt"))).toBe(true);
  });

  it("lima kategori jumlahnya sama dengan total item", () => {
    const result = evaluateChats();
    const sum = [...result.counts.values()].reduce((a, b) => a + b, 0);
    expect(sum).toBe(result.totalItems);
  });

  it("tidak ada item tidak-tinggi yang needs_review=false", () => {
    const result = evaluateChats();
    expect(result.silentNonHighItems).toBe(0);
  });

  it("mencetak ringkasan yang valid", () => {
    const report = formatReport(evaluateChats());
    expect(report).toContain("=== Ringkasan Evaluasi Parser ===");
    expect(report).toContain("Sangat tinggi:");
    expect(report).toContain("Tidak dikenali:");
    expect(report).not.toContain("%%");
  });
});

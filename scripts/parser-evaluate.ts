#!/usr/bin/env node
// scripts/parser-evaluate.ts
import { readFileSync, readdirSync } from "fs";
import { join } from "path";
import { parseChat } from "../src/lib/domain/parser/order-parser";
import { hash } from "../src/lib/domain/parser/helper";

const FIXTURES_DIR = join(process.cwd(), "tests/fixtures");
const CATALOG = JSON.parse(readFileSync(join(FIXTURES_DIR, "catalog.json"), "utf-8"));

async function evaluate() {
  const dir = join(FIXTURES_DIR, "chats");
  const files = readdirSync(dir).filter((f) => f.endsWith(".txt"));

  console.log("Parser Evaluation Results");
  console.log("=========================");

  for (const file of files) {
    const rawText = readFileSync(join(dir, file), "utf-8");
    const result = await parseChat(rawText, {
      sellerDisplayName: "Penjual Test",
      catalog: CATALOG.map((p: { id: number; name: string }) => ({ id: p.id, name: p.name, aliases: [] })),
      thresholds: {
        fuzzyUpper: 0.85,
        fuzzyLower: 0.65,
      },
      units: [],
      noteKeywords: [],
      paymentKeywords: [],
      systemMessagePatterns: [],
      existingHashes: new Set<string>(),
      hash,
    });
    console.log(`File: ${file}`);
    console.log(`Orders: ${result.orders.length}`);
    console.log(`Items: ${result.orders.reduce((sum: number, o) => sum + o.items.length, 0)}`);
    console.log("---");
  }
}

evaluate().catch((err) => {
  console.error("Evaluation failed:", err);
  process.exit(1);
});
import fs from "node:fs";
import path from "node:path";
import { REKAPPO_CONFIG } from "@/config/rekappo";
import { hash } from "@/lib/domain/parser/helper";
import { parseChat } from "@/lib/domain/parser/order-parser";
import type { ParsedItem } from "@/lib/domain/parser/schema";
import type { CatalogProduct, ParseContext } from "@/lib/domain/parser/types";

/**
 * Evaluasi parser RekapPO (PRD 10 & B3).
 *
 * Skrip ini TIDAK memakai DB, Next.js, React, atau layanan pihak ketiga.
 * Korpus dibaca dari `tests/fixtures/chats/*.txt`, katalog statis dari
 * `tests/fixtures/catalog.json`, lalu setiap chat diparse dengan konteks yang
 * sama seperti `stageImport`. Output berupa distribusi lima kategori hasil
 * berdasarkan confidence/reason item — angka apa adanya, tanpa penyesuaian.
 */

type EvalCategory =
  | "sangat_tinggi"
  | "tinggi"
  | "sedang"
  | "rendah"
  | "tidak_dikenali";

type Example = {
  file: string;
  rawText: string;
  qty: number | null;
  productId: number | null;
  needsReview: boolean;
  reason: string;
};

const CATEGORY_LABELS: Record<EvalCategory, string> = {
  sangat_tinggi: "Sangat tinggi",
  tinggi: "Tinggi",
  sedang: "Sedang",
  rendah: "Rendah",
  tidak_dikenali: "Tidak dikenali",
};

const CATEGORY_NOTES: Record<EvalCategory, string> = {
  sangat_tinggi: "produk cocok persis (nama/alias), needs_review=false",
  tinggi: "confidence tinggi dengan alasan selain exact_alias",
  sedang: "cocok fuzzy di atas ambang atas, needs_review=true",
  rendah: "kemiripan rendah / tie-break, perlu dicek manual",
  tidak_dikenali: "produk tidak dikenali atau tidak ada item terdeteksi",
};

const CATEGORY_ORDER: EvalCategory[] = [
  "sangat_tinggi",
  "tinggi",
  "sedang",
  "rendah",
  "tidak_dikenali",
];

function classify(item: ParsedItem): EvalCategory {
  if (item.confidence === "tinggi") {
    return item.reason.includes("exact") ? "sangat_tinggi" : "tinggi";
  }
  if (item.confidence === "sedang") return "sedang";
  if (item.confidence === "rendah") return "rendah";
  return "tidak_dikenali";
}

function percent(count: number, total: number): string {
  if (total === 0) return "0.0%";
  return `${((count / total) * 100).toFixed(1)}%`;
}

function buildContext(): ParseContext {
  const catalogPath = path.join(
    process.cwd(),
    "tests/fixtures/catalog.json",
  );
  const rawCatalog = JSON.parse(fs.readFileSync(catalogPath, "utf8")) as {
    products: {
      id: number;
      name: string;
      aliases: string[];
      price?: number;
      unit?: string;
    }[];
  };

  const catalog: CatalogProduct[] = rawCatalog.products.map((product) => ({
    id: product.id,
    name: product.name,
    aliases: product.aliases,
  }));

  return {
    // Evaluasi tidak memakai userSettings; samakan dengan stageImport.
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
    existingHashes: new Set<string>(),
    hash,
  };
}

export function evaluateChats(chatsDir = path.join(process.cwd(), "tests/fixtures/chats")) {
  const ctx = buildContext();
  const files = fs
    .readdirSync(chatsDir)
    .filter((name) => name.endsWith(".txt"))
    .sort();

  const examples = new Map<EvalCategory, Example[]>(
    CATEGORY_ORDER.map((category) => [category, []]),
  );
  const counts = new Map<EvalCategory, number>(
    CATEGORY_ORDER.map((category) => [category, 0]),
  );

  let totalItems = 0;
  let needsReviewItems = 0;
  let silentNonHighItems = 0;
  let totalOrders = 0;
  let duplicateOrders = 0;

  for (const file of files) {
    const rawText = fs.readFileSync(path.join(chatsDir, file), "utf8");
    const parsed = parseChat(rawText, ctx);

    totalOrders += parsed.orders.length;
    duplicateOrders += parsed.stats.orders_duplicate;

    for (const order of parsed.orders) {
      for (const item of order.items) {
        const category = classify(item);
        counts.set(category, (counts.get(category) ?? 0) + 1);
        totalItems += 1;
        if (item.needs_review) needsReviewItems += 1;
        // `needs_review=false` hanya boleh untuk produk tinggi yang tepat.
        if (!item.needs_review && classify(item) !== "sangat_tinggi") {
          silentNonHighItems += 1;
        }

        const list = examples.get(category) ?? [];
        if (list.length < 2) {
          list.push({
            file,
            rawText: item.raw_text,
            qty: item.qty,
            productId: item.product_id,
            needsReview: item.needs_review,
            reason: item.reason,
          });
          examples.set(category, list);
        }
      }
    }
  }

  return {
    files,
    counts,
    examples,
    totalItems,
    totalOrders,
    duplicateOrders,
    needsReviewItems,
    silentNonHighItems,
  };
}

export function formatReport(result: ReturnType<typeof evaluateChats>): string {
  const lines: string[] = [];
  lines.push("=== Ringkasan Evaluasi Parser ===");
  lines.push(`Total chat diuji: ${result.files.length}`);
  lines.push(`Total pesanan terdeteksi: ${result.totalOrders}`);
  lines.push(`Total item terdeteksi: ${result.totalItems}`);
  lines.push("");

  for (const category of CATEGORY_ORDER) {
    const count = result.counts.get(category) ?? 0;
    lines.push(
      `${CATEGORY_LABELS[category]}: ${count} (${percent(count, result.totalItems)})`,
    );
    lines.push(`    - ${CATEGORY_NOTES[category]}`);
    const examples = result.examples.get(category) ?? [];
    for (const example of examples) {
      const qty = example.qty === null ? "?" : String(example.qty);
      const product = example.productId === null ? "-" : String(example.productId);
      lines.push(
        `      contoh: ${example.file} | "${example.rawText}" | qty=${qty} | produk=${product} | needs_review=${example.needsReview}`,
      );
    }
    lines.push("");
  }

  lines.push(
    `Item dengan needs_review: ${result.needsReviewItems} / ${result.totalItems}`,
  );
  lines.push(
    `Item tidak tinggi tapi needs_review=false (potensi salah diam): ${result.silentNonHighItems}`,
  );
  lines.push(
    `Pesanan duplikat terdeteksi dalam korpus: ${result.duplicateOrders}`,
  );
  return lines.join("\n");
}

function main(): void {
  const result = evaluateChats();
  process.stdout.write(`${formatReport(result)}\n`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)) {
  main();
}

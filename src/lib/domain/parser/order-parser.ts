import { clean, normalize } from "./normalize";
import { matchProduct } from "./product-matcher";
import { parsedJsonSchema } from "./schema";
import type {
  IgnoredReason,
  OrderFlag,
  ParsedItem,
  ParsedJson,
  ParsedOrder,
} from "./schema";
import type { MatchResult, ParseContext } from "./types";

/**
 * Parser chat RekapPO (PRD 7.3).
 *
 * Fungsi ini murni: tanpa DB, tanpa Next.js/React, tanpa jam sistem. Semua
 * input yang memengaruhi hasil datang dari `raw` dan `ctx` sehingga keluaran
 * deterministik.
 */

// Kata pengisi yang dibuang dari nama produk. Pemisah `dan/sama/sm` sudah
// dipecah lebih dulu, jadi tidak perlu ada di sini.
const FILLER_WORDS = [
  "terima kasih",
  "thank you",
  "makasih",
  "thanks",
  "selamat",
  "adminnya",
  "kakak",
  "admin",
  "tolong",
  "minta",
  "mbak",
  "mas",
  "bu",
  "pak",
  "kak",
  "min",
  "mau",
  "pingin",
  "pengen",
  "pesan",
  "pesen",
  "order",
  "po",
  "ya",
  "yah",
  "iya",
  "sih",
  "dong",
  "deh",
  "nih",
  "tuh",
  "tu",
  "halo",
  "hallo",
  "helo",
  "hai",
  "hi",
  "pagi",
  "siang",
  "sore",
  "malam",
  "aku",
  "saya",
  "kami",
  "kita",
  "gue",
  "gua",
  "aja",
  "saja",
  "juga",
  "buat",
  "untuk",
  "utk",
  "ka",
].sort((a, b) => b.length - a.length);

const MEDIA_MARKERS = [
  "media tidak disertakan",
  "media omitted",
  "image omitted",
  "video omitted",
  "audio omitted",
  "sticker omitted",
  "dokumen tidak disertakan",
  "gambar tidak disertakan",
];

const ANDROID_HEADER =
  /^(\d{1,2})\/(\d{1,2})\/(\d{2,4}),? (\d{1,2})[.:](\d{2}) - (.+?): (.*)$/;
const IOS_HEADER =
  /^\[(\d{1,2})\/(\d{1,2})\/(\d{2,4}),? (\d{1,2})[.:](\d{2})(?:[.:](\d{2}))?\] (.+?): (.*)$/;

type RawMessage = {
  sender: string | null;
  sentAt: string | null;
  content: string;
};

type HeaderMatch = {
  day: string;
  month: string;
  year: string;
  hour: string;
  minute: string;
  second: string;
  sender: string;
  content: string;
};

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function pad(value: number, length = 2): string {
  return String(value).padStart(length, "0");
}

function daysInMonth(month: number, year: number): number {
  if (month === 2) {
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    return leap ? 29 : 28;
  }
  return [31, 0, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1] ?? 0;
}

/**
 * Ubah tanggal/jam header menjadi ISO +07:00.
 *
 * Urutan hari/bulan tidak boleh dipakai untuk logika bisnis; fungsi ini
 * hanya informasi `sent_at`. Bila ambigu/tidak valid, hasilnya null.
 */
function toIsoTimestamp(
  dayRaw: string,
  monthRaw: string,
  yearRaw: string,
  hourRaw: string,
  minuteRaw: string,
  secondRaw: string | undefined,
): string | null {
  let day = Number(dayRaw);
  let month = Number(monthRaw);
  let year = Number(yearRaw);
  const hour = Number(hourRaw);
  const minute = Number(minuteRaw);
  const second = secondRaw === undefined ? 0 : Number(secondRaw);

  if (year < 100) year += year < 70 ? 2000 : 1900;

  // Format Indonesia umumnya DD/MM. Bila angka kedua > 12, tukar sebagai
  // fallback untuk ekspor berformat MM/DD.
  if (month > 12 && day <= 12) {
    const swap = day;
    day = month;
    month = swap;
  }

  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  if (day > daysInMonth(month, year)) return null;
  if (hour > 23 || minute > 59 || second > 59) return null;

  return `${pad(year, 4)}-${pad(month)}-${pad(day)}T${pad(hour)}:${pad(
    minute,
  )}:${pad(second)}+07:00`;
}

function parseHeader(line: string): HeaderMatch | null {
  const match = IOS_HEADER.exec(line) ?? ANDROID_HEADER.exec(line);
  if (!match) return null;

  if (match.length >= 9) {
    // iOS: [d/m/y, hh:mm(:ss)] sender: content
    return {
      day: match[1],
      month: match[2],
      year: match[3],
      hour: match[4],
      minute: match[5],
      second: match[6] ?? "0",
      sender: match[7],
      content: match[8],
    };
  }

  // Android: d/m/y, hh:mm - sender: content
  return {
    day: match[1],
    month: match[2],
    year: match[3],
    hour: match[4],
    minute: match[5],
    second: "0",
    sender: match[6],
    content: match[7],
  };
}

function segmentMessages(cleaned: string): {
  messages: RawMessage[];
  formatted: boolean;
} {
  const lines = cleaned.split("\n");
  const hasHeader = lines.some((line) => parseHeader(line) !== null);

  if (hasHeader) {
    const messages: RawMessage[] = [];
    let current: RawMessage | null = null;

    for (const line of lines) {
      const header = parseHeader(line);
      if (header) {
        if (current) messages.push(current);
        current = {
          sender: clean(header.sender),
          sentAt: toIsoTimestamp(
            header.day,
            header.month,
            header.year,
            header.hour,
            header.minute,
            header.second,
          ),
          content: header.content,
        };
        continue;
      }

      if (current) {
        current.content = current.content
          ? `${current.content}\n${line}`
          : line;
      }
      // Baris sebelum header pertama bukan pesan pelanggan; abaikan.
    }

    if (current) messages.push(current);
    return { messages, formatted: true };
  }

  // Mode teks bebas: blok dipisah baris kosong.
  const blocks = cleaned
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter((block) => block.length > 0);

  return {
    messages: blocks.map((content) => ({
      sender: null,
      sentAt: null,
      content,
    })),
    formatted: false,
  };
}

function isMedia(content: string): boolean {
  const normalized = normalize(content);
  if (!normalized) return true;
  return MEDIA_MARKERS.some((marker) => normalized.includes(marker));
}

function isSystemMessage(content: string, ctx: ParseContext): boolean {
  const haystack = normalize(content);
  return ctx.systemMessagePatterns.some((pattern) => {
    const needle = normalize(pattern);
    return needle.length > 0 && haystack.includes(needle);
  });
}

function isSellerMessage(
  sender: string | null,
  ctx: ParseContext,
): boolean {
  if (!sender || !ctx.sellerDisplayName) return false;
  const seller = normalize(ctx.sellerDisplayName);
  return seller.length > 0 && normalize(sender) === seller;
}

function hasKeyword(text: string, keywords: string[]): boolean {
  const haystack = normalize(text);
  return keywords.some((keyword) => {
    const needle = normalize(keyword);
    if (!needle) return false;
    return new RegExp(
      `(?:^|\\s)${escapeRegExp(needle)}(?:\\s|$)`,
      "u",
    ).test(haystack);
  });
}

function stripFillers(normalized: string): string {
  let result = ` ${normalized} `;
  for (const filler of FILLER_WORDS) {
    result = result.replace(
      new RegExp(`\\s${escapeRegExp(filler)}\\s`, "gu"),
      " ",
    );
  }
  return result.replace(/\s+/gu, " ").trim();
}

function splitItemSegments(line: string): string[] {
  return line
    .split(/[,;+&]|\b(?:dan|sama|sm)\b/gi)
    .map((segment) => clean(segment).trim())
    .filter((segment) => segment.length > 0);
}

function phoneFromSender(sender: string): string | null {
  const value = clean(sender).trim();
  if (!/^\+?[\d\s\-]{8,}$/.test(value)) return null;
  const digits = value.replace(/\D/g, "");
  if (digits.length < 8) return null;
  return value.startsWith("+") ? `+${digits}` : digits;
}

function unitPattern(ctx: ParseContext): string {
  const units = ctx.units
    .map(normalize)
    .filter((unit) => unit.length > 0)
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp);

  return units.length > 0 ? `(?:x|${units.join("|")})` : "x";
}

function makeItem(
  rawText: string,
  nameText: string,
  qty: number | null,
  match: MatchResult,
  reasonOverride?: ParsedItem["reason"],
): ParsedItem {
  const reason =
    reasonOverride ?? (qty === null ? "qty_missing" : match.reason);

  return {
    raw_text: rawText,
    name_text: nameText,
    qty,
    product_id: match.product_id,
    product_name: match.product_name,
    confidence: match.confidence,
    needs_review: qty === null || match.confidence !== "tinggi",
    reason,
    suggestions: match.suggestions,
  };
}

function extractItem(segment: string, ctx: ParseContext): ParsedItem | null {
  const rawText = clean(segment).trim();
  const stripped = stripFillers(normalize(rawText));
  if (!stripped) return null;

  // (a) Seluruh segmen persis nama/alias produk: lindungi produk berangka
  // dan produk tanpa jumlah. Quantity belum diketahui -> wajib review.
  const wholeMatch = matchProduct(stripped, ctx);
  if (wholeMatch.reason === "exact_alias") {
    return makeItem(rawText, stripped, null, wholeMatch, "qty_missing");
  }

  const unit = unitPattern(ctx);
  const front = new RegExp(
    `^(\\d{1,3})\\s*${unit}?\\s*([\\p{L}].*)$`,
    "u",
  ).exec(stripped);
  const back = new RegExp(
    `^([\\p{L}].*?)\\s*(?:x)?\\s*(\\d{1,3})\\s*${unit}?$`,
    "u",
  ).exec(stripped);

  let qty: number | null = null;
  let nameText = "";

  if (front) {
    qty = Number(front[1]);
    nameText = stripFillers(front[2]);
  } else if (back) {
    qty = Number(back[2]);
    nameText = stripFillers(back[1]);
  }

  if (qty !== null && qty >= 1 && qty <= 999 && nameText) {
    const match = matchProduct(nameText, ctx);
    return makeItem(rawText, nameText, qty, match);
  }

  // Angka di luar 1–999 atau pola aneh: jangan menebak diam-diam.
  const numbers = stripped.match(/\d+/g) ?? [];
  const outOfRange = numbers.some((value) => {
    const parsed = Number(value);
    return parsed < 1 || parsed > 999;
  });

  if (outOfRange) {
    const nameWithoutNumber = stripFillers(
      stripped.replace(/\b\d+\b/g, " ").replace(/\s+/gu, " ").trim(),
    );
    if (!nameWithoutNumber) return null;
    const match = matchProduct(nameWithoutNumber, ctx);
    return makeItem(rawText, nameWithoutNumber, null, match, "ambiguous_pattern");
  }

  if (qty !== null && (qty < 1 || qty > 999)) {
    const safeName = nameText || stripped;
    const match = matchProduct(safeName, ctx);
    return makeItem(rawText, safeName, null, match, "ambiguous_pattern");
  }

  return null;
}

function extractOrderMetadata(
  message: RawMessage,
  formatted: boolean,
  ctx: ParseContext,
): {
  customerName: string | null;
  customerPhone: string | null;
  customerKey: string | null;
  nameGuessed: boolean;
  itemLines: string[];
} {
  const lines = message.content
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  let customerName: string | null = null;
  let customerPhone: string | null = null;
  let nameGuessed = false;
  const itemLines = [...lines];

  // Nomor pengirim (format header) tetap disimpan sebagai telepon.
  if (message.sender) {
    customerPhone = phoneFromSender(message.sender);
    if (!customerPhone) customerName = clean(message.sender);
  }

  // "Nama:" / "Atas nama:" menimpa nama pengirim.
  const explicitNameIndex = lines.findIndex((line) =>
    /^(?:nama|atas\s+nama)\s*[:\-]\s*(.+)$/i.test(line),
  );
  if (explicitNameIndex >= 0) {
    const match = /^(?:nama|atas\s+nama)\s*[:\-]\s*(.+)$/i.exec(
      lines[explicitNameIndex],
    );
    if (match?.[1]) {
      customerName = clean(match[1]);
      itemLines.splice(itemLines.indexOf(lines[explicitNameIndex]), 1);
    }
  }

  // Heuristik mode teks bebas: baris pertama tanpa angka, <= 4 kata, dan
  // diikuti baris yang tampak item.
  if (!formatted && !customerName) {
    const firstLine = lines[0];
    if (firstLine) {
      const candidate = stripFillers(normalize(firstLine));
      const words = candidate.split(/\s+/).filter(Boolean);
      const nextLine = lines[1];
      const nextStripped = nextLine
        ? stripFillers(normalize(nextLine))
        : "";
      const nextLooksLikeItem =
        nextStripped.length > 0 &&
        (/\d/.test(nextStripped) ||
          matchProduct(nextStripped, ctx).reason === "exact_alias");

      if (
        explicitNameIndex < 0 &&
        candidate.length > 0 &&
        words.length > 0 &&
        words.length <= 4 &&
        !/\d/.test(firstLine) &&
        nextLooksLikeItem
      ) {
        customerName = clean(firstLine);
        nameGuessed = true;
        itemLines.splice(itemLines.indexOf(firstLine), 1);
      }
    }
  }

  const customerKey = customerName
    ? normalize(customerName) || null
    : customerPhone
      ? normalize(customerPhone) || null
      : null;

  return {
    customerName,
    customerPhone,
    customerKey,
    nameGuessed,
    itemLines,
  };
}

function computeStats(orders: ParsedOrder[]): ParsedJson["stats"] {
  const items = orders.flatMap((order) => order.items);
  return {
    items_total: items.length,
    items_tinggi: items.filter((item) => item.confidence === "tinggi").length,
    items_sedang: items.filter((item) => item.confidence === "sedang").length,
    items_rendah: items.filter((item) => item.confidence === "rendah").length,
    items_tidak_dikenali: items.filter(
      (item) => item.confidence === "tidak_dikenali",
    ).length,
    orders_duplicate: orders.filter((order) => order.is_duplicate).length,
  };
}

export function parseChat(raw: string, ctx: ParseContext): ParsedJson {
  const cleaned = clean(raw);
  const { messages, formatted } = segmentMessages(cleaned);

  const orders: ParsedOrder[] = [];
  const ignored: ParsedJson["ignored"] = [];
  const seenHashes = new Set<string>();

  messages.forEach((message, index) => {
    const content = clean(message.content).trim();

    if (isSellerMessage(message.sender, ctx)) {
      ignored.push({ text: content, reason: "seller_message" });
      return;
    }

    if (isSystemMessage(content, ctx)) {
      ignored.push({ text: content, reason: "system_message" });
      return;
    }

    if (isMedia(content)) {
      ignored.push({ text: content, reason: "media" });
      return;
    }

    const meta = extractOrderMetadata(message, formatted, ctx);
    const notes: string[] = [];
    const items: ParsedItem[] = [];
    let paymentHint = false;

    for (const line of meta.itemLines) {
      for (const segment of splitItemSegments(line)) {
        if (hasKeyword(segment, ctx.noteKeywords)) {
          notes.push(segment);
          continue;
        }

        if (hasKeyword(segment, ctx.paymentKeywords)) {
          paymentHint = true;
          continue;
        }

        const stripped = stripFillers(normalize(segment));
        if (!stripped) {
          ignored.push({ text: segment, reason: "greeting" });
          continue;
        }

        const item = extractItem(segment, ctx);
        if (!item) {
          ignored.push({ text: segment, reason: "not_item" });
          continue;
        }

        items.push(item);
      }
    }

    const hashInput = `${normalize(message.sender ?? "")}|${
      message.sentAt ?? ""
    }|${normalize(content)}`;
    const hash = ctx.hash(hashInput);
    const isDuplicate =
      ctx.existingHashes.has(hash) || seenHashes.has(hash);
    seenHashes.add(hash);

    const flagSet = new Set<OrderFlag>();
    if (items.some((item) => item.needs_review)) flagSet.add("needs_review");
    if (isDuplicate) flagSet.add("duplicate");
    if (items.length === 0) flagSet.add("no_items");
    if (!meta.customerName) {
      flagSet.add("name_missing");
      flagSet.add("needs_review");
    }
    if (meta.nameGuessed) flagSet.add("name_guessed");

    const flags: OrderFlag[] = (
      [
        "needs_review",
        "duplicate",
        "no_items",
        "name_missing",
        "name_guessed",
      ] as const
    ).filter((flag) => flagSet.has(flag));

    orders.push({
      temp_id: `m${index + 1}`,
      customer_name: meta.customerName,
      customer_phone: meta.customerPhone,
      customer_key: meta.customerKey,
      sent_at: message.sentAt,
      message_hashes: [hash],
      notes,
      payment_hint: paymentHint,
      is_duplicate: isDuplicate,
      flags,
      items,
    });
  });

  const result: ParsedJson = {
    version: "1.0",
    messages_total: messages.length,
    orders,
    ignored,
    stats: computeStats(orders),
  };

  return parsedJsonSchema.parse(result);
}

/** Alasan yang tersedia untuk baris diabaikan; diekspor untuk kebutuhan UI. */
export type ParserIgnoredReason = IgnoredReason;

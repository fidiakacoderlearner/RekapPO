import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { REKAPPO_CONFIG } from "@/config/rekappo";
import { normalize } from "@/lib/domain/parser/normalize";
import { parseChat } from "@/lib/domain/parser/order-parser";
import { parsedJsonSchema } from "@/lib/domain/parser/schema";
import { AppError } from "@/lib/errors";
import {
  buildCatalogMap,
  reviewCatalogSchema,
} from "@/components/po/review-helpers";
import { ReviewWorkspace } from "@/components/po/review-workspace";
import {
  buildApprovedOrdersPayload,
  computeEditableSummary,
  createInitialReviewState,
  evaluateApprovalReadiness,
  findMergeableCustomerGroups,
  mapSaveAliasError,
  parsePositiveIntParam,
  reviewReducer,
  saveAliasInputSchema,
} from "@/components/po/review-reducer";

const parsedSampleRaw = JSON.parse(
  readFileSync(
    new URL("../../fixtures/parsed-sample.json", import.meta.url),
    "utf8",
  ),
) as unknown;

const catalogRaw = JSON.parse(
  readFileSync(
    new URL("../../fixtures/catalog.json", import.meta.url),
    "utf8",
  ),
) as unknown;

const sample = parsedJsonSchema.parse(parsedSampleRaw);
const catalog = reviewCatalogSchema.parse(catalogRaw);
const catalogMap = buildCatalogMap(catalog.products);

const sha256 = (input: string) =>
  createHash("sha256").update(input, "utf8").digest("hex");

describe("parsePositiveIntParam", () => {
  it("menerima string bilangan bulat positif valid", () => {
    expect(parsePositiveIntParam("1")).toBe(1);
    expect(parsePositiveIntParam("245")).toBe(245);
  });

  it("menolak nol, negatif, pecahan, teks, atau angka tidak aman", () => {
    expect(parsePositiveIntParam("0")).toBeNull();
    expect(parsePositiveIntParam("-5")).toBeNull();
    expect(parsePositiveIntParam("1.5")).toBeNull();
    expect(parsePositiveIntParam("12abc")).toBeNull();
    expect(parsePositiveIntParam("")).toBeNull();
    expect(parsePositiveIntParam("99999999999999999999")).toBeNull();
  });
});

describe("reviewReducer edit dasar (FR-41)", () => {
  it("menginisialisasi duplikat sebagai dikecualikan dan non-duplikat sebagai disertakan", () => {
    const state = createInitialReviewState(sample);
    const rina = state.orders.find((o) => o.temp_id === "m1")!;
    const gita = state.orders.find((o) => o.temp_id === "m7")!;

    expect(rina.included).toBe(true);
    expect(gita.included).toBe(false);
    expect(state.orders).toHaveLength(10);
  });

  it("mengganti produk (termasuk lewat klik chip saran) dan memperbarui status review", () => {
    const initial = createInitialReviewState(sample);
    const sariItemId = initial.orders.find((o) => o.temp_id === "m3")!.items[0]
      .id;

    const next = reviewReducer(initial, {
      type: "SET_ITEM_PRODUCT",
      tempId: "m3",
      itemId: sariItemId,
      productId: 7,
      productName: "Pisang Bakar Coklat",
    });

    const updatedItem = next.orders.find((o) => o.temp_id === "m3")!.items[0];
    expect(updatedItem.product_id).toBe(7);
    expect(updatedItem.product_name).toBe("Pisang Bakar Coklat");
    expect(updatedItem.needs_review).toBe(false);
    expect(updatedItem.isEdited).toBe(true);
  });

  it("memvalidasi perubahan jumlah dalam rentang 1 sampai 999", () => {
    const initial = createInitialReviewState(sample);
    const ekaItemId = initial.orders.find((o) => o.temp_id === "m5")!.items[0]
      .id;

    const validState = reviewReducer(initial, {
      type: "SET_ITEM_QTY",
      tempId: "m5",
      itemId: ekaItemId,
      qtyInput: "3",
    });
    const validItem = validState.orders.find((o) => o.temp_id === "m5")!
      .items[0];
    expect(validItem.qty).toBe(3);
    expect(validItem.qtyInput).toBe("3");
    expect(validItem.needs_review).toBe(false);

    const outOfRange = reviewReducer(validState, {
      type: "SET_ITEM_QTY",
      tempId: "m5",
      itemId: ekaItemId,
      qtyInput: "1000",
    });
    const invalidItem = outOfRange.orders.find((o) => o.temp_id === "m5")!
      .items[0];
    expect(invalidItem.qty).toBeNull();
    expect(invalidItem.qtyInput).toBe("1000");
    expect(invalidItem.needs_review).toBe(true);

    const zeroQty = reviewReducer(validState, {
      type: "SET_ITEM_QTY",
      tempId: "m5",
      itemId: ekaItemId,
      qtyInput: "0",
    });
    expect(zeroQty.orders.find((o) => o.temp_id === "m5")!.items[0].qty).toBeNull();
  });

  it("mengubah nama pelanggan, memperbarui customer_key, dan membersihkan flag nama", () => {
    const initial = createInitialReviewState(sample);

    const next = reviewReducer(initial, {
      type: "SET_CUSTOMER_NAME",
      tempId: "m8",
      name: "  Nadia Putri ",
    });

    const m8 = next.orders.find((o) => o.temp_id === "m8")!;
    expect(m8.customer_name).toBe("  Nadia Putri ");
    expect(m8.customer_key).toBe("nadia putri");
    expect(m8.flags).not.toContain("name_missing");

    // Mengubah nama pada m9 (name_guessed) membersihkan flag name_guessed
    const editedGuessed = reviewReducer(next, {
      type: "SET_CUSTOMER_NAME",
      tempId: "m9",
      name: "Irfan Hakim",
    });
    expect(
      editedGuessed.orders.find((o) => o.temp_id === "m9")!.flags,
    ).not.toContain("name_guessed");

    // Mengosongkan nama kembali pada m8 mengembalikan name_missing & customer_key ke nomor
    const cleared = reviewReducer(editedGuessed, {
      type: "SET_CUSTOMER_NAME",
      tempId: "m8",
      name: "   ",
    });
    const m8Cleared = cleared.orders.find((o) => o.temp_id === "m8")!;
    expect(m8Cleared.flags).toContain("name_missing");
    expect(m8Cleared.customer_key).toBe("6281234567890");
  });

  it("mengubah nomor WhatsApp pelanggan, menyinkronkan customer_key saat nama kosong, dan mengirimnya ke payload", () => {
    const initial = createInitialReviewState(sample);

    // Pesanan m1 punya nama "Rina" -> customer_key tetap dari nama, nomor ikut masuk payload
    const withPhone = reviewReducer(initial, {
      type: "SET_CUSTOMER_PHONE",
      tempId: "m1",
      phone: " 0812-3456-7890 ",
    });
    const m1 = withPhone.orders.find((o) => o.temp_id === "m1")!;
    expect(m1.customer_phone).toBe(" 0812-3456-7890 ");
    expect(m1.customer_key).toBe("rina");

    const payload = buildApprovedOrdersPayload(withPhone.orders);
    expect(payload[0].customerPhone).toBe("0812-3456-7890");

    // Pesanan m8 tanpa nama -> customer_key diperbarui dari nomor baru
    const m8Updated = reviewReducer(withPhone, {
      type: "SET_CUSTOMER_PHONE",
      tempId: "m8",
      phone: "+62 856 9999 0000",
    });
    expect(m8Updated.orders.find((o) => o.temp_id === "m8")!.customer_key).toBe(
      "62 856 9999 0000",
    );

    // Mengosongkan nomor mengembalikan customer_phone = null
    const clearedPhone = reviewReducer(m8Updated, {
      type: "SET_CUSTOMER_PHONE",
      tempId: "m1",
      phone: "   ",
    });
    expect(
      clearedPhone.orders.find((o) => o.temp_id === "m1")!.customer_phone,
    ).toBeNull();
    expect(
      buildApprovedOrdersPayload(clearedPhone.orders)[0].customerPhone,
    ).toBeNull();
  });

  it("menambah item manual pada pesanan tanpa item dan menghapus item kembali", () => {
    const initial = createInitialReviewState(sample);

    const added = reviewReducer(initial, {
      type: "ADD_MANUAL_ITEM",
      tempId: "m8",
    });
    const m8AfterAdd = added.orders.find((o) => o.temp_id === "m8")!;
    expect(m8AfterAdd.items).toHaveLength(1);
    expect(m8AfterAdd.items[0].isManual).toBe(true);
    expect(m8AfterAdd.items[0].name_text).toBe("");
    expect(m8AfterAdd.items[0].qty).toBe(1);
    expect(m8AfterAdd.flags).not.toContain("no_items");

    const removed = reviewReducer(added, {
      type: "REMOVE_ITEM",
      tempId: "m8",
      itemId: m8AfterAdd.items[0].id,
    });
    const m8AfterRemove = removed.orders.find((o) => o.temp_id === "m8")!;
    expect(m8AfterRemove.items).toHaveLength(0);
    expect(m8AfterRemove.flags).toContain("no_items");
  });

  it("menyertakan dan mengecualikan kembali pesanan duplikat", () => {
    const initial = createInitialReviewState(sample);

    const included = reviewReducer(initial, {
      type: "TOGGLE_DUPLICATE_INCLUDE",
      tempId: "m7",
    });
    expect(computeEditableSummary(included).ordersIncluded).toBe(10);

    const excludedAgain = reviewReducer(included, {
      type: "TOGGLE_DUPLICATE_INCLUDE",
      tempId: "m7",
    });
    expect(computeEditableSummary(excludedAgain).ordersIncluded).toBe(9);
  });
});

describe("gabung pesanan pelanggan sama dan batalkan penggabungan (FR-44)", () => {
  it("menemukan kelompok customer_key sama, menjumlahkan qty produk sama, menyatukan catatan/hash/payment_hint, dan bisa dibatalkan", () => {
    const base = createInitialReviewState(sample);
    // Jadikan m2 (Budi) memakai nama "Rina" dan produk sama dengan m1 (Brownies Coklat)
    let state = reviewReducer(base, {
      type: "SET_CUSTOMER_NAME",
      tempId: "m2",
      name: "Rina",
    });
    const m2ItemId = state.orders.find((o) => o.temp_id === "m2")!.items[0].id;
    state = reviewReducer(state, {
      type: "SET_ITEM_PRODUCT",
      tempId: "m2",
      itemId: m2ItemId,
      productId: 1,
      productName: "Brownies Coklat",
    });
    // Tambahkan catatan duplikat + catatan baru pada m2 untuk uji deduplikasi notes
    state = {
      ...state,
      orders: state.orders.map((o) =>
        o.temp_id === "m2"
          ? {
              ...o,
              notes: ["Alamat: gg mawar no 4", "Tanpa kacang"],
              payment_hint: false,
            }
          : o,
      ),
    };

    const groups = findMergeableCustomerGroups(state.orders);
    expect(groups).toHaveLength(1);
    expect(groups[0].customerKey).toBe("rina");
    expect(groups[0].orderTempIds).toEqual(["m1", "m2"]);

    const mergedState = reviewReducer(state, {
      type: "MERGE_CUSTOMER_ORDERS",
      customerKey: "rina",
    });

    expect(mergedState.orders).toHaveLength(9);
    const mergedOrder = mergedState.orders.find((o) => o.mergedFrom !== null)!;
    expect(mergedOrder).toBeDefined();
    expect(mergedOrder.customer_name).toBe("Rina");
    // 2x Brownies Coklat (m1) + 1x Brownies Coklat (m2) = 3x Brownies Coklat
    expect(mergedOrder.items).toHaveLength(1);
    expect(mergedOrder.items[0].product_id).toBe(1);
    expect(mergedOrder.items[0].qty).toBe(3);
    expect(mergedOrder.notes).toEqual([
      "Alamat: gg mawar no 4",
      "Tanpa kacang",
    ]);
    expect(mergedOrder.message_hashes).toHaveLength(2);
    expect(mergedOrder.payment_hint).toBe(true);
    expect(findMergeableCustomerGroups(mergedState.orders)).toHaveLength(0);

    // Batalkan penggabungan mengembalikan m1 dan m2 utuh
    const unmerged = reviewReducer(mergedState, {
      type: "UNMERGE_ORDER",
      tempId: mergedOrder.temp_id,
    });
    expect(unmerged.orders).toHaveLength(10);
    expect(unmerged.orders[0].temp_id).toBe("m1");
    expect(unmerged.orders[0].items[0].qty).toBe(2);
    expect(unmerged.orders[1].temp_id).toBe("m2");
    expect(unmerged.orders[1].items[0].qty).toBe(1);
  });

  it("tidak menghitung duplikat yang dikecualikan dalam kelompok gabung", () => {
    const base = createInitialReviewState(sample);
    // Ubah nama m7 (duplikat yang dikecualikan) menjadi "Rina"
    const renamed = reviewReducer(base, {
      type: "SET_CUSTOMER_NAME",
      tempId: "m7",
      name: "Rina",
    });
    expect(findMergeableCustomerGroups(renamed.orders)).toHaveLength(0);

    // Begitu m7 disertakan, kelompok Rina langsung muncul
    const included = reviewReducer(renamed, {
      type: "TOGGLE_DUPLICATE_INCLUDE",
      tempId: "m7",
    });
    expect(findMergeableCustomerGroups(included.orders)).toHaveLength(1);
  });

  it("menandai qty tidak valid jika hasil penjumlahan gabung melebihi 999", () => {
    let state = createInitialReviewState({
      ...sample,
      orders: [sample.orders[0], sample.orders[1]],
    });
    state = reviewReducer(state, {
      type: "SET_CUSTOMER_NAME",
      tempId: "m2",
      name: "Rina",
    });
    state = reviewReducer(state, {
      type: "SET_ITEM_PRODUCT",
      tempId: "m2",
      itemId: state.orders[1].items[0].id,
      productId: 1,
      productName: "Brownies Coklat",
    });
    state = reviewReducer(state, {
      type: "SET_ITEM_QTY",
      tempId: "m1",
      itemId: state.orders[0].items[0].id,
      qtyInput: "600",
    });
    state = reviewReducer(state, {
      type: "SET_ITEM_QTY",
      tempId: "m2",
      itemId: state.orders[1].items[0].id,
      qtyInput: "500",
    });

    const merged = reviewReducer(state, {
      type: "MERGE_CUSTOMER_ORDERS",
      customerKey: "rina",
    });
    const item = merged.orders[0].items[0];
    expect(item.qty).toBeNull();
    expect(item.qtyInput).toBe("1100");
    expect(item.needs_review).toBe(true);
    expect(evaluateApprovalReadiness(merged.orders, catalogMap).canApprove).toBe(
      false,
    );
  });
});

describe("evaluateApprovalReadiness (aturan tombol Setujui PRD 7.6)", () => {
  it("melaporkan pemblokir pada fixture awal yang belum dikoreksi", () => {
    const state = createInitialReviewState(sample);
    const readiness = evaluateApprovalReadiness(state.orders, catalogMap);

    expect(readiness.canApprove).toBe(false);
    expect(readiness.includedOrdersCount).toBe(9);
    const blockedIds = new Set(readiness.blockers.map((b) => b.orderTempId));
    expect(blockedIds.has("m3")).toBe(true);
    expect(blockedIds.has("m4")).toBe(true);
    expect(blockedIds.has("m5")).toBe(true);
    expect(blockedIds.has("m6")).toBe(true);
    expect(blockedIds.has("m8")).toBe(true);
    // m7 dikecualikan sehingga tidak memblokir
    expect(blockedIds.has("m7")).toBe(false);
  });

  it("mengembalikan canApprove true setelah seluruh syarat pesanan disertakan terpenuhi", () => {
    let state = createInitialReviewState(sample);

    // Perbaiki m3 (pilih produk 7)
    state = reviewReducer(state, {
      type: "SET_ITEM_PRODUCT",
      tempId: "m3",
      itemId: state.orders.find((o) => o.temp_id === "m3")!.items[0].id,
      productId: 7,
      productName: "Pisang Bakar Coklat",
    });
    // Perbaiki m4 (pilih produk 5)
    state = reviewReducer(state, {
      type: "SET_ITEM_PRODUCT",
      tempId: "m4",
      itemId: state.orders.find((o) => o.temp_id === "m4")!.items[0].id,
      productId: 5,
      productName: "Risol Mayo",
    });
    // Perbaiki m5 & m6 (isi qty valid)
    state = reviewReducer(state, {
      type: "SET_ITEM_QTY",
      tempId: "m5",
      itemId: state.orders.find((o) => o.temp_id === "m5")!.items[0].id,
      qtyInput: "2",
    });
    state = reviewReducer(state, {
      type: "SET_ITEM_QTY",
      tempId: "m6",
      itemId: state.orders.find((o) => o.temp_id === "m6")!.items[0].id,
      qtyInput: "1",
    });
    // Perbaiki m8 (isi nama, tambah item manual, pilih produk)
    state = reviewReducer(state, {
      type: "SET_CUSTOMER_NAME",
      tempId: "m8",
      name: "Nadia",
    });
    state = reviewReducer(state, {
      type: "ADD_MANUAL_ITEM",
      tempId: "m8",
    });
    const manualItemId = state.orders.find((o) => o.temp_id === "m8")!.items[0]
      .id;
    state = reviewReducer(state, {
      type: "SET_ITEM_PRODUCT",
      tempId: "m8",
      itemId: manualItemId,
      productId: 3,
      productName: "Bolu Pandan",
    });

    const readiness = evaluateApprovalReadiness(state.orders, catalogMap);
    expect(readiness.canApprove).toBe(true);
    expect(readiness.blockers).toHaveLength(0);

    const payload = buildApprovedOrdersPayload(state.orders);
    expect(payload).toHaveLength(9);
    expect(payload.every((o) => o.customerName.length > 0)).toBe(true);
    expect(payload.every((o) => o.items.length >= 1)).toBe(true);
    // Tidak menyertakan harga dari klien (server mengambil dari DB)
    expect("unitPriceSnapshot" in payload[0].items[0]).toBe(false);
  });

  it("menolak persetujuan bila produk terpilih tidak lagi ada di katalog aktif", () => {
    const state = createInitialReviewState({
      ...sample,
      orders: [sample.orders[0]], // m1 memakai product_id 1
    });
    const catalogWithoutProduct1 = buildCatalogMap(
      catalog.products.filter((p) => p.id !== 1),
    );

    const readiness = evaluateApprovalReadiness(
      state.orders,
      catalogWithoutProduct1,
    );
    expect(readiness.canApprove).toBe(false);
    expect(readiness.blockers[0]?.orderTempId).toBe("m1");
  });

  it("menolak persetujuan bila tidak ada pesanan yang disertakan", () => {
    const onlyDuplicate = createInitialReviewState({
      ...sample,
      orders: [sample.orders.find((o) => o.temp_id === "m7")!],
    });
    const readiness = evaluateApprovalReadiness(
      onlyDuplicate.orders,
      catalogMap,
    );
    expect(readiness.canApprove).toBe(false);
    expect(readiness.includedOrdersCount).toBe(0);
  });

  it("mengecualikan pesanan no_items membuat canApprove true dan tidak memasukkannya ke payload, lalu menyertakan kembali mengembalikan pemblokir", () => {
    let state = createInitialReviewState(sample);

    // Perbaiki m3, m4, m5, m6; biarkan m8 tetap tanpa nama dan tanpa item (no_items)
    state = reviewReducer(state, {
      type: "SET_ITEM_PRODUCT",
      tempId: "m3",
      itemId: state.orders.find((o) => o.temp_id === "m3")!.items[0].id,
      productId: 7,
      productName: "Pisang Bakar Coklat",
    });
    state = reviewReducer(state, {
      type: "SET_ITEM_PRODUCT",
      tempId: "m4",
      itemId: state.orders.find((o) => o.temp_id === "m4")!.items[0].id,
      productId: 5,
      productName: "Risol Mayo",
    });
    state = reviewReducer(state, {
      type: "SET_ITEM_QTY",
      tempId: "m5",
      itemId: state.orders.find((o) => o.temp_id === "m5")!.items[0].id,
      qtyInput: "2",
    });
    state = reviewReducer(state, {
      type: "SET_ITEM_QTY",
      tempId: "m6",
      itemId: state.orders.find((o) => o.temp_id === "m6")!.items[0].id,
      qtyInput: "1",
    });

    // Sebelum m8 dikecualikan, m8 masih memblokir persetujuan
    const beforeExclude = evaluateApprovalReadiness(state.orders, catalogMap);
    expect(beforeExclude.canApprove).toBe(false);
    expect(beforeExclude.blockers.every((b) => b.orderTempId === "m8")).toBe(
      true,
    );

    const summaryBeforeExclude = computeEditableSummary(state);

    // Kecualikan m8 (pesanan non-duplikat)
    const excluded = reviewReducer(state, {
      type: "TOGGLE_ORDER_INCLUDE",
      tempId: "m8",
    });
    const m8Excluded = excluded.orders.find((o) => o.temp_id === "m8")!;
    expect(m8Excluded.included).toBe(false);

    const afterExclude = evaluateApprovalReadiness(excluded.orders, catalogMap);
    expect(afterExclude.canApprove).toBe(true);
    expect(afterExclude.includedOrdersCount).toBe(8);
    expect(afterExclude.blockers).toHaveLength(0);

    const payload = buildApprovedOrdersPayload(excluded.orders);
    expect(payload).toHaveLength(8);
    const payloadHashes = new Set(payload.flatMap((o) => o.messageHashes));
    expect(payloadHashes.has(m8Excluded.message_hashes[0])).toBe(false);

    const summary = computeEditableSummary(excluded);
    expect(summary.ordersIncluded).toBe(8);
    expect(summary.ordersExcluded).toBe(2);
    expect(summary.ordersExcludedManual).toBe(1);
    expect(summary.ordersExcludedDuplicates).toBe(1);
    expect(summary.ordersNeedsReview).toBe(
      summaryBeforeExclude.ordersNeedsReview - 1,
    );

    // Sertakan kembali m8 mengembalikan pemblokir
    const reincluded = reviewReducer(excluded, {
      type: "TOGGLE_ORDER_INCLUDE",
      tempId: "m8",
    });
    expect(reincluded.orders.find((o) => o.temp_id === "m8")!.included).toBe(
      true,
    );
    const afterReinclude = evaluateApprovalReadiness(
      reincluded.orders,
      catalogMap,
    );
    expect(afterReinclude.canApprove).toBe(false);
    expect(afterReinclude.blockers.some((b) => b.orderTempId === "m8")).toBe(
      true,
    );
  });

  it("pesanan non-duplikat yang dikecualikan tidak ikut grup penggabungan customer_key", () => {
    const base = createInitialReviewState(sample);
    const renamed = reviewReducer(base, {
      type: "SET_CUSTOMER_NAME",
      tempId: "m2",
      name: "Rina",
    });
    expect(findMergeableCustomerGroups(renamed.orders)).toHaveLength(1);

    const summaryBefore = computeEditableSummary(renamed);
    const excluded = reviewReducer(renamed, {
      type: "TOGGLE_ORDER_INCLUDE",
      tempId: "m2",
    });
    expect(excluded.orders.find((o) => o.temp_id === "m2")!.included).toBe(
      false,
    );
    expect(findMergeableCustomerGroups(excluded.orders)).toHaveLength(0);
    expect(computeEditableSummary(excluded).itemsNeedsReview).toBe(
      summaryBefore.itemsNeedsReview - 1,
    );

    const reincluded = reviewReducer(excluded, {
      type: "TOGGLE_ORDER_INCLUDE",
      tempId: "m2",
    });
    expect(findMergeableCustomerGroups(reincluded.orders)).toHaveLength(1);
  });

  it("TOGGLE_ORDER_INCLUDE juga berfungsi untuk pesanan duplikat", () => {
    const initial = createInitialReviewState(sample);
    const included = reviewReducer(initial, {
      type: "TOGGLE_ORDER_INCLUDE",
      tempId: "m7",
    });
    expect(included.orders.find((o) => o.temp_id === "m7")!.included).toBe(
      true,
    );
    expect(computeEditableSummary(included).ordersExcluded).toBe(0);
  });
});

describe("alur simpan alias dan kecocokan parsing berikutnya (FR-43)", () => {
  it("memvalidasi input simpan alias dan memetakan AppError ALIAS_CONFLICT dengan jelas", () => {
    expect(
      saveAliasInputSchema.safeParse({ productId: 7, aliasText: "pisang molen" })
        .success,
    ).toBe(true);
    expect(
      saveAliasInputSchema.safeParse({ productId: 0, aliasText: "pisang molen" })
        .success,
    ).toBe(false);
    expect(
      saveAliasInputSchema.safeParse({ productId: 7, aliasText: "   " }).success,
    ).toBe(false);

    const conflictResult = mapSaveAliasError(
      new AppError("ALIAS_CONFLICT", "Alias sudah dipakai produk lain."),
    );
    expect(conflictResult.ok).toBe(false);
    expect(conflictResult.code).toBe("ALIAS_CONFLICT");
    expect(conflictResult.message).toContain("sudah dipakai");
  });

  it("membuktikan alias ternormalisasi hasil simpan langsung cocok persis pada parseChat berikutnya", () => {
    const chatRaw = "06/12/26, 09:25 - Sari: 2 pisang molennn!!";
    const baseCatalog = catalog.products.map((p) => ({
      id: p.id,
      name: p.name,
      aliases: [...p.aliases],
    }));

    const baseCtx = {
      sellerDisplayName: null,
      catalog: baseCatalog,
      thresholds: {
        fuzzyUpper: REKAPPO_CONFIG.fuzzyUpper,
        fuzzyLower: REKAPPO_CONFIG.fuzzyLower,
      },
      units: REKAPPO_CONFIG.units,
      noteKeywords: REKAPPO_CONFIG.noteKeywords,
      paymentKeywords: REKAPPO_CONFIG.paymentKeywords,
      systemMessagePatterns: REKAPPO_CONFIG.systemMessagePatterns,
      existingHashes: new Set<string>(),
      hash: sha256,
    };

    const firstPass = parseChat(chatRaw, baseCtx);
    const firstItem = firstPass.orders[0].items[0];
    expect(firstItem.product_id).toBeNull();
    expect(firstItem.needs_review).toBe(true);
    expect(firstItem.name_text).toBe("pisang molen");

    // Simulasikan simpan alias lewat normalisasi addAlias() untuk produk 7
    const savedNormalizedAlias = normalize(firstItem.name_text);
    const updatedCatalog = baseCatalog.map((p) =>
      p.id === 7
        ? { ...p, aliases: [...p.aliases, savedNormalizedAlias] }
        : p,
    );

    const secondPass = parseChat(chatRaw, {
      ...baseCtx,
      catalog: updatedCatalog,
    });
    const secondItem = secondPass.orders[0].items[0];
    expect(secondItem.product_id).toBe(7);
    expect(secondItem.product_name).toBe("Pisang Bakar Coklat");
    expect(secondItem.confidence).toBe("tinggi");
    expect(secondItem.reason).toBe("exact_alias");
    expect(secondItem.needs_review).toBe(false);
  });
});

describe("render ReviewWorkspace untuk aturan tombol Setujui (PRD 7.6 & 11)", () => {
  const noopSaveAlias = async () => ({
    ok: true as const,
    alias: "contoh",
    productId: 1,
  });
  const noopApprove = async () => undefined;
  const noopDiscard = async () => undefined;

  const extractApproveButtonTag = (html: string): string => {
    const match = html.match(
      /<button[^>]*>Setujui &amp; Simpan Pesanan<\/button>/,
    );
    return match ? match[0] : "";
  };

  it("menonaktifkan tombol Setujui & Simpan Pesanan saat masih ada pemblokir dan menampilkan input nomor WhatsApp opsional", () => {
    const html = renderToStaticMarkup(
      createElement(ReviewWorkspace, {
        poId: 10,
        poSessionName: "PO Kue Pekan 1",
        batchId: 1,
        batchStatus: "staged",
        approvedAtIso: null,
        data: sample,
        catalog: catalog.products.map((p) => ({
          id: p.id,
          name: p.name,
          price: p.price,
          unit: p.unit,
        })),
        onSaveAlias: noopSaveAlias,
        onApproveImport: noopApprove,
        onDiscardImport: noopDiscard,
      }),
    );

    const buttonTag = extractApproveButtonTag(html);
    expect(buttonTag).toContain("disabled");
    expect(html).toContain("Belum siap disetujui");
    expect(html).toContain("Nomor WhatsApp (opsional)");
    expect(html).toContain('type="tel"');
  });

  it.each([
    [
      "nama kosong",
      { ...sample.orders[0], customer_name: null, flags: ["name_missing" as const] },
    ],
    [
      "tanpa produk aktif",
      sample.orders.find((o) => o.temp_id === "m4")!,
    ],
    [
      "qty kosong",
      sample.orders.find((o) => o.temp_id === "m5")!,
    ],
    [
      "no_items",
      { ...sample.orders[0], items: [], flags: ["no_items" as const] },
    ],
  ])("menonaktifkan tombol Setujui & Simpan Pesanan ketika ada pemblokir tunggal (%s)", (_label, blockedOrder) => {
    const dataWithSingleBlocker = parsedJsonSchema.parse({
      version: "1.0",
      messages_total: 1,
      orders: [blockedOrder],
      ignored: [],
      stats: {
        items_total: blockedOrder.items.length,
        items_tinggi: 0,
        items_sedang: 0,
        items_rendah: 0,
        items_tidak_dikenali: blockedOrder.items.length,
        orders_duplicate: 0,
      },
    });

    const html = renderToStaticMarkup(
      createElement(ReviewWorkspace, {
        poId: 10,
        poSessionName: "PO Kue Pekan 1",
        batchId: 3,
        batchStatus: "staged",
        approvedAtIso: null,
        data: dataWithSingleBlocker,
        catalog: catalog.products.map((p) => ({
          id: p.id,
          name: p.name,
          price: p.price,
          unit: p.unit,
        })),
        onSaveAlias: noopSaveAlias,
        onApproveImport: noopApprove,
        onDiscardImport: noopDiscard,
      }),
    );

    const buttonTag = extractApproveButtonTag(html);
    expect(buttonTag).toContain("disabled");
  });

  it("mengaktifkan tombol Setujui & Simpan Pesanan ketika seluruh pesanan disertakan valid", () => {
    const validOnlyData = parsedJsonSchema.parse({
      version: "1.0",
      messages_total: 1,
      orders: [sample.orders[0]],
      ignored: [],
      stats: {
        items_total: sample.orders[0].items.length,
        items_tinggi: sample.orders[0].items.length,
        items_sedang: 0,
        items_rendah: 0,
        items_tidak_dikenali: 0,
        orders_duplicate: 0,
      },
    });

    const html = renderToStaticMarkup(
      createElement(ReviewWorkspace, {
        poId: 10,
        poSessionName: "PO Kue Pekan 1",
        batchId: 2,
        batchStatus: "staged",
        approvedAtIso: null,
        data: validOnlyData,
        catalog: catalog.products.map((p) => ({
          id: p.id,
          name: p.name,
          price: p.price,
          unit: p.unit,
        })),
        onSaveAlias: noopSaveAlias,
        onApproveImport: noopApprove,
        onDiscardImport: noopDiscard,
      }),
    );

    const buttonTag = extractApproveButtonTag(html);
    expect(buttonTag).not.toBe("");
    expect(buttonTag).not.toContain("disabled");
    expect(html).toContain("Siap disimpan");
  });
});

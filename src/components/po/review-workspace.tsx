"use client";

import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Info,
  Merge,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import type { ParsedJson } from "@/lib/domain/parser/schema";
import type { ApprovedOrderInput } from "@/lib/services/orders";
import { IgnoredReasonBadge } from "./review-badges";
import {
  type ReviewProductOption,
  type ReviewTabId,
  buildCatalogMap,
  formatSentAtWib,
} from "./review-helpers";
import { type AliasRowState, ReviewOrderCard } from "./review-order-card";
import {
  type SaveAliasActionResult,
  buildApprovedOrdersPayload,
  computeEditableSummary,
  createInitialReviewState,
  evaluateApprovalReadiness,
  filterEditableOrdersByTab,
  findMergeableCustomerGroups,
  reviewReducer,
} from "./review-reducer";

export type BatchStatus = "staged" | "approved" | "discarded";

type BatchActionFailure = {
  ok: false;
  code: string;
  message: string;
};

type ReviewWorkspaceProps = {
  poId: number;
  poSessionName: string | null;
  batchId: number;
  batchStatus: BatchStatus;
  approvedAtIso: string | null;
  sellerName: string;
  data: ParsedJson;
  catalog: ReviewProductOption[];
  onSaveAlias: (input: {
    productId: number;
    aliasText: string;
  }) => Promise<SaveAliasActionResult>;
  onApproveImport: (input: {
    poId: number;
    batchId: number;
    orders: ApprovedOrderInput[];
  }) => Promise<BatchActionFailure | void>;
  onDiscardImport: (input: {
    poId: number;
    batchId: number;
  }) => Promise<BatchActionFailure | void>;
};

const TAB_ORDER: readonly ReviewTabId[] = [
  "all",
  "needs_review",
  "duplicate",
  "ignored",
];

function isNextRedirectError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof (error as { digest?: unknown }).digest === "string" &&
    (error as { digest: string }).digest.startsWith("NEXT_REDIRECT")
  );
}

export function ReviewWorkspace({
  poId,
  poSessionName,
  batchId,
  batchStatus,
  approvedAtIso,
  sellerName,
  data,
  catalog,
  onSaveAlias,
  onApproveImport,
  onDiscardImport,
}: ReviewWorkspaceProps) {
  const readOnly = batchStatus !== "staged";
  const [state, dispatch] = useReducer(
    reviewReducer,
    data,
    createInitialReviewState,
  );
  const [activeTab, setActiveTab] = useState<ReviewTabId>("all");
  const [announcement, setAnnouncement] = useState("");
  const [aliasFeedbackByItemId, setAliasFeedbackByItemId] = useState<
    Record<string, AliasRowState>
  >({});
  const [submitMode, setSubmitMode] = useState<
    "idle" | "approving" | "discarding"
  >("idle");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);

  const tabRefs = useRef<Record<ReviewTabId, HTMLButtonElement | null>>({
    all: null,
    needs_review: null,
    duplicate: null,
    ignored: null,
  });
  const discardTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!confirmDiscardOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setConfirmDiscardOpen(false);
        discardTriggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [confirmDiscardOpen]);

  const catalogMap = useMemo(() => buildCatalogMap(catalog), [catalog]);
  const summary = useMemo(() => computeEditableSummary(state), [state]);
  const visibleOrders = useMemo(
    () =>
      activeTab === "ignored"
        ? []
        : filterEditableOrdersByTab(state.orders, activeTab),
    [state.orders, activeTab],
  );
  const mergeableGroups = useMemo(
    () => (readOnly ? [] : findMergeableCustomerGroups(state.orders)),
    [readOnly, state.orders],
  );
  const approvalReadiness = useMemo(
    () => evaluateApprovalReadiness(state.orders, catalogMap),
    [state.orders, catalogMap],
  );
  const approvedAtWib = formatSentAtWib(approvedAtIso);
  const isSubmitting = submitMode !== "idle";

  const tabs: { id: ReviewTabId; label: string; count: number }[] = [
    { id: "all", label: "Semua", count: summary.ordersTotal },
    {
      id: "needs_review",
      label: "Perlu dicek",
      count: summary.ordersNeedsReview,
    },
    { id: "duplicate", label: "Duplikat", count: summary.ordersDuplicate },
    { id: "ignored", label: "Diabaikan", count: summary.ignoredTotal },
  ];

  const selectTab = (nextTab: ReviewTabId, moveFocus = false) => {
    setActiveTab(nextTab);
    const selected = tabs.find((tab) => tab.id === nextTab);
    if (selected) {
      setAnnouncement(
        `Menampilkan tab ${selected.label} dengan ${selected.count} item.`,
      );
    }
    if (moveFocus) {
      tabRefs.current[nextTab]?.focus();
    }
  };

  const handleTabKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      selectTab(TAB_ORDER[(index + 1) % TAB_ORDER.length], true);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      selectTab(
        TAB_ORDER[(index - 1 + TAB_ORDER.length) % TAB_ORDER.length],
        true,
      );
    } else if (event.key === "Home") {
      event.preventDefault();
      selectTab(TAB_ORDER[0], true);
    } else if (event.key === "End") {
      event.preventDefault();
      selectTab(TAB_ORDER[TAB_ORDER.length - 1], true);
    }
  };

  const handleCustomerNameChange = (tempId: string, name: string) => {
    setSubmitError(null);
    dispatch({ type: "SET_CUSTOMER_NAME", tempId, name });
  };

  const handleProductChange = (
    tempId: string,
    itemId: string,
    productId: number | null,
  ) => {
    setSubmitError(null);
    const product = productId !== null ? catalogMap.get(productId) : null;
    dispatch({
      type: "SET_ITEM_PRODUCT",
      tempId,
      itemId,
      productId: product ? product.id : null,
      productName: product ? product.name : null,
    });
    setAliasFeedbackByItemId((prev) => {
      if (!(itemId in prev)) {
        return prev;
      }
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
    if (product) {
      setAnnouncement(`Produk diubah menjadi ${product.name}.`);
    }
  };

  const handleQtyChange = (
    tempId: string,
    itemId: string,
    qtyInput: string,
  ) => {
    setSubmitError(null);
    dispatch({ type: "SET_ITEM_QTY", tempId, itemId, qtyInput });
  };

  const handleRemoveItem = (tempId: string, itemId: string) => {
    setSubmitError(null);
    dispatch({ type: "REMOVE_ITEM", tempId, itemId });
    setAnnouncement("Satu baris item dihapus dari pesanan.");
  };

  const handleAddItem = (tempId: string) => {
    setSubmitError(null);
    dispatch({ type: "ADD_MANUAL_ITEM", tempId });
    setAnnouncement("Satu baris item manual ditambahkan.");
  };

  const handleToggleDuplicate = (tempId: string, customerLabel: string) => {
    setSubmitError(null);
    const target = state.orders.find((order) => order.temp_id === tempId);
    dispatch({ type: "TOGGLE_DUPLICATE_INCLUDE", tempId });
    if (target) {
      setAnnouncement(
        target.included
          ? `Pesanan duplikat ${customerLabel} dikecualikan kembali.`
          : `Pesanan duplikat ${customerLabel} disertakan dalam review.`,
      );
    }
  };

  const handleMergeGroup = (customerKey: string, displayName: string) => {
    setSubmitError(null);
    dispatch({ type: "MERGE_CUSTOMER_ORDERS", customerKey });
    setAnnouncement(
      `Pesanan atas nama ${displayName} berhasil digabung. Jumlah produk sama telah dijumlahkan.`,
    );
  };

  const handleUnmergeOrder = (tempId: string, customerLabel: string) => {
    setSubmitError(null);
    dispatch({ type: "UNMERGE_ORDER", tempId });
    setAnnouncement(
      `Penggabungan pesanan ${customerLabel} dibatalkan dan dikembalikan seperti semula.`,
    );
  };

  const handleSaveAlias = async (
    itemId: string,
    productId: number,
    aliasText: string,
  ) => {
    setAliasFeedbackByItemId((prev) => ({
      ...prev,
      [itemId]: { status: "saving" },
    }));

    try {
      const result = await onSaveAlias({ productId, aliasText });
      if (result.ok) {
        setAliasFeedbackByItemId((prev) => ({
          ...prev,
          [itemId]: { status: "saved", alias: result.alias },
        }));
        setAnnouncement(
          `Alias "${result.alias}" berhasil disimpan ke katalog.`,
        );
      } else {
        setAliasFeedbackByItemId((prev) => ({
          ...prev,
          [itemId]: { status: "error", message: result.message },
        }));
        setAnnouncement(result.message);
      }
    } catch {
      const fallback =
        "Gagal menghubungi server saat menyimpan alias. Editan Anda tetap aman.";
      setAliasFeedbackByItemId((prev) => ({
        ...prev,
        [itemId]: { status: "error", message: fallback },
      }));
      setAnnouncement(fallback);
    }
  };

  const handleApprove = async () => {
    if (!approvalReadiness.canApprove || isSubmitting) {
      return;
    }
    setSubmitError(null);
    setConfirmDiscardOpen(false);
    setSubmitMode("approving");
    setAnnouncement("Sedang menyimpan pesanan ke sesi PO…");

    try {
      const payload = buildApprovedOrdersPayload(state.orders);
      const result = await onApproveImport({ poId, batchId, orders: payload });
      if (result && !result.ok) {
        setSubmitError(result.message);
        setAnnouncement(result.message);
        setSubmitMode("idle");
      }
    } catch (error) {
      if (isNextRedirectError(error)) {
        throw error;
      }
      const fallback =
        "Terjadi gangguan saat menyimpan pesanan. Editan Anda tetap aman, silakan coba lagi.";
      setSubmitError(fallback);
      setAnnouncement(fallback);
      setSubmitMode("idle");
    }
  };

  const handleConfirmDiscard = async () => {
    if (isSubmitting) {
      return;
    }
    setSubmitError(null);
    setSubmitMode("discarding");
    setAnnouncement("Sedang membuang batch impor…");

    try {
      const result = await onDiscardImport({ poId, batchId });
      if (result && !result.ok) {
        setSubmitError(result.message);
        setAnnouncement(result.message);
        setSubmitMode("idle");
        setConfirmDiscardOpen(false);
      }
    } catch (error) {
      if (isNextRedirectError(error)) {
        throw error;
      }
      const fallback = "Gagal membuang batch impor. Silakan coba lagi.";
      setSubmitError(fallback);
      setAnnouncement(fallback);
      setSubmitMode("idle");
      setConfirmDiscardOpen(false);
    }
  };

  const isBatchCompletelyEmpty =
    state.orders.length === 0 && state.ignored.length === 0;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#0F766E] focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:outline-none focus:ring-2 focus:ring-[#134E4A]"
      >
        Langsung ke isi utama
      </a>

      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <nav
            aria-label="Navigasi halaman"
            className="flex flex-wrap items-center gap-2"
          >
            <Link
              href="/dashboard"
              className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-[#0F766E] hover:bg-[#F0FDFA] hover:text-[#115E59] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Kembali ke dasbor</span>
            </Link>
            <Link
              href={`/po/${poId}/production`}
              className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center rounded-lg px-3 py-2 text-sm font-semibold text-muted-foreground hover:bg-[#F0FDFA] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none"
            >
              Rekap produksi
            </Link>
            <Link
              href={`/po/${poId}/billing`}
              className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center rounded-lg px-3 py-2 text-sm font-semibold text-muted-foreground hover:bg-[#F0FDFA] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none"
            >
              Tagihan
            </Link>
            <Link
              href="/products"
              className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center rounded-lg px-3 py-2 text-sm font-semibold text-muted-foreground hover:bg-[#F0FDFA] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none"
            >
              Katalog produk
            </Link>
          </nav>

          <p className="text-xs font-medium text-muted-foreground">
            Penjual:{" "}
            <span className="font-semibold text-foreground">{sellerName}</span>
          </p>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-6xl space-y-6 px-4 py-6 outline-none sm:px-6 sm:py-8"
      >
        <section aria-labelledby="review-page-heading" className="space-y-2">
          <h1
            id="review-page-heading"
            className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
          >
            Review hasil impor chat
          </h1>
          <p className="max-w-3xl text-sm text-muted-foreground sm:text-base">
            {poSessionName ? `${poSessionName} (PO #${poId})` : `Sesi PO #${poId}`}
            , Batch #{batchId}.{" "}
            {readOnly
              ? "Batch ini sudah selesai diproses sehingga ditampilkan dalam mode baca-saja."
              : "Periksa dan koreksi hasil parsing sebelum menyetujui pesanan. Tidak ada pesanan yang tersimpan sebelum Anda menekan tombol Setujui."}
          </p>
        </section>

        {readOnly ? (
          <section
            role="status"
            aria-label="Status batch baca-saja"
            className="flex items-start gap-3 rounded-xl border border-[#0F766E] bg-[#CCFBF1]/60 p-4 text-sm text-[#115E59]"
          >
            <Info className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-bold">
                {batchStatus === "approved"
                  ? "Batch sudah disetujui (mode baca-saja)"
                  : "Batch sudah dibatalkan (mode baca-saja)"}
              </p>
              <p>
                {batchStatus === "approved"
                  ? approvedAtWib
                    ? `Pesanan dari batch ini sudah disetujui pada ${approvedAtWib}. Kontrol edit dan simpan dinonaktifkan.`
                    : "Pesanan dari batch ini sudah disetujui. Kontrol edit dan simpan dinonaktifkan."
                  : "Batch impor ini berstatus dibatalkan (discarded) sehingga tidak dapat diedit atau disetujui lagi."}
              </p>
            </div>
          </section>
        ) : null}

        {!readOnly && catalog.length === 0 ? (
          <section
            role="alert"
            className="flex flex-col gap-3 rounded-xl border border-[#EA580C] bg-[#FFF7ED] p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2.5 text-sm text-[#9A3412]">
              <AlertTriangle
                className="mt-0.5 h-5 w-5 shrink-0"
                aria-hidden="true"
              />
              <p>
                Belum ada produk aktif pada katalog akun Anda. Tambahkan produk
                aktif agar item pesanan dapat dipilih dan dihitung harganya.
              </p>
            </div>
            <Link
              href="/products"
              className="inline-flex min-h-[44px] shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-lg bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#115E59] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2"
            >
              Kelola produk
            </Link>
          </section>
        ) : null}

        <section aria-label="Ringkasan hasil parsing">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <button
              type="button"
              aria-pressed={activeTab === "all"}
              onClick={() => selectTab("all")}
              className={`min-h-[44px] cursor-pointer touch-manipulation rounded-xl border p-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none sm:p-4 ${
                activeTab === "all"
                  ? "border-2 border-[#0D9488] bg-card"
                  : "border-border bg-card hover:border-[#0D9488]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-muted-foreground">
                  Pesanan terbaca
                </span>
                {activeTab === "all" ? (
                  <span className="text-xs font-semibold text-[#0F766E]">
                    Aktif
                  </span>
                ) : null}
              </div>
              <p className="mt-1.5 text-2xl font-bold text-foreground tabular-nums sm:text-3xl">
                {summary.ordersTotal}
              </p>
              <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                {summary.ordersIncluded} disertakan,{" "}
                {summary.ordersExcludedDuplicates} dikecualikan
              </p>
            </button>

            <button
              type="button"
              aria-pressed={activeTab === "needs_review"}
              onClick={() => selectTab("needs_review")}
              className={`min-h-[44px] cursor-pointer touch-manipulation rounded-xl border p-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none sm:p-4 ${
                activeTab === "needs_review"
                  ? summary.itemsNeedsReview > 0
                    ? "border-2 border-[#EA580C] bg-[#FFF7ED]"
                    : "border-2 border-[#0D9488] bg-card"
                  : summary.itemsNeedsReview > 0
                    ? "border-[#EA580C]/70 bg-[#FFF7ED]/70 hover:border-[#EA580C]"
                    : "border-border bg-card hover:border-[#0D9488]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-xs font-semibold ${
                    summary.itemsNeedsReview > 0
                      ? "text-[#9A3412]"
                      : "text-muted-foreground"
                  }`}
                >
                  Baris perlu dicek
                </span>
                {activeTab === "needs_review" ? (
                  <span
                    className={`text-xs font-semibold ${
                      summary.itemsNeedsReview > 0
                        ? "text-[#9A3412]"
                        : "text-[#0F766E]"
                    }`}
                  >
                    Aktif
                  </span>
                ) : null}
              </div>
              <p
                className={`mt-1.5 text-2xl font-bold tabular-nums sm:text-3xl ${
                  summary.itemsNeedsReview > 0
                    ? "text-[#9A3412]"
                    : "text-foreground"
                }`}
              >
                {summary.itemsNeedsReview}
              </p>
              <p
                className={`mt-1 text-xs tabular-nums ${
                  summary.itemsNeedsReview > 0
                    ? "text-[#9A3412]"
                    : "text-muted-foreground"
                }`}
              >
                di {summary.ordersNeedsReview} pesanan perlu ditinjau
              </p>
            </button>

            <button
              type="button"
              aria-pressed={activeTab === "duplicate"}
              onClick={() => selectTab("duplicate")}
              className={`min-h-[44px] cursor-pointer touch-manipulation rounded-xl border p-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none sm:p-4 ${
                activeTab === "duplicate"
                  ? "border-2 border-[#0D9488] bg-card"
                  : "border-border bg-card hover:border-[#0D9488]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-muted-foreground">
                  Duplikat
                </span>
                {activeTab === "duplicate" ? (
                  <span className="text-xs font-semibold text-[#0F766E]">
                    Aktif
                  </span>
                ) : null}
              </div>
              <p className="mt-1.5 text-2xl font-bold text-foreground tabular-nums sm:text-3xl">
                {summary.ordersDuplicate}
              </p>
              <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                {summary.ordersIncludedDuplicates > 0
                  ? `${summary.ordersIncludedDuplicates} disertakan`
                  : "Dikecualikan secara bawaan"}
              </p>
            </button>

            <button
              type="button"
              aria-pressed={activeTab === "ignored"}
              onClick={() => selectTab("ignored")}
              className={`min-h-[44px] cursor-pointer touch-manipulation rounded-xl border p-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none sm:p-4 ${
                activeTab === "ignored"
                  ? "border-2 border-[#0D9488] bg-card"
                  : "border-border bg-card hover:border-[#0D9488]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-muted-foreground">
                  Baris diabaikan
                </span>
                {activeTab === "ignored" ? (
                  <span className="text-xs font-semibold text-[#0F766E]">
                    Aktif
                  </span>
                ) : null}
              </div>
              <p className="mt-1.5 text-2xl font-bold text-foreground tabular-nums sm:text-3xl">
                {summary.ignoredTotal}
              </p>
              <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                dari {summary.messagesTotal} pesan di batch
              </p>
            </button>
          </div>
        </section>

        {mergeableGroups.length > 0 ? (
          <section
            aria-labelledby="merge-suggestions-heading"
            className="space-y-3 rounded-xl border-2 border-[#0D9488] bg-[#F0FDFA] p-4 sm:p-5"
          >
            <div className="flex items-start gap-2.5">
              <Merge
                className="mt-0.5 h-5 w-5 shrink-0 text-[#0F766E]"
                aria-hidden="true"
              />
              <div className="space-y-0.5">
                <h2
                  id="merge-suggestions-heading"
                  className="text-sm font-bold text-foreground sm:text-base"
                >
                  Pelanggan sama terdeteksi pada beberapa pesanan
                </h2>
                <p className="text-xs text-muted-foreground sm:text-sm">
                  Penggabungan akan menjumlahkan jumlah item berproduk sama,
                  menyatukan catatan dan hash pesan, serta dapat dibatalkan
                  sebelum disetujui.
                </p>
              </div>
            </div>

            <ul className="divide-y divide-border rounded-lg border border-border bg-card">
              {mergeableGroups.map((group) => (
                <li
                  key={group.customerKey}
                  className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-foreground break-words">
                      {group.displayName}
                    </p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {group.orderCount} pesanan disertakan ({group.itemCount}{" "}
                      baris item)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleMergeGroup(group.customerKey, group.displayName)
                    }
                    className="inline-flex min-h-[44px] shrink-0 cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#115E59] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none"
                  >
                    <Merge className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Gabung pesanan</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section aria-labelledby="review-list-heading" className="space-y-4">
          <div className="flex flex-col gap-3 border-b border-border pb-3 sm:flex-row sm:items-end sm:justify-between">
            <h2
              id="review-list-heading"
              className="text-lg font-bold text-foreground"
            >
              Daftar hasil parsing
            </h2>

            <div
              role="tablist"
              aria-label="Filter daftar review pesanan"
              className="flex flex-wrap gap-2"
            >
              {tabs.map((tab, index) => {
                const isSelected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    ref={(el) => {
                      tabRefs.current[tab.id] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`review-tab-${tab.id}`}
                    aria-selected={isSelected}
                    aria-controls="review-tabpanel"
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => selectTab(tab.id)}
                    onKeyDown={(event) => handleTabKeyDown(event, index)}
                    className={`inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none ${
                      isSelected
                        ? "border-[#0F766E] bg-[#0F766E] text-white"
                        : "border-[#64748B] bg-card text-foreground hover:border-[#0D9488] hover:bg-[#F0FDFA]"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-xs font-bold tabular-nums ${
                        isSelected
                          ? "bg-[#134E4A] text-white"
                          : "bg-muted text-foreground"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="sr-only"
          >
            {announcement}
          </div>

          <div
            id="review-tabpanel"
            role="tabpanel"
            aria-labelledby={`review-tab-${activeTab}`}
            tabIndex={0}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2"
          >
            {isBatchCompletelyEmpty ? (
              <div className="rounded-xl border border-border bg-card p-6 text-center sm:p-8">
                <h3 className="text-base font-bold text-foreground">
                  Belum ada data pesanan pada batch ini
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                  Hasil parsing tidak menemukan pesanan ataupun baris chat yang
                  dapat ditinjau. Kembali ke dasbor untuk memilih sesi PO lain.
                </p>
                <div className="mt-4">
                  <Link
                    href="/dashboard"
                    className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center rounded-lg bg-[#0F766E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#115E59] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2"
                  >
                    Kembali ke dasbor
                  </Link>
                </div>
              </div>
            ) : activeTab === "ignored" ? (
              state.ignored.length === 0 ? (
                <div className="rounded-xl border border-border bg-card p-6 text-center sm:p-8">
                  <h3 className="text-base font-bold text-foreground">
                    Tidak ada baris yang diabaikan
                  </h3>
                  <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                    Seluruh pesan pada batch ini terbaca sebagai kandidat
                    pesanan tanpa baris sistem, media, atau sapaan terpisah.
                  </p>
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={() => selectTab("all")}
                      className="min-h-[44px] cursor-pointer touch-manipulation rounded-lg border-2 border-[#0D9488] bg-card px-4 py-2 text-sm font-semibold text-[#134E4A] hover:bg-[#F0FDFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2"
                    >
                      Lihat semua pesanan
                    </button>
                  </div>
                </div>
              ) : (
                <div className="overflow-hidden rounded-xl border border-border bg-card">
                  <div className="border-b border-border bg-[#F0FDFA] px-4 py-3 sm:px-5">
                    <p className="text-sm text-foreground">
                      Baris chat berikut tidak dijadikan item pesanan oleh
                      parser. Penjual tetap dapat memeriksa teks dan alasannya.
                    </p>
                  </div>
                  <ul className="divide-y divide-border">
                    {state.ignored.map((entry, idx) => (
                      <li
                        key={`ignored-${idx}`}
                        className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5"
                      >
                        <p className="min-w-0 flex-1 text-sm font-medium text-foreground break-words">
                          &ldquo;{entry.text}&rdquo;
                        </p>
                        <div className="shrink-0">
                          <IgnoredReasonBadge reason={entry.reason} />
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            ) : visibleOrders.length === 0 ? (
              <div className="rounded-xl border border-border bg-card p-6 text-center sm:p-8">
                <h3 className="text-base font-bold text-foreground">
                  {activeTab === "needs_review"
                    ? "Tidak ada pesanan yang perlu dicek"
                    : activeTab === "duplicate"
                      ? "Tidak ada pesanan duplikat"
                      : "Belum ada pesanan terbaca"}
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                  {activeTab === "needs_review"
                    ? "Seluruh item pada batch ini sudah memiliki produk terkonfirmasi dan jumlah lengkap."
                    : activeTab === "duplicate"
                      ? "Tidak ada pesan ganda yang terdeteksi pada impor chat ini."
                      : "Coba periksa tab Diabaikan untuk melihat baris chat yang tersaring."}
                </p>
                <div className="mt-4">
                  <button
                    type="button"
                    onClick={() =>
                      selectTab(activeTab === "all" ? "ignored" : "all")
                    }
                    className="min-h-[44px] cursor-pointer touch-manipulation rounded-lg border-2 border-[#0D9488] bg-card px-4 py-2 text-sm font-semibold text-[#134E4A] hover:bg-[#F0FDFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2"
                  >
                    {activeTab === "all"
                      ? "Lihat baris diabaikan"
                      : "Lihat semua pesanan"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {visibleOrders.map((order) => (
                  <ReviewOrderCard
                    key={order.temp_id}
                    order={order}
                    catalog={catalog}
                    catalogMap={catalogMap}
                    readOnly={readOnly}
                    aliasFeedbackByItemId={aliasFeedbackByItemId}
                    onCustomerNameChange={handleCustomerNameChange}
                    onProductChange={handleProductChange}
                    onQtyChange={handleQtyChange}
                    onRemoveItem={handleRemoveItem}
                    onAddItem={handleAddItem}
                    onToggleDuplicate={handleToggleDuplicate}
                    onUnmergeOrder={handleUnmergeOrder}
                    onSaveAlias={handleSaveAlias}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {!readOnly ? (
          <section
            aria-labelledby="approve-section-heading"
            className={`space-y-4 rounded-xl border bg-card p-4 sm:p-5 ${
              approvalReadiness.canApprove
                ? "border-2 border-[#0F766E]"
                : "border-[#EA580C]/70"
            }`}
          >
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  {approvalReadiness.canApprove ? (
                    <CheckCircle2
                      className="h-5 w-5 shrink-0 text-[#0F766E]"
                      aria-hidden="true"
                    />
                  ) : (
                    <AlertTriangle
                      className="h-5 w-5 shrink-0 text-[#9A3412]"
                      aria-hidden="true"
                    />
                  )}
                  <h2
                    id="approve-section-heading"
                    className="text-base font-bold text-foreground tabular-nums"
                  >
                    {approvalReadiness.canApprove
                      ? `Siap disimpan (${approvalReadiness.includedOrdersCount} pesanan disertakan)`
                      : `Belum siap disetujui: ${approvalReadiness.blockers.length} syarat belum lengkap`}
                  </h2>
                </div>

                <p
                  id="approve-status-description"
                  className="text-sm text-muted-foreground"
                >
                  {approvalReadiness.canApprove
                    ? "Semua pesanan disertakan memenuhi syarat. Harga snapshot diambil otomatis dari katalog aktif di server dan teks chat mentah akan dikosongkan setelah disetujui."
                    : "Lengkapi seluruh syarat di bawah agar tombol Setujui & Simpan Pesanan aktif."}
                </p>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row md:shrink-0">
                <button
                  ref={discardTriggerRef}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => {
                    setSubmitError(null);
                    setConfirmDiscardOpen((open) => !open);
                  }}
                  aria-expanded={confirmDiscardOpen}
                  className="inline-flex min-h-[44px] w-full cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-lg border border-[#DC2626] bg-[#FEF2F2] px-4 py-2.5 text-sm font-semibold text-[#991B1B] hover:bg-[#FEE2E2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none sm:w-auto"
                >
                  <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Buang Batch</span>
                </button>

                <button
                  type="button"
                  disabled={!approvalReadiness.canApprove || isSubmitting}
                  onClick={handleApprove}
                  aria-describedby="approve-status-description"
                  className={`min-h-[44px] w-full touch-manipulation rounded-lg px-5 py-2.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none sm:w-auto ${
                    approvalReadiness.canApprove && !isSubmitting
                      ? "cursor-pointer bg-[#0F766E] text-white hover:bg-[#115E59] active:bg-[#134E4A]"
                      : "border border-[#64748B] bg-muted text-[#475569] disabled:cursor-not-allowed"
                  }`}
                >
                  {submitMode === "approving"
                    ? "Menyimpan pesanan…"
                    : "Setujui & Simpan Pesanan"}
                </button>
              </div>
            </div>

            {confirmDiscardOpen ? (
              <div
                role="region"
                aria-label="Konfirmasi buang batch"
                className="flex flex-col gap-3 rounded-lg border border-[#DC2626] bg-[#FEF2F2] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <p className="text-sm text-[#991B1B]">
                  Yakin ingin membuang batch impor ini? Teks chat mentah akan
                  dikosongkan dan batch tidak bisa disetujui lagi.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleConfirmDiscard}
                    className="min-h-[44px] cursor-pointer touch-manipulation rounded-lg bg-[#DC2626] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B91C1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 disabled:cursor-not-allowed"
                  >
                    {submitMode === "discarding"
                      ? "Membuang batch…"
                      : "Ya, buang batch"}
                  </button>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => {
                      setConfirmDiscardOpen(false);
                      discardTriggerRef.current?.focus();
                    }}
                    className="min-h-[44px] cursor-pointer touch-manipulation rounded-lg border border-[#64748B] bg-card px-4 py-2 text-sm font-semibold text-foreground hover:bg-[#F0FDFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 disabled:cursor-not-allowed"
                  >
                    Batal
                  </button>
                </div>
              </div>
            ) : null}

            {submitError ? (
              <p
                role="alert"
                className="rounded-lg border border-[#DC2626] bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#991B1B]"
              >
                {submitError}
              </p>
            ) : null}

            {!approvalReadiness.canApprove ? (
              <div className="border-t border-border pt-3">
                <p className="mb-2 text-xs font-semibold text-[#9A3412]">
                  Daftar hal yang masih memblokir persetujuan:
                </p>
                <ul className="space-y-1 text-xs text-foreground">
                  {approvalReadiness.blockers.map((blocker, idx) => (
                    <li
                      key={`${blocker.orderTempId}-${idx}`}
                      className="break-words"
                    >
                      <span className="font-semibold">
                        {blocker.orderLabel}:
                      </span>{" "}
                      {blocker.reason}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>
        ) : null}
      </main>
    </div>
  );
}

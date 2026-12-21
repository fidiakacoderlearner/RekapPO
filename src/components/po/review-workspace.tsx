"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import type { ParsedJson } from "@/lib/domain/parser/schema";
import { IgnoredReasonBadge } from "./review-badges";
import {
  type ReviewCatalogProduct,
  type ReviewTabId,
  buildCatalogMap,
  computeReviewSummary,
  filterOrdersByTab,
} from "./review-helpers";
import { ReviewOrderCard } from "./review-order-card";

type ReviewWorkspaceProps = {
  poId: string;
  batchId: string;
  sellerName: string;
  data: ParsedJson;
  catalog: ReviewCatalogProduct[];
};

const TAB_ORDER: readonly ReviewTabId[] = [
  "all",
  "needs_review",
  "duplicate",
  "ignored",
];

export function ReviewWorkspace({
  poId,
  batchId,
  sellerName,
  data,
  catalog,
}: ReviewWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<ReviewTabId>("all");
  const [includedDuplicateIds, setIncludedDuplicateIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [announcement, setAnnouncement] = useState("");
  const tabRefs = useRef<Record<ReviewTabId, HTMLButtonElement | null>>({
    all: null,
    needs_review: null,
    duplicate: null,
    ignored: null,
  });

  const catalogMap = useMemo(() => buildCatalogMap(catalog), [catalog]);
  const summary = useMemo(
    () => computeReviewSummary(data, includedDuplicateIds),
    [data, includedDuplicateIds],
  );
  const visibleOrders = useMemo(
    () =>
      activeTab === "ignored"
        ? []
        : filterOrdersByTab(data.orders, activeTab),
    [data.orders, activeTab],
  );

  const tabs: { id: ReviewTabId; label: string; count: number }[] = [
    { id: "all", label: "Semua", count: summary.ordersTotal },
    { id: "needs_review", label: "Perlu dicek", count: summary.ordersNeedsReview },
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

  const handleToggleDuplicate = (tempId: string, customerLabel: string) => {
    setIncludedDuplicateIds((prev) => {
      const next = new Set(prev);
      if (next.has(tempId)) {
        next.delete(tempId);
        setAnnouncement(
          `Pesanan duplikat ${customerLabel} dikecualikan kembali dari pratinjau.`,
        );
      } else {
        next.add(tempId);
        setAnnouncement(
          `Pesanan duplikat ${customerLabel} disertakan di pratinjau lokal.`,
        );
      }
      return next;
    });
  };

  const isBatchCompletelyEmpty =
    data.orders.length === 0 && data.ignored.length === 0;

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
          <nav aria-label="Navigasi halaman" className="flex flex-wrap items-center gap-2">
            <Link
              href="/dashboard"
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-[#0F766E] hover:bg-[#F0FDFA] hover:text-[#115E59] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Kembali ke dasbor</span>
            </Link>
            <Link
              href="/products"
              className="inline-flex min-h-[44px] cursor-pointer items-center rounded-lg px-3 py-2 text-sm font-semibold text-muted-foreground hover:bg-[#F0FDFA] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none"
            >
              Katalog produk
            </Link>
          </nav>

          <p className="text-xs font-medium text-muted-foreground">
            Penjual: <span className="font-semibold text-foreground">{sellerName}</span>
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
            Sesi PO #{poId}, Batch #{batchId}. Halaman ini menampilkan{" "}
            <strong className="font-semibold text-foreground">
              data simulasi dari fixture parser
            </strong>{" "}
            untuk verifikasi tampilan tahap C0 dan belum menyimpan data ke
            database.
          </p>
        </section>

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
                  ? `${summary.ordersIncludedDuplicates} disertakan di pratinjau`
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
                    className="inline-flex min-h-[44px] cursor-pointer items-center rounded-lg bg-[#0F766E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#115E59] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2"
                  >
                    Kembali ke dasbor
                  </Link>
                </div>
              </div>
            ) : activeTab === "ignored" ? (
              data.ignored.length === 0 ? (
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
                      className="min-h-[44px] cursor-pointer rounded-lg border-2 border-[#0D9488] bg-card px-4 py-2 text-sm font-semibold text-[#134E4A] hover:bg-[#F0FDFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2"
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
                    {data.ignored.map((entry, idx) => (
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
                    ? "Seluruh item pada batch ini sudah memiliki keyakinan tinggi dan jumlah lengkap."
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
                    className="min-h-[44px] cursor-pointer rounded-lg border-2 border-[#0D9488] bg-card px-4 py-2 text-sm font-semibold text-[#134E4A] hover:bg-[#F0FDFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2"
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
                    catalogMap={catalogMap}
                    isDuplicateIncluded={includedDuplicateIds.has(order.temp_id)}
                    onToggleDuplicate={handleToggleDuplicate}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        <section
          aria-labelledby="approve-section-heading"
          className="rounded-xl border border-border bg-card p-4 sm:p-5"
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1">
              <h2
                id="approve-section-heading"
                className="text-base font-bold text-foreground tabular-nums"
              >
                Pratinjau keputusan: {summary.ordersIncluded} dari{" "}
                {summary.ordersTotal} pesanan disertakan
              </h2>
              <p
                id="approve-c0-description"
                className="text-sm text-muted-foreground"
              >
                Masih ada {summary.itemsNeedsReview} baris item perlu dicek.
                Tahap C0 hanya menampilkan pratinjau statis dari data simulasi;
                pengeditan item aktif di C1 dan persetujuan simpan ke database
                aktif di C2.
              </p>
            </div>

            <div className="shrink-0">
              {/* TODO(C2): hubungkan ke approveImportAction setelah state edit C1 dan validasi persetujuan selesai. */}
              <button
                type="button"
                disabled
                aria-describedby="approve-c0-description"
                className="min-h-[44px] w-full rounded-lg border border-[#64748B] bg-muted px-5 py-2.5 text-sm font-semibold text-[#475569] disabled:cursor-not-allowed md:w-auto"
              >
                Setujui pesanan (segera di C2)
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

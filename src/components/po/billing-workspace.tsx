"use client";

import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import type { UpdatePaymentActionResult } from "@/app/(app)/po/[poId]/billing/actions";
import { formatRupiah } from "@/lib/format";
import {
  type BillingOrderView,
  type BillingSessionInfo,
  type PaymentStatus,
  formatBillingText,
} from "@/lib/services/billing";
import {
  PAYMENT_STATUS_LABELS,
  PaymentStatusBadge,
} from "./payment-status-badge";

type BillingFilterId = "all" | PaymentStatus;

type BillingWorkspaceProps = {
  session: BillingSessionInfo;
  initialOrders: BillingOrderView[];
  sellerName: string;
  onUpdatePayment: (input: {
    poId: number;
    orderId: number;
    paymentStatus: PaymentStatus;
    paidAmount?: number;
  }) => Promise<UpdatePaymentActionResult>;
};

const FILTER_ORDER: readonly BillingFilterId[] = ["all", "belum", "dp", "lunas"];

async function copyTextWithFallback(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Lanjut ke cadangan textarea bila izin clipboard ditolak browser.
    }
  }

  if (typeof document === "undefined") {
    return false;
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();

  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  }
  document.body.removeChild(textarea);
  return copied;
}

type BillingOrderCardProps = {
  poId: number;
  poSessionName: string;
  order: BillingOrderView;
  onUpdatePayment: BillingWorkspaceProps["onUpdatePayment"];
  onOrderUpdated: (updated: BillingOrderView) => void;
  onAnnounce: (message: string) => void;
};

function BillingOrderCard({
  poId,
  poSessionName,
  order,
  onUpdatePayment,
  onOrderUpdated,
  onAnnounce,
}: BillingOrderCardProps) {
  const [draftStatus, setDraftStatus] = useState<PaymentStatus>(
    order.paymentStatus,
  );
  const [dpInput, setDpInput] = useState<string>(
    order.paymentStatus === "dp" ? String(order.paidAmount) : "",
  );
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "manual">(
    "idle",
  );
  const [previewOpen, setPreviewOpen] = useState(false);

  const headingId = `billing-order-${order.id}`;
  const statusSelectId = `payment-status-${order.id}`;
  const dpInputId = `payment-dp-${order.id}`;
  const dpErrorId = `payment-dp-error-${order.id}`;
  const textPreviewId = `billing-text-${order.id}`;

  const handleStatusChange = (nextStatus: PaymentStatus) => {
    setDraftStatus(nextStatus);
    setFormError(null);
    setFormSuccess(null);
    if (nextStatus === "dp" && !dpInput && order.paidAmount > 0 && order.paidAmount < order.total) {
      setDpInput(String(order.paidAmount));
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    let paidAmountPayload: number | undefined;
    if (draftStatus === "belum") {
      paidAmountPayload = 0;
    } else if (draftStatus === "dp") {
      const trimmed = dpInput.trim();
      if (!/^\d+$/.test(trimmed)) {
        setFormError("Jumlah DP harus berupa angka bulat rupiah.");
        return;
      }
      const parsedAmount = Number(trimmed);
      if (parsedAmount <= 0 || parsedAmount >= order.total) {
        setFormError(
          `Jumlah DP harus lebih dari Rp 0 dan kurang dari ${formatRupiah(order.total)}.`,
        );
        return;
      }
      paidAmountPayload = parsedAmount;
    }

    setIsSaving(true);
    try {
      const response = await onUpdatePayment({
        poId,
        orderId: order.id,
        paymentStatus: draftStatus,
        paidAmount: paidAmountPayload,
      });

      if (!response.ok) {
        setFormError(response.message);
        onAnnounce(response.message);
        return;
      }

      const nextBillingText = formatBillingText({
        customerName: order.customerName,
        poSessionName,
        items: order.items,
        total: response.data.total,
        paidAmount: response.data.paidAmount,
      });

      onOrderUpdated({
        ...order,
        paymentStatus: response.data.paymentStatus,
        paidAmount: response.data.paidAmount,
        total: response.data.total,
        remaining: response.data.remaining,
        billingText: nextBillingText,
      });

      const okMsg = `Status bayar ${order.customerName} disimpan (${PAYMENT_STATUS_LABELS[response.data.paymentStatus]}).`;
      setFormSuccess(okMsg);
      setCopyState("idle");
      onAnnounce(okMsg);
    } catch {
      const fallback = "Gagal memperbarui status pembayaran. Silakan coba lagi.";
      setFormError(fallback);
      onAnnounce(fallback);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopyText = async () => {
    const copied = await copyTextWithFallback(order.billingText);
    if (copied) {
      setCopyState("copied");
      onAnnounce(`Teks tagihan untuk ${order.customerName} disalin.`);
    } else {
      setCopyState("manual");
      setPreviewOpen(true);
      onAnnounce(
        "Browser memblokir salin otomatis. Teks tagihan dibuka agar bisa disalin manual.",
      );
    }
  };

  const cardTone =
    order.paymentStatus === "lunas"
      ? "border-border bg-card"
      : order.paymentStatus === "dp"
        ? "border-[#B45309]/70 bg-card"
        : "border-[#EA580C]/70 bg-card";

  return (
    <article
      aria-labelledby={headingId}
      className={`overflow-hidden rounded-xl border ${cardTone}`}
    >
      <header className="flex flex-col gap-3 border-b border-border px-4 py-3.5 sm:flex-row sm:items-start sm:justify-between sm:px-5 sm:py-4">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3
              id={headingId}
              className="text-base font-bold text-foreground break-words"
            >
              {order.customerName}
            </h3>
            <PaymentStatusBadge status={order.paymentStatus} />
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span>Pesanan #{order.id}</span>
            {order.customerPhone ? (
              <span className="tabular-nums">Nomor: {order.customerPhone}</span>
            ) : null}
          </div>
        </div>

        <div className="text-left sm:text-right">
          <p className="text-xs font-medium text-muted-foreground">
            Sisa tagihan
          </p>
          <p
            className={`text-lg font-bold tabular-nums ${
              order.remaining > 0 ? "text-[#9A3412]" : "text-[#115E59]"
            }`}
          >
            {formatRupiah(order.remaining)}
          </p>
        </div>
      </header>

      {order.notes ? (
        <div className="border-b border-border bg-[#F0FDFA]/60 px-4 py-2.5 text-xs text-foreground sm:px-5 sm:text-sm">
          <span className="font-semibold">Catatan: </span>
          <span className="break-words text-muted-foreground">
            {order.notes}
          </span>
        </div>
      ) : null}

      <div className="border-b border-border px-4 py-3.5 sm:px-5">
        <ul className="divide-y divide-border/70 text-sm">
          {order.items.map((item, idx) => (
            <li
              key={`${order.id}-item-${idx}`}
              className="flex flex-col gap-1 py-2 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <span className="font-semibold text-foreground break-words">
                  {item.productName}
                </span>{" "}
                <span className="text-muted-foreground tabular-nums">
                  x{item.qty}
                  {item.unit ? ` ${item.unit}` : ""} (
                  {formatRupiah(item.unitPriceSnapshot)})
                </span>
                {item.isDeletedProduct ? (
                  <span className="ml-2 text-xs font-medium text-[#92400E]">
                    (produk dihapus)
                  </span>
                ) : null}
              </div>
              <span className="shrink-0 font-semibold text-foreground tabular-nums">
                {formatRupiah(item.subtotal)}
              </span>
            </li>
          ))}
        </ul>

        <dl className="mt-3 grid grid-cols-1 gap-2 border-t border-dashed border-border pt-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs text-muted-foreground">Total pesanan</dt>
            <dd className="font-bold text-foreground tabular-nums">
              {formatRupiah(order.total)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Sudah dibayar</dt>
            <dd className="font-bold text-foreground tabular-nums">
              {formatRupiah(order.paidAmount)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Sisa</dt>
            <dd
              className={`font-bold tabular-nums ${
                order.remaining > 0 ? "text-[#9A3412]" : "text-[#115E59]"
              }`}
            >
              {formatRupiah(order.remaining)}
            </dd>
          </div>
        </dl>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-3 border-b border-border bg-[#F0FDFA]/40 px-4 py-3.5 sm:px-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="w-full space-y-1 sm:w-48">
            <label
              htmlFor={statusSelectId}
              className="block text-xs font-semibold text-foreground"
            >
              Status pembayaran
            </label>
            <select
              id={statusSelectId}
              name="paymentStatus"
              value={draftStatus}
              onChange={(event) =>
                handleStatusChange(event.target.value as PaymentStatus)
              }
              className="min-h-[44px] w-full cursor-pointer rounded-lg border border-[#64748B] bg-card px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-1"
            >
              <option value="belum">Belum bayar</option>
              <option value="dp">DP (bayar sebagian)</option>
              <option value="lunas">Lunas</option>
            </select>
          </div>

          {draftStatus === "dp" ? (
            <div className="w-full space-y-1 sm:w-52">
              <label
                htmlFor={dpInputId}
                className="block text-xs font-semibold text-foreground"
              >
                Jumlah DP (Rp)
              </label>
              <input
                id={dpInputId}
                name="paidAmount"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={dpInput}
                onChange={(event) => {
                  setDpInput(event.target.value);
                  setFormError(null);
                  setFormSuccess(null);
                }}
                placeholder="Contoh: 50000…"
                aria-invalid={Boolean(formError)}
                aria-describedby={formError ? dpErrorId : undefined}
                className={`min-h-[44px] w-full rounded-lg border bg-card px-3 py-2 text-sm text-foreground tabular-nums placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-1 ${
                  formError ? "border-[#DC2626]" : "border-[#64748B]"
                }`}
              />
            </div>
          ) : null}

          <button
            type="submit"
            disabled={isSaving}
            className="min-h-[44px] w-full cursor-pointer touch-manipulation rounded-lg bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#115E59] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none sm:w-auto"
          >
            {isSaving ? "Menyimpan…" : "Simpan status bayar"}
          </button>
        </div>

        <p className="text-xs text-muted-foreground">
          {draftStatus === "lunas"
            ? `Jumlah dibayar akan diisi otomatis sebesar ${formatRupiah(order.total)}.`
            : draftStatus === "dp"
              ? `Masukkan nominal DP antara Rp 1 sampai kurang dari ${formatRupiah(order.total)}.`
              : "Jumlah dibayar akan diatur ke Rp 0."}
        </p>

        {formError ? (
          <p
            id={dpErrorId}
            role="alert"
            className="text-xs font-medium text-[#991B1B]"
          >
            {formError}
          </p>
        ) : null}
        {formSuccess ? (
          <p role="status" className="text-xs font-medium text-[#115E59]">
            {formSuccess}
          </p>
        ) : null}
      </form>

      <div className="space-y-3 px-4 py-3.5 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyText}
              className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center gap-2 rounded-lg border-2 border-[#0D9488] bg-card px-4 py-2 text-sm font-semibold text-[#134E4A] hover:bg-[#F0FDFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none"
            >
              {copyState === "copied" ? (
                <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>
                {copyState === "copied"
                  ? "Teks tagihan disalin"
                  : "Salin teks tagihan"}
              </span>
            </button>

            <button
              type="button"
              aria-expanded={previewOpen}
              aria-controls={textPreviewId}
              onClick={() => setPreviewOpen((open) => !open)}
              className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center gap-1.5 rounded-lg border border-[#64748B] bg-card px-3.5 py-2 text-xs font-semibold text-foreground hover:border-[#0D9488] hover:bg-[#F0FDFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none"
            >
              <span>
                {previewOpen ? "Sembunyikan teks" : "Lihat teks tagihan"}
              </span>
              {previewOpen ? (
                <ChevronUp className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
            </button>
          </div>

          {copyState === "manual" ? (
            <p role="alert" className="text-xs font-medium text-[#9A3412]">
              Salin otomatis tidak tersedia. Pilih dan salin teks di bawah ini.
            </p>
          ) : null}
        </div>

        {previewOpen ? (
          <div id={textPreviewId} className="space-y-1.5">
            <label
              htmlFor={`${textPreviewId}-input`}
              className="block text-xs font-semibold text-foreground"
            >
              Pratinjau teks tagihan siap salin
            </label>
            <textarea
              id={`${textPreviewId}-input`}
              readOnly
              rows={Math.min(10, order.billingText.split("\n").length + 1)}
              value={order.billingText}
              onFocus={(event) => event.currentTarget.select()}
              className="w-full rounded-lg border border-[#64748B] bg-[#F0FDFA]/60 p-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]"
            />
          </div>
        ) : null}
      </div>
    </article>
  );
}

export function BillingWorkspace({
  session,
  initialOrders,
  sellerName,
  onUpdatePayment,
}: BillingWorkspaceProps) {
  const [orders, setOrders] = useState<BillingOrderView[]>(initialOrders);
  const [activeFilter, setActiveFilter] = useState<BillingFilterId>("all");
  const [announcement, setAnnouncement] = useState("");
  const tabRefs = useRef<Record<BillingFilterId, HTMLButtonElement | null>>({
    all: null,
    belum: null,
    dp: null,
    lunas: null,
  });

  const summary = useMemo(() => {
    let grandTotal = 0;
    let totalPaid = 0;
    let unpaidCount = 0;
    let dpCount = 0;
    let paidCount = 0;

    for (const order of orders) {
      grandTotal += order.total;
      totalPaid += order.paidAmount;
      if (order.paymentStatus === "lunas") {
        paidCount += 1;
      } else if (order.paymentStatus === "dp") {
        dpCount += 1;
      } else {
        unpaidCount += 1;
      }
    }

    return {
      ordersTotal: orders.length,
      grandTotal,
      totalPaid,
      totalRemaining: grandTotal - totalPaid,
      unpaidCount,
      dpCount,
      paidCount,
    };
  }, [orders]);

  const visibleOrders = useMemo(() => {
    if (activeFilter === "all") {
      return orders;
    }
    return orders.filter((order) => order.paymentStatus === activeFilter);
  }, [orders, activeFilter]);

  const tabs: { id: BillingFilterId; label: string; count: number }[] = [
    { id: "all", label: "Semua", count: summary.ordersTotal },
    { id: "belum", label: "Belum bayar", count: summary.unpaidCount },
    { id: "dp", label: "DP", count: summary.dpCount },
    { id: "lunas", label: "Lunas", count: summary.paidCount },
  ];

  const selectFilter = (nextFilter: BillingFilterId, moveFocus = false) => {
    setActiveFilter(nextFilter);
    const tab = tabs.find((entry) => entry.id === nextFilter);
    if (tab) {
      setAnnouncement(
        `Menampilkan filter ${tab.label} dengan ${tab.count} pesanan.`,
      );
    }
    if (moveFocus) {
      tabRefs.current[nextFilter]?.focus();
    }
  };

  const handleTabKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      selectFilter(FILTER_ORDER[(index + 1) % FILTER_ORDER.length], true);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      selectFilter(
        FILTER_ORDER[(index - 1 + FILTER_ORDER.length) % FILTER_ORDER.length],
        true,
      );
    } else if (event.key === "Home") {
      event.preventDefault();
      selectFilter(FILTER_ORDER[0], true);
    } else if (event.key === "End") {
      event.preventDefault();
      selectFilter(FILTER_ORDER[FILTER_ORDER.length - 1], true);
    }
  };

  const handleOrderUpdated = (updated: BillingOrderView) => {
    setOrders((prev) =>
      prev.map((entry) => (entry.id === updated.id ? updated : entry)),
    );
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#0F766E] focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:outline-none focus:ring-2 focus:ring-[#134E4A]"
      >
        Langsung ke isi utama
      </a>

      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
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
              href={`/po/${session.id}/production`}
              className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center rounded-lg px-3 py-2 text-sm font-semibold text-muted-foreground hover:bg-[#F0FDFA] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none"
            >
              Rekap produksi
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
        className="mx-auto max-w-5xl space-y-6 px-4 py-6 outline-none sm:px-6 sm:py-8"
      >
        <section aria-labelledby="billing-heading" className="space-y-1.5">
          <h1
            id="billing-heading"
            className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
          >
            Tagihan pelanggan
          </h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            {session.name} (PO #{session.id}). Kelola status pembayaran
            pelanggan dan salin rincian tagihan untuk dikirim lewat WhatsApp.
          </p>
        </section>

        <section
          aria-label="Ringkasan nilai tagihan"
          className="grid grid-cols-1 gap-3 sm:grid-cols-3"
        >
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs font-semibold text-muted-foreground">
              Total nilai pesanan
            </p>
            <p className="mt-1 text-2xl font-bold text-foreground tabular-nums">
              {formatRupiah(summary.grandTotal)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
              {summary.ordersTotal} pesanan disetujui
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs font-semibold text-muted-foreground">
              Sudah dibayar
            </p>
            <p className="mt-1 text-2xl font-bold text-[#115E59] tabular-nums">
              {formatRupiah(summary.totalPaid)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
              {summary.paidCount} lunas, {summary.dpCount} DP
            </p>
          </div>
          <div
            className={`rounded-xl border p-4 ${
              summary.totalRemaining > 0
                ? "border-[#EA580C]/70 bg-[#FFF7ED]/70"
                : "border-border bg-card"
            }`}
          >
            <p
              className={`text-xs font-semibold ${
                summary.totalRemaining > 0
                  ? "text-[#9A3412]"
                  : "text-muted-foreground"
              }`}
            >
              Sisa belum tertagih
            </p>
            <p
              className={`mt-1 text-2xl font-bold tabular-nums ${
                summary.totalRemaining > 0
                  ? "text-[#9A3412]"
                  : "text-foreground"
              }`}
            >
              {formatRupiah(summary.totalRemaining)}
            </p>
            <p
              className={`mt-1 text-xs tabular-nums ${
                summary.totalRemaining > 0
                  ? "text-[#9A3412]"
                  : "text-muted-foreground"
              }`}
            >
              {summary.unpaidCount} belum bayar
            </p>
          </div>
        </section>

        <section aria-labelledby="billing-list-heading" className="space-y-4">
          <div className="flex flex-col gap-3 border-b border-border pb-3 sm:flex-row sm:items-end sm:justify-between">
            <h2
              id="billing-list-heading"
              className="text-lg font-bold text-foreground"
            >
              Daftar tagihan per pelanggan
            </h2>

            <div
              role="tablist"
              aria-label="Filter status pembayaran tagihan"
              className="flex flex-wrap gap-2"
            >
              {tabs.map((tab, index) => {
                const isSelected = activeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    ref={(el) => {
                      tabRefs.current[tab.id] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`billing-tab-${tab.id}`}
                    aria-selected={isSelected}
                    aria-controls="billing-tabpanel"
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => selectFilter(tab.id)}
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
            id="billing-tabpanel"
            role="tabpanel"
            aria-labelledby={`billing-tab-${activeFilter}`}
            tabIndex={0}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2"
          >
            {orders.length === 0 ? (
              <div className="rounded-xl border border-border bg-card p-6 text-center sm:p-8">
                <h3 className="text-base font-bold text-foreground">
                  Belum ada tagihan pada sesi PO ini
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                  Tagihan per pelanggan akan muncul setelah pesanan disetujui
                  dari halaman review impor chat.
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
            ) : visibleOrders.length === 0 ? (
              <div className="rounded-xl border border-border bg-card p-6 text-center sm:p-8">
                <h3 className="text-base font-bold text-foreground">
                  Tidak ada tagihan pada status ini
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                  Tidak ditemukan pesanan dengan status pembayaran yang dipilih.
                </p>
                <div className="mt-4">
                  <button
                    type="button"
                    onClick={() => selectFilter("all")}
                    className="min-h-[44px] cursor-pointer touch-manipulation rounded-lg border-2 border-[#0D9488] bg-card px-4 py-2 text-sm font-semibold text-[#134E4A] hover:bg-[#F0FDFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2"
                  >
                    Lihat semua tagihan
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {visibleOrders.map((order) => (
                  <BillingOrderCard
                    key={order.id}
                    poId={session.id}
                    poSessionName={session.name}
                    order={order}
                    onUpdatePayment={onUpdatePayment}
                    onOrderUpdated={handleOrderUpdated}
                    onAnnounce={setAnnouncement}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

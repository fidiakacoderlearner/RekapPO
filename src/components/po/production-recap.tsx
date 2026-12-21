"use client";

import {
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Printer,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type {
  BillingSessionInfo,
  ProductionRecap,
} from "@/lib/services/billing";

type ProductionRecapViewProps = {
  session: BillingSessionInfo;
  recap: ProductionRecap;
  sellerName: string;
};

const DATE_FORMATTER = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function formatDateOnly(isoDate: string | null): string | null {
  if (!isoDate) {
    return null;
  }
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }
  return DATE_FORMATTER.format(date);
}

export function ProductionRecapView({
  session,
  recap,
  sellerName,
}: ProductionRecapViewProps) {
  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(
    () => new Set(),
  );

  const allExpanded =
    recap.products.length > 0 && expandedKeys.size === recap.products.length;

  const toggleProduct = (key: string) => {
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const toggleAll = () => {
    if (allExpanded) {
      setExpandedKeys(new Set());
    } else {
      setExpandedKeys(new Set(recap.products.map((product) => product.key)));
    }
  };

  const closesLabel = formatDateOnly(session.closesOn);
  const deliveryLabel = formatDateOnly(session.deliveryOn);

  return (
    <div className="min-h-screen bg-background text-foreground print:min-h-0 print:bg-white print:text-black">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#0F766E] focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:outline-none focus:ring-2 focus:ring-[#134E4A] print:hidden"
      >
        Langsung ke isi utama
      </a>

      <header className="border-b border-border bg-card print:hidden">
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
              href={`/po/${session.id}/billing`}
              className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center rounded-lg px-3 py-2 text-sm font-semibold text-muted-foreground hover:bg-[#F0FDFA] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none"
            >
              Tagihan pelanggan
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
        className="mx-auto max-w-5xl space-y-6 px-4 py-6 outline-none sm:px-6 sm:py-8 print:max-w-none print:px-0 print:py-0"
      >
        <section
          aria-labelledby="production-heading"
          className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
        >
          <div className="space-y-1.5">
            <h1
              id="production-heading"
              className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl print:text-black"
            >
              Rekap produksi
            </h1>
            <p className="text-sm text-muted-foreground sm:text-base print:text-slate-700">
              {session.name} (PO #{session.id})
              {closesLabel ? `, tutup PO ${closesLabel}` : ""}
              {deliveryLabel ? `, kirim/ambil ${deliveryLabel}` : ""}.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 print:hidden">
            {recap.products.length > 0 ? (
              <button
                type="button"
                onClick={toggleAll}
                className="min-h-[44px] cursor-pointer touch-manipulation rounded-lg border-2 border-[#0D9488] bg-card px-4 py-2 text-sm font-semibold text-[#134E4A] hover:bg-[#F0FDFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none"
              >
                {allExpanded ? "Tutup semua rincian" : "Buka semua rincian"}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#115E59] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none"
            >
              <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Cetak rekap produksi</span>
            </button>
          </div>
        </section>

        <section
          aria-label="Ringkasan jumlah produksi"
          className="grid grid-cols-1 gap-3 sm:grid-cols-3 print:grid-cols-3"
        >
          <div className="rounded-xl border border-border bg-card p-4 print:border-slate-300">
            <p className="text-xs font-semibold text-muted-foreground print:text-slate-700">
              Jenis produk
            </p>
            <p className="mt-1 text-2xl font-bold text-foreground tabular-nums print:text-black">
              {recap.products.length}
            </p>
          </div>
          <div className="rounded-xl border border-[#0D9488] bg-card p-4 print:border-slate-300">
            <p className="text-xs font-semibold text-[#0F766E] print:text-slate-700">
              Total unit diproduksi
            </p>
            <p className="mt-1 text-2xl font-bold text-foreground tabular-nums print:text-black">
              {recap.totalUnits}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4 print:border-slate-300">
            <p className="text-xs font-semibold text-muted-foreground print:text-slate-700">
              Pesanan disetujui
            </p>
            <p className="mt-1 text-2xl font-bold text-foreground tabular-nums print:text-black">
              {recap.totalOrders}
            </p>
          </div>
        </section>

        <section aria-labelledby="production-list-heading" className="space-y-3">
          <h2
            id="production-list-heading"
            className="text-lg font-bold text-foreground print:text-black"
          >
            Total per produk
          </h2>

          {recap.products.length === 0 ? (
            <div className="rounded-xl border border-border bg-card p-6 text-center sm:p-8">
              <h3 className="text-base font-bold text-foreground">
                Belum ada item produksi pada sesi PO ini
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                Rekap produksi akan terisi otomatis setelah pesanan dari impor
                chat disetujui pada sesi PO ini.
              </p>
              <div className="mt-4 print:hidden">
                <Link
                  href="/dashboard"
                  className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center rounded-lg bg-[#0F766E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#115E59] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2"
                >
                  Kembali ke dasbor
                </Link>
              </div>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-border bg-card print:border-slate-400">
              <ul className="divide-y divide-border print:divide-slate-300">
                {recap.products.map((product) => {
                  const isOpen = expandedKeys.has(product.key);
                  const panelId = `production-detail-${product.key.replace(/[^a-zA-Z0-9_-]/g, "-")}`;

                  return (
                    <li
                      key={product.key}
                      className="break-inside-avoid px-4 py-4 sm:px-5"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-bold text-foreground break-words print:text-black">
                              {product.productName}
                            </h3>
                            {product.isDeletedProduct ? (
                              <span className="inline-flex items-center gap-1 rounded-md border border-[#B45309] bg-[#FEF3C7] px-2 py-0.5 text-xs font-semibold text-[#92400E] print:border-slate-400 print:bg-white print:text-black">
                                <AlertTriangle
                                  className="h-3.5 w-3.5 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>Produk sudah dihapus</span>
                              </span>
                            ) : null}
                          </div>
                          <p className="text-xs text-muted-foreground tabular-nums print:text-slate-700">
                            Dipesan oleh {product.customers.length} pelanggan
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                          <p className="text-xl font-bold text-foreground tabular-nums print:text-black">
                            {product.totalQty}
                            {product.unit ? (
                              <span className="ml-1.5 text-sm font-medium text-muted-foreground print:text-slate-700">
                                {product.unit}
                              </span>
                            ) : null}
                          </p>

                          <button
                            type="button"
                            aria-expanded={isOpen}
                            aria-controls={panelId}
                            onClick={() => toggleProduct(product.key)}
                            className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center gap-1.5 rounded-lg border border-[#64748B] bg-card px-3.5 py-2 text-xs font-semibold text-foreground hover:border-[#0D9488] hover:bg-[#F0FDFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none print:hidden"
                          >
                            <span>
                              {isOpen ? "Tutup rincian" : "Rincian pelanggan"}
                            </span>
                            {isOpen ? (
                              <ChevronUp
                                className="h-4 w-4 shrink-0"
                                aria-hidden="true"
                              />
                            ) : (
                              <ChevronDown
                                className="h-4 w-4 shrink-0"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        </div>
                      </div>

                      <div
                        id={panelId}
                        className={`mt-3 border-t border-dashed border-border pt-3 print:block print:border-slate-300 ${
                          isOpen ? "block" : "hidden"
                        }`}
                      >
                        <p className="mb-2 text-xs font-semibold text-muted-foreground print:text-slate-700">
                          Rincian per pelanggan:
                        </p>
                        <ul className="divide-y divide-border/70 text-sm print:divide-slate-200">
                          {product.customers.map((customer) => (
                            <li
                              key={customer.orderId}
                              className="flex items-center justify-between gap-3 py-1.5"
                            >
                              <span className="min-w-0 break-words font-medium text-foreground print:text-black">
                                {customer.customerName}
                              </span>
                              <span className="shrink-0 font-semibold text-foreground tabular-nums print:text-black">
                                {customer.qty}
                                {product.unit ? ` ${product.unit}` : ""}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

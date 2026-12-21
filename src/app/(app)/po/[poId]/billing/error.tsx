"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

export default function BillingError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const errorMessage =
    error instanceof Error && error.message
      ? error.message
      : "Terjadi gangguan saat memuat data tagihan pelanggan.";

  const digest =
    error instanceof Error &&
    "digest" in error &&
    typeof error.digest === "string"
      ? error.digest
      : null;

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10 text-foreground sm:px-6">
      <div
        role="alert"
        className="w-full max-w-lg rounded-xl border border-[#DC2626] bg-card p-6 sm:p-8"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle
            className="mt-0.5 h-6 w-6 shrink-0 text-[#991B1B]"
            aria-hidden="true"
          />
          <div className="space-y-2">
            <h1 className="text-xl font-bold text-foreground">
              Halaman tagihan gagal dimuat
            </h1>
            <p className="text-sm text-muted-foreground">
              Penyebab: {errorMessage}
            </p>
            {digest ? (
              <p className="text-xs text-muted-foreground tabular-nums">
                Kode rujukan: {digest}
              </p>
            ) : null}
            <p className="text-sm text-foreground">
              Langkah lanjut: coba muat ulang halaman ini atau kembali ke dasbor
              sesi PO.
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => retry()}
            className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-lg bg-[#0F766E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#115E59] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none"
          >
            <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Coba muat ulang</span>
          </button>
          <Link
            href="/dashboard"
            className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center justify-center rounded-lg border-2 border-[#0D9488] bg-card px-5 py-2.5 text-sm font-semibold text-[#134E4A] hover:bg-[#F0FDFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none"
          >
            Kembali ke dasbor
          </Link>
        </div>
      </div>
    </main>
  );
}

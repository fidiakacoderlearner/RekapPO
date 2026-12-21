import { AlertCircle, ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function ReviewBatchNotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10 text-foreground sm:px-6">
      <div className="w-full max-w-lg rounded-xl border border-border bg-card p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <AlertCircle
            className="mt-0.5 h-6 w-6 shrink-0 text-[#0F766E]"
            aria-hidden="true"
          />
          <div className="space-y-2">
            <h1 className="text-xl font-bold text-foreground">
              Batch review tidak ditemukan
            </h1>
            <p className="text-sm text-muted-foreground">
              Penyebab: nomor sesi PO atau batch impor tidak tersedia, atau data
              ini bukan milik akun penjual Anda.
            </p>
            <p className="text-sm text-foreground">
              Langkah lanjut: kembali ke dasbor untuk membuka sesi PO Anda, atau
              periksa daftar katalog produk.
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/dashboard"
            className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-lg bg-[#0F766E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#115E59] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Kembali ke dasbor</span>
          </Link>
          <Link
            href="/products"
            className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center justify-center rounded-lg border-2 border-[#0D9488] bg-card px-5 py-2.5 text-sm font-semibold text-[#134E4A] hover:bg-[#F0FDFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:duration-150 motion-reduce:transition-none"
          >
            Katalog produk
          </Link>
        </div>
      </div>
    </main>
  );
}

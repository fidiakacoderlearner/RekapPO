export default function BillingLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto max-w-5xl space-y-6 px-4 py-6 text-foreground sm:px-6 sm:py-8"
    >
      <div className="space-y-2">
        <p className="text-base font-semibold text-foreground">
          Memuat daftar tagihan pelanggan…
        </p>
        <p className="text-sm text-muted-foreground">
          Sedang menyiapkan total pesanan, status bayar, dan teks tagihan.
        </p>
      </div>

      <div
        className="grid grid-cols-1 gap-3 sm:grid-cols-3"
        aria-hidden="true"
      >
        <div className="h-24 rounded-xl border border-border bg-card" />
        <div className="h-24 rounded-xl border border-border bg-card" />
        <div className="h-24 rounded-xl border border-border bg-card" />
      </div>

      <div className="space-y-4" aria-hidden="true">
        <div className="h-44 rounded-xl border border-border bg-card" />
        <div className="h-44 rounded-xl border border-border bg-card" />
      </div>
    </div>
  );
}

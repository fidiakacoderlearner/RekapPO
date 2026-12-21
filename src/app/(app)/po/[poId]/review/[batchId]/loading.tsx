export default function ReviewBatchLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto max-w-6xl space-y-6 px-4 py-6 text-foreground sm:px-6 sm:py-8"
    >
      <div className="space-y-2">
        <p className="text-base font-semibold text-foreground">
          Memuat data review pesanan…
        </p>
        <p className="text-sm text-muted-foreground">
          Sedang menyiapkan hasil parsing dan katalog produk untuk diperiksa.
        </p>
      </div>

      <div
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
        aria-hidden="true"
      >
        <div className="h-24 rounded-xl border border-border bg-card" />
        <div className="h-24 rounded-xl border border-border bg-card" />
        <div className="h-24 rounded-xl border border-border bg-card" />
        <div className="h-24 rounded-xl border border-border bg-card" />
      </div>

      <div className="space-y-4" aria-hidden="true">
        <div className="h-40 rounded-xl border border-border bg-card" />
        <div className="h-40 rounded-xl border border-border bg-card" />
      </div>
    </div>
  );
}

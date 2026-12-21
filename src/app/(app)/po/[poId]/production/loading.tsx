export default function ProductionLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto max-w-5xl space-y-6 px-4 py-6 text-foreground sm:px-6 sm:py-8"
    >
      <div className="space-y-2">
        <p className="text-base font-semibold text-foreground">
          Memuat rekap produksi…
        </p>
        <p className="text-sm text-muted-foreground">
          Sedang menghitung total produk yang harus disiapkan pada sesi PO.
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

      <div className="space-y-3" aria-hidden="true">
        <div className="h-28 rounded-xl border border-border bg-card" />
        <div className="h-28 rounded-xl border border-border bg-card" />
      </div>
    </div>
  );
}

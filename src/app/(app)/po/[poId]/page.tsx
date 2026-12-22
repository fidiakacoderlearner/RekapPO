import { requireUser } from "@/lib/data/auth";
import { getPoSession } from "@/lib/data/po-sessions";
import { getSessionSummary } from "@/lib/services/summary";
import { formatRupiah } from "@/lib/format";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/po/Badge";

export default async function PoDetailPage({
  params,
}: {
  params: Promise<{ poId: string }>;
}) {
  const { poId } = await params;
  const id = parseInt(poId, 10);
  if (isNaN(id)) notFound();

  const user = await requireUser();
  const session = await getPoSession(user.id, id);
  if (!session) notFound();

  const summary = await getSessionSummary(user.id, id);

  return (
    <div className="container mx-auto px-4 sm:px-6 py-10 sm:py-12 max-w-5xl">
      <div className="glass-panel p-6 sm:p-8 flex flex-wrap justify-between items-start gap-4 mb-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-primary mb-1">Sesi PO</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">{session.name}</h1>
          <p className="text-muted-foreground mt-2 text-sm">Tutup: {session.closesOn}</p>
        </div>
        <div className="flex gap-3">
          <Link href={`/po/${id}/import`} className="glass-btn-primary px-4 py-2 text-sm">Impor Chat</Link>
          <Link href={`/po/${id}/edit`} className="glass-btn-secondary px-4 py-2 text-sm">Edit</Link>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-5 mb-8">
        <div className="glass-panel p-6">
          <p className="text-sm text-muted-foreground mb-1">Pesanan</p>
          <p className="text-2xl font-bold text-foreground">{summary.ordersCount}</p>
        </div>
        <div className="glass-panel p-6">
          <p className="text-sm text-muted-foreground mb-1">Item</p>
          <p className="text-2xl font-bold text-foreground">{summary.itemsCount}</p>
        </div>
        <div className="glass-panel p-6">
          <p className="text-sm text-muted-foreground mb-1">Total</p>
          <p className="text-2xl font-bold text-primary">{formatRupiah(summary.totalRevenue)}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 mb-8">
        <Link href={`/po/${id}/production`} className="glass-btn-secondary px-4 py-2 text-sm text-primary">
          Lihat Rekap Produksi →
        </Link>
        <Link href={`/po/${id}/billing`} className="glass-btn-secondary px-4 py-2 text-sm text-primary">
          Lihat Tagihan →
        </Link>
      </div>

      <div className="glass-panel p-6 sm:p-8">
        <h2 className="text-lg font-bold mb-4 text-foreground">Daftar Pesanan</h2>
        {summary.orderList.length === 0 ? (
          <p className="text-muted-foreground text-sm">Belum ada pesanan. Impor chat WhatsApp untuk mulai.</p>
        ) : (
          <div className="space-y-3">
            {summary.orderList.map((o) => (
              <div key={o.id} className="glass-row flex flex-wrap justify-between items-center gap-3 p-4">
                <div className="space-y-1.5">
                  <p className="font-semibold text-foreground">{o.customerName}</p>
                  <Badge kind="payment" value={o.paymentStatus as "belum" | "dp" | "lunas"} />
                </div>
                <p className="font-bold text-foreground">{formatRupiah(o.total)}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

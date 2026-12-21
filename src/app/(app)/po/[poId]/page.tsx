import { requireUser } from "@/lib/data/auth";
import { getPoSession } from "@/lib/data/po-sessions";
import { getSessionSummary } from "@/lib/services/summary";
import { formatRupiah } from "@/lib/format";
import Link from "next/link";
import { notFound } from "next/navigation";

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
    <div className="container mx-auto px-6 py-12 max-w-5xl">
      <div className="flex justify-between items-start mb-8">
        <div>
          <p className="text-sm text-muted-foreground mb-1">Sesi PO</p>
          <h1 className="text-3xl font-bold">{session.name}</h1>
          <p className="text-muted-foreground mt-2">Tutup: {session.closesOn}</p>
        </div>
        <div className="flex gap-3">
          <Link href={`/po/${id}/import`} className="bg-primary text-white px-4 py-2 rounded-lg font-bold text-sm">Impor Chat</Link>
          <Link href={`/po/${id}/edit`} className="border border-border px-4 py-2 rounded-lg font-bold text-sm">Edit</Link>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-2xl border border-border">
          <p className="text-sm text-muted-foreground">Pesanan</p>
          <p className="text-2xl font-bold">{summary.ordersCount}</p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-border">
          <p className="text-sm text-muted-foreground">Item</p>
          <p className="text-2xl font-bold">{summary.itemsCount}</p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-border">
          <p className="text-sm text-muted-foreground">Total</p>
          <p className="text-2xl font-bold">{formatRupiah(summary.totalRevenue)}</p>
        </div>
      </div>

      <div className="flex gap-4 mb-8">
        <Link href={`/po/${id}/production`} className="text-primary font-semibold hover:underline">Lihat Rekap Produksi →</Link>
        <Link href={`/po/${id}/billing`} className="text-primary font-semibold hover:underline">Lihat Tagihan →</Link>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-border">
        <h2 className="text-lg font-bold mb-4">Daftar Pesanan</h2>
        {summary.orderList.length === 0 ? (
          <p className="text-muted-foreground text-sm">Belum ada pesanan. Impor chat WhatsApp untuk mulai.</p>
        ) : (
          <div className="space-y-3">
            {summary.orderList.map((o) => (
              <div key={o.id} className="flex justify-between items-center p-4 border border-border rounded-xl">
                <div>
                  <p className="font-semibold">{o.customerName}</p>
                  <p className="text-xs text-muted-foreground">{o.paymentStatus}</p>
                </div>
                <p className="font-bold">{formatRupiah(o.total)}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

import { requireUser } from "@/lib/data/auth";
import { listPoSessions } from "@/lib/data/po-sessions";
import Link from "next/link";
import { formatRupiah } from "@/lib/format";

export default async function DashboardPage() {
  const user = await requireUser();
  const sessions = await listPoSessions(user.id);

  return (
    <div className="container mx-auto px-6 py-12 max-w-5xl">
      <div className="flex justify-between items-center mb-12">
        <h1 className="text-3xl font-bold">Halo, {user.name}</h1>
        <Link 
          href="/po/new" 
          className="bg-primary text-white px-6 py-2 rounded-lg font-bold hover:bg-primary/95 transition cursor-pointer"
        >
          + Sesi PO Baru
        </Link>
      </div>
      
      {sessions.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-border shadow-sm text-center">
          <h2 className="text-xl font-semibold mb-2">Belum ada sesi PO</h2>
          <p className="text-muted-foreground mb-6">Mulai sesi PO pertama Anda untuk mulai merekap pesanan.</p>
          <Link href="/po/new" className="text-primary font-bold hover:underline">Buat Sesi PO Pertama →</Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {sessions.map((s) => (
            <Link href={`/po/${s.id}`} key={s.id} className="block group">
              <div className="bg-white p-6 rounded-2xl border border-border shadow-sm group-hover:border-primary transition">
                <h3 className="text-lg font-bold mb-1">{s.name}</h3>
                <p className="text-sm text-muted-foreground mb-4">Tutup: {new Date(s.closesOn).toLocaleDateString("id-ID")}</p>
                <div className="text-sm font-semibold text-primary">Lihat Detail →</div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

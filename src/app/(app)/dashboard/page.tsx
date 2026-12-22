import { requireUser } from "@/lib/data/auth";
import { listPoSessions } from "@/lib/data/po-sessions";
import Link from "next/link";

export default async function DashboardPage() {
  const user = await requireUser();
  const sessions = await listPoSessions(user.id);

  return (
    <div className="container mx-auto px-4 sm:px-6 py-10 sm:py-12 max-w-5xl">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-10">
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Halo, {user.name}</h1>
        <Link
          href="/po/new"
          className="glass-btn-primary px-5 py-2.5 text-sm sm:text-base"
        >
          + Sesi PO Baru
        </Link>
      </div>
      
      {sessions.length === 0 ? (
        <div className="glass-panel p-10 sm:p-12 text-center">
          <h2 className="text-xl font-semibold mb-2 text-foreground">Belum ada sesi PO</h2>
          <p className="text-muted-foreground mb-6">Mulai sesi PO pertama Anda untuk mulai merekap pesanan.</p>
          <Link href="/po/new" className="glass-btn-secondary px-5 py-2.5 text-sm font-bold text-primary">
            Buat Sesi PO Pertama →
          </Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {sessions.map((s) => (
            <Link href={`/po/${s.id}`} key={s.id} className="block group rounded-2xl">
              <div className="glass-card p-6">
                <h3 className="text-lg font-bold mb-1 text-foreground group-hover:text-primary transition-colors">{s.name}</h3>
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

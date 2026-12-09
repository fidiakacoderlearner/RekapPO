import { requireUser } from "@/lib/data/auth";
import Link from "next/link";

export default async function DashboardPage() {
  const user = await requireUser();

  return (
    <div className="container mx-auto px-6 py-12">
      <div className="flex justify-between items-center mb-12">
        <h1 className="text-3xl font-bold">Halo, {user.name}</h1>
        <Link href="/po/new" className="bg-primary text-white px-6 py-2 rounded-lg font-bold hover:bg-primary/90">
          + Sesi PO Baru
        </Link>
      </div>
      
      <div className="bg-white p-8 rounded-2xl border border-border shadow-sm text-center">
        <h2 className="text-xl font-semibold mb-4">Belum ada sesi PO</h2>
        <p className="text-muted-foreground">Mulai sesi PO pertama Anda untuk mulai merekap pesanan WhatsApp.</p>
      </div>
    </div>
  );
}

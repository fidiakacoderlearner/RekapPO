import { requireUser } from "@/lib/data/auth";
import { db } from "@/lib/db";
import { poSessions } from "@/db/schema";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function NewPoPage() {
  await requireUser();

  async function handleCreate(formData: FormData) {
    "use server";
    const u = await requireUser();
    const name = formData.get("name") as string;
    const closesOn = formData.get("closesOn") as string;
    const deliveryOn = formData.get("deliveryOn") as string;

    const [session] = await db.insert(poSessions).values({
      userId: u.id,
      name,
      closesOn,
      deliveryOn: deliveryOn || null,
    }).returning();

    redirect(`/po/${session.id}`);
  }

  return (
    <div className="container mx-auto px-4 sm:px-6 py-10 sm:py-12 max-w-xl">
      <h1 className="text-2xl sm:text-3xl font-bold mb-8 text-foreground">Buat Sesi PO Baru</h1>
      <form action={handleCreate} className="glass-panel-strong p-6 sm:p-8 space-y-6">
        <div>
          <label htmlFor="po-name" className="block text-sm font-semibold mb-2 text-foreground">Nama Sesi</label>
          <input id="po-name" type="text" name="name" required className="glass-input" placeholder="Mis: PO Kue Lebaran" />
        </div>
        <div>
          <label htmlFor="po-closes" className="block text-sm font-semibold mb-2 text-foreground">Tanggal Tutup</label>
          <input id="po-closes" type="date" name="closesOn" required className="glass-input" />
        </div>
        <div>
          <label htmlFor="po-delivery" className="block text-sm font-semibold mb-2 text-foreground">Tanggal Kirim/Ambil</label>
          <input id="po-delivery" type="date" name="deliveryOn" className="glass-input" />
        </div>
        <div className="flex gap-3 pt-2">
          <Link href="/dashboard" className="glass-btn-secondary flex-1 py-3">Batal</Link>
          <button type="submit" className="glass-btn-primary flex-1 py-3">Simpan</button>
        </div>
      </form>
    </div>
  );
}

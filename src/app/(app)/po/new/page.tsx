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
    <div className="container mx-auto px-6 py-12 max-w-xl">
      <h1 className="text-2xl font-bold mb-8">Buat Sesi PO Baru</h1>
      <form action={handleCreate} className="bg-white p-8 rounded-2xl border border-border shadow-sm space-y-6">
        <div>
          <label className="block text-sm font-semibold mb-2">Nama Sesi</label>
          <input type="text" name="name" required className="w-full p-3 border border-border rounded-lg" placeholder="Mis: PO Kue Lebaran" />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-2">Tanggal Tutup</label>
          <input type="date" name="closesOn" required className="w-full p-3 border border-border rounded-lg" />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-2">Tanggal Kirim/Ambil</label>
          <input type="date" name="deliveryOn" className="w-full p-3 border border-border rounded-lg" />
        </div>
        <div className="flex gap-4">
          <Link href="/dashboard" className="flex-1 text-center py-3 rounded-lg border border-border font-bold">Batal</Link>
          <button type="submit" className="flex-1 bg-primary text-white py-3 rounded-lg font-bold hover:bg-primary/95">Simpan</button>
        </div>
      </form>
    </div>
  );
}

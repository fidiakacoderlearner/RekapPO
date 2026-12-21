import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { REKAPPO_CONFIG } from "@/config/rekappo";
import { requireUser } from "@/lib/data/auth";
import { getPoSession } from "@/lib/data/po-sessions";
import { ImportForm } from "./import-form";

export const metadata: Metadata = {
  title: "Impor Chat | RekapPO",
  description:
    "Tempel chat WhatsApp pesanan lalu ubah menjadi tabel pesanan yang bisa diperiksa sebelum disimpan.",
};

export default async function ImportChatPage({
  params,
}: {
  params: Promise<{ poId: string }>;
}) {
  const user = await requireUser();
  const { poId } = await params;

  const id = Number(poId);
  if (!Number.isInteger(id) || id <= 0) {
    notFound();
  }

  const session = await getPoSession(user.id, id);
  if (!session) {
    notFound();
  }

  return (
    <div className="container mx-auto px-4 sm:px-6 py-8 sm:py-12 max-w-3xl">
      <nav className="text-sm text-muted-foreground mb-4">
        <Link href={`/po/${id}`} className="hover:underline">
          ← Kembali ke sesi
        </Link>
      </nav>

      <div className="mb-8">
        <p className="text-sm text-muted-foreground mb-1">Sesi PO</p>
        <h1 className="text-2xl sm:text-3xl font-bold">{session.name}</h1>
        <p className="text-muted-foreground mt-2">
          Tempel chat, lalu periksa hasilnya sebelum disimpan. Tidak ada
          pesanan yang tersimpan pada tahap ini.
        </p>
      </div>

      <div className="bg-white p-5 sm:p-8 rounded-2xl border border-border shadow-sm">
        <ImportForm poId={id} maxBytes={REKAPPO_CONFIG.maxPasteBytes} />
      </div>

      <div className="mt-6 text-sm text-muted-foreground space-y-1">
        <p>Tips:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Salin chat apa adanya, termasuk tanggal dan nama pengirim.</li>
          <li>Baris alamat atau petunjuk bayar akan dipisahkan sebagai catatan.</li>
          <li>Nama produk yang beda ejaan akan dicocokkan dan ditandai bila ragu.</li>
        </ul>
      </div>
    </div>
  );
}

import { requireUser } from "@/lib/data/auth";
import Link from "next/link";
import { REKAPPO_CONFIG } from "@/config/rekappo";

export default async function SettingsPage() {
  const user = await requireUser();

  return (
    <div className="container mx-auto px-6 py-12 max-w-xl">
      <h1 className="text-2xl font-bold mb-8">Pengaturan Seller (Seller Display Name)</h1>

      <form className="space-y-4" noValidate>
        <div>
          <label className="block text-sm font-semibold mb-2">Nama Penjual (sellerDisplayName)</label>
          <input type="text" name="sellerDisplayName" required placeholder="Contoh: Rina" className="w-full p-3 border border-border rounded-lg" />
        </div>

        <div>
          <label className="block text-sm font-semibold mb-2">Rata-rata Kemiripan (fuzzyUpper / fuzzyLower)</label>
          <select name="fuzzyUpper" value={REKAPPO_CONFIG.fuzzyUpper} className="w-full p-3 border border-border rounded-lg">
            <option value="0.85">0.85</option>
            <option value="0.80">0.80</option>
            <option value="0.70">0.70</option>
          </select>
          <select name="fuzzyLower" value={REKAPPO_CONFIG.fuzzyLower} className="w-full p-3 border border-border rounded-lg">
            <option value="0.65">0.65</option>
            <option value="0.60">0.60</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-semibold mb-2">Satuan (unit)</label>
          <input type="text" name="units" placeholder="x, box, pcs, loyang" className="w-full p-3 border border-border rounded-lg" />
        </div>

        <div>
          <label className="block text-sm font-semibold mb-2">Catatan &amp; Notification Keywords</label>
          <textarea name="noteKeywords" rows={3} placeholder="alamat, kirim, antar..." className="w-full p-3 border border-border rounded-lg resize-none"></textarea>
        </div>

        <div>
          <label className="block text-sm font-semibold mb-2">Payment Keywords</label>
          <textarea name="paymentKeywords" rows={3} placeholder="tf, transfer, sudah bayar..." className="w-full p-3 border border-border rounded-lg resize-none"></textarea>
        </div>

        <div>
          <label className="block text-sm font-semibold mb-2">System Message Patterns</label>
          <textarea name="systemMessagePatterns" rows={3} placeholder="pesanan dan panggilan bersifat end-to-end..." className="w-full p-3 border border-border rounded-lg resize-none"></textarea>
        </div>

        <button type="submit" className="w-full bg-primary text-white py-3 rounded-lg font-bold hover:bg-primary/90 transition cursor-pointer">
          Perbarisin Pengaturan
        </button>
      </form>

      <div className="mt-8 space-y-4">
        <p className="text-muted-foreground text-sm">Pengaturan akan disimpan ke database setelah digunakan.</p>
      </div>
    </div>
  );
}


import { requireUser } from "@/lib/data/auth";
import { REKAPPO_CONFIG } from "@/config/rekappo";

export default async function SettingsPage() {
  const user = await requireUser();

  return (
    <div className="w-full max-w-5xl mx-auto py-8 sm:py-12">
      <h1 className="text-3xl sm:text-4xl font-extrabold mb-3 text-foreground">
        Pengaturan Seller (Seller Display Name)
      </h1>
      <p className="text-muted-foreground mb-8 text-base">
        Sesuaikan identitas penjual dan parameter parser agar hasil rekap WhatsApp makin akurat.
      </p>

      <form className="glass-panel-strong p-7 sm:p-10 space-y-6" noValidate>
        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <label htmlFor="sellerDisplayName" className="block text-sm font-semibold mb-2 text-foreground">Nama Penjual (sellerDisplayName)</label>
            <input id="sellerDisplayName" type="text" name="sellerDisplayName" required placeholder="Contoh: Rina" className="glass-input" />
          </div>

          <div>
            <label htmlFor="units" className="block text-sm font-semibold mb-2 text-foreground">Satuan (unit)</label>
            <input id="units" type="text" name="units" placeholder="x, box, pcs, loyang" className="glass-input" />
          </div>
        </div>

        <div>
          <label htmlFor="fuzzyUpper" className="block text-sm font-semibold mb-2 text-foreground">Rata-rata Kemiripan (fuzzyUpper / fuzzyLower)</label>
          <div className="grid sm:grid-cols-2 gap-4">
            <select id="fuzzyUpper" name="fuzzyUpper" value={REKAPPO_CONFIG.fuzzyUpper} className="glass-input">
              <option value="0.85">0.85</option>
              <option value="0.80">0.80</option>
              <option value="0.70">0.70</option>
            </select>
            <select id="fuzzyLower" name="fuzzyLower" value={REKAPPO_CONFIG.fuzzyLower} aria-label="fuzzyLower" className="glass-input">
              <option value="0.65">0.65</option>
              <option value="0.60">0.60</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="noteKeywords" className="block text-sm font-semibold mb-2 text-foreground">Catatan &amp; Notification Keywords</label>
          <textarea id="noteKeywords" name="noteKeywords" rows={3} placeholder="alamat, kirim, antar..." className="glass-input resize-none"></textarea>
        </div>

        <div>
          <label htmlFor="paymentKeywords" className="block text-sm font-semibold mb-2 text-foreground">Payment Keywords</label>
          <textarea id="paymentKeywords" name="paymentKeywords" rows={3} placeholder="tf, transfer, sudah bayar..." className="glass-input resize-none"></textarea>
        </div>

        <div>
          <label htmlFor="systemMessagePatterns" className="block text-sm font-semibold mb-2 text-foreground">System Message Patterns</label>
          <textarea id="systemMessagePatterns" name="systemMessagePatterns" rows={3} placeholder="pesanan dan panggilan bersifat end-to-end..." className="glass-input resize-none"></textarea>
        </div>

        <button type="submit" className="glass-btn-primary w-full sm:w-auto px-10 py-3.5">
          Perbarisin Pengaturan
        </button>
      </form>

      <div className="mt-6">
        <p className="text-muted-foreground text-sm">Pengaturan akan disimpan ke database setelah digunakan.</p>
      </div>
    </div>
  );
}


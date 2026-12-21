import { requireUser } from "@/lib/data/auth";
import { REKAPPO_CONFIG } from "@/config/rekappo";

export default async function SettingsPage() {
  await requireUser();

  return (
    <div className="container mx-auto px-6 py-12 max-w-xl">
      <h1 className="text-2xl font-bold mb-8">Pengaturan Seller (Seller Display Name)</h1>

      <form className="space-y-4" noValidate>
        <div>
          <label htmlFor="sellerDisplayName" className="block text-sm font-semibold mb-2">
            Nama Penjual (sellerDisplayName)
          </label>
          <input
            id="sellerDisplayName"
            type="text"
            name="sellerDisplayName"
            required
            placeholder="Contoh: Rina"
            className="w-full p-3 border border-border rounded-lg"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="fuzzyUpper" className="block text-sm font-semibold mb-2">
              Ambang Kemiripan Atas (fuzzyUpper)
            </label>
            <select
              id="fuzzyUpper"
              name="fuzzyUpper"
              defaultValue={String(REKAPPO_CONFIG.fuzzyUpper)}
              className="w-full min-h-[44px] p-3 border border-border rounded-lg bg-white cursor-pointer"
            >
              <option value="0.85">0.85</option>
              <option value="0.80">0.80</option>
              <option value="0.70">0.70</option>
            </select>
          </div>
          <div>
            <label htmlFor="fuzzyLower" className="block text-sm font-semibold mb-2">
              Ambang Kemiripan Bawah (fuzzyLower)
            </label>
            <select
              id="fuzzyLower"
              name="fuzzyLower"
              defaultValue={String(REKAPPO_CONFIG.fuzzyLower)}
              className="w-full min-h-[44px] p-3 border border-border rounded-lg bg-white cursor-pointer"
            >
              <option value="0.65">0.65</option>
              <option value="0.60">0.60</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="units" className="block text-sm font-semibold mb-2">
            Satuan (unit)
          </label>
          <input
            id="units"
            type="text"
            name="units"
            placeholder="x, box, pcs, loyang"
            className="w-full p-3 border border-border rounded-lg"
          />
        </div>

        <div>
          <label htmlFor="noteKeywords" className="block text-sm font-semibold mb-2">
            Catatan &amp; Notification Keywords
          </label>
          <textarea
            id="noteKeywords"
            name="noteKeywords"
            rows={3}
            placeholder="alamat, kirim, antar..."
            className="w-full p-3 border border-border rounded-lg resize-none"
          />
        </div>

        <div>
          <label htmlFor="paymentKeywords" className="block text-sm font-semibold mb-2">
            Payment Keywords
          </label>
          <textarea
            id="paymentKeywords"
            name="paymentKeywords"
            rows={3}
            placeholder="tf, transfer, sudah bayar..."
            className="w-full p-3 border border-border rounded-lg resize-none"
          />
        </div>

        <div>
          <label htmlFor="systemMessagePatterns" className="block text-sm font-semibold mb-2">
            System Message Patterns
          </label>
          <textarea
            id="systemMessagePatterns"
            name="systemMessagePatterns"
            rows={3}
            placeholder="pesanan dan panggilan bersifat end-to-end..."
            className="w-full p-3 border border-border rounded-lg resize-none"
          />
        </div>

        <button
          type="submit"
          className="w-full min-h-[44px] bg-primary text-white py-3 rounded-lg font-bold hover:bg-primary/90 transition cursor-pointer"
        >
          Simpan Pengaturan
        </button>
      </form>

      <div className="mt-8 space-y-4">
        <p className="text-muted-foreground text-sm">Pengaturan akan disimpan ke database setelah digunakan.</p>
      </div>
    </div>
  );
}


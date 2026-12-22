import { requireUser } from "@/lib/data/auth";
import { getProduct } from "@/lib/data/products";
import { listAliases, addAlias, deleteAlias } from "@/lib/services/aliases";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";

export default async function ProductAliasPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const productId = parseInt(id, 10);
  if (isNaN(productId)) notFound();

  const user = await requireUser();
  const product = await getProduct(user.id, productId);
  if (!product) notFound();

  const aliases = await listAliases(user.id, productId);

  async function handleAddAlias(formData: FormData) {
    "use server";
    const u = await requireUser();
    const aliasText = formData.get("alias") as string;
    if (!aliasText) return;
    try {
      await addAlias(u.id, productId, aliasText);
      revalidatePath(`/products/${productId}`);
    } catch (err) {
      console.error(err instanceof Error ? err.message : err);
    }
  }

  async function handleDeleteAlias(formData: FormData) {
    "use server";
    const u = await requireUser();
    const aliasId = parseInt(formData.get("aliasId") as string, 10);
    if (!isNaN(aliasId)) {
      await deleteAlias(u.id, aliasId);
      revalidatePath(`/products/${productId}`);
    }
  }

  return (
    <div className="container mx-auto px-4 sm:px-6 py-10 sm:py-12 max-w-3xl">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Alias Produk: {product.name}</h1>
          <p className="text-muted-foreground">Kelola variasi nama untuk akurasi parser WhatsApp.</p>
        </div>
        <Link href="/products" className="text-sm text-primary font-semibold hover:underline">
          ← Kembali ke Produk
        </Link>
      </div>

      <div className="glass-panel-strong p-6 sm:p-8 space-y-6">
        <form action={handleAddAlias} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            name="alias"
            required
            aria-label="Alias produk baru"
            placeholder="Mis: brownis, brs coklat"
            className="glass-input flex-1 text-sm"
          />
          <button
            type="submit"
            className="glass-btn-primary px-6 py-3 text-sm whitespace-nowrap"
          >
            Tambah Alias
          </button>
        </form>

        <div className="border-t border-border pt-6">
          <h2 className="font-bold mb-4 text-foreground">Daftar Alias Aktif ({aliases.length})</h2>
          {aliases.length === 0 ? (
            <p className="text-muted-foreground text-sm">Belum ada alias terdaftar.</p>
          ) : (
            <div className="space-y-2.5">
              {aliases.map((a) => (
                <div key={a.id} className="glass-row flex justify-between items-center p-3.5">
                  <span className="font-medium text-sm text-foreground">“{a.alias}”</span>
                  <form action={handleDeleteAlias}>
                    <input type="hidden" name="aliasId" value={a.id} />
                    <button
                      type="submit"
                      className="text-xs text-destructive hover:underline cursor-pointer font-semibold px-2 py-1 rounded-md"
                    >
                      Hapus
                    </button>
                  </form>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

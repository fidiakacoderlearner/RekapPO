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
    <div className="container mx-auto px-6 py-12 max-w-3xl">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold">Alias Produk: {product.name}</h1>
          <p className="text-muted-foreground">Kelola variasi nama untuk akurasi parser WhatsApp.</p>
        </div>
        <Link href="/products" className="text-sm text-primary font-semibold hover:underline">
          ← Kembali ke Produk
        </Link>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-border shadow-sm space-y-6">
        <form action={handleAddAlias} className="flex gap-4">
          <input 
            type="text" 
            name="alias" 
            required 
            placeholder="Mis: brownis, brs coklat"
            className="flex-1 p-3 border border-border rounded-lg text-sm"
          />
          <button 
            type="submit"
            className="bg-primary text-white px-6 py-3 rounded-lg font-bold hover:bg-primary/95 transition cursor-pointer text-sm"
          >
            Tambah Alias
          </button>
        </form>

        <div className="border-t border-border pt-6">
          <h2 className="font-bold mb-4">Daftar Alias Aktif ({aliases.length})</h2>
          {aliases.length === 0 ? (
            <p className="text-muted-foreground text-sm">Belum ada alias terdaftar.</p>
          ) : (
            <div className="space-y-2">
              {aliases.map((a) => (
                <div key={a.id} className="flex justify-between items-center p-3 border border-border rounded-lg bg-muted/30">
                  <span className="font-medium text-sm">“{a.alias}”</span>
                  <form action={handleDeleteAlias}>
                    <input type="hidden" name="aliasId" value={a.id} />
                    <button 
                      type="submit" 
                      className="text-xs text-destructive hover:underline cursor-pointer font-semibold"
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

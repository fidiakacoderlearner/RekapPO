import { requireUser } from "@/lib/data/auth";
import { listProducts } from "@/lib/data/products";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { products } from "@/db/schema";

export default async function ProductsPage() {
  const user = await requireUser();
  const productList = await listProducts(user.id);

  async function handleCreateProduct(formData: FormData) {
    "use server";
    const u = await requireUser();
    const name = formData.get("name") as string;
    const price = parseInt(formData.get("price") as string, 10);
    const unit = formData.get("unit") as string;

    if (!name || isNaN(price)) return;

    try {
      await db.insert(products).values({
        userId: u.id,
        name: name.trim(),
        price,
        unit: unit ? unit.trim() : null,
      });
      revalidatePath("/products");
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <div className="container mx-auto px-4 sm:px-6 py-10 sm:py-12 max-w-5xl">
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Kelola Produk</h1>
        <p className="text-muted-foreground">Daftar produk PO dan harga satuan.</p>
      </div>

      <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
        <div className="glass-panel-strong p-6 h-fit">
          <h2 className="text-lg font-bold mb-4 text-foreground">Tambah Produk Baru</h2>
          <form action={handleCreateProduct} className="space-y-4">
            <div>
              <label htmlFor="product-name" className="block text-sm font-semibold mb-1.5 text-foreground">Nama Produk</label>
              <input
                id="product-name"
                type="text"
                name="name"
                required
                placeholder="Mis: Brownies Coklat"
                className="glass-input text-sm"
              />
            </div>
            <div>
              <label htmlFor="product-price" className="block text-sm font-semibold mb-1.5 text-foreground">Harga (Rp)</label>
              <input
                id="product-price"
                type="number"
                name="price"
                required
                min="0"
                placeholder="Mis: 35000"
                className="glass-input text-sm"
              />
            </div>
            <div>
              <label htmlFor="product-unit" className="block text-sm font-semibold mb-1.5 text-foreground">Satuan (Opsional)</label>
              <input
                id="product-unit"
                type="text"
                name="unit"
                placeholder="Mis: loyang / pcs / box"
                className="glass-input text-sm"
              />
            </div>
            <button
              type="submit"
              className="glass-btn-primary w-full py-3"
            >
              Simpan Produk
            </button>
          </form>
        </div>

        <div className="md:col-span-2 glass-panel p-6">
          <h2 className="text-lg font-bold mb-4 text-foreground">Katalog Produk ({productList.length})</h2>
          {productList.length === 0 ? (
            <p className="text-muted-foreground text-sm py-8 text-center">Belum ada produk. Tambahkan produk di samping.</p>
          ) : (
            <div className="space-y-3">
              {productList.map((p) => (
                <div key={p.id} className="glass-row flex flex-wrap justify-between items-center gap-3 p-4">
                  <div>
                    <h3 className="font-bold text-foreground">{p.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      Rp {p.price.toLocaleString("id-ID")}{p.unit ? ` / ${p.unit}` : ""}
                    </p>
                  </div>
                  <Link
                    href={`/products/${p.id}`}
                    className="glass-btn-secondary text-xs px-3 py-1.5"
                  >
                    Kelola Alias
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

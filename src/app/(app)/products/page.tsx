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
    <div className="container mx-auto px-6 py-12 max-w-5xl">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold">Kelola Produk</h1>
          <p className="text-muted-foreground">Daftar produk PO dan harga satuan.</p>
        </div>
        <Link href="/dashboard" className="text-sm text-primary font-semibold hover:underline">
          ← Kembali ke Dashboard
        </Link>
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        <div className="bg-white p-6 rounded-2xl border border-border shadow-sm h-fit">
          <h2 className="text-lg font-bold mb-4">Tambah Produk Baru</h2>
          <form action={handleCreateProduct} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold mb-1">Nama Produk</label>
              <input 
                type="text" 
                name="name" 
                required 
                placeholder="Mis: Brownies Coklat"
                className="w-full p-3 border border-border rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Harga (Rp)</label>
              <input 
                type="number" 
                name="price" 
                required 
                min="0"
                placeholder="Mis: 35000"
                className="w-full p-3 border border-border rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Satuan (Opsional)</label>
              <input 
                type="text" 
                name="unit" 
                placeholder="Mis: loyang / pcs / box"
                className="w-full p-3 border border-border rounded-lg text-sm"
              />
            </div>
            <button 
              type="submit"
              className="w-full bg-primary text-white py-3 rounded-lg font-bold hover:bg-primary/95 transition cursor-pointer"
            >
              Simpan Produk
            </button>
          </form>
        </div>

        <div className="md:col-span-2 bg-white p-6 rounded-2xl border border-border shadow-sm">
          <h2 className="text-lg font-bold mb-4">Katalog Produk ({productList.length})</h2>
          {productList.length === 0 ? (
            <p className="text-muted-foreground text-sm py-8 text-center">Belum ada produk. Tambahkan produk di samping.</p>
          ) : (
            <div className="space-y-4">
              {productList.map((p) => (
                <div key={p.id} className="flex justify-between items-center p-4 border border-border rounded-xl">
                  <div>
                    <h3 className="font-bold text-foreground">{p.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      Rp {p.price.toLocaleString("id-ID")}{p.unit ? ` / ${p.unit}` : ""}
                    </p>
                  </div>
                  <Link 
                    href={`/products/${p.id}`}
                    className="text-xs bg-muted text-muted-foreground px-3 py-1.5 rounded-md font-semibold hover:bg-border transition cursor-pointer"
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

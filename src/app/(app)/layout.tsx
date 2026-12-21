import Link from "next/link";
import { requireUser } from "@/lib/data/auth";
import { signOutAction } from "./actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-white">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link href="/dashboard" className="font-bold text-primary text-lg">RekapPO</Link>
            <nav className="flex items-center gap-4 text-sm font-medium">
              <Link href="/dashboard" className="hover:text-primary">Dashboard</Link>
              <Link href="/products" className="hover:text-primary">Produk</Link>
              <Link href="/settings" className="hover:text-primary">Pengaturan</Link>
            </nav>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-muted-foreground hidden sm:inline">{user.email}</span>
            <form action={signOutAction}>
              <button type="submit" className="px-3 py-2 rounded-lg border border-border hover:bg-muted cursor-pointer">Keluar</button>
            </form>
          </div>
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}

import { requireUser } from "@/lib/data/auth";
import { signOutAction } from "./actions";
import { FloatingSidebar } from "@/components/ui/floating-sidebar";

const appNavItems = [
  { href: "/dashboard", label: "Dashboard", iconName: "dashboard" as const },
  { href: "/products", label: "Produk", iconName: "products" as const },
  { href: "/settings", label: "Pengaturan", iconName: "settings" as const },
];

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  return (
    <div className="min-h-screen">
      <FloatingSidebar
        brandHref="/dashboard"
        items={appNavItems}
        userEmail={user.email}
        signOutAction={signOutAction}
      />
      <main className="lg:pl-[18.5rem] lg:pr-8 px-4 sm:px-6 pt-18 lg:pt-4 pb-12 min-h-screen">
        {children}
      </main>
    </div>
  );
}

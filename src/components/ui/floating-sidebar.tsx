"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, LayoutDashboard, Package, Settings, LogOut } from "lucide-react";

export type SidebarLinkItem = {
  href: string;
  label: string;
  iconName: "dashboard" | "products" | "settings";
};

function SidebarIcon({ name }: { name: SidebarLinkItem["iconName"] }) {
  switch (name) {
    case "dashboard":
      return <LayoutDashboard className="w-4 h-4 shrink-0" aria-hidden="true" />;
    case "products":
      return <Package className="w-4 h-4 shrink-0" aria-hidden="true" />;
    case "settings":
      return <Settings className="w-4 h-4 shrink-0" aria-hidden="true" />;
  }
}

type Props = {
  brandHref: string;
  items: SidebarLinkItem[];
  userEmail: string;
  signOutAction: () => Promise<void>;
};

export function FloatingSidebar({ brandHref, items, userEmail, signOutAction }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const close = () => setOpen(false);

  const navContent = (
    <div className="flex flex-col h-full">
      {/* Brand */}
      <div className="flex items-center justify-between gap-2 px-2 pb-5 border-b border-white/55">
        <Link
          href={brandHref}
          onClick={close}
          className="flex items-center gap-2.5 group"
        >
          <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-secondary text-white flex items-center justify-center font-display font-extrabold text-base shadow-sm">
            R
          </span>
          <span className="text-lg font-display font-extrabold tracking-tight text-foreground group-hover:text-primary transition-colors">
            RekapPO
          </span>
        </Link>
        <button
          type="button"
          onClick={close}
          aria-label="Tutup menu navigasi"
          className="lg:hidden glass-btn-secondary p-1.5 rounded-lg"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Navigasi aplikasi" className="flex-1 overflow-y-auto py-5 space-y-1.5">
        {items.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={close}
              aria-current={isActive ? "page" : undefined}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-semibold transition-all duration-180 ${
                isActive
                  ? "bg-white/65 text-primary border border-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_6px_16px_rgba(15,118,110,0.12)]"
                  : "text-foreground/85 border border-transparent hover:bg-white/45 hover:text-primary hover:border-white/60"
              }`}
            >
              <SidebarIcon name={item.iconName} />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer Area */}
      <div className="pt-4 border-t border-white/55 space-y-2.5">
        <p className="px-2 text-xs font-medium text-foreground/75 truncate" title={userEmail}>
          {userEmail}
        </p>
        <form action={signOutAction}>
          <button
            type="submit"
            className="glass-btn-secondary w-full py-2 px-3 text-sm justify-center bg-white/50 hover:bg-white/80"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            Keluar
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile floating menu trigger */}
      <div className="lg:hidden fixed top-4 left-4 z-50 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          aria-label="Buka menu navigasi"
          className="glass-sidebar-trigger px-3.5 py-2.5 inline-flex items-center gap-2 text-sm font-display font-bold text-foreground cursor-pointer"
        >
          <Menu className="w-4 h-4 text-primary" aria-hidden="true" />
          <span>RekapPO</span>
        </button>
      </div>

      {/* Desktop floating left sidebar (detached from screen edges) */}
      <aside className="hidden lg:flex fixed left-5 top-5 bottom-5 w-60 z-40 glass-sidebar p-4 flex-col">
        {navContent}
      </aside>

      {/* Mobile drawer overlay */}
      {open && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi"
        >
          <button
            type="button"
            aria-label="Tutup latar menu"
            onClick={close}
            className="fixed inset-0 bg-slate-900/25 backdrop-blur-xs cursor-pointer"
          />
          <aside className="relative z-10 m-3 w-[min(17.5rem,calc(100vw-2rem))] glass-sidebar p-4 flex flex-col">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}

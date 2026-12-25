"use client";
import clsx from "clsx";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { Droplets, LayoutDashboard, LogOut, Package, ShoppingCart, Store, Wrench } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { db } from "@/lib/firebase-client";

const NAV = [
  { href: "/overview", label: "Overview", icon: LayoutDashboard },
  { href: "/orders", label: "Orders", icon: ShoppingCart },
  { href: "/dealers", label: "Dealers", icon: Store, badgeKey: "dealers" as const },
  { href: "/service", label: "Service desk", icon: Wrench, badgeKey: "service" as const },
  { href: "/products", label: "Products", icon: Package },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, isAdmin, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [badges, setBadges] = useState({ dealers: 0, service: 0 });

  useEffect(() => {
    if (!loading && (!user || !isAdmin)) router.replace("/login");
  }, [loading, user, isAdmin, router]);

  // Live counters for the sidebar.
  useEffect(() => {
    if (!isAdmin) return;
    const u1 = onSnapshot(query(collection(db, "users"), where("dealerStatus", "==", "pending")), (s) =>
      setBadges((b) => ({ ...b, dealers: s.size })),
    );
    const u2 = onSnapshot(query(collection(db, "serviceRequests"), where("status", "==", "open")), (s) =>
      setBadges((b) => ({ ...b, service: s.size })),
    );
    return () => {
      u1();
      u2();
    };
  }, [isAdmin]);

  if (loading || !user || !isAdmin) {
    return (
      <div className="grid min-h-screen place-items-center text-slate-500">
        <Droplets className="animate-pulse text-cyan-600" size={36} />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-slate-200 bg-white p-4 md:flex dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-8 flex items-center gap-2 px-2">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-cyan-700 text-white">
            <Droplets size={20} />
          </div>
          <div>
            <p className="text-sm font-semibold leading-tight">Califnco Aqua</p>
            <p className="text-xs text-slate-500">Admin panel</p>
          </div>
        </div>
        <nav className="flex flex-1 flex-col gap-1">
          {NAV.map(({ href, label, icon: Icon, badgeKey }) => {
            const active = pathname.startsWith(href);
            const count = badgeKey ? badges[badgeKey] : 0;
            return (
              <Link
                key={href}
                href={href}
                className={clsx(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition",
                  active ? "bg-cyan-50 font-medium text-cyan-800 dark:bg-cyan-950 dark:text-cyan-200" : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800",
                )}
              >
                <Icon size={18} />
                <span className="flex-1">{label}</span>
                {count > 0 && <span className="rounded-full bg-amber-500 px-2 text-xs font-semibold text-white">{count}</span>}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
          <p className="truncate px-2 text-xs text-slate-500">{user.email}</p>
          <button onClick={logout} className="mt-2 flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top nav */}
        <nav className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-white px-3 py-2 md:hidden dark:border-slate-800 dark:bg-slate-900">
          {NAV.map(({ href, label }) => (
            <Link key={href} href={href} className={clsx("whitespace-nowrap rounded-lg px-3 py-1.5 text-sm", pathname.startsWith(href) ? "bg-cyan-50 text-cyan-800" : "text-slate-600")}>
              {label}
            </Link>
          ))}
        </nav>
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}

"use client";
import { collection, limit, orderBy, query } from "firebase/firestore";
import { IndianRupee, ShoppingBag, Store, Wrench } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { formatINR, type Order, type ServiceRequest, type UserDoc } from "@shared";
import { Card, OrderBadge, PageHeader, Skeleton } from "@/components/ui";
import { useLiveQuery } from "@/hooks/use-live-query";
import { timeAgo, toDate } from "@/lib/admin-api";
import { db } from "@/lib/firebase-client";

export default function Overview() {
  const ordersQ = useMemo(() => query(collection(db, "orders"), orderBy("createdAt", "desc"), limit(300)), []);
  const usersQ = useMemo(() => query(collection(db, "users"), limit(500)), []);
  const serviceQ = useMemo(() => query(collection(db, "serviceRequests"), limit(300)), []);
  const { rows: orders, loading } = useLiveQuery<Order>(ordersQ);
  const { rows: users } = useLiveQuery<UserDoc>(usersQ);
  const { rows: service } = useLiveQuery<ServiceRequest>(serviceQ);

  const paid = orders.filter((o) => o.status !== "pending_payment" && o.status !== "cancelled");
  const today = new Date().toDateString();
  const todays = paid.filter((o) => toDate(o.createdAt)?.toDateString() === today);

  // Last 7 days revenue
  const days = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = d.toDateString();
    const total = paid.filter((o) => toDate(o.createdAt)?.toDateString() === key).reduce((s, o) => s + o.total, 0);
    return { label: d.toLocaleDateString("en-IN", { weekday: "short" }), total };
  });
  const max = Math.max(1, ...days.map((d) => d.total));

  const kpis = [
    { label: "Orders today", value: String(todays.length), icon: ShoppingBag, href: "/orders" },
    { label: "Revenue today", value: formatINR(todays.reduce((s, o) => s + o.total, 0)), icon: IndianRupee, href: "/orders" },
    { label: "Pending dealers", value: String(users.filter((u) => u.role === "dealer" && u.dealerStatus === "pending").length), icon: Store, href: "/dealers" },
    { label: "Open service tickets", value: String(service.filter((s) => s.status === "open").length), icon: Wrench, href: "/service" },
  ];

  return (
    <>
      <PageHeader title="Overview" subtitle="Live business snapshot" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map(({ label, value, icon: Icon, href }) => (
          <Link key={label} href={href}>
            <Card className="p-5 transition hover:shadow-md">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-sm">{label}</span>
                <Icon size={18} className="text-cyan-700" />
              </div>
              <p className="mt-2 text-2xl font-semibold">{loading ? "…" : value}</p>
            </Card>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <Card className="p-5 lg:col-span-2">
          <p className="mb-4 font-semibold">Revenue · last 7 days</p>
          <div className="flex h-44 items-end gap-2">
            {days.map((d) => (
              <div key={d.label} className="flex flex-1 flex-col items-center gap-1">
                <div className="w-full rounded-t-md bg-cyan-600/85" style={{ height: `${(d.total / max) * 100}%`, minHeight: 2 }} title={formatINR(d.total)} />
                <span className="text-xs text-slate-500">{d.label}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 lg:col-span-3">
          <div className="mb-3 flex items-center justify-between">
            <p className="font-semibold">Recent orders</p>
            <Link href="/orders" className="text-sm text-cyan-700 hover:underline">
              View all
            </Link>
          </div>
          {loading ? (
            <Skeleton className="h-40" />
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {paid.slice(0, 6).map((o) => (
                <li key={o.id} className="flex items-center gap-3 py-2.5 text-sm">
                  <Link href={`/orders/${o.id}`} className="font-mono text-cyan-700 hover:underline">
                    {o.orderId}
                  </Link>
                  <span className="flex-1 truncate text-slate-600 dark:text-slate-300">{o.customerName}</span>
                  <span className="font-medium">{formatINR(o.total)}</span>
                  <OrderBadge status={o.status} />
                  <span className="w-16 text-right text-xs text-slate-400">{timeAgo(o.createdAt)}</span>
                </li>
              ))}
              {!paid.length && <p className="py-8 text-center text-sm text-slate-400">No orders yet</p>}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

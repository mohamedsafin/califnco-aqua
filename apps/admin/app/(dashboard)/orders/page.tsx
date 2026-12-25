"use client";
import clsx from "clsx";
import { collection, limit, orderBy, query } from "firebase/firestore";
import { Radio, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { formatINR, ORDER_STATUS_LABELS, type Order, type OrderStatus } from "@shared";
import { Card, Empty, OrderBadge, PageHeader, Skeleton } from "@/components/ui";
import { useLiveQuery } from "@/hooks/use-live-query";
import { fmtDate, timeAgo } from "@/lib/admin-api";
import { db } from "@/lib/firebase-client";

const FILTERS: (OrderStatus | "all")[] = ["all", "paid", "confirmed", "shipped", "delivered", "cancelled", "pending_payment"];

export default function OrdersPage() {
  const q = useMemo(() => query(collection(db, "orders"), orderBy("createdAt", "desc"), limit(200)), []);
  const { rows, loading, error } = useLiveQuery<Order>(q);
  const [filter, setFilter] = useState<OrderStatus | "all">("all");
  const [type, setType] = useState<"all" | "customer" | "dealer">("all");
  const [search, setSearch] = useState("");

  // An order "arrives" when it becomes paid (pending_payment orders are hidden by default).
  // Track which paid orders we've seen so newly paid ones flash and raise a toast.
  const seen = useRef<Set<string> | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  useEffect(() => {
    if (loading) return;
    const visible = rows.filter((r) => r.status !== "pending_payment").map((r) => r.id);
    if (seen.current === null) {
      seen.current = new Set(visible);
      return;
    }
    const arrivals = visible.filter((id) => !seen.current!.has(id));
    if (arrivals.length) {
      arrivals.forEach((id) => seen.current!.add(id));
      setFresh((prev) => new Set([...prev, ...arrivals]));
      for (const id of arrivals) {
        const o = rows.find((r) => r.id === id)!;
        toast.success(`New ${o.isBulk ? "bulk " : ""}order ${o.orderId}`, { description: `${o.customerName} · ${formatINR(o.total)}` });
      }
    }
  }, [rows, loading]);

  const shown = rows.filter((o) => {
    if (filter === "all" ? o.status === "pending_payment" : o.status !== filter) return false;
    if (type !== "all" && o.role !== type) return false;
    const s = search.trim().toLowerCase();
    return !s || o.orderId.toLowerCase().includes(s) || o.customerName.toLowerCase().includes(s) || o.customerPhone.includes(s);
  });

  return (
    <>
      <PageHeader
        title="Orders"
        subtitle="Updates in real time from Firestore — no refresh needed."
        right={
          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            <Radio size={14} className="animate-pulse" /> Live
          </span>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={clsx(
              "rounded-full px-3 py-1 text-sm",
              filter === f ? "bg-cyan-700 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700",
            )}
          >
            {f === "all" ? "All paid" : ORDER_STATUS_LABELS[f]}
          </button>
        ))}
        <select value={type} onChange={(e) => setType(e.target.value as typeof type)} className="rounded-full border border-slate-200 bg-white px-3 py-1 text-sm dark:border-slate-700 dark:bg-slate-900">
          <option value="all">Customers + dealers</option>
          <option value="customer">Customers</option>
          <option value="dealer">Dealers (bulk)</option>
        </select>
        <div className="relative ml-auto">
          <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Order ID, name, phone"
            className="w-64 rounded-full border border-slate-200 bg-white py-1.5 pl-9 pr-3 text-sm outline-none focus:border-cyan-600 dark:border-slate-700 dark:bg-slate-900"
          />
        </div>
      </div>

      <Card className="overflow-hidden">
        {error && <p className="p-4 text-sm text-rose-600">{error}</p>}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800/50">
              <tr>
                <th className="px-4 py-3">Order ID</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Placed</th>
              </tr>
            </thead>
            <tbody>
              {loading &&
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={6} className="px-4 py-3">
                      <Skeleton className="h-6" />
                    </td>
                  </tr>
                ))}
              {!loading &&
                shown.map((o) => (
                  <tr
                    key={o.id}
                    className={clsx("border-t border-slate-100 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40", fresh.has(o.id) && "row-new")}
                  >
                    <td className="px-4 py-3">
                      <Link href={`/orders/${o.id}`} className="font-mono font-medium text-cyan-700 hover:underline dark:text-cyan-400">
                        {o.orderId}
                      </Link>
                      {o.isBulk && <span className="ml-2 rounded bg-violet-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-violet-700">Bulk</span>}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{o.customerName}</p>
                      <p className="text-xs text-slate-500">{o.customerPhone}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {o.items.length === 1 ? o.items[0].name : `${o.items[0].name} +${o.items.length - 1} more`}
                      <span className="text-slate-400"> · {o.items.reduce((s, i) => s + i.qty, 0)} units</span>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold">{formatINR(o.total)}</td>
                    <td className="px-4 py-3">
                      <OrderBadge status={o.status} />
                    </td>
                    <td className="px-4 py-3 text-slate-500" title={fmtDate(o.createdAt)}>
                      {timeAgo(o.createdAt)}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        {!loading && !shown.length && <Empty title="No orders here yet" hint="Place an order from the app — it appears instantly." />}
      </Card>
    </>
  );
}

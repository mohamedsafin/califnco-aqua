"use client";
import clsx from "clsx";
import { collection, query } from "firebase/firestore";
import { useMemo, useState } from "react";
import { CATEGORY_LABELS, formatINR, type Category, type Product } from "@shared";
import { Card, PageHeader, Skeleton } from "@/components/ui";
import { useLiveQuery } from "@/hooks/use-live-query";
import { db } from "@/lib/firebase-client";

export default function ProductsPage() {
  const q = useMemo(() => query(collection(db, "products")), []);
  const { rows, loading } = useLiveQuery<Product>(q);
  const [cat, setCat] = useState<Category | "all">("all");
  const shown = rows.filter((p) => cat === "all" || p.category === cat).sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));

  return (
    <>
      <PageHeader title="Products" subtitle={`${rows.length} products in catalog`} />
      <div className="mb-4 flex flex-wrap gap-2">
        {(["all", ...Object.keys(CATEGORY_LABELS)] as (Category | "all")[]).map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className={clsx(
              "rounded-full px-3 py-1 text-sm",
              cat === c ? "bg-cyan-700 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700",
            )}
          >
            {c === "all" ? "All" : CATEGORY_LABELS[c]}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        {loading && Array.from({ length: 10 }).map((_, i) => <Skeleton key={i} className="h-64" />)}
        {shown.map((p) => (
          <Card key={p.id} className="overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.images[0]} alt={p.name} className="aspect-square w-full bg-white object-contain p-3" />
            <div className="border-t border-slate-100 p-3 dark:border-slate-800">
              <p className="line-clamp-2 min-h-10 text-sm font-medium">{p.name}</p>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="font-semibold">{formatINR(p.price)}</span>
                <span className="text-xs text-violet-600" title="Dealer price">
                  D {formatINR(p.dealerPrice)}
                </span>
              </div>
              <p className={clsx("mt-1 text-xs", p.stock < 30 ? "text-amber-600" : "text-slate-500")}>
                Stock {p.stock} · min dealer qty {p.minDealerQty}
              </p>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}

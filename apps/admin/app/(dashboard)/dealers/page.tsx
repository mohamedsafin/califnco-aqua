"use client";
import clsx from "clsx";
import { collection, query, where } from "firebase/firestore";
import { Check, Loader2, X } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import type { DealerStatus, UserDoc } from "@shared";
import { Button, Card, Empty, PageHeader, Skeleton } from "@/components/ui";
import { useLiveQuery } from "@/hooks/use-live-query";
import { adminPost, fmtDate, toDate } from "@/lib/admin-api";
import { db } from "@/lib/firebase-client";

const TABS: DealerStatus[] = ["pending", "approved", "rejected"];

export default function DealersPage() {
  const q = useMemo(() => query(collection(db, "users"), where("role", "==", "dealer")), []);
  const { rows, loading } = useLiveQuery<UserDoc>(q);
  const [tab, setTab] = useState<DealerStatus>("pending");
  const [busy, setBusy] = useState<string | null>(null);

  const shown = rows
    .filter((d) => (d.dealerStatus ?? "pending") === tab)
    .sort((a, b) => (toDate(b.createdAt)?.getTime() ?? 0) - (toDate(a.createdAt)?.getTime() ?? 0));

  async function decide(uid: string, decision: "approved" | "rejected") {
    setBusy(uid + decision);
    try {
      await adminPost(`/api/admin/dealers/${uid}`, { decision });
      toast.success(decision === "approved" ? "Dealer approved — notified by push, email & SMS" : "Dealer rejected");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <PageHeader title="Dealers" subtitle="Approve dealers to unlock wholesale pricing and bulk ordering in the app." />
      <div className="mb-4 flex gap-2">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={clsx(
              "rounded-full px-4 py-1.5 text-sm capitalize",
              tab === t ? "bg-cyan-700 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700",
            )}
          >
            {t} <span className="opacity-70">({rows.filter((d) => (d.dealerStatus ?? "pending") === t).length})</span>
          </button>
        ))}
      </div>

      <Card>
        {loading ? (
          <div className="space-y-3 p-4">
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
          </div>
        ) : shown.length === 0 ? (
          <Empty title={`No ${tab} dealers`} hint={tab === "pending" ? "New dealer sign-ups from the app show up here instantly." : undefined} />
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {shown.map((d) => (
              <li key={d.uid} className="flex flex-wrap items-center gap-4 p-4">
                <div className="grid h-11 w-11 place-items-center rounded-full bg-violet-100 font-semibold text-violet-700">
                  {(d.businessName ?? d.name).slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-48 flex-1">
                  <p className="font-medium">{d.businessName}</p>
                  <p className="text-sm text-slate-500">
                    {d.name} · {d.phone} · {d.email}
                  </p>
                  <p className="text-xs text-slate-400">
                    GSTIN {d.gstin || "—"} · Applied {fmtDate(d.createdAt, false)}
                  </p>
                </div>
                {tab !== "approved" && (
                  <Button disabled={!!busy} onClick={() => decide(d.uid, "approved")}>
                    {busy === d.uid + "approved" ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} Approve
                  </Button>
                )}
                {tab !== "rejected" && (
                  <Button variant="outline" disabled={!!busy} onClick={() => decide(d.uid, "rejected")}>
                    {busy === d.uid + "rejected" ? <Loader2 size={14} className="animate-spin" /> : <X size={14} />} {tab === "approved" ? "Revoke" : "Reject"}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}

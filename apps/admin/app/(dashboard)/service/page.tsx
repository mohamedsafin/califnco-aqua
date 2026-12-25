"use client";
import { collection, limit, orderBy, query } from "firebase/firestore";
import { CalendarDays, MapPin, Phone } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { SERVICE_TYPE_LABELS, type ServiceRequest, type ServiceStatus } from "@shared";
import { Button, Card, PageHeader, ServiceBadge, Skeleton } from "@/components/ui";
import { useLiveQuery } from "@/hooks/use-live-query";
import { adminPost, timeAgo } from "@/lib/admin-api";
import { db } from "@/lib/firebase-client";

const COLUMNS: { status: ServiceStatus; title: string }[] = [
  { status: "open", title: "Open" },
  { status: "assigned", title: "Assigned" },
  { status: "completed", title: "Completed" },
];

const TECHNICIANS = ["Ravi Kumar", "Suresh M", "Priya S", "Arun Prakash"];

export default function ServiceDesk() {
  const q = useMemo(() => query(collection(db, "serviceRequests"), orderBy("createdAt", "desc"), limit(200)), []);
  const { rows, loading } = useLiveQuery<ServiceRequest>(q);

  return (
    <>
      <PageHeader title="Service desk" subtitle="Installation, repair, filter change and AMC requests from the app." />
      <div className="grid gap-4 lg:grid-cols-3">
        {COLUMNS.map((col) => {
          const items = rows.filter((r) => r.status === col.status);
          return (
            <div key={col.status} className="rounded-2xl bg-slate-100/70 p-3 dark:bg-slate-900/60">
              <p className="mb-3 px-1 text-sm font-semibold text-slate-600 dark:text-slate-300">
                {col.title} <span className="font-normal text-slate-400">· {items.length}</span>
              </p>
              <div className="space-y-3">
                {loading && <Skeleton className="h-32" />}
                {items.map((r) => (
                  <Ticket key={r.id} r={r} />
                ))}
                {!loading && !items.length && <p className="px-1 py-6 text-center text-sm text-slate-400">Nothing here</p>}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

function Ticket({ r }: { r: ServiceRequest & { id: string } }) {
  const [tech, setTech] = useState(r.technician ?? TECHNICIANS[0]);
  const [busy, setBusy] = useState(false);

  async function update(status: ServiceStatus) {
    setBusy(true);
    try {
      await adminPost(`/api/admin/service/${r.id}`, { status, technician: status === "assigned" ? tech : r.technician });
      toast.success(`Ticket ${status}`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="p-4">
      <div className="mb-2 flex items-start justify-between gap-2">
        <p className="font-medium">{SERVICE_TYPE_LABELS[r.type]}</p>
        <ServiceBadge status={r.status} />
      </div>
      {r.productName && <p className="text-sm text-slate-600 dark:text-slate-300">{r.productName}</p>}
      <div className="mt-2 space-y-1 text-xs text-slate-500">
        <p className="flex items-center gap-1.5">
          <CalendarDays size={13} /> {r.preferredDate} · {r.slot}
        </p>
        <p className="flex items-center gap-1.5">
          <Phone size={13} /> {r.customerName} · {r.phone}
        </p>
        <p className="flex items-start gap-1.5">
          <MapPin size={13} className="mt-0.5 shrink-0" /> <span className="line-clamp-2">{r.address?.line}</span>
        </p>
      </div>
      {r.notes && <p className="mt-2 rounded-lg bg-slate-50 p-2 text-xs italic text-slate-600 dark:bg-slate-800 dark:text-slate-300">“{r.notes}”</p>}
      {r.technician && r.status !== "open" && <p className="mt-2 text-xs">👷 {r.technician}</p>}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {r.status === "open" && (
          <>
            <select value={tech} onChange={(e) => setTech(e.target.value)} className="flex-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800">
              {TECHNICIANS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <Button disabled={busy} onClick={() => update("assigned")}>
              Assign
            </Button>
          </>
        )}
        {r.status === "assigned" && (
          <Button disabled={busy} onClick={() => update("completed")}>
            Mark completed
          </Button>
        )}
        <span className="ml-auto text-xs text-slate-400">{timeAgo(r.createdAt)}</span>
      </div>
    </Card>
  );
}

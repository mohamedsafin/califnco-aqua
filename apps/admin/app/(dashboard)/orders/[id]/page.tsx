"use client";
import { doc, onSnapshot } from "firebase/firestore";
import { ArrowLeft, Loader2, MapPin } from "lucide-react";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { toast } from "sonner";
import { formatINR, ORDER_STATUS_LABELS, type Order, type OrderStatus } from "@shared";
import { Button, Card, OrderBadge, PageHeader, Skeleton } from "@/components/ui";
import { adminPost, fmtDate } from "@/lib/admin-api";
import { db } from "@/lib/firebase-client";

const NEXT: Record<OrderStatus, OrderStatus[]> = {
  pending_payment: ["cancelled"],
  paid: ["confirmed", "cancelled"],
  confirmed: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

export default function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [order, setOrder] = useState<Order | null | undefined>(undefined);
  const [busy, setBusy] = useState<OrderStatus | null>(null);

  useEffect(() => onSnapshot(doc(db, "orders", id), (s) => setOrder(s.exists() ? (s.data() as Order) : null)), [id]);

  async function move(status: OrderStatus) {
    setBusy(status);
    try {
      await adminPost(`/api/admin/orders/${id}/status`, { status });
      toast.success(`Marked ${ORDER_STATUS_LABELS[status]} — customer notified`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  if (order === undefined) return <Skeleton className="h-96" />;
  if (order === null) return <p>Order not found.</p>;

  const { lat, lng } = order.address;
  const bbox = `${lng - 0.01},${lat - 0.006},${lng + 0.01},${lat + 0.006}`;

  return (
    <>
      <Link href="/orders" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft size={16} /> All orders
      </Link>
      <PageHeader
        title={order.orderId}
        subtitle={`Placed ${fmtDate(order.createdAt)} · Razorpay ${order.razorpay.paymentId ?? order.razorpay.orderId}`}
        right={
          <div className="flex items-center gap-2">
            <OrderBadge status={order.status} />
            {NEXT[order.status].map((s) => (
              <Button key={s} variant={s === "cancelled" ? "outline" : "primary"} disabled={!!busy} onClick={() => move(s)}>
                {busy === s && <Loader2 size={14} className="animate-spin" />}
                {s === "cancelled" ? "Cancel" : `Mark ${ORDER_STATUS_LABELS[s].toLowerCase()}`}
              </Button>
            ))}
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <h2 className="mb-4 font-semibold">Items {order.isBulk && <span className="ml-1 text-xs font-medium text-violet-600">(bulk / wholesale)</span>}</h2>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {order.items.map((i) => (
              <li key={i.productId} className="flex items-center gap-4 py-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={i.image} alt={i.name} className="h-14 w-14 rounded-lg bg-slate-50 object-contain" />
                <div className="flex-1">
                  <p className="font-medium">{i.name}</p>
                  <p className="text-xs text-slate-500">
                    {formatINR(i.unitPrice)} × {i.qty}
                  </p>
                </div>
                <p className="font-semibold">{formatINR(i.unitPrice * i.qty)}</p>
              </li>
            ))}
          </ul>
          <div className="mt-4 space-y-1 border-t border-slate-100 pt-4 text-sm dark:border-slate-800">
            <Row label="Subtotal" value={formatINR(order.subtotal)} />
            {order.discount > 0 && <Row label="Referral discount" value={`− ${formatINR(order.discount)}`} />}
            <Row label="Total paid" value={formatINR(order.total)} bold />
          </div>
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="mb-2 font-semibold">Customer</h2>
            <p className="font-medium">{order.customerName}</p>
            <p className="text-sm text-slate-500">{order.customerEmail}</p>
            <p className="text-sm text-slate-500">{order.customerPhone}</p>
            <span className="mt-2 inline-block rounded bg-slate-100 px-2 py-0.5 text-xs capitalize dark:bg-slate-800">{order.role}</span>
          </Card>

          <Card className="overflow-hidden">
            <iframe
              title="Delivery location"
              className="h-48 w-full"
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lng}`}
            />
            <p className="flex gap-2 p-4 text-sm">
              <MapPin size={16} className="mt-0.5 shrink-0 text-cyan-700" /> {order.address.line}
            </p>
          </Card>

          <Card className="p-5">
            <h2 className="mb-3 font-semibold">Timeline</h2>
            <ol className="relative border-l border-slate-200 pl-4 dark:border-slate-700">
              {order.statusHistory.map((h, idx) => (
                <li key={idx} className="mb-3">
                  <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full bg-cyan-600" />
                  <p className="text-sm font-medium">{ORDER_STATUS_LABELS[h.status]}</p>
                  <p className="text-xs text-slate-500">{fmtDate(h.at as never)}</p>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between ${bold ? "text-base font-semibold" : "text-slate-600 dark:text-slate-300"}`}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}

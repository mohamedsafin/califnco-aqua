import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { z } from "zod";
import { ORDER_STATUS_LABELS, type Order, type OrderStatus } from "@shared";
import { requireAdmin } from "@/lib/api-auth";
import { orderStatusEmail } from "@/lib/email-templates";
import { adminDb } from "@/lib/firebase-admin";
import { fail, HttpError, ok } from "@/lib/http";
import { notifyAll, sendEmail, sendPush, sendSms } from "@/lib/notify";

const NEXT: Record<OrderStatus, OrderStatus[]> = {
  pending_payment: ["cancelled"],
  paid: ["confirmed", "cancelled"],
  confirmed: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

const Body = z.object({ status: z.enum(["confirmed", "shipped", "delivered", "cancelled"]) });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { uid: adminUid } = await requireAdmin(req);
    const { id } = await params;
    const { status } = Body.parse(await req.json());
    const ref = adminDb().collection("orders").doc(id);
    const snap = await ref.get();
    if (!snap.exists) throw new HttpError(404, "Order not found");
    const order = snap.data() as Order;
    if (!NEXT[order.status].includes(status)) {
      throw new HttpError(400, `Cannot move from ${order.status} to ${status}`);
    }

    await ref.update({
      status,
      statusHistory: FieldValue.arrayUnion({ status, at: Timestamp.now(), by: adminUid }),
      updatedAt: FieldValue.serverTimestamp(),
    });

    const label = ORDER_STATUS_LABELS[status];
    await notifyAll([
      sendPush(order.uid, `Order ${label.toLowerCase()}`, `${order.orderId} is now ${label}.`, { type: "order", orderId: order.orderId }),
      ...(status === "shipped" || status === "delivered"
        ? [
            sendEmail(order.customerEmail, `Order ${order.orderId}: ${label}`, orderStatusEmail(order, label)),
            sendSms(order.customerPhone, `Califnco: Order ${order.orderId} is ${label}.`),
          ]
        : []),
    ]);
    return ok({ orderId: id, status });
  } catch (e) {
    return fail(e);
  }
}

// Step 2 of checkout: verify Razorpay's signature, mark the order paid, then notify (push + email + SMS).
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { z } from "zod";
import { formatINR, REFERRER_REWARD, type Order } from "@shared";
import { requireUser } from "@/lib/api-auth";
import { orderPaidEmail } from "@/lib/email-templates";
import { adminDb } from "@/lib/firebase-admin";
import { fail, HttpError, ok } from "@/lib/http";
import { notifyAll, sendEmail, sendPush, sendSms } from "@/lib/notify";
import { verifyPaymentSignature } from "@/lib/razorpay";

const Body = z.object({
  orderId: z.string().min(1),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const { uid } = await requireUser(req);
    const body = Body.parse(await req.json());
    const db = adminDb();
    const ref = db.collection("orders").doc(body.orderId);

    // Transaction makes this idempotent: a retried verify won't double-decrement stock.
    const { order, alreadyPaid } = await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) throw new HttpError(404, "Order not found");
      const o = snap.data() as Order;
      if (o.uid !== uid) throw new HttpError(403, "Not your order");
      if (o.razorpay.orderId !== body.razorpay_order_id) throw new HttpError(400, "Payment does not belong to this order");
      if (o.status !== "pending_payment") return { order: o, alreadyPaid: true };

      if (!verifyPaymentSignature(body.razorpay_order_id, body.razorpay_payment_id, body.razorpay_signature)) {
        throw new HttpError(400, "Payment signature verification failed");
      }

      // Firestore transactions require every read to happen before the first write.
      const userRef = db.collection("users").doc(uid);
      const referredBy = o.discount > 0 ? ((await tx.get(userRef)).data()?.referredBy as string | undefined) : undefined;

      tx.update(ref, {
        status: "paid",
        "razorpay.paymentId": body.razorpay_payment_id,
        statusHistory: FieldValue.arrayUnion({ status: "paid", at: Timestamp.now(), by: "razorpay" }),
        updatedAt: FieldValue.serverTimestamp(),
      });
      for (const item of o.items) {
        tx.update(db.collection("products").doc(item.productId), { stock: FieldValue.increment(-item.qty) });
      }
      if (o.discount > 0) {
        tx.update(userRef, { referralRedeemed: true });
        if (referredBy) {
          tx.update(db.collection("users").doc(referredBy), { walletCredit: FieldValue.increment(REFERRER_REWARD) });
          tx.set(db.collection("referrals").doc(), {
            referrerUid: referredBy, refereeUid: uid, orderId: o.orderId, reward: REFERRER_REWARD, createdAt: FieldValue.serverTimestamp(),
          });
        }
      }
      return { order: { ...o, status: "paid" as const }, alreadyPaid: false };
    });

    if (!alreadyPaid) {
      await notifyAll([
        sendPush(uid, "Order confirmed ✅", `${order.orderId} · ${formatINR(order.total)} paid. We'll update you when it ships.`, {
          type: "order", orderId: order.orderId,
        }),
        sendEmail(order.customerEmail, `Order ${order.orderId} confirmed`, orderPaidEmail(order)),
        sendSms(order.customerPhone, `Califnco: Order ${order.orderId} confirmed. Amount ${formatINR(order.total)} paid. Thank you!`),
      ]);
    }

    return ok({ orderId: order.orderId, status: "paid" });
  } catch (e) {
    return fail(e);
  }
}

// Step 1 of checkout: price the cart on the server, create a Razorpay order, save our order as pending_payment.
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { z } from "zod";
import { isApprovedDealer, makeOrderId, priceCart, type Order, type Product } from "@shared";
import { requireUser } from "@/lib/api-auth";
import { adminDb } from "@/lib/firebase-admin";
import { fail, HttpError, ok } from "@/lib/http";
import { razorpay } from "@/lib/razorpay";

const Body = z.object({
  items: z.array(z.object({ productId: z.string().min(1), qty: z.number().int().min(1).max(1000) })).min(1).max(60),
  address: z.object({
    line: z.string().trim().min(5).max(300),
    city: z.string().optional(),
    pincode: z.string().optional(),
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
  }),
  isBulk: z.boolean().optional(),
});

export async function POST(req: Request) {
  try {
    const { uid, user } = await requireUser(req);
    if (!user) throw new HttpError(400, "Complete your profile first");
    if (user.role === "dealer" && !isApprovedDealer(user)) throw new HttpError(403, "Dealer account is awaiting approval");

    const body = Body.parse(await req.json());
    const db = adminDb();

    // Load the real products — prices from the client are never trusted.
    const ids = [...new Set(body.items.map((i) => i.productId))];
    const snaps = await db.getAll(...ids.map((id) => db.collection("products").doc(id)));
    const products: Record<string, Product> = {};
    for (const s of snaps) if (s.exists) products[s.id] = { ...(s.data() as Product), id: s.id };

    const applyReferral = !!user.referredBy && !(user as unknown as { referralRedeemed?: boolean }).referralRedeemed;
    const priced = priceCart(body.items, products, user, applyReferral);

    const orderId = makeOrderId();
    const rzpOrder = await razorpay().orders.create({
      amount: priced.total * 100, // paise
      currency: "INR",
      receipt: orderId,
      notes: { uid, orderId },
    });

    const order: Order = {
      orderId,
      uid,
      customerName: user.businessName ? `${user.name} (${user.businessName})` : user.name,
      customerPhone: user.phone,
      customerEmail: user.email,
      role: user.role === "dealer" ? "dealer" : "customer",
      isBulk: user.role === "dealer" || !!body.isBulk,
      ...priced,
      address: body.address,
      status: "pending_payment",
      razorpay: { orderId: rzpOrder.id },
      statusHistory: [{ status: "pending_payment", at: Timestamp.now() as never, by: uid }],
    };
    await db.collection("orders").doc(orderId).set({
      ...order,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    return ok({
      orderId,
      razorpayOrderId: rzpOrder.id,
      amount: priced.total * 100,
      currency: "INR",
      keyId: process.env.RAZORPAY_KEY_ID,
      total: priced.total,
      prefill: { name: user.name, email: user.email, contact: user.phone },
    });
  } catch (e) {
    return fail(e);
  }
}

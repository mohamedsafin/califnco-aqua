import { createHmac, timingSafeEqual } from "node:crypto";
import Razorpay from "razorpay";

let instance: Razorpay | null = null;

export function razorpay() {
  if (!instance) {
    const key_id = process.env.RAZORPAY_KEY_ID;
    const key_secret = process.env.RAZORPAY_KEY_SECRET;
    if (!key_id || !key_secret) throw new Error("Razorpay keys are not set");
    instance = new Razorpay({ key_id, key_secret });
  }
  return instance;
}

/**
 * Razorpay signs `order_id|payment_id` with our key secret (HMAC-SHA256).
 * Only the server knows the secret, so a matching signature proves the payment
 * really happened for this order — the app can't fake a "success".
 */
export function verifyPaymentSignature(orderId: string, paymentId: string, signature: string): boolean {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) throw new Error("RAZORPAY_KEY_SECRET is not set");
  const expected = createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature ?? "", "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

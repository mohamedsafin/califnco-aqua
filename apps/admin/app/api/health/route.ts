import { ok } from "@/lib/http";

export function GET() {
  return ok({
    service: "califnco-admin-api",
    time: new Date().toISOString(),
    configured: {
      firebase: !!process.env.FIREBASE_SERVICE_ACCOUNT_BASE64,
      razorpay: !!process.env.RAZORPAY_KEY_SECRET,
      emailjs: !!process.env.EMAILJS_PRIVATE_KEY,
      textbee: !!process.env.TEXTBEE_API_KEY,
    },
  });
}

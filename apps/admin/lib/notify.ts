// Push (FCM), email (EmailJS) and SMS (TextBee). Every sender swallows its own errors and
// returns a result, so a failed notification never breaks the request that triggered it.
import { FieldValue } from "firebase-admin/firestore";
import type { UserDoc } from "@shared";
import { adminDb, adminMessaging } from "./firebase-admin";

type Result = { channel: string; ok: boolean; detail?: string };

export async function sendPush(uid: string, title: string, body: string, data: Record<string, string> = {}): Promise<Result> {
  try {
    const ref = adminDb().collection("users").doc(uid);
    const user = (await ref.get()).data() as UserDoc | undefined;
    const tokens = user?.fcmTokens ?? [];
    if (!tokens.length) return { channel: "push", ok: false, detail: "no device tokens" };

    const res = await adminMessaging().sendEachForMulticast({
      tokens,
      notification: { title, body },
      data,
      android: { priority: "high", notification: { channelId: "orders", sound: "default" } },
    });

    // Clean up tokens for uninstalled apps.
    const dead = res.responses
      .map((r, i) => (r.error?.code === "messaging/registration-token-not-registered" ? tokens[i] : null))
      .filter(Boolean) as string[];
    if (dead.length) await ref.update({ fcmTokens: FieldValue.arrayRemove(...dead) });

    return { channel: "push", ok: res.successCount > 0, detail: `${res.successCount}/${tokens.length}` };
  } catch (e) {
    return { channel: "push", ok: false, detail: (e as Error).message };
  }
}

export async function sendEmail(to: string, subject: string, html: string): Promise<Result> {
  const { EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, EMAILJS_PUBLIC_KEY, EMAILJS_PRIVATE_KEY } = process.env;
  if (!EMAILJS_SERVICE_ID || !to) return { channel: "email", ok: false, detail: "not configured" };
  try {
    const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        service_id: EMAILJS_SERVICE_ID,
        template_id: EMAILJS_TEMPLATE_ID,
        user_id: EMAILJS_PUBLIC_KEY,
        accessToken: EMAILJS_PRIVATE_KEY,
        template_params: { to_email: to, subject, message_html: html },
      }),
    });
    return { channel: "email", ok: res.ok, detail: res.ok ? undefined : await res.text() };
  } catch (e) {
    return { channel: "email", ok: false, detail: (e as Error).message };
  }
}

/** Indian numbers: accepts 10-digit or +91 formats. */
function toE164(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
  return phone.startsWith("+") ? phone : `+${digits}`;
}

export async function sendSms(phone: string, message: string): Promise<Result> {
  const { TEXTBEE_API_KEY, TEXTBEE_DEVICE_ID } = process.env;
  if (!TEXTBEE_API_KEY || !TEXTBEE_DEVICE_ID || !phone) return { channel: "sms", ok: false, detail: "not configured" };
  try {
    const res = await fetch(`https://api.textbee.dev/api/v1/gateway/devices/${TEXTBEE_DEVICE_ID}/send-sms`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": TEXTBEE_API_KEY },
      body: JSON.stringify({ recipients: [toE164(phone)], message }),
    });
    return { channel: "sms", ok: res.ok, detail: res.ok ? undefined : await res.text() };
  } catch (e) {
    return { channel: "sms", ok: false, detail: (e as Error).message };
  }
}

/** Fire all channels in parallel; log failures. */
export async function notifyAll(tasks: Promise<Result>[]) {
  const results = await Promise.all(tasks);
  for (const r of results) if (!r.ok) console.warn(`[notify] ${r.channel} failed: ${r.detail}`);
  return results;
}

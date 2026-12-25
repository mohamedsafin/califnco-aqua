import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import type { UserDoc } from "@shared";
import { requireAdmin } from "@/lib/api-auth";
import { dealerDecisionEmail } from "@/lib/email-templates";
import { adminDb } from "@/lib/firebase-admin";
import { fail, HttpError, ok } from "@/lib/http";
import { notifyAll, sendEmail, sendPush, sendSms } from "@/lib/notify";

const Body = z.object({ decision: z.enum(["approved", "rejected"]) });

export async function POST(req: Request, { params }: { params: Promise<{ uid: string }> }) {
  try {
    await requireAdmin(req);
    const { uid } = await params;
    const { decision } = Body.parse(await req.json());
    const ref = adminDb().collection("users").doc(uid);
    const snap = await ref.get();
    const user = snap.data() as UserDoc | undefined;
    if (!user || user.role !== "dealer") throw new HttpError(404, "Dealer not found");

    await ref.update({ dealerStatus: decision, dealerReviewedAt: FieldValue.serverTimestamp() });

    const approved = decision === "approved";
    await notifyAll([
      sendPush(
        uid,
        approved ? "Dealer account approved 🎉" : "Dealer application update",
        approved ? "Wholesale prices and bulk ordering are now unlocked." : "Your application was not approved.",
        { type: "dealer", decision },
      ),
      sendEmail(user.email, approved ? "Dealer account approved" : "Dealer application update", dealerDecisionEmail(user.name, approved)),
      sendSms(user.phone, approved ? "Califnco: Your dealer account is approved. Log in to order at wholesale prices." : "Califnco: Your dealer application was not approved."),
    ]);
    return ok({ uid, dealerStatus: decision });
  } catch (e) {
    return fail(e);
  }
}

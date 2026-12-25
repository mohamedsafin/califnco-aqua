// Creates the caller's Firestore profile after Firebase Auth sign-up.
// Done on the server so role/dealerStatus/referral can't be forged by the client.
import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { makeReferralCode, type UserDoc } from "@shared";
import { requireUser } from "@/lib/api-auth";
import { adminDb } from "@/lib/firebase-admin";
import { fail, HttpError, ok } from "@/lib/http";

const Body = z.object({
  name: z.string().trim().min(2).max(60),
  phone: z.string().trim().regex(/^(\+?91)?[6-9]\d{9}$/, "Enter a valid Indian mobile number"),
  role: z.enum(["customer", "dealer"]),
  businessName: z.string().trim().max(80).optional(),
  gstin: z.string().trim().max(15).optional(),
  referralCode: z.string().trim().toUpperCase().max(12).optional(),
});

export async function POST(req: Request) {
  try {
    const { uid, email, user } = await requireUser(req);
    if (user) return ok(user); // idempotent

    const body = Body.parse(await req.json());
    if (body.role === "dealer" && !body.businessName) throw new HttpError(400, "Business name is required for dealers");

    const db = adminDb();
    let referredBy: string | null = null;
    if (body.referralCode) {
      const q = await db.collection("users").where("referralCode", "==", body.referralCode).limit(1).get();
      if (!q.empty && q.docs[0].id !== uid) referredBy = q.docs[0].id;
    }

    const doc: Omit<UserDoc, "createdAt"> & Record<string, unknown> = {
      uid,
      email,
      name: body.name,
      phone: body.phone,
      role: body.role,
      ...(body.role === "dealer"
        ? { dealerStatus: "pending", businessName: body.businessName, gstin: body.gstin ?? "" }
        : {}),
      fcmTokens: [],
      addresses: [],
      referralCode: makeReferralCode(body.name),
      referredBy,
      referralRedeemed: false,
      walletCredit: 0,
      createdAt: FieldValue.serverTimestamp(),
    };
    await db.collection("users").doc(uid).set(doc);
    return ok({ ...doc, createdAt: new Date().toISOString() });
  } catch (e) {
    return fail(e);
  }
}

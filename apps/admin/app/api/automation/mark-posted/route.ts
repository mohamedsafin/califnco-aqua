import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { requireAutomation } from "@/lib/automation-auth";
import { adminDb } from "@/lib/firebase-admin";
import { fail, ok } from "@/lib/http";

const Body = z.object({
  productId: z.string().min(1),
  caption: z.string().max(2200),
  imageUrl: z.string().url(),
  igMediaId: z.string().optional(),
  whatsappStatus: z.enum(["posted", "failed", "skipped"]).optional(),
});

export async function POST(req: Request) {
  try {
    requireAutomation(req);
    const body = Body.parse(await req.json());
    const db = adminDb();
    await db.collection("products").doc(body.productId).update({ postedToSocialAt: FieldValue.serverTimestamp() });
    const ref = await db.collection("socialPosts").add({ ...body, postedAt: FieldValue.serverTimestamp() });
    return ok({ id: ref.id });
  } catch (e) {
    return fail(e);
  }
}

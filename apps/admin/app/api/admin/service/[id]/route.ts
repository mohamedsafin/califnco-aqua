import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { SERVICE_TYPE_LABELS, type ServiceRequest } from "@shared";
import { requireAdmin } from "@/lib/api-auth";
import { adminDb } from "@/lib/firebase-admin";
import { fail, HttpError, ok } from "@/lib/http";
import { notifyAll, sendPush, sendSms } from "@/lib/notify";

const Body = z.object({
  status: z.enum(["open", "assigned", "completed", "cancelled"]),
  technician: z.string().trim().max(60).optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin(req);
    const { id } = await params;
    const body = Body.parse(await req.json());
    if (body.status === "assigned" && !body.technician) throw new HttpError(400, "Technician name is required");

    const ref = adminDb().collection("serviceRequests").doc(id);
    const snap = await ref.get();
    if (!snap.exists) throw new HttpError(404, "Service request not found");
    const sr = snap.data() as ServiceRequest;

    await ref.update({ ...body, updatedAt: FieldValue.serverTimestamp() });

    const what = SERVICE_TYPE_LABELS[sr.type];
    const msg =
      body.status === "assigned"
        ? `${body.technician} will visit on ${sr.preferredDate} (${sr.slot}) for ${what}.`
        : `Your ${what} request is ${body.status}.`;
    await notifyAll([
      sendPush(sr.uid, "Service update 🔧", msg, { type: "service", id }),
      ...(body.status === "assigned" ? [sendSms(sr.phone, `Califnco: ${msg}`)] : []),
    ]);
    return ok({ id, ...body });
  } catch (e) {
    return fail(e);
  }
}

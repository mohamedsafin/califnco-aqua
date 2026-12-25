// Used by the n8n daily workflow: returns the product that was posted least recently
// (never-posted products have postedToSocialAt = null, which Firestore sorts first).
import { CATEGORY_LABELS, formatINR, type Product } from "@shared";
import { requireAutomation } from "@/lib/automation-auth";
import { adminDb } from "@/lib/firebase-admin";
import { fail, HttpError, ok } from "@/lib/http";

export async function GET(req: Request) {
  try {
    requireAutomation(req);
    const snap = await adminDb().collection("products").orderBy("postedToSocialAt", "asc").limit(1).get();
    if (snap.empty) throw new HttpError(404, "No products");
    const p = { ...(snap.docs[0].data() as Product), id: snap.docs[0].id };
    return ok({
      id: p.id,
      name: p.name,
      brand: p.brand,
      category: CATEGORY_LABELS[p.category],
      price: formatINR(p.price),
      mrp: formatINR(p.mrp),
      description: p.description,
      highlights: p.highlights,
      catalogImage: p.images[0] ?? null,
    });
  } catch (e) {
    return fail(e);
  }
}

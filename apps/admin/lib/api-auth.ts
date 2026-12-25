// Verifies the caller's Firebase ID token (sent as "Authorization: Bearer <token>").
import type { UserDoc } from "@shared";
import { adminAuth, adminDb } from "./firebase-admin";
import { HttpError } from "./http";

async function decode(req: Request) {
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) throw new HttpError(401, "Missing auth token");
  try {
    return await adminAuth().verifyIdToken(token);
  } catch {
    throw new HttpError(401, "Invalid or expired auth token");
  }
}

/** Any signed-in user. Returns their uid and Firestore profile (null if not bootstrapped yet). */
export async function requireUser(req: Request) {
  const decoded = await decode(req);
  const snap = await adminDb().collection("users").doc(decoded.uid).get();
  return { uid: decoded.uid, email: decoded.email ?? "", user: snap.exists ? (snap.data() as UserDoc) : null };
}

/** Admin only — checked via the `admin` custom claim set by scripts/set-admin.ts. */
export async function requireAdmin(req: Request) {
  const decoded = await decode(req);
  if (decoded.admin !== true) throw new HttpError(403, "Admin access required");
  return { uid: decoded.uid };
}

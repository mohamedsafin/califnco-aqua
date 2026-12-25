// Server-only Firebase Admin SDK. Bypasses security rules — only import from API routes.
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";

function app(): App {
  if (getApps().length) return getApps()[0]!;
  const b64 = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
  if (!b64) throw new Error("FIREBASE_SERVICE_ACCOUNT_BASE64 is not set");
  const sa = JSON.parse(Buffer.from(b64, "base64").toString("utf8"));
  return initializeApp({ credential: cert(sa) });
}

export const adminDb = () => getFirestore(app());
export const adminAuth = () => getAuth(app());
export const adminMessaging = () => getMessaging(app());

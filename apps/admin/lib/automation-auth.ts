import { timingSafeEqual } from "node:crypto";
import { HttpError } from "./http";

/** n8n authenticates with a shared secret header instead of a Firebase user. */
export function requireAutomation(req: Request) {
  const expected = process.env.AUTOMATION_SECRET ?? "";
  const got = req.headers.get("x-automation-secret") ?? "";
  const a = Buffer.from(expected);
  const b = Buffer.from(got);
  if (!expected || a.length !== b.length || !timingSafeEqual(a, b)) throw new HttpError(401, "Invalid automation secret");
}

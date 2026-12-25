import { NextResponse } from "next/server";
import { ZodError } from "zod";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const ok = <T>(data: T) => NextResponse.json({ ok: true, data });

export function fail(e: unknown) {
  if (e instanceof HttpError) return NextResponse.json({ ok: false, error: e.message }, { status: e.status });
  if (e instanceof ZodError) {
    return NextResponse.json({ ok: false, error: e.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") }, { status: 400 });
  }
  if (e instanceof Error && e.name === "PricingError") return NextResponse.json({ ok: false, error: e.message }, { status: 400 });
  console.error(e);
  return NextResponse.json({ ok: false, error: "Internal server error" }, { status: 500 });
}

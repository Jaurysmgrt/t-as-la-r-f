import { NextResponse } from "next/server";
import { db } from "@/server/db";

export const dynamic = "force-dynamic";

/** Sonde de disponibilité pour la supervision. */
export async function GET() {
  try {
    await db()`SELECT 1`;
    return NextResponse.json({ ok: true, db: "ok", at: new Date().toISOString() });
  } catch {
    return NextResponse.json({ ok: false, db: "down" }, { status: 503 });
  }
}

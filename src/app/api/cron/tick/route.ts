import "@/server/heavy/ai-runtime";
import "@/server/heavy/media-runtime";
import { NextResponse, type NextRequest } from "next/server";
import { tick } from "@/server/jobs";
import { safeEqual } from "@/server/security";

/**
 * Déclencheur pour hébergement serverless (cron Vercel, GitHub Actions, cron-job.org…).
 * Protégé par CRON_SECRET, transmis en en-tête « Authorization: Bearer … ».
 */
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization") ?? "";
  if (!secret || !safeEqual(auth, `Bearer ${secret}`)) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  const r = await tick(45_000, 20);
  return NextResponse.json(r);
}

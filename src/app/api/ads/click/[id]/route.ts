import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/server/db";
import { visitorHash } from "@/server/security";

/** Compte le clic puis redirige vers l'annonceur (uniquement des campagnes actives). */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const [c] = await db()<{ creative: { url: string } }[]>`SELECT creative FROM ad_campaigns WHERE id = ${id} AND status = 'active'`;
  if (!c || !/^https?:\/\//.test(c.creative.url)) return NextResponse.redirect(new URL("/", req.url));
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  await db()`INSERT INTO ad_events (campaign_id, kind, visitor_hash) VALUES (${id}, 'click', ${visitorHash(ip, req.headers.get("user-agent"))})`;
  return NextResponse.redirect(c.creative.url, { status: 302 });
}

import { NextResponse, type NextRequest } from "next/server";
import { randomSlug } from "@/server/catalog/queries";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const slug = await randomSlug();
  return NextResponse.redirect(new URL(slug ? `/ref/${slug}` : "/", req.url), { headers: { "Cache-Control": "no-store" } });
}

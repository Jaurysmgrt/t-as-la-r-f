import type { NextRequest } from "next/server";
import { guardV1, json, preflight, publicCard } from "@/server/api-v1";
import { randomRefs } from "@/server/catalog/queries";

export const OPTIONS = preflight;

export async function GET(req: NextRequest) {
  const blocked = await guardV1(req, "random");
  if (blocked) return blocked;
  const n = Math.max(1, Math.min(24, Number(req.nextUrl.searchParams.get("limit")) || 8));
  return json({ results: (await randomRefs(n)).map(publicCard) }, { cache: "no-store" });
}

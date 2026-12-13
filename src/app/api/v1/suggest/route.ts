import type { NextRequest } from "next/server";
import { guardV1, json, preflight } from "@/server/api-v1";
import { suggest } from "@/server/search/engine";

export const OPTIONS = preflight;

export async function GET(req: NextRequest) {
  const blocked = await guardV1(req, "suggest", 300);
  if (blocked) return blocked;
  return json({ items: await suggest((req.nextUrl.searchParams.get("q") ?? "").slice(0, 120)) });
}

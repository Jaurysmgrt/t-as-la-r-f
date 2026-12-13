import type { NextRequest } from "next/server";
import { guardV1, json, preflight, publicCard } from "@/server/api-v1";
import { latestRefs, popularRefs } from "@/server/catalog/queries";
import { publicTrends } from "@/server/trends";

export const OPTIONS = preflight;

export async function GET(req: NextRequest) {
  const blocked = await guardV1(req, "trends");
  if (blocked) return blocked;
  const [trends, popular, latest] = await Promise.all([publicTrends(12), popularRefs(12), latestRefs(12)]);
  // Les tendances ne sont publiées que si elles reposent sur des signaux mesurés (voir docs/DECISIONS.md)
  return json({ trends, popular: popular.map(publicCard), latest: latest.map(publicCard) }, { cache: "public, max-age=300, stale-while-revalidate=900" });
}

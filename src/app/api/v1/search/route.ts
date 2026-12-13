import "@/server/heavy/ai-runtime";
import type { NextRequest } from "next/server";
import { guardV1, json, preflight, publicCard } from "@/server/api-v1";
import { logSearch, search } from "@/server/search/engine";

export const OPTIONS = preflight;

export async function GET(req: NextRequest) {
  const blocked = await guardV1(req, "search");
  if (blocked) return blocked;
  const sp = req.nextUrl.searchParams;
  const q = (sp.get("q") ?? "").slice(0, 300).trim();
  if (!q) return json({ error: "Paramètre q manquant." }, { status: 400, cache: "no-store" });
  const page = Math.max(1, Math.min(20, Number(sp.get("page")) || 1));
  const size = Math.max(1, Math.min(48, Number(sp.get("limit")) || 24));
  const r = await search(q, {}, page, size);
  void logSearch(r, null, "api").catch(() => {});
  return json({
    query: q,
    total: r.total,
    page: r.page,
    confidence: r.confidence,
    didYouMean: r.didYouMean,
    semantic: r.usedVectors,
    results: r.hits.map((h) => ({ ...publicCard(h), why: h.why })),
  });
}

import type { NextRequest } from "next/server";
import { guardV1, json, preflight, publicCard } from "@/server/api-v1";
import { getRefBySlug } from "@/server/catalog/queries";

export const OPTIONS = preflight;

export async function GET(req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const blocked = await guardV1(req, "ref");
  if (blocked) return blocked;
  const { slug } = await ctx.params;
  const r = await getRefBySlug(slug.slice(0, 120));
  if (!r) return json({ error: "Référence introuvable." }, { status: 404, cache: "no-store" });
  return json({
    ...publicCard(r),
    context: r.context,
    externalUrl: r.external_url,
    embedUrl: r.embed_url,
    license: r.license,
    quotes: r.terms.filter((t) => t.kind === "quote").map((t) => t.term),
    aliases: r.terms.filter((t) => t.kind === "alias").map((t) => t.term),
    categories: r.categories,
    sources: r.sources.filter((s) => s.verified).map((s) => ({ url: s.url, label: s.label, license: s.license, attribution: s.attribution })),
    related: r.relations.map((x) => ({ kind: x.kind, ...publicCard(x.ref) })),
  }, { cache: "public, max-age=120, stale-while-revalidate=600" });
}

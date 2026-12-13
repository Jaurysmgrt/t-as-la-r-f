import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { env } from "./env";
import { mediaUrl } from "@/lib/format";
import { rateLimit, visitorHash } from "./security";
import type { CardRef } from "@/lib/types";

/**
 * API publique v1, en lecture seule, utilisée par l'application mobile et les extensions (clavier, partage).
 * Sans cookie ni compte : CORS ouvert, limite de débit par visiteur anonymisé.
 */
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
};

export function preflight() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

export async function guardV1(req: NextRequest, bucket: string, limit = 120): Promise<NextResponse | null> {
  const v = visitorHash(req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null, req.headers.get("user-agent"));
  if (!(await rateLimit(`v1:${bucket}:${v}`, limit, 60))) {
    return NextResponse.json({ error: "Trop de requêtes, réessaie dans une minute." }, { status: 429, headers: { ...CORS, "Retry-After": "60" } });
  }
  return null;
}

export function json(data: unknown, init: { status?: number; cache?: string } = {}) {
  return NextResponse.json(data, {
    status: init.status ?? 200,
    headers: { ...CORS, "Cache-Control": init.cache ?? "public, max-age=30, stale-while-revalidate=300" },
  });
}

const abs = (p: string) => new URL(p, env().APP_URL).toString();

/** Forme publique et stable d'une fiche (pas de champs internes). */
export function publicCard(r: CardRef) {
  const hosted = r.primary_media_id && r.thumb_key ? r.primary_media_id : null;
  return {
    slug: r.slug,
    title: r.title,
    description: r.description,
    type: r.media_type,
    language: r.language,
    era: r.era_start ? { start: r.era_start, end: r.era_end ?? r.era_start } : null,
    origin: r.origin_label,
    originStatus: r.origin_status,
    quote: r.quote,
    sticker: r.is_sticker,
    sensitive: r.sensitive,
    url: abs(`/ref/${r.slug}`),
    media: hosted
      ? {
          hosted: true,
          kind: r.media_kind,
          thumb: abs(mediaUrl(hosted, "thumb")),
          original: abs(mediaUrl(hosted, "original")),
          width: r.width,
          height: r.height,
          color: r.dominant_color,
        }
      : r.thumb_url
        ? { hosted: false, kind: r.embed_provider, thumb: r.thumb_url, original: r.preview_url, credit: r.attribution }
        : null,
  };
}

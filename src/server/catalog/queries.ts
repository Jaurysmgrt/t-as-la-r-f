import { db } from "../db";
import { CARD_COLUMNS, type CardRef } from "../search/engine";

export type { CardRef };

const cards = (where: string, order: string, params: unknown[] = [], limit = 24, offset = 0) =>
  db().unsafe(
    `SELECT ${CARD_COLUMNS} FROM refs r LEFT JOIN media m ON m.id = r.primary_media_id
     WHERE r.moderation_status = 'published' ${where ? `AND ${where}` : ""}
     ORDER BY ${order} LIMIT ${Number(limit)} OFFSET ${Number(offset)}`,
    params as never[],
  ) as unknown as Promise<CardRef[]>;

export const latestRefs = (limit = 12, offset = 0) => cards("r.fun >= 1", "r.published_at DESC NULLS LAST", [], limit, offset);
export const popularRefs = (limit = 12, offset = 0) => cards("r.fun >= 1", "r.views + r.shares * 3 DESC, r.fun DESC, r.published_at DESC", [], limit, offset);
export const classicRefs = (limit = 12) => cards("r.fun >= 1 AND r.era_start IS NOT NULL AND r.era_start < 2012", "r.fun DESC, r.views DESC, r.era_start", [], limit);
export const stickerRefs = (limit = 48, offset = 0) => cards("r.is_sticker", "r.views DESC, r.title", [], limit, offset);
export const randomRefs = (limit = 8) => cards("r.fun >= 2", "random()", [], limit);
const HAS_MEDIA = "(r.embed_url IS NOT NULL OR r.thumb_url IS NOT NULL OR r.primary_media_id IS NOT NULL)";
/** Les réfs les plus marrantes, renouvelées chaque jour, celles avec image ou vidéo d'abord. */
export const funnyRefs = (limit = 12) => cards("r.fun >= 2", `${HAS_MEDIA} DESC, r.fun DESC, md5(r.id::text || current_date::text)`, [], limit);
export const refsByCategory = (slug: string, limit = 48, offset = 0) =>
  cards(
    "EXISTS (SELECT 1 FROM ref_categories rc JOIN categories c ON c.id = rc.category_id WHERE rc.ref_id = r.id AND c.slug = $1)",
    "r.fun DESC, r.views DESC, r.published_at DESC",
    [slug],
    limit,
    offset,
  );
export const refsByDecade = (decade: number, limit = 60) =>
  cards("r.era_start IS NOT NULL AND r.era_start <= $2 AND coalesce(r.era_end, r.era_start) >= $1", "r.era_start, r.title", [decade, decade + 9], limit);
/** Quelques réfs illustrées d'une décennie, pour la frise. */
export const decadeSamples = (decade: number, limit = 5) =>
  cards("r.era_start IS NOT NULL AND r.era_start BETWEEN $1 AND $2 AND r.fun >= 1", `${HAS_MEDIA} DESC, r.fun DESC, r.views DESC`, [decade, decade + 9], limit);
export const refsByIds = (ids: string[]) => (ids.length ? cards("r.id = ANY($1::uuid[])", "array_position($1::uuid[], r.id)", [ids], ids.length) : Promise.resolve([]));

export async function randomSlug(): Promise<string | null> {
  const [r] = await db()<{ slug: string }[]>`SELECT slug FROM refs WHERE moderation_status = 'published' AND fun >= 2 ORDER BY random() LIMIT 1`;
  return r?.slug ?? null;
}

/** Référence du jour : déterministe sur la journée, sans tirage manipulable. */
export async function refOfTheDay(): Promise<CardRef | null> {
  const rows = await cards("r.fun >= 2", `${HAS_MEDIA} DESC, md5(r.id::text || current_date::text)`, [], 1);
  return rows[0] ?? null;
}

export async function categoriesWithCounts() {
  // Chaque rayon est illustré par sa réf la plus drôle qui a une image
  return db()<{ slug: string; name: string; description: string | null; count: number; cover: string | null }[]>`
    SELECT c.slug, c.name, c.description, count(r.id)::int AS count,
      (SELECT r2.thumb_url FROM ref_categories rc2 JOIN refs r2 ON r2.id = rc2.ref_id
        WHERE rc2.category_id = c.id AND r2.moderation_status = 'published' AND r2.thumb_url IS NOT NULL
        ORDER BY r2.fun DESC, r2.views DESC, r2.published_at DESC LIMIT 1) AS cover
    FROM categories c
    LEFT JOIN ref_categories rc ON rc.category_id = c.id
    LEFT JOIN refs r ON r.id = rc.ref_id AND r.moderation_status = 'published' AND r.fun >= 1
    GROUP BY c.id ORDER BY c.position`;
}

export async function decadesWithCounts() {
  return db()<{ decade: number; count: number }[]>`
    SELECT (era_start / 10) * 10 AS decade, count(*)::int AS count FROM refs
    WHERE moderation_status = 'published' AND era_start IS NOT NULL GROUP BY 1 ORDER BY 1`;
}

export interface RefDetail extends CardRef {
  context: string | null;
  external_url: string | null;
  embed_url: string | null;
  origin_platform: string | null;
  origin_country: string | null;
  metadata_status: "manual" | "ai_suggested" | "verified";
  rights_status: string;
  license: string | null;
  moderation_status: string;
  shares: number;
  published_at: Date | null;
  updated_at: Date;
  media_mime: string | null;
  poster_key: string | null;
  duration_ms: number | null;
  ocr_text: string | null;
  terms: { term: string; kind: string }[];
  categories: { slug: string; name: string }[];
  sources: { url: string; label: string | null; kind: string; license: string | null; attribution: string | null; verified: boolean }[];
  relations: { kind: string; direction: "out" | "in"; ref: CardRef }[];
  gallery: { media_id: string; label: string | null; kind: string }[];
  transcripts: { start_ms: number | null; text: string; source: string }[];
}

export async function getRefBySlug(slug: string, includeUnpublished = false): Promise<RefDetail | null> {
  const sql = db();
  const rows = await sql.unsafe(
    `SELECT ${CARD_COLUMNS}, r.context, r.external_url, r.embed_url, r.origin_platform, r.origin_country, r.metadata_status,
       r.rights_status, r.license, r.moderation_status, r.shares, r.published_at, r.updated_at,
       m.mime AS media_mime, m.poster_key, m.duration_ms, m.ocr_text
     FROM refs r LEFT JOIN media m ON m.id = r.primary_media_id
     WHERE r.slug = $1 ${includeUnpublished ? "" : "AND r.moderation_status = 'published'"}`,
    [slug],
  );
  const ref = rows[0] as unknown as RefDetail | undefined;
  if (!ref) return null;
  const [terms, categories, sources, rel, gallery, transcripts] = await Promise.all([
    sql<{ term: string; kind: string }[]>`SELECT term, kind FROM ref_terms WHERE ref_id = ${ref.id} ORDER BY kind, id`,
    sql<{ slug: string; name: string }[]>`SELECT c.slug, c.name FROM ref_categories rc JOIN categories c ON c.id = rc.category_id WHERE rc.ref_id = ${ref.id} ORDER BY c.position`,
    sql<RefDetail["sources"]>`SELECT url, label, kind, license, attribution, verified FROM ref_sources WHERE ref_id = ${ref.id} ORDER BY verified DESC, created_at`,
    sql<{ kind: string; direction: "out" | "in"; other: string }[]>`
      SELECT kind, 'out' AS direction, to_id AS other FROM ref_relations WHERE from_id = ${ref.id}
      UNION ALL SELECT kind, 'in', from_id FROM ref_relations WHERE to_id = ${ref.id}`,
    sql<RefDetail["gallery"]>`SELECT rm.media_id, rm.label, m.kind FROM ref_media rm JOIN media m ON m.id = rm.media_id
      WHERE rm.ref_id = ${ref.id} AND m.status = 'ready' ORDER BY rm.position`,
    sql<RefDetail["transcripts"]>`SELECT start_ms, text, source FROM transcripts WHERE ref_id = ${ref.id} ORDER BY start_ms NULLS LAST, id LIMIT 100`,
  ]);
  const relCards = await refsByIds(rel.map((r) => r.other));
  const byId = new Map(relCards.map((c) => [c.id, c]));
  return {
    ...ref,
    terms,
    categories,
    sources,
    relations: rel.filter((r) => byId.has(r.other)).map((r) => ({ kind: r.kind, direction: r.direction, ref: byId.get(r.other)! })),
    gallery,
    transcripts,
  };
}

export async function editorialCollections(limit = 6) {
  return db()<{ id: string; slug: string; title: string; description: string | null; count: number; samples: string[] }[]>`
    SELECT c.id, c.slug, c.title, c.description, count(ci.ref_id)::int AS count,
      (array_agg(r.title ORDER BY ci.position))[1:3] AS samples
    FROM collections c
    JOIN collection_items ci ON ci.collection_id = c.id
    JOIN refs r ON r.id = ci.ref_id AND r.moderation_status = 'published'
    WHERE c.is_editorial AND c.visibility = 'public'
    GROUP BY c.id ORDER BY c.updated_at DESC LIMIT ${limit}`;
}

/** Créneaux éditoriaux actifs pour une zone (programmation par dates). */
export async function editorialSlots(zone: string) {
  return db()<{ id: number; ref_id: string | null; collection_id: string | null; trend_id: string | null; headline: string | null; body: string | null }[]>`
    SELECT id, ref_id, collection_id, trend_id, headline, body FROM editorial_slots
    WHERE zone = ${zone} AND active AND (starts_at IS NULL OR starts_at <= now()) AND (ends_at IS NULL OR ends_at > now())
    ORDER BY position, id`;
}

export { toneFor, eraTone, eraLabel, MEDIA_LABELS, LANG_LABELS, RELATION_LABELS } from "@/lib/format";

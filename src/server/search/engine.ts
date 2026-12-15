import { db } from "../db";
import { embedQuery } from "../ai/embeddings";
import { CONCEPTS, normalize, parseQuery, toOrTsquery, type ParsedQuery } from "./text";

export const SORTS = ["pertinence", "recent", "populaire", "ancien"] as const;
export type Sort = (typeof SORTS)[number];

export interface SearchFilters {
  type?: "image" | "gif" | "video" | "text";
  lang?: string;
  decade?: number; // ex. 2000 pour les années 2000
  category?: string;
  origin?: string; // pays d'origine (fr, us…)
  sticker?: boolean;
  sort?: Sort;
}

import type { CardRef } from "@/lib/types";
export type { CardRef };

export interface SearchHit extends CardRef {
  score: number;
  why: string[];
}

export interface SearchResult {
  query: ParsedQuery;
  hits: SearchHit[];
  total: number;
  page: number;
  pageSize: number;
  confidence: "high" | "medium" | "low" | "none";
  didYouMean: string | null;
  usedVectors: boolean;
  latencyMs: number;
}

/** Colonnes communes à toutes les cartes de référence. */
export const CARD_COLUMNS = `
  r.id, r.slug, r.title, r.description, r.media_type, r.language, r.era_start, r.era_end,
  r.origin_label, r.origin_status, r.primary_media_id, r.views, r.is_sticker, r.sensitive,
  r.thumb_url, r.preview_url, r.embed_provider, r.attribution,
  m.thumb_key, m.kind AS media_kind, m.width, m.height, m.dominant_color, m.has_alpha,
  (SELECT t.term FROM ref_terms t WHERE t.ref_id = r.id AND t.kind = 'quote' ORDER BY t.id LIMIT 1) AS quote`;

function filterSql(f: SearchFilters, params: unknown[]): string {
  const parts: string[] = ["r.moderation_status = 'published'"];
  const p = (v: unknown) => {
    params.push(v);
    return `$${params.length}`;
  };
  if (f.type) parts.push(`r.media_type = ${p(f.type)}`);
  if (f.lang) parts.push(`r.language = ${p(f.lang)}`);
  if (f.origin) parts.push(`r.origin_country = ${p(f.origin)}`);
  if (f.sticker) parts.push(`r.is_sticker`);
  if (f.decade) {
    const a = p(f.decade);
    const b = p(f.decade + 9);
    parts.push(`r.era_start IS NOT NULL AND r.era_start <= ${b} AND coalesce(r.era_end, r.era_start) >= ${a}`);
  }
  if (f.category) {
    parts.push(`EXISTS (SELECT 1 FROM ref_categories rc JOIN categories c ON c.id = rc.category_id WHERE rc.ref_id = r.id AND c.slug = ${p(f.category)})`);
  }
  return parts.join(" AND ");
}

function orderSql(sort: Sort | undefined): string {
  switch (sort) {
    case "recent":
      return "r.published_at DESC NULLS LAST";
    case "populaire":
      return "r.views + r.shares * 3 DESC, r.published_at DESC";
    case "ancien":
      return "r.era_start ASC NULLS LAST, r.title";
    default:
      return "(score + 0.4 * (fun - 1)) DESC, r.views DESC";
  }
}

/**
 * Recherche hybride.
 * 1. Analyse de la requête (mots porteurs, concepts, phonétique, format suggéré).
 * 2. Génération de candidats : plein texte FR + simple, trigrammes, phonétique, termes exacts, vecteurs si disponibles.
 * 3. Classement : correspondance exacte, couverture des mots, rang plein texte, similarité, phonétique, concepts,
 *    similarité vectorielle, puis un léger bonus de popularité (jamais dominant).
 */
export async function search(raw: string, filters: SearchFilters = {}, page = 1, pageSize = 24): Promise<SearchResult> {
  const t0 = Date.now();
  const q = parseQuery(raw);
  const sql = db();

  if (!q.normalized) {
    return { query: q, hits: [], total: 0, page, pageSize, confidence: "none", didYouMean: null, usedVectors: false, latencyMs: 0 };
  }

  const tokens = q.tokens.length ? q.tokens : q.normalized.split(" ");
  const tsMain = toOrTsquery(tokens);
  const tsAll = toOrTsquery([...tokens, ...q.expansions]);
  // Racines françaises sans préfixe : évite que « danse » attrape « dans ».
  const accented = q.accentedTokens.length ? q.accentedTokens : tokens;
  const tsMainFr = toOrTsquery(accented, false, true);
  const tsAllFr = toOrTsquery([...accented, ...q.expansions], false, true);
  const conceptWords = q.concepts.map((c) => toOrTsquery(CONCEPTS[c] ?? [], false));
  const vec = await embedQuery(q.raw);

  const params: unknown[] = [];
  const p = (v: unknown) => {
    params.push(v);
    return `$${params.length}`;
  };
  const $norm = p(q.normalized);
  // Pour une description libre, la similarité porte sur les mots porteurs seulement.
  const $trgq = p(q.descriptive && q.tokens.length ? q.tokens.join(" ") : q.normalized);
  const $phon = p(q.phonetic);
  const $tsMain = p(tsMain || "zzzzzz");
  const $tsAll = p(tsAll || "zzzzzz");
  const $tsMainFr = p(tsMainFr || "zzzzzz");
  const $tsAllFr = p(tsAllFr || "zzzzzz");
  const $tokens = p(tokens);
  const $tokensFr = p(accented.length === tokens.length ? accented : tokens);
  const $concepts = p(conceptWords.length ? conceptWords : ["zzzzzz"]);
  const $hint = p(q.mediaHint ?? null);
  const $vec = vec ? p(vec.vector) : null;
  const $vprov = vec ? p(vec.provider) : null;
  const $vmodel = vec ? p(vec.model) : null;
  const where = filterSql(filters, params);
  const offset = (Math.max(1, page) - 1) * pageSize;
  const $limit = p(pageSize);
  const $offset = p(offset);

  // Vecteurs : on ne retient que les 15 plus proches voisins, classés par rang.
  // (Les similarités d'e5 sont tassées entre 0,75 et 0,9 : le rang discrimine mieux que la valeur brute.)
  const vecCte = vec
    ? `vnn AS (
        SELECT e.ref_id, 1 - (e.embedding <=> ${$vec}::vector) AS sim,
          row_number() OVER (ORDER BY e.embedding <=> ${$vec}::vector) AS rk
        FROM ref_embeddings e WHERE e.provider = ${$vprov} AND e.model = ${$vmodel}
        ORDER BY e.embedding <=> ${$vec}::vector LIMIT 15
      ),`
    : "";
  const vecJoin = vec ? "LEFT JOIN vnn ON vnn.ref_id = r.id" : "";
  const vecSim = vec
    ? "coalesce((1 - (vnn.rk - 1) / 15.0) * least(1, greatest(0, (vnn.sim - 0.78) / 0.08)), 0)"
    : "0";

  const text = `
    WITH ${vecCte} base AS (
      SELECT r.*,
        (f_unaccent(lower(r.title)) = ${$norm}
          OR EXISTS (SELECT 1 FROM ref_terms t WHERE t.ref_id = r.id
                     AND t.kind IN ('alias','quote','misspelling','work') AND f_unaccent(lower(t.term)) = ${$norm})) AS exact,
        (ts_rank_cd(r.search_tsv, to_tsquery('simple_unaccent', ${$tsMain}), 32) + ts_rank_cd(r.search_tsv_fr, to_tsquery('fr_unaccent', ${$tsMainFr}), 32)) AS fts,
        (ts_rank_cd(r.search_tsv, to_tsquery('simple_unaccent', ${$tsAll}), 32) + ts_rank_cd(r.search_tsv_fr, to_tsquery('fr_unaccent', ${$tsAllFr}), 32)) AS fts_all,
        word_similarity(${$trgq}, r.search_text) AS trg,
        CASE WHEN ${$phon} = '' THEN 0 ELSE word_similarity(${$phon}, r.phonetic) END AS phon,
        (SELECT count(*) FROM unnest(${$tokens}::text[], ${$tokensFr}::text[]) AS tk(tok, tokfr)
          WHERE r.search_tsv @@ to_tsquery('simple_unaccent', regexp_replace(tok, '[^a-z0-9]', '', 'g') || ':*')
             OR r.search_tsv_fr @@ to_tsquery('fr_unaccent', regexp_replace(tokfr, '[^[:alnum:]]', '', 'g'))) AS covered,
        (SELECT count(*) FROM unnest(${$concepts}::text[]) cq
          WHERE cq <> 'zzzzzz' AND (r.search_tsv @@ to_tsquery('simple_unaccent', cq) OR r.search_tsv_fr @@ to_tsquery('fr_unaccent', cq))) AS concepts_hit,
        ${vecSim} AS vsim
      FROM refs r
      ${vecJoin}
      WHERE ${where}
        AND (
          r.search_tsv @@ to_tsquery('simple_unaccent', ${$tsAll})
          OR r.search_tsv_fr @@ to_tsquery('fr_unaccent', ${$tsAllFr})
          OR ${$trgq} <% r.search_text
          OR (${$phon} <> '' AND ${$phon} <% r.phonetic)
          ${vec ? "OR (vnn.ref_id IS NOT NULL AND vnn.rk <= 8 AND vnn.sim > 0.8)" : ""}
        )
    ), scored AS (
      SELECT b.*,
        ( CASE WHEN b.exact THEN 4 ELSE 0 END
          + 2.6 * (b.covered::float / greatest(1, cardinality(${$tokens}::text[])))
          + 1.4 * least(1, b.fts * 4)
          + 0.6 * least(1, b.fts_all * 4)
          + 2.2 * b.trg
          + 1.3 * b.phon
          + 0.5 * least(2, b.concepts_hit)
          + 1.6 * b.vsim
          + CASE WHEN ${$hint}::text IS NOT NULL AND b.media_type = ${$hint}::text THEN 0.35 ELSE 0 END
          + 0.12 * ln(1 + b.views + b.shares * 3)
        ) AS score
      FROM base b
    )
    SELECT ${CARD_COLUMNS.replaceAll("r.", "s.").replace("FROM ref_terms t WHERE t.ref_id = s.id", "FROM ref_terms t WHERE t.ref_id = s.id")},
      s.score, s.exact, s.covered, s.trg, s.phon, s.concepts_hit, s.vsim, s.fts,
      count(*) OVER () AS total
    FROM scored s
    LEFT JOIN media m ON m.id = s.primary_media_id
    WHERE s.score > 0.6
      AND (s.exact OR s.covered > 0 OR s.trg > 0.35 OR s.phon > 0.45 OR s.vsim > 0.5 OR s.concepts_hit > 0)
    ORDER BY ${orderSql(filters.sort).replaceAll("r.", "s.")}
    LIMIT ${$limit} OFFSET ${$offset}`;

  const rows = await sql.begin(async (tx) => {
    await tx`SET LOCAL pg_trgm.word_similarity_threshold = 0.45`;
    return tx.unsafe(text, params as never[]);
  });

  const total = rows.length ? Number(rows[0].total) : 0;
  const hits: SearchHit[] = rows.map((r) => {
    const why: string[] = [];
    if (r.exact) why.push("C'est exactement ça");
    else if (Number(r.trg) > 0.6) why.push("Presque le même nom");
    if (Number(r.phon) > 0.6 && !r.exact && Number(r.trg) < 0.6) why.push("Ça se prononce pareil");
    if (Number(r.covered) > 0) why.push(Number(r.covered) > 1 ? `Reprend ${r.covered} de tes mots` : "Reprend un de tes mots");
    if (Number(r.concepts_hit) > 0) why.push("Même situation, même émotion");
    if (Number(r.vsim) > 0.45) why.push("Ça parle de la même chose");
    return { ...(r as unknown as CardRef), score: Number(r.score), why };
  });

  const top = hits[0];
  let confidence: SearchResult["confidence"] = "none";
  if (top) {
    const tokenCount = Math.max(1, tokens.length);
    const raw0 = rows[0];
    if (raw0.exact || Number(raw0.trg) > 0.75 || Number(raw0.covered) / tokenCount >= 0.8) confidence = "high";
    else if (top.score > 2.2) confidence = "medium";
    else confidence = "low";
  }

  let didYouMean: string | null = null;
  if (confidence !== "high" && q.normalized.length >= 3) {
    const [s] = await sql<{ term: string; sim: number }[]>`
      SELECT term, sim FROM (
        SELECT t.term, similarity(f_unaccent(lower(t.term)), ${q.normalized}) AS sim
        FROM ref_terms t JOIN refs r ON r.id = t.ref_id AND r.moderation_status = 'published'
        WHERE t.kind IN ('alias','work','misspelling','quote') AND f_unaccent(lower(t.term)) % ${q.normalized}
        UNION ALL
        SELECT r.title, similarity(f_unaccent(lower(r.title)), ${q.normalized}) FROM refs r
        WHERE r.moderation_status = 'published' AND f_unaccent(lower(r.title)) % ${q.normalized}
      ) x WHERE sim > 0.3 ORDER BY sim DESC LIMIT 1`;
    if (s && normalize(s.term) !== q.normalized) didYouMean = s.term;
  }

  return { query: q, hits, total, page, pageSize, confidence, didYouMean, usedVectors: !!vec, latencyMs: Date.now() - t0 };
}

export async function logSearch(r: SearchResult, visitor: string | null, mode = "text") {
  await db()`INSERT INTO search_log (query, normalized, mode, results_count, top_ref_id, latency_ms, visitor_hash)
    VALUES (${r.query.raw.slice(0, 300)}, ${r.query.normalized}, ${mode}, ${r.total}, ${r.hits[0]?.id ?? null}, ${r.latencyMs}, ${visitor})`;
}

/** Suggestions instantanées pendant la saisie (titres, alias, répliques ; les fautes connues renvoient au vrai titre). */
export async function suggest(prefix: string, limit = 7): Promise<{ label: string; slug: string; kind: string; count?: number }[]> {
  const n = normalize(prefix);
  if (n.length < 2) return [];
  const rows = await db()<{ label: string; slug: string; kind: string; s: number }[]>`
    SELECT DISTINCT ON (slug) label, slug, kind, s FROM (
      SELECT r.title AS label, r.slug, 'titre' AS kind,
        greatest(similarity(f_unaccent(lower(r.title)), ${n}), CASE WHEN f_unaccent(lower(r.title)) LIKE ${n + "%"} THEN 1 ELSE 0 END) AS s
      FROM refs r WHERE r.moderation_status = 'published'
        AND (f_unaccent(lower(r.title)) LIKE ${"%" + n + "%"} OR f_unaccent(lower(r.title)) % ${n})
      UNION ALL
      SELECT CASE WHEN t.kind = 'misspelling' THEN r.title ELSE t.term END, r.slug,
        CASE WHEN t.kind = 'misspelling' THEN 'titre' ELSE t.kind END,
        greatest(similarity(f_unaccent(lower(t.term)), ${n}), CASE WHEN f_unaccent(lower(t.term)) LIKE ${n + "%"} THEN 0.95 ELSE 0 END)
      FROM ref_terms t JOIN refs r ON r.id = t.ref_id AND r.moderation_status = 'published'
      WHERE t.kind IN ('alias','quote','work','character','misspelling')
        AND (f_unaccent(lower(t.term)) LIKE ${"%" + n + "%"} OR f_unaccent(lower(t.term)) % ${n})
    ) x ORDER BY slug, s DESC`;
  // Une œuvre ou un personnage partagé par plusieurs réfs (« Kaamelott ») devient une seule entrée qui lance la recherche
  const out: { label: string; slug: string; kind: string; count?: number }[] = [];
  const byKey = new Map<string, (typeof out)[number]>();
  for (const r of rows.sort((a, b) => b.s - a.s)) {
    const key = `${normalize(r.label)}`;
    const prev = byKey.get(key);
    if (prev) {
      prev.slug = "";
      prev.count = (prev.count ?? 1) + 1;
      continue;
    }
    const item = { label: r.label, slug: r.slug, kind: r.kind };
    byKey.set(key, item);
    out.push(item);
  }
  return out.slice(0, limit);
}

/** Références similaires : relations explicites, termes et catégories partagés, texte proche, vecteurs. */
export async function similarRefs(id: string, limit = 12): Promise<CardRef[]> {
  const rows = await db().unsafe(
    `WITH me AS (SELECT * FROM refs WHERE id = $1),
     cand AS (
       SELECT r.id,
         3 * (SELECT count(*) FROM ref_relations x WHERE (x.from_id = r.id AND x.to_id = $1) OR (x.to_id = r.id AND x.from_id = $1))
         + 1.0 * (SELECT count(*) FROM ref_terms a JOIN ref_terms b ON b.ref_id = $1 AND a.kind = b.kind AND lower(a.term) = lower(b.term)
                  WHERE a.ref_id = r.id AND a.kind IN ('emotion','situation','work','character','keyword'))
         + 0.8 * (SELECT count(*) FROM ref_categories a JOIN ref_categories b ON b.ref_id = $1 AND a.category_id = b.category_id WHERE a.ref_id = r.id)
         + 1.5 * similarity(r.search_text, (SELECT search_text FROM me))
         + CASE WHEN r.language = (SELECT language FROM me) THEN 0.2 ELSE 0 END AS s
       FROM refs r WHERE r.id <> $1 AND r.moderation_status = 'published'
     )
     SELECT ${CARD_COLUMNS} FROM cand JOIN refs r ON r.id = cand.id LEFT JOIN media m ON m.id = r.primary_media_id
     WHERE cand.s > 0.6 ORDER BY cand.s DESC, r.views DESC LIMIT $2`,
    [id, limit],
  );
  return rows as unknown as CardRef[];
}

/** Recherche par image : distance de Hamming entre empreintes perceptuelles (dHash 64 bits). */
export async function searchByDhash(dhash: bigint, limit = 24): Promise<(CardRef & { distance: number })[]> {
  const rows = await db().unsafe(
    `SELECT ${CARD_COLUMNS}, bit_count((m.dhash # $1::bigint)::bit(64)) AS distance
     FROM refs r JOIN media m ON m.id = r.primary_media_id
     WHERE r.moderation_status = 'published' AND m.dhash IS NOT NULL
       AND bit_count((m.dhash # $1::bigint)::bit(64)) <= 22
     ORDER BY distance ASC LIMIT $2`,
    [dhash.toString(), limit],
  );
  return rows.map((r) => ({ ...(r as unknown as CardRef), distance: Number(r.distance) }));
}

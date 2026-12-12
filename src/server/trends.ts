import { db } from "./db";
import { normalize } from "./search/text";

/**
 * Détection de tendances à partir de données réellement collectées :
 * - recherches (requêtes normalisées) et consultations de fiches sur le site,
 * - titres des éléments récupérés par les sources autorisées.
 * Une tendance n'est pas « ce qui a beaucoup de vues » : on compare l'activité des dernières 24 h
 * à la moyenne quotidienne des 14 jours précédents (vitesse), en exigeant une diversité minimale.
 */
export interface TrendSignal {
  key: string;
  label: string;
  window: number;      // occurrences sur 24 h
  baseline: number;    // moyenne quotidienne des 14 jours précédents
  diversity: number;   // visiteurs ou sources distincts sur 24 h
  sources: number;     // nombre de types de signaux (recherche, consultation, source externe)
  series: number[];    // 15 points quotidiens, du plus ancien au plus récent
  refIds: string[];
}

export function scoreSignal(s: Pick<TrendSignal, "window" | "baseline" | "diversity" | "sources">) {
  const velocity = (s.window - s.baseline) / Math.max(1, s.baseline);
  const diversityFactor = Math.min(1, s.diversity / 10);
  const score = Math.log1p(s.window) * Math.max(0, velocity) * (0.4 + 0.6 * diversityFactor) * (1 + 0.25 * (s.sources - 1));
  let confidence: "insufficient" | "low" | "medium" | "high" = "insufficient";
  if (s.window >= 5 && s.diversity >= 3) confidence = "low";
  if (s.window >= 15 && s.diversity >= 6) confidence = "medium";
  if (s.window >= 50 && s.diversity >= 15 && s.sources >= 2) confidence = "high";
  return { velocity: Math.round(velocity * 1000) / 1000, score: Math.round(score * 1000) / 1000, confidence };
}

async function gatherSignals(): Promise<TrendSignal[]> {
  const sql = db();
  const searches = await sql<{ key: string; day: number; n: number; v: number }[]>`
    SELECT normalized AS key, (current_date - created_at::date) AS day, count(*)::int AS n, count(DISTINCT visitor_hash)::int AS v
    FROM search_log WHERE created_at > now() - interval '15 days' AND length(normalized) BETWEEN 3 AND 80
    GROUP BY 1, 2`;
  const views = await sql<{ key: string; label: string; ref_id: string; day: number; n: number; v: number }[]>`
    SELECT 'ref:' || r.slug AS key, r.title AS label, r.id AS ref_id, (current_date - e.created_at::date) AS day,
      count(*)::int AS n, count(DISTINCT e.visitor_hash)::int AS v
    FROM events e JOIN refs r ON r.id = e.ref_id
    WHERE e.created_at > now() - interval '15 days' AND e.kind IN ('view','share','copy_image','copy_link','download')
    GROUP BY 1, 2, 3, 4`;
  const external = await sql<{ title: string; day: number; source_id: number }[]>`
    SELECT title, (current_date - coalesce(published_at, created_at)::date) AS day, source_id
    FROM source_items WHERE created_at > now() - interval '15 days' AND title IS NOT NULL`;

  const map = new Map<string, TrendSignal & { _div: Set<string>; _kinds: Set<string> }>();
  const get = (key: string, label: string) => {
    let s = map.get(key);
    if (!s) {
      s = { key, label, window: 0, baseline: 0, diversity: 0, sources: 0, series: Array(15).fill(0), refIds: [], _div: new Set(), _kinds: new Set() };
      map.set(key, s);
    }
    return s;
  };
  const add = (s: TrendSignal & { _div: Set<string>; _kinds: Set<string> }, day: number, n: number, kind: string, div: number) => {
    if (day < 0 || day > 14) return;
    s.series[14 - day] += n;
    if (day === 0) {
      s.window += n;
      for (let i = 0; i < div; i++) s._div.add(`${kind}${i}`);
    }
    s._kinds.add(kind);
  };

  for (const r of searches) add(get(`q:${r.key}`, r.key), r.day, r.n, "search", r.v);
  for (const r of views) {
    const s = get(r.key, r.label);
    if (!s.refIds.includes(r.ref_id)) s.refIds.push(r.ref_id);
    add(s, r.day, r.n, "view", r.v);
  }
  // Sources externes : expressions de 2 mots récurrentes dans les titres
  for (const it of external) {
    const words = normalize(it.title).split(" ").filter((w) => w.length > 3);
    for (let i = 0; i + 1 < words.length; i++) {
      const gram = `${words[i]} ${words[i + 1]}`;
      const s = get(`x:${gram}`, gram);
      add(s, it.day, 1, `source${it.source_id}`, 1);
    }
  }

  return [...map.values()].map((s) => {
    const prev = s.series.slice(0, 14);
    return { ...s, baseline: prev.reduce((a, b) => a + b, 0) / 14, diversity: s._div.size, sources: s._kinds.size };
  });
}

/** Calcule et enregistre les tendances. Ne crée une entrée que si un signal minimal existe. */
export async function computeTrends(): Promise<{ examined: number; stored: number }> {
  const sql = db();
  const signals = await gatherSignals();
  let stored = 0;
  for (const s of signals) {
    const { velocity, score, confidence } = scoreSignal(s);
    if (s.window < 3 || velocity <= 0.5) continue;
    const [t] = await sql<{ id: string }[]>`
      INSERT INTO trends (key, label, score, confidence, velocity, sources_count, mentions_window, mentions_baseline, series, last_computed_at)
      VALUES (${s.key}, ${s.label}, ${score}, ${confidence}, ${velocity}, ${s.sources}, ${s.window}, ${s.baseline}, ${sql.json(s.series)}, now())
      ON CONFLICT (key) DO UPDATE SET score = EXCLUDED.score, confidence = EXCLUDED.confidence, velocity = EXCLUDED.velocity,
        sources_count = EXCLUDED.sources_count, mentions_window = EXCLUDED.mentions_window,
        mentions_baseline = EXCLUDED.mentions_baseline, series = EXCLUDED.series, last_computed_at = now()
      RETURNING id`;
    for (const refId of s.refIds) await sql`INSERT INTO trend_refs (trend_id, ref_id) VALUES (${t.id}, ${refId}) ON CONFLICT DO NOTHING`;
    stored++;
  }
  // Les tendances non revues qui ne progressent plus retombent à zéro
  await sql`UPDATE trends SET score = 0, confidence = 'insufficient' WHERE last_computed_at < now() - interval '2 days' AND status = 'detected'`;
  return { examined: signals.length, stored };
}

export interface PublicTrend {
  id: string;
  label: string;
  confidence: string;
  velocity: number;
  series: number[];
  ref_slug: string | null;
  ref_title: string | null;
}

/** Tendances affichées publiquement : seulement celles validées ou mises en avant par l'équipe. */
export async function publicTrends(limit = 8): Promise<PublicTrend[]> {
  return db()<PublicTrend[]>`
    SELECT t.id, t.label, t.confidence, t.velocity::float AS velocity, t.series,
      (SELECT r.slug FROM trend_refs tr JOIN refs r ON r.id = tr.ref_id AND r.moderation_status = 'published' WHERE tr.trend_id = t.id LIMIT 1) AS ref_slug,
      (SELECT r.title FROM trend_refs tr JOIN refs r ON r.id = tr.ref_id AND r.moderation_status = 'published' WHERE tr.trend_id = t.id LIMIT 1) AS ref_title
    FROM trends t WHERE t.status IN ('validated','featured')
    ORDER BY (t.status = 'featured') DESC, t.score DESC NULLS LAST LIMIT ${limit}`;
}

/** Recherches les plus fréquentes de la semaine, seulement si le volume rend le classement significatif. */
export async function topSearches(days = 7, minDistinct = 3, limit = 10) {
  return db()<{ q: string; n: number }[]>`
    SELECT min(query) AS q, count(DISTINCT visitor_hash)::int AS n FROM search_log
    WHERE created_at > now() - make_interval(days => ${days}) AND results_count > 0
    GROUP BY normalized HAVING count(DISTINCT visitor_hash) >= ${minDistinct}
    ORDER BY n DESC LIMIT ${limit}`;
}

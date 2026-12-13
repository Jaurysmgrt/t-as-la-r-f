import { db } from "./db";

export type QualityKind =
  | "missing_description"
  | "few_terms"
  | "no_category"
  | "unverified_origin"
  | "no_media"
  | "missing_file"
  | "possible_duplicate"
  | "dead_link"
  | "inconsistent_title";

export interface QualityIssue {
  kind: QualityKind;
  ref_id: string;
  slug: string;
  title: string;
  detail: string;
}

export const QUALITY_LABELS: Record<QualityKind, string> = {
  missing_description: "Description absente ou trop courte",
  few_terms: "Moins de 3 termes de recherche",
  no_category: "Aucun rayon",
  unverified_origin: "Origine non vérifiée",
  no_media: "Aucun média ni lecteur intégré",
  missing_file: "Fichier média introuvable",
  possible_duplicate: "Doublon probable",
  dead_link: "Lien de source mort",
  inconsistent_title: "Titre incohérent",
};

/** Contrôle qualité du catalogue publié. Les liens ne sont testés que s'ils datent de plus de 7 jours. */
export async function runQualityScan(opts: { checkLinks?: boolean } = {}) {
  const sql = db();
  const issues: QualityIssue[] = [];
  const push = (kind: QualityKind, rows: { ref_id: string; slug: string; title: string; detail?: string }[], detail = "") =>
    rows.forEach((r) => issues.push({ kind, ref_id: r.ref_id, slug: r.slug, title: r.title, detail: r.detail ?? detail }));

  push("missing_description", await sql`SELECT id AS ref_id, slug, title FROM refs WHERE moderation_status = 'published' AND length(description) < 40`);
  push("few_terms", await sql`SELECT r.id AS ref_id, r.slug, r.title, count(t.id)::text || ' terme(s)' AS detail FROM refs r LEFT JOIN ref_terms t ON t.ref_id = r.id
    WHERE r.moderation_status = 'published' GROUP BY r.id HAVING count(t.id) < 3`);
  push("no_category", await sql`SELECT r.id AS ref_id, r.slug, r.title FROM refs r WHERE r.moderation_status = 'published'
    AND NOT EXISTS (SELECT 1 FROM ref_categories c WHERE c.ref_id = r.id)`);
  push("unverified_origin", await sql`SELECT id AS ref_id, slug, title, origin_status AS detail FROM refs WHERE moderation_status = 'published' AND origin_status <> 'confirmed'`);
  push("no_media", await sql`SELECT id AS ref_id, slug, title FROM refs WHERE moderation_status = 'published' AND primary_media_id IS NULL AND embed_url IS NULL AND thumb_url IS NULL AND media_type <> 'text'`);
  push("inconsistent_title", await sql`SELECT id AS ref_id, slug, title, 'Titre très long ou en majuscules' AS detail FROM refs
    WHERE moderation_status = 'published' AND (length(title) > 90 OR (title = upper(title) AND length(title) > 6))`);
  push("possible_duplicate", await sql`
    SELECT a.id AS ref_id, a.slug, a.title, 'Proche de « ' || b.title || ' »' AS detail
    FROM refs a JOIN refs b ON a.id < b.id AND b.moderation_status = 'published'
      AND (similarity(lower(a.title), lower(b.title)) > 0.75 OR (a.primary_media_id IS NOT NULL AND a.primary_media_id = b.primary_media_id))
    WHERE a.moderation_status = 'published' LIMIT 200`);
  push("possible_duplicate", await sql`
    SELECT ra.id AS ref_id, ra.slug, ra.title, 'Image presque identique à « ' || rb.title || ' »' AS detail
    FROM refs ra JOIN media ma ON ma.id = ra.primary_media_id
    JOIN refs rb ON rb.id > ra.id AND rb.moderation_status = 'published'
    JOIN media mb ON mb.id = rb.primary_media_id AND mb.id <> ma.id
    WHERE ra.moderation_status = 'published' AND bit_count((ma.dhash # mb.dhash)::bit(64)) <= 5 LIMIT 200`);

  if (opts.checkLinks) {
    const links = await sql<{ id: string; url: string; ref_id: string; slug: string; title: string }[]>`
      SELECT s.id, s.url, r.id AS ref_id, r.slug, r.title FROM ref_sources s JOIN refs r ON r.id = s.ref_id
      WHERE s.last_checked_at IS NULL OR s.last_checked_at < now() - interval '7 days' LIMIT 40`;
    for (const l of links) {
      let status = 0;
      try {
        const res = await fetch(l.url, { method: "HEAD", redirect: "follow", signal: AbortSignal.timeout(8000) });
        status = res.status === 405 ? (await fetch(l.url, { signal: AbortSignal.timeout(8000) })).status : res.status;
      } catch {
        status = 0;
      }
      await sql`UPDATE ref_sources SET last_checked_at = now(), last_status = ${status} WHERE id = ${l.id}`;
    }
  }
  push("dead_link", await sql`SELECT r.id AS ref_id, r.slug, r.title, s.url || ' → ' || coalesce(nullif(s.last_status, 0)::text, 'injoignable') AS detail
    FROM ref_sources s JOIN refs r ON r.id = s.ref_id WHERE s.last_status IS NOT NULL AND (s.last_status = 0 OR s.last_status >= 400)`);

  const byKind: Partial<Record<QualityKind, number>> = {};
  for (const i of issues) byKind[i.kind] = (byKind[i.kind] ?? 0) + 1;
  return { total: issues.length, byKind, issues };
}

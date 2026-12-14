import { db } from "./db";

/** feed : vignette dans les murs (accueil, rayons) · search_results : vignette dans les résultats · ref_page : encart sur la fiche. */
export type AdPlacement = "search_results" | "explore_feed" | "home_editorial" | "feed" | "ref_page";

export interface AdCreative {
  campaignId: number;
  advertiser: string;
  headline: string;
  body: string | null;
  url: string;
  imageMediaId: string | null;
}

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const [r] = await db()<{ value: T }[]>`SELECT value FROM settings WHERE key = ${key}`;
  return r ? r.value : fallback;
}

/**
 * Choisit une campagne active pour un emplacement. Aucune donnée personnelle n'est utilisée :
 * le ciblage autorisé se limite à la langue et à la catégorie de la page. Le plafond de fréquence
 * est appliqué par visiteur anonyme et par jour.
 */
export async function pickAd(
  placement: AdPlacement,
  ctx: { lang?: string; category?: string; visitor?: string | null },
): Promise<AdCreative | null> {
  if (!(await getSetting("ads_enabled", false))) return null;
  const rows = await db()<{ id: number; name: string; creative: { headline: string; body?: string; url: string; image_media_id?: string }; frequency_cap: number }[]>`
    SELECT c.id, a.name, c.creative, c.frequency_cap FROM ad_campaigns c JOIN advertisers a ON a.id = c.advertiser_id
    WHERE c.status = 'active' AND c.placement = ${placement}
      AND (c.starts_at IS NULL OR c.starts_at <= now()) AND (c.ends_at IS NULL OR c.ends_at > now())
      AND (NOT (c.targeting ? 'languages') OR c.targeting->'languages' ? ${ctx.lang ?? "fr"})
      AND (NOT (c.targeting ? 'categories') OR ${ctx.category ?? ""} = '' OR c.targeting->'categories' ? ${ctx.category ?? ""})
      AND (c.budget_cents IS NULL OR (SELECT count(*) FROM ad_events e WHERE e.campaign_id = c.id AND e.kind = 'impression') < c.budget_cents * 10)
    ORDER BY random() LIMIT 3`;
  for (const c of rows) {
    if (ctx.visitor) {
      const [{ n }] = await db()<{ n: number }[]>`
        SELECT count(*)::int AS n FROM ad_events WHERE campaign_id = ${c.id} AND kind = 'impression'
          AND visitor_hash = ${ctx.visitor} AND created_at > now() - interval '1 day'`;
      if (n >= c.frequency_cap) continue;
    }
    await db()`INSERT INTO ad_events (campaign_id, kind, visitor_hash) VALUES (${c.id}, 'impression', ${ctx.visitor ?? null})`;
    return { campaignId: c.id, advertiser: c.name, headline: c.creative.headline, body: c.creative.body ?? null, url: c.creative.url, imageMediaId: c.creative.image_media_id ?? null };
  }
  return null;
}

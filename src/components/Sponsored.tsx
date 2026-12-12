import type { AdCreative } from "@/server/ads";

/** Emplacement sponsorisé, toujours étiqueté. Le clic passe par /api/ads/click pour être compté. */
export function Sponsored({ ad }: { ad: AdCreative | null }) {
  if (!ad) return null;
  return (
    <aside className="sponsored" aria-label="Contenu sponsorisé">
      <span className="tag tag-sponsored" style={{ justifySelf: "start" }}>
        Sponsorisé · {ad.advertiser}
      </span>
      <strong>{ad.headline}</strong>
      {ad.body && <p className="small muted">{ad.body}</p>}
      <a className="small" href={`/api/ads/click/${ad.campaignId}`} rel="sponsored noopener" target="_blank">
        En savoir plus
      </a>
    </aside>
  );
}

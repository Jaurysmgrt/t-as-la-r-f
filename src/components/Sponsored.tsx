import type { AdCreative } from "@/server/ads";
import { mediaUrl } from "@/lib/format";

/**
 * Emplacement sponsorisé, toujours étiqueté. Le clic passe par /api/ads/click pour être compté.
 * - « tile » : une vignette du mur, même forme que les réfs (fils d'accueil, de recherche, de rayon).
 * - « box » : encart sur la fiche d'une référence.
 * Sans campagne vendue en direct, un bloc de régie (Google AdSense) peut prendre la place si
 * NEXT_PUBLIC_ADSENSE_CLIENT et l'identifiant de bloc correspondant sont configurés.
 */
export function Sponsored({ ad, variant = "box", slot }: { ad: AdCreative | null; variant?: "tile" | "box"; slot?: string }) {
  if (!ad) return <NetworkSlot variant={variant} slot={slot} />;
  const href = `/api/ads/click/${ad.campaignId}`;
  if (variant === "tile") {
    return (
      <a className="fiche fiche-ad" href={href} rel="sponsored noopener" target="_blank" aria-label={`Sponsorisé par ${ad.advertiser} : ${ad.headline}`}>
        {ad.imageMediaId ? (
          <span className="fiche-media">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={mediaUrl(ad.imageMediaId, "thumb")} alt="" loading="lazy" />
          </span>
        ) : (
          <span className="fiche-adtext">{ad.headline}</span>
        )}
        <span className="ad-label">Sponsorisé</span>
        <span className="fiche-cap">
          <span className="fiche-title">{ad.imageMediaId ? ad.headline : ad.advertiser}</span>
        </span>
      </a>
    );
  }
  return (
    <aside className="sponsored" aria-label="Contenu sponsorisé">
      <span className="ad-label">Sponsorisé · {ad.advertiser}</span>
      <strong>{ad.headline}</strong>
      {ad.body && <p className="small muted">{ad.body}</p>}
      <a className="btn btn-sm" href={href} rel="sponsored noopener" target="_blank">
        En savoir plus
      </a>
    </aside>
  );
}

function NetworkSlot({ variant, slot }: { variant: "tile" | "box"; slot?: string }) {
  const client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
  if (!client || !slot) return null;
  return (
    <div className={variant === "tile" ? "fiche fiche-ad ad-network" : "sponsored ad-network"} aria-label="Publicité">
      <span className="ad-label">Publicité</span>
      <ins className="adsbygoogle" style={{ display: "block" }} data-ad-client={client} data-ad-slot={slot} data-ad-format={variant === "tile" ? "fluid" : "auto"} data-full-width-responsive="true" />
      <script dangerouslySetInnerHTML={{ __html: "(adsbygoogle=window.adsbygoogle||[]).push({});" }} />
    </div>
  );
}

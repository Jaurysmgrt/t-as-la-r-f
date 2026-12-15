import Link from "next/link";
import type { ReactNode } from "react";
import type { CardRef } from "@/lib/types";
import { eraTone, mediaUrl, nbsp } from "@/lib/format";
import { FicheImg } from "./client/FicheImg";

const VIDEO = new Set(["youtube", "vimeo", "dailymotion", "tiktok", "instagram"]);

/**
 * Une vignette du mur. Avec média : l'image plein cadre, le titre posé dessus.
 * Sans média : la réplique ou le titre composé comme une légende de mème, sur la couleur de son époque.
 */
export function RefCard({ r, why, priority = false }: { r: CardRef; why?: string[]; priority?: boolean }) {
  const hosted = !!r.primary_media_id && !!r.thumb_key;
  const ext = !hosted && r.thumb_url ? r.thumb_url : null;
  const isVideo = (hosted && r.media_kind === "video") || (!!r.embed_provider && VIDEO.has(r.embed_provider));
  const isGif = (hosted && r.media_kind === "gif") || r.media_type === "gif";
  const caption = nbsp(r.quote ?? r.title);
  const tone = eraTone(r.era_start);
  // Variante de composition, stable par réf, pour casser la monotonie des vignettes texte
  const variant = [...r.id].reduce((a, c) => (a + c.charCodeAt(0)) % 4, 0);
  const meme = (
    <span className="fiche-meme" aria-hidden="true">
      <span className={caption.length > 42 ? "meme-text meme-long" : "meme-text"}>{caption}</span>
    </span>
  );

  if (hosted || ext) {
    return (
      <Link href={`/ref/${r.slug}`} className="fiche" data-kind="media" data-tone={tone} data-v={variant} data-same={norm(caption) === norm(r.title) ? "" : undefined} prefetch={false}>
        <div className="fiche-media" style={{ background: r.dominant_color ?? undefined }}>
          <FicheImg src={hosted ? mediaUrl(r.primary_media_id!, "thumb") : ext!} alt={r.title} eager={priority} />
          {meme}
          {isVideo ? (
            <span className="fiche-kind" aria-label="Vidéo">
              <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
            </span>
          ) : isGif ? (
            <span className="fiche-kind" aria-label="GIF">GIF</span>
          ) : null}
        </div>
        <span className="fiche-cap">
          <span className="fiche-title">{nbsp(r.title)}</span>
          {why && why.length > 0 && <span className="fiche-why">{why[0]}</span>}
        </span>
      </Link>
    );
  }

  // Le titre n'apparaît sous la légende que s'il apporte autre chose qu'elle
  const showTitle = !!r.quote && norm(r.quote) !== norm(r.title) && !norm(r.quote).includes(norm(r.title));
  return (
    <Link href={`/ref/${r.slug}`} className="fiche" data-kind="text" data-tone={tone} data-v={variant} prefetch={false}>
      {meme}
      <span className="fiche-cap">
        <span className={showTitle ? "fiche-title" : "fiche-title sr-only"}>{nbsp(r.title)}</span>
        {why && why.length > 0 && <span className="fiche-why">{why[0]}</span>}
      </span>
    </Link>
  );
}

const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "");

/** Mur façon story : colonnes serrées, une pub étiquetée peut s'y glisser comme une vignette. */
export function RefWall({ items, whys, ad, adEvery = 11 }: { items: CardRef[]; whys?: Map<string, string[]>; ad?: ReactNode; adEvery?: number }) {
  return (
    <div className={items.length <= 10 ? "wall wall-short" : "wall"}>
      {items.map((r, i) => (
        <WallItem key={r.id} index={i} ad={ad} adEvery={adEvery}>
          <RefCard r={r} why={whys?.get(r.id)} priority={i < 4} />
        </WallItem>
      ))}
    </div>
  );
}

function WallItem({ index, ad, adEvery, children }: { index: number; ad?: ReactNode; adEvery: number; children: ReactNode }) {
  // Une seule pub par mur, après la 8e vignette (ou à la fin si le mur est court)
  return (
    <>
      {ad && index === Math.min(7, adEvery) ? ad : null}
      {children}
    </>
  );
}

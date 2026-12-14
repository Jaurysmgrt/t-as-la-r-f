import Link from "next/link";
import type { ReactNode } from "react";
import type { CardRef } from "@/lib/types";
import { eraTone, mediaUrl } from "@/lib/format";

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
  const alt = `${r.title}. ${r.description.slice(0, 120)}`;

  if (hosted || ext) {
    return (
      <Link href={`/ref/${r.slug}`} className="fiche" data-kind="media" prefetch={false}>
        <div className="fiche-media" style={{ background: r.dominant_color ?? undefined }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={hosted ? mediaUrl(r.primary_media_id!, "thumb") : ext!}
            alt={alt}
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            referrerPolicy="no-referrer"
          />
          {isVideo ? (
            <span className="fiche-kind" aria-label="Vidéo">
              <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
            </span>
          ) : isGif ? (
            <span className="fiche-kind" aria-label="GIF">GIF</span>
          ) : null}
        </div>
        <span className="fiche-cap">
          <span className="fiche-title">{r.title}</span>
          {why && why.length > 0 && <span className="fiche-why">{why[0]}</span>}
        </span>
      </Link>
    );
  }

  const caption = r.quote ?? r.title;
  return (
    <Link href={`/ref/${r.slug}`} className="fiche" data-kind="text" data-tone={eraTone(r.era_start)} prefetch={false}>
      <span className="fiche-meme" aria-hidden="true">
        <span className={caption.length > 42 ? "meme-text meme-long" : "meme-text"}>{caption}</span>
      </span>
      <span className="fiche-cap">
        <span className={r.quote ? "fiche-title" : "fiche-title sr-only"}>{r.title}</span>
        {why && why.length > 0 && <span className="fiche-why">{why[0]}</span>}
      </span>
    </Link>
  );
}

/** Mur façon story : colonnes serrées, une pub étiquetée peut s'y glisser comme une vignette. */
export function RefWall({ items, whys, ad, adEvery = 11 }: { items: CardRef[]; whys?: Map<string, string[]>; ad?: ReactNode; adEvery?: number }) {
  return (
    <div className="wall">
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

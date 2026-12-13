import Link from "next/link";
import type { CardRef } from "@/lib/types";
import { eraLabel, eraTone, MEDIA_LABELS, mediaUrl } from "@/lib/format";

/**
 * Une fiche. Avec média : la miniature. Sans média (catalogue textuel) : la réplique
 * ou le titre composé en grand sur une teinte stable propre à la référence.
 */
export function RefCard({ r, why, priority = false }: { r: CardRef; why?: string[]; priority?: boolean }) {
  const era = eraLabel(r.era_start, r.era_end);
  const hasMedia = !!r.primary_media_id && !!r.thumb_key;
  const ratio = r.width && r.height ? `${r.width} / ${r.height}` : undefined;
  const ext = !hasMedia && r.thumb_url ? r.thumb_url : null;
  return (
    <Link href={`/ref/${r.slug}`} className="fiche" data-tone={eraTone(r.era_start)} prefetch={false}>
      {hasMedia ? (
        <div className="fiche-media" style={{ aspectRatio: ratio, background: r.dominant_color ?? undefined }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={mediaUrl(r.primary_media_id!, "thumb")}
            alt={`${r.title} — ${r.description.slice(0, 120)}`}
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            width={r.width ?? undefined}
            height={r.height ?? undefined}
          />
          {r.media_kind !== "image" && <span className="badge media-badge">{MEDIA_LABELS[r.media_kind ?? "image"]}</span>}
        </div>
      ) : ext ? (
        <div className="fiche-media fiche-ext">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={ext} alt={`${r.title} — ${r.description.slice(0, 120)}`} loading={priority ? "eager" : "lazy"} decoding="async" referrerPolicy="no-referrer" />
          {r.embed_provider && ["youtube", "vimeo", "dailymotion", "tiktok"].includes(r.embed_provider) && (
            <span className="fiche-play" aria-label="Vidéo">
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
            </span>
          )}
        </div>
      ) : (
        <div className="fiche-quote" aria-hidden="true">
          {r.quote ? <q>{r.quote}</q> : <span>{r.title}</span>}
        </div>
      )}
      <div className="fiche-body">
        {hasMedia || ext || r.quote ? <span className="fiche-title">{r.title}</span> : <span className="fiche-desc">{r.description}</span>}
        <span className="fiche-meta">
          <span>{MEDIA_LABELS[r.media_type]}</span>
          {era && <span>{era}</span>}
          {r.origin_label && <span>{r.origin_label}</span>}
        </span>
        {why && why.length > 0 && <span className="fiche-why">{why.slice(0, 2).join(", ")}</span>}
      </div>
    </Link>
  );
}

export function RefWall({ items, whys }: { items: CardRef[]; whys?: Map<string, string[]> }) {
  return (
    <div className="wall">
      {items.map((r, i) => (
        <RefCard key={r.id} r={r} why={whys?.get(r.id)} priority={i < 4} />
      ))}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { EMBED_PROVIDERS } from "@/lib/legal";
import { useConsent } from "./ConsentBanner";

/**
 * Lecteur intégré à la fiche : on reste sur le site. Rien de tiers ne se charge sans accord :
 * avec le consentement « lecteurs vidéo et GIF », les GIF s'affichent directement et les vidéos
 * démarrent au clic ; sans lui, chaque lecteur attend un clic, qui vaut accord pour ce contenu.
 */
export function MediaStage({
  title, embedUrl, thumbUrl, previewUrl, provider, credit,
}: {
  title: string;
  embedUrl: string | null;
  thumbUrl: string | null;
  previewUrl: string | null;
  provider: string | null;
  credit: string | null;
}) {
  const consent = useConsent();
  const [playing, setPlaying] = useState(false);
  const [broken, setBroken] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  // Une image qui a échoué avant l'hydratation ne déclenche plus onError : on vérifie au montage
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) setBroken(true);
  }, []);
  const isVideo = !!embedUrl && ["youtube", "vimeo", "dailymotion", "tiktok", "instagram"].includes(provider ?? "");
  const ratio = provider === "tiktok" ? "9 / 16" : provider === "instagram" ? "4 / 5" : provider === "giphy" || provider === "tenor" ? "1 / 1" : "16 / 9";
  // Formats verticaux : on plafonne la hauteur pour garder le titre visible
  const shape = provider === "tiktok" ? "tall" : provider === "instagram" ? "portrait" : undefined;
  const allowed = playing || (consent?.embeds === true && !isVideo);
  const who = provider ? (EMBED_PROVIDERS[provider]?.name ?? provider) : null;

  if (embedUrl && allowed) {
    const src = isVideo ? `${embedUrl}${embedUrl.includes("?") ? "&" : "?"}autoplay=1` : embedUrl;
    return (
      <div className="player" data-shape={shape} style={{ aspectRatio: ratio }}>
        <iframe
          src={src}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
          sandbox="allow-scripts allow-same-origin allow-presentation"
        />
        {credit && <span className="player-credit">{credit}</span>}
      </div>
    );
  }

  if (embedUrl) {
    return (
      <button type="button" className="player player-poster" data-shape={shape} style={{ aspectRatio: ratio }} onClick={() => setPlaying(true)} aria-label={`Lire « ${title} »`}>
        {thumbUrl && !broken && (
          // eslint-disable-next-line @next/next/no-img-element
          <img ref={imgRef} src={thumbUrl} alt="" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
        )}
        <span className="player-play" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="34" height="34"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
        </span>
        <span className="player-label">{isVideo ? "Lancer la vidéo" : "Afficher le GIF"}</span>
        {consent?.embeds !== true && who ? (
          <span className="player-notice">Lecteur {who} : il peut déposer ses cookies quand tu lances la lecture.</span>
        ) : (
          credit && <span className="player-credit">{credit}</span>
        )}
      </button>
    );
  }

  const img = previewUrl ?? thumbUrl;
  if (!img || broken) return <div className="player player-empty" aria-hidden="true" />;
  return (
    <div className="player player-image">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={imgRef} src={img} alt={title} referrerPolicy="no-referrer" onError={() => setBroken(true)} />
      {credit && <span className="player-credit">{credit}</span>}
    </div>
  );
}

"use client";

import { useState } from "react";

/**
 * Lecteur intégré à la fiche : on reste sur le site. La vidéo démarre ici même (pas d'onglet ouvert,
 * pas de lien sortant), avec une affiche aux couleurs de « Trouve ta ref » avant la lecture.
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
  const [playing, setPlaying] = useState(false);
  const isVideo = !!embedUrl && ["youtube", "vimeo", "dailymotion", "tiktok"].includes(provider ?? "");
  const ratio = provider === "tiktok" ? "9 / 16" : provider === "instagram" ? "4 / 5" : provider === "giphy" || provider === "tenor" ? "1 / 1" : "16 / 9";

  if (embedUrl && (!isVideo || playing || !thumbUrl)) {
    const src = isVideo && playing ? `${embedUrl}${embedUrl.includes("?") ? "&" : "?"}autoplay=1` : embedUrl;
    return (
      <div className="player" style={{ aspectRatio: ratio }}>
        <iframe
          src={src}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          sandbox="allow-scripts allow-same-origin allow-presentation"
        />
        {credit && <span className="player-credit">{credit}</span>}
      </div>
    );
  }

  if (isVideo && thumbUrl) {
    return (
      <button type="button" className="player player-poster" style={{ aspectRatio: ratio }} onClick={() => setPlaying(true)} aria-label={`Lire « ${title} »`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={thumbUrl} alt="" referrerPolicy="no-referrer" />
        <span className="player-play" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="34" height="34"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
        </span>
        <span className="player-label">Lire ici</span>
        {credit && <span className="player-credit">{credit}</span>}
      </button>
    );
  }

  const img = previewUrl ?? thumbUrl;
  if (!img) return null;
  return (
    <div className="player player-image">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={img} alt={title} referrerPolicy="no-referrer" />
      {credit && <span className="player-credit">{credit}</span>}
    </div>
  );
}

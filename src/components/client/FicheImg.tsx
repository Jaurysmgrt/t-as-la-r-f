"use client";

import { useEffect, useRef } from "react";

const markBroken = (img: HTMLImageElement) => img.closest(".fiche")?.setAttribute("data-broken", "");

/**
 * Image d'une vignette. Si elle ne charge pas (lien expiré, plateforme injoignable),
 * la vignette bascule sur sa légende façon mème au lieu d'afficher une image cassée.
 * L'échec peut survenir avant que React soit prêt : on revérifie au montage.
 */
export function FicheImg({ src, alt, eager }: { src: string; alt: string; eager?: boolean }) {
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) markBroken(img);
  }, []);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      src={src}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={(e) => markBroken(e.currentTarget)}
    />
  );
}

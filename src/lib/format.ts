/** Fonctions d'affichage pures, utilisables côté client et serveur. */

export function toneFor(slug: string): number {
  let h = 0;
  for (const c of slug) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return (h % 6) + 1;
}

export function eraLabel(start: number | null, end: number | null): string | null {
  if (!start) return null;
  if (!end || end === start) return String(start);
  return `${start}–${end}`;
}

export const MEDIA_LABELS: Record<string, string> = { image: "Image", gif: "GIF", video: "Vidéo", text: "Texte" };
export const LANG_LABELS: Record<string, string> = { fr: "Français", en: "Anglais", pt: "Portugais", ja: "Japonais", multi: "International" };
export const RELATION_LABELS: Record<string, string> = {
  variant: "Variante", remix: "Remix", crop: "Recadrage", translation: "Traduction", subtitle: "Autre sous-titrage",
  video_version: "Version vidéo", community_version: "Version communautaire", same_origin: "Même origine", related: "Proche",
};

export const mediaUrl = (id: string, variant: "original" | "thumb" | "poster" = "thumb") => `/api/media/${id}/${variant}`;

export function formatNumber(n: number): string {
  return new Intl.NumberFormat("fr-FR").format(n);
}

export function formatDate(d: Date | string | null): string {
  if (!d) return "—";
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" }).format(new Date(d));
}

export function formatDateTime(d: Date | string | null): string {
  if (!d) return "—";
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(d));
}

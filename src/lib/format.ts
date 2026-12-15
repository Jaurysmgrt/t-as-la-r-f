/** Fonctions d'affichage pures, utilisables côté client et serveur. */

/** Couleur d'une fiche selon son époque : 1 avant 2000 … 5 depuis 2020, 6 inconnue. */
export function eraTone(start: number | null | undefined): number {
  if (!start) return 6;
  if (start < 2000) return 1;
  if (start < 2010) return 2;
  if (start < 2015) return 3;
  if (start < 2020) return 4;
  return 5;
}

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

/** 1990 → « Années 90 », 2010 → « Années 2010 ». */
export function decadeLabel(d: number): string {
  return d >= 2000 ? `Années ${d}` : d >= 1900 ? `Années ${String(d).slice(2)}` : `${d}`;
}

/** Typographie française : espace insécable avant ? ! : ; et à l'intérieur des guillemets. */
export function nbsp(t: string): string {
  return t.replace(/ ([?!:;»])/g, " $1").replace(/« /g, "« ");
}

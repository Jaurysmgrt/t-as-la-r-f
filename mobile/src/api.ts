import Constants from "expo-constants";

/** Client de l'API publique v1 de Trouve ta ref (lecture seule, sans compte). */
export const API_URL: string =
  (Constants.expoConfig?.extra as { apiUrl?: string } | undefined)?.apiUrl ?? "https://tas-la-ref.vercel.app";

export interface Media {
  hosted: boolean;
  kind: string | null;
  thumb: string;
  original: string | null;
  credit?: string | null;
  width?: number | null;
  height?: number | null;
  color?: string | null;
}

export interface Card {
  slug: string;
  title: string;
  description: string;
  type: "image" | "gif" | "video" | "text";
  language: string;
  era: { start: number; end: number } | null;
  origin: string | null;
  originStatus: "confirmed" | "estimated" | "unknown";
  quote: string | null;
  sticker: boolean;
  sensitive: boolean;
  url: string;
  media: Media | null;
  why?: string[];
}

export interface Detail extends Card {
  context: string | null;
  externalUrl: string | null;
  embedUrl: string | null;
  license: string | null;
  quotes: string[];
  aliases: string[];
  categories: { slug: string; name: string }[];
  related: (Card & { kind: string })[];
}

/** Code d'accès tant que le site est privé (extra.accessCode dans app.json). */
const ACCESS_CODE: string | undefined = (Constants.expoConfig?.extra as { accessCode?: string } | undefined)?.accessCode;

async function get<T>(path: string, signal?: AbortSignal): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (ACCESS_CODE) headers["x-tlr-acces"] = ACCESS_CODE;
  const r = await fetch(`${API_URL}/api/v1/${path}`, { signal, headers });
  const body = (await r.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!r.ok || !body) throw new Error(body?.error ?? `Erreur ${r.status}`);
  return body;
}

export const api = {
  search: (q: string, signal?: AbortSignal) =>
    get<{ total: number; confidence: string; didYouMean: string | null; results: Card[] }>(`search?q=${encodeURIComponent(q)}&limit=30`, signal),
  ref: (slug: string) => get<Detail>(`refs/${encodeURIComponent(slug)}`),
  random: () => get<{ results: Card[] }>("random?limit=12"),
  trends: () => get<{ popular: Card[]; latest: Card[] }>("trends"),
};

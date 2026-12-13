/**
 * Visuels « intégrés » : on affiche les médias via les lecteurs et miniatures officiels des plateformes
 * (YouTube, GIPHY, Tenor, TikTok, Wikimedia Commons, Vimeo, Dailymotion), avec attribution, sans les
 * réhéberger. C'est la façon légale de montrer un meme dont on ne détient pas les droits.
 */
export interface EmbedInfo {
  provider: "youtube" | "giphy" | "tenor" | "tiktok" | "instagram" | "wikimedia" | "vimeo" | "dailymotion";
  externalUrl: string;
  embedUrl: string | null;
  thumbUrl: string | null;
  previewUrl: string | null;
  title: string | null;
  attribution: string | null;
  license: string | null;
  mediaType: "image" | "gif" | "video";
}

const UA = "TasLaRefBot/1.0 (+https://github.com/Jaurysmgrt/t-as-la-r-f)";

async function json<T>(url: string): Promise<T | null> {
  try {
    const r = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" }, signal: AbortSignal.timeout(10_000) });
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

type OEmbed = { title?: string; author_name?: string; thumbnail_url?: string; provider_name?: string; url?: string };

export function detectProvider(raw: string): { provider: EmbedInfo["provider"]; id: string } | null {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  const h = u.hostname.replace(/^www\.|^m\./, "");
  if (h === "youtu.be") return { provider: "youtube", id: u.pathname.slice(1, 12) };
  if (h.endsWith("youtube.com") || h.endsWith("youtube-nocookie.com")) {
    const id = u.searchParams.get("v") ?? u.pathname.match(/\/(?:shorts|embed|live)\/([\w-]{11})/)?.[1];
    return id ? { provider: "youtube", id } : null;
  }
  if (h.endsWith("giphy.com")) {
    const id = u.pathname.match(/(?:gifs|media|embed|stickers)\/(?:[^/]*-)?([A-Za-z0-9]{6,})/)?.[1];
    return id ? { provider: "giphy", id } : null;
  }
  if (h.endsWith("tenor.com")) {
    const id = u.pathname.match(/-(\d{6,})$/)?.[1] ?? u.pathname.match(/\/view\/.*?(\d{6,})/)?.[1];
    return id ? { provider: "tenor", id } : null;
  }
  if (h.endsWith("tiktok.com")) {
    const id = u.pathname.match(/\/video\/(\d+)/)?.[1];
    return id ? { provider: "tiktok", id } : null;
  }
  if (h.endsWith("instagram.com")) {
    const m = u.pathname.match(/\/(p|reel|reels|tv)\/([\w-]{5,})/);
    return m ? { provider: "instagram", id: `${m[1] === "p" ? "p" : "reel"}/${m[2]}` } : null;
  }
  if (h === "commons.wikimedia.org") {
    const file = decodeURIComponent(u.pathname.replace(/^\/wiki\//, ""));
    return file.startsWith("File:") ? { provider: "wikimedia", id: file } : null;
  }
  if (h.endsWith("vimeo.com")) {
    const id = u.pathname.match(/\/(\d{6,})/)?.[1];
    return id ? { provider: "vimeo", id } : null;
  }
  if (h.endsWith("dailymotion.com") || h === "dai.ly") {
    const id = u.pathname.match(/(?:video\/|^\/)([a-z0-9]{5,})/i)?.[1];
    return id ? { provider: "dailymotion", id } : null;
  }
  return null;
}

/** Résout un lien de plateforme en informations d'intégration officielles. */
export async function resolveEmbed(raw: string): Promise<EmbedInfo | null> {
  const d = detectProvider(raw);
  if (!d) return null;
  const url = raw.trim();
  switch (d.provider) {
    case "youtube": {
      const o = await json<OEmbed>(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${d.id}`)}`);
      if (!o) return null; // vidéo supprimée, privée ou non intégrable
      return {
        provider: "youtube", externalUrl: `https://www.youtube.com/watch?v=${d.id}`, embedUrl: `https://www.youtube-nocookie.com/embed/${d.id}?rel=0&modestbranding=1&playsinline=1&iv_load_policy=3`,
        thumbUrl: `https://i.ytimg.com/vi/${d.id}/hqdefault.jpg`, previewUrl: null, title: o?.title ?? null,
        attribution: o?.author_name ? `${o.author_name} sur YouTube` : "YouTube", license: null, mediaType: "video",
      };
    }
    case "giphy":
      return {
        provider: "giphy", externalUrl: `https://giphy.com/gifs/${d.id}`, embedUrl: `https://giphy.com/embed/${d.id}`,
        thumbUrl: `https://media.giphy.com/media/${d.id}/200w_s.gif`, previewUrl: `https://media.giphy.com/media/${d.id}/200w.gif`,
        title: null, attribution: "Powered by GIPHY", license: null, mediaType: "gif",
      };
    case "tenor": {
      const o = await json<OEmbed>(`https://tenor.com/oembed?url=${encodeURIComponent(url)}`);
      return {
        provider: "tenor", externalUrl: url, embedUrl: `https://tenor.com/embed/${d.id}`, thumbUrl: o?.thumbnail_url ?? null,
        previewUrl: o?.url ?? o?.thumbnail_url ?? null, title: o?.title ?? null, attribution: "Via Tenor", license: null, mediaType: "gif",
      };
    }
    case "tiktok": {
      const o = await json<OEmbed>(`https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`);
      return {
        provider: "tiktok", externalUrl: url, embedUrl: `https://www.tiktok.com/embed/v2/${d.id}`, thumbUrl: o?.thumbnail_url ?? null,
        previewUrl: null, title: o?.title ?? null, attribution: o?.author_name ? `@${o.author_name} sur TikTok` : "TikTok", license: null, mediaType: "video",
      };
    }
    case "instagram": {
      // Lecteur officiel d'Instagram (sans jeton : pas de miniature, l'intégration s'affiche directement)
      const isReel = d.id.startsWith("reel/");
      return {
        provider: "instagram", externalUrl: `https://www.instagram.com/${d.id}/`, embedUrl: `https://www.instagram.com/${d.id}/embed/`,
        thumbUrl: null, previewUrl: null, title: null, attribution: "Instagram", license: null, mediaType: isReel ? "video" : "image",
      };
    }
    case "vimeo": {
      const o = await json<OEmbed>(`https://vimeo.com/api/oembed.json?url=${encodeURIComponent(url)}`);
      return {
        provider: "vimeo", externalUrl: url, embedUrl: `https://player.vimeo.com/video/${d.id}?dnt=1`, thumbUrl: o?.thumbnail_url ?? null,
        previewUrl: null, title: o?.title ?? null, attribution: o?.author_name ? `${o.author_name} sur Vimeo` : "Vimeo", license: null, mediaType: "video",
      };
    }
    case "dailymotion": {
      const o = await json<OEmbed>(`https://www.dailymotion.com/services/oembed?url=${encodeURIComponent(`https://www.dailymotion.com/video/${d.id}`)}`);
      return {
        provider: "dailymotion", externalUrl: `https://www.dailymotion.com/video/${d.id}`, embedUrl: `https://geo.dailymotion.com/player.html?video=${d.id}`,
        thumbUrl: o?.thumbnail_url ?? null, previewUrl: null, title: o?.title ?? null, attribution: o?.author_name ? `${o.author_name} sur Dailymotion` : "Dailymotion",
        license: null, mediaType: "video",
      };
    }
    case "wikimedia": {
      type R = { query?: { pages?: Record<string, { imageinfo?: { url: string; thumburl?: string; mime: string; extmetadata?: Record<string, { value: string }> }[] }> } };
      const r = await json<R>(`https://commons.wikimedia.org/w/api.php?action=query&format=json&titles=${encodeURIComponent(d.id)}&prop=imageinfo&iiprop=url|mime|extmetadata&iiurlwidth=640&origin=*`);
      const ii = Object.values(r?.query?.pages ?? {})[0]?.imageinfo?.[0];
      if (!ii) return null;
      const m = ii.extmetadata ?? {};
      const strip = (v?: string) => (v ?? "").replace(/<[^>]+>/g, "").trim() || null;
      return {
        provider: "wikimedia", externalUrl: url, embedUrl: null, thumbUrl: ii.thumburl ?? ii.url, previewUrl: ii.mime === "image/gif" ? ii.url : null,
        title: strip(m.ObjectName?.value), attribution: strip(m.Artist?.value) ?? "Wikimedia Commons", license: strip(m.LicenseShortName?.value),
        mediaType: ii.mime === "image/gif" ? "gif" : ii.mime.startsWith("video/") ? "video" : "image",
      };
    }
  }
}

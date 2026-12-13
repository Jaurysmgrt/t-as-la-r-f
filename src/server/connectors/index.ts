import Parser from "rss-parser";

/**
 * Connecteurs de sources autorisées. Chacun utilise une API officielle ou un flux public,
 * respecte les limites documentées et ne récupère que des métadonnées (titre, lien, aperçu).
 * Aucun contournement de connexion ni scraping de pages protégées.
 */
export interface SourceItem {
  external_id: string;
  url: string | null;
  title: string | null;
  summary: string | null;
  media_url: string | null;
  author: string | null;
  published_at: Date | null;
  raw: unknown;
}

export interface SourceRow {
  slug: string;
  connector: string;
  config: Record<string, unknown>;
  requires_key: string | null;
}

export class MissingCredentials extends Error {}

const UA = "TasLaRefBot/1.0 (+https://github.com/Jaurysmgrt/t-as-la-r-f; contact via le site)";

async function getJson<T>(url: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(url, { ...init, headers: { "User-Agent": UA, Accept: "application/json", ...(init.headers ?? {}) }, signal: AbortSignal.timeout(20_000) });
  if (res.status === 429) throw new Error("Limite de requêtes atteinte (HTTP 429). Nouvelle tentative au prochain passage.");
  if (!res.ok) throw new Error(`HTTP ${res.status} sur ${new URL(url).hostname}`);
  return (await res.json()) as T;
}

const str = (v: unknown, d = "") => (typeof v === "string" ? v : d);
const num = (v: unknown, d: number) => (typeof v === "number" ? v : d);

function key(name: string | null): string {
  if (!name) return "";
  const v = process.env[name];
  if (!v) throw new MissingCredentials(`Variable ${name} absente : ajoute la clé pour activer cette source.`);
  return v;
}

const connectors: Record<string, (s: SourceRow) => Promise<SourceItem[]>> = {
  async rss(s) {
    const url = str(s.config.url);
    if (!url) throw new Error("URL du flux manquante dans la configuration.");
    const parser = new Parser({ timeout: 20_000, headers: { "User-Agent": UA } });
    const feed = await parser.parseURL(url);
    return (feed.items ?? []).slice(0, 50).map((it) => ({
      external_id: it.guid ?? it.link ?? it.title ?? crypto.randomUUID(),
      url: it.link ?? null,
      title: it.title ?? null,
      summary: (it.contentSnippet ?? "").slice(0, 500) || null,
      media_url: it.enclosure?.url ?? null,
      author: it.creator ?? null,
      published_at: it.isoDate ? new Date(it.isoDate) : null,
      raw: { categories: it.categories ?? [] },
    }));
  },

  async wikimedia(s) {
    const q = encodeURIComponent(str(s.config.query, "internet meme"));
    const limit = num(s.config.limit, 20);
    type R = { query?: { pages?: Record<string, { pageid: number; title: string; imageinfo?: { url: string; descriptionurl: string; extmetadata?: Record<string, { value: string }> }[] }> } };
    const data = await getJson<R>(
      `https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrsearch=${q}&gsrlimit=${limit}&prop=imageinfo&iiprop=url|extmetadata&origin=*`,
    );
    return Object.values(data.query?.pages ?? {}).map((p) => {
      const ii = p.imageinfo?.[0];
      const meta = ii?.extmetadata ?? {};
      return {
        external_id: String(p.pageid),
        url: ii?.descriptionurl ?? null,
        title: p.title.replace(/^File:/, "").replace(/\.[a-z0-9]+$/i, ""),
        summary: (meta.ImageDescription?.value ?? "").replace(/<[^>]+>/g, "").slice(0, 500) || null,
        media_url: ii?.url ?? null,
        author: (meta.Artist?.value ?? "").replace(/<[^>]+>/g, "").slice(0, 200) || null,
        published_at: meta.DateTimeOriginal?.value ? new Date(meta.DateTimeOriginal.value) : null,
        raw: { license: meta.LicenseShortName?.value ?? null, licenseUrl: meta.LicenseUrl?.value ?? null },
      };
    });
  },

  async internet_archive(s) {
    const q = encodeURIComponent(str(s.config.query, "subject:(internet meme)"));
    type R = { response?: { docs?: { identifier: string; title?: string; description?: string; creator?: string; date?: string; licenseurl?: string }[] } };
    const data = await getJson<R>(
      `https://archive.org/advancedsearch.php?q=${q}&fl[]=identifier&fl[]=title&fl[]=description&fl[]=creator&fl[]=date&fl[]=licenseurl&rows=${num(s.config.limit, 20)}&output=json&sort[]=addeddate+desc`,
    );
    return (data.response?.docs ?? []).map((d) => ({
      external_id: d.identifier,
      url: `https://archive.org/details/${d.identifier}`,
      title: d.title ?? d.identifier,
      summary: typeof d.description === "string" ? d.description.slice(0, 500) : null,
      media_url: `https://archive.org/services/img/${d.identifier}`,
      author: typeof d.creator === "string" ? d.creator : null,
      published_at: d.date ? new Date(d.date) : null,
      raw: { license: d.licenseurl ?? null },
    }));
  },

  async giphy(s) {
    const k = key(s.requires_key);
    const endpoint = str(s.config.endpoint, "trending");
    type R = { data: { id: string; url: string; title: string; username?: string; import_datetime?: string; images?: { fixed_width?: { url: string } } }[] };
    const data = await getJson<R>(`https://api.giphy.com/v1/gifs/${endpoint}?api_key=${k}&limit=${num(s.config.limit, 25)}&rating=pg-13`);
    return data.data.map((g) => ({
      external_id: g.id,
      url: g.url,
      title: g.title || null,
      summary: null,
      media_url: g.images?.fixed_width?.url ?? null,
      author: g.username || null,
      published_at: g.import_datetime ? new Date(g.import_datetime.replace(" ", "T") + "Z") : null,
      raw: { attribution: "Powered by GIPHY" },
    }));
  },

  async tenor(s) {
    const k = key(s.requires_key);
    type R = { results: { id: string; itemurl: string; content_description: string; created: number; media_formats?: { tinygif?: { url: string } } }[] };
    const data = await getJson<R>(
      `https://tenor.googleapis.com/v2/featured?key=${k}&client_key=tas-la-ref&limit=${num(s.config.limit, 25)}&locale=${str(s.config.locale, "fr_FR")}&contentfilter=medium`,
    );
    return data.results.map((t) => ({
      external_id: t.id,
      url: t.itemurl,
      title: t.content_description || null,
      summary: null,
      media_url: t.media_formats?.tinygif?.url ?? null,
      author: null,
      published_at: t.created ? new Date(t.created * 1000) : null,
      raw: { attribution: "Via Tenor" },
    }));
  },

  async youtube(s) {
    const k = key(s.requires_key);
    type R = { items: { id: { videoId: string }; snippet: { title: string; description: string; channelTitle: string; publishedAt: string; thumbnails?: { medium?: { url: string } } } }[] };
    const data = await getJson<R>(
      `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=${num(s.config.limit, 20)}&order=date&regionCode=${str(s.config.regionCode, "FR")}&q=${encodeURIComponent(str(s.config.query, "meme"))}&key=${k}`,
    );
    return data.items.map((v) => ({
      external_id: v.id.videoId,
      url: `https://www.youtube.com/watch?v=${v.id.videoId}`,
      title: v.snippet.title,
      summary: v.snippet.description.slice(0, 500) || null,
      media_url: v.snippet.thumbnails?.medium?.url ?? null,
      author: v.snippet.channelTitle,
      published_at: new Date(v.snippet.publishedAt),
      raw: { embed: `https://www.youtube-nocookie.com/embed/${v.id.videoId}` },
    }));
  },

  async reddit(s) {
    const id = key("REDDIT_CLIENT_ID");
    const secret = key("REDDIT_CLIENT_SECRET");
    const tok = await getJson<{ access_token: string }>("https://www.reddit.com/api/v1/access_token", {
      method: "POST",
      headers: { Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: "grant_type=client_credentials",
    });
    const subs = (Array.isArray(s.config.subreddits) ? s.config.subreddits : ["memes"]).map(String).slice(0, 5);
    const out: SourceItem[] = [];
    for (const sub of subs) {
      type R = { data: { children: { data: { id: string; title: string; permalink: string; author: string; created_utc: number; url?: string; over_18: boolean; score: number } }[] } };
      const data = await getJson<R>(`https://oauth.reddit.com/r/${encodeURIComponent(sub)}/hot?limit=${num(s.config.limit, 25)}`, {
        headers: { Authorization: `Bearer ${tok.access_token}` },
      });
      for (const c of data.data.children) {
        if (c.data.over_18) continue;
        out.push({
          external_id: c.data.id,
          url: `https://www.reddit.com${c.data.permalink}`,
          title: c.data.title,
          summary: null,
          media_url: null, // pas de réhébergement : lien vers la publication uniquement
          author: c.data.author,
          published_at: new Date(c.data.created_utc * 1000),
          raw: { subreddit: sub, score: c.data.score },
        });
      }
    }
    return out;
  },

  /** Wikidata (CC0) : tous les éléments « mème Internet » et ses sous-classes, les plus connus d'abord. */
  async wikidata(s) {
    const limit = Math.min(num(s.config.limit, 500), 2000);
    const offset = num(s.config.offset, 0);
    const query = `SELECT ?item ?lfr ?len ?dfr ?den ?inception ?frwiki ?enwiki ?links WHERE {
  ?item wdt:P31/wdt:P279* wd:Q2927074 ; wikibase:sitelinks ?links .
  OPTIONAL { ?item rdfs:label ?lfr FILTER(LANG(?lfr) = "fr") }
  OPTIONAL { ?item rdfs:label ?len FILTER(LANG(?len) = "en") }
  OPTIONAL { ?item schema:description ?dfr FILTER(LANG(?dfr) = "fr") }
  OPTIONAL { ?item schema:description ?den FILTER(LANG(?den) = "en") }
  OPTIONAL { ?item wdt:P571 ?inception }
  OPTIONAL { ?frwiki schema:about ?item ; schema:isPartOf <https://fr.wikipedia.org/> }
  OPTIONAL { ?enwiki schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> }
} ORDER BY DESC(?links) LIMIT ${limit} OFFSET ${offset}`;
    type V = { value: string };
    type R = { results: { bindings: Record<string, V | undefined>[] } };
    const data = await getJson<R>(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(query)}`, {
      headers: { Accept: "application/sparql-results+json" },
    });
    const seen = new Map<string, SourceItem>();
    for (const b of data.results.bindings) {
      const id = b.item?.value.split("/").pop();
      const title = b.lfr?.value ?? b.len?.value;
      if (!id || !title || /^Q\d+$/.test(title) || seen.has(id)) continue;
      const desc = b.dfr?.value ?? b.den?.value ?? null;
      const year = b.inception?.value ? new Date(b.inception.value) : null;
      seen.set(id, {
        external_id: id,
        url: b.frwiki?.value ?? b.enwiki?.value ?? `https://www.wikidata.org/wiki/${id}`,
        title,
        summary: desc,
        media_url: null,
        author: null,
        published_at: year && !isNaN(+year) ? year : null,
        raw: { wikidata: id, labelEn: b.len?.value ?? null, wikipedia: b.frwiki?.value ?? b.enwiki?.value ?? null, sitelinks: Number(b.links?.value ?? 0), license: null },
      });
    }
    return [...seen.values()];
  },

  async manual() {
    return [];
  },
};

export async function fetchSource(s: SourceRow): Promise<SourceItem[]> {
  const fn = connectors[s.connector];
  if (!fn) throw new Error(`Connecteur inconnu : ${s.connector}`);
  return fn(s);
}

import { resolveEmbed, type EmbedInfo } from "./embeds";
import { db } from "./db";
import { reindexRef } from "./catalog/indexing";
import { normalize, slugify } from "./search/text";

/**
 * Enrichissement massif depuis Wikidata et Wikipédia.
 * 1. Liste tous les éléments « mème Internet » (et sous-classes) de Wikidata.
 * 2. Donne un média aux fiches existantes qui n'en ont pas (vidéo YouTube, image Commons, image de l'article).
 * 3. Crée une fiche publiée pour chaque mème absent du catalogue, avec le résumé de l'article Wikipédia.
 * Les médias restent affichés depuis leur plateforme (lecteur intégré, miniature), sans copie.
 */

const UA = "TasLaRefBot/1.0 (+https://github.com/Jaurysmgrt/t-as-la-r-f; catalogue de memes)";

export interface WdMeme {
  id: string;
  labelFr: string | null;
  labelEn: string | null;
  descFr: string | null;
  descEn: string | null;
  year: number | null;
  image: string | null; // nom de fichier Commons
  youtube: string | null;
  frTitle: string | null;
  enTitle: string | null;
  sitelinks: number;
  aliases: string[];
  /** Personne, entreprise, site, espèce… : pas un mème en soi. */
  excluded?: boolean;
}

/** Sujets écartés de la publication automatique (haine, violences, sexualité, drames réels). */
const BLOCK =
  /\b(nazi|hitler|holocaust|shoah|antis[eé]mit|racis|n[i1]gg|kkk|klan|terror|jihad|isis|massacre|shooting|fusillade|tuerie|murder|meurtre|suicide|self-harm|porn|sexual|sexuel|rape|viol |p[eé]do|swastika|croix gamm|white supremac|supr[eé]mac|happy merchant|alt-right|incel|genocid|g[eé]nocid|lynch|slur|hate symbol|symbole de haine|beheading|d[eé]capit|killed|tu[eé] par|police brutality|violences polici|assassin|war crime|crime de guerre|abuse|maltrait|torture|overdose|animal cruelty|scandal|extramarital|affaire de|data breach|fuite de donn|leak|controvers|harass|harc[eè]lement|doxx|fraud|escroqu|lawsuit|conspiracy theor|th[eé]orie du complot|far-right|extr[eê]me droite|neo-?nazi|white nationalis|boku no pico|hentai|shotacon|lolicon|\bgore\b|shock site|site web choc|screamer|goatse|tubgirl|lemon party|blue waffle|meatspin|2 girls 1 cup|metamorphosis \(manga\))/i;

export function isBlocked(...texts: (string | null | undefined)[]): boolean {
  return texts.some((t) => !!t && BLOCK.test(t));
}

export function key(s: string): string {
  return normalize(s).replace(/[^a-z0-9]+/g, " ").trim();
}

async function getJson<T>(url: string, accept = "application/json"): Promise<T | null> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": UA, Accept: accept }, signal: AbortSignal.timeout(60_000) });
      if (r.status === 429 || r.status >= 500) {
        await new Promise((res) => setTimeout(res, 1500 * (attempt + 1)));
        continue;
      }
      return r.ok ? ((await r.json()) as T) : null;
    } catch {
      await new Promise((res) => setTimeout(res, 1000));
    }
  }
  return null;
}

export async function fetchWikidataMemes(limit = 5000): Promise<WdMeme[]> {
  const q = `SELECT ?item (SAMPLE(?lfr) AS ?labelFr) (SAMPLE(?len) AS ?labelEn) (SAMPLE(?dfr) AS ?descFr) (SAMPLE(?den) AS ?descEn)
  (MIN(?inc) AS ?inception) (SAMPLE(?img) AS ?image) (SAMPLE(?yt) AS ?youtube) (SAMPLE(?frt) AS ?frTitle) (SAMPLE(?ent) AS ?enTitle)
  (SAMPLE(?links) AS ?sitelinks) (GROUP_CONCAT(DISTINCT ?alias; separator="|") AS ?aliases)
WHERE {
  ?item wdt:P31/wdt:P279* wd:Q2927074 ; wikibase:sitelinks ?links .
  OPTIONAL { ?item rdfs:label ?lfr FILTER(LANG(?lfr) = "fr") }
  OPTIONAL { ?item rdfs:label ?len FILTER(LANG(?len) = "en") }
  OPTIONAL { ?item schema:description ?dfr FILTER(LANG(?dfr) = "fr") }
  OPTIONAL { ?item schema:description ?den FILTER(LANG(?den) = "en") }
  OPTIONAL { ?item skos:altLabel ?alias FILTER(LANG(?alias) IN ("fr", "en")) }
  OPTIONAL { ?item wdt:P571 ?inc }
  OPTIONAL { ?item wdt:P18 ?img }
  OPTIONAL { ?item wdt:P1651 ?yt }
  OPTIONAL { ?fra schema:about ?item ; schema:isPartOf <https://fr.wikipedia.org/> ; schema:name ?frt }
  OPTIONAL { ?ena schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name ?ent }
} GROUP BY ?item ORDER BY DESC(?sitelinks) LIMIT ${limit}`;
  type V = { value: string } | undefined;
  type R = { results: { bindings: Record<string, V>[] } };
  const data = await getJson<R>(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(q)}`, "application/sparql-results+json");
  if (!data) throw new Error("Wikidata ne répond pas.");
  const v = (b: Record<string, V>, k: string) => b[k]?.value || null;
  return data.results.bindings
    .map((b) => {
      const inc = v(b, "inception");
      const year = inc ? Number(inc.slice(0, inc.startsWith("-") ? 5 : 4)) : NaN;
      const img = v(b, "image");
      return {
        id: (v(b, "item") ?? "").split("/").pop() ?? "",
        labelFr: v(b, "labelFr"),
        labelEn: v(b, "labelEn"),
        descFr: v(b, "descFr"),
        descEn: v(b, "descEn"),
        year: Number.isFinite(year) && year > 1800 && year < 2100 ? year : null,
        image: img ? decodeURIComponent(img.split("/Special:FilePath/").pop() ?? "") || null : null,
        youtube: v(b, "youtube"),
        frTitle: v(b, "frTitle"),
        enTitle: v(b, "enTitle"),
        sitelinks: Number(v(b, "sitelinks") ?? 0),
        aliases: (v(b, "aliases") ?? "").split("|").map((s) => s.trim()).filter(Boolean).slice(0, 12),
      };
    })
    .filter((m) => m.id && (m.labelFr || m.labelEn) && !/^Q\d+$/.test(m.labelFr ?? m.labelEn ?? ""));
}

type WikiLang = "fr" | "en";

/** Natures Wikidata (P31) qui ne sont pas des memes : personnes, entreprises, organisations, sites, espèces, fossiles, partis. */
const NOT_MEME = new Set(["Q5", "Q4830453", "Q783794", "Q43229", "Q35127", "Q16521", "Q7278", "Q891723", "Q6881511", "Q1371849", "Q7397", "Q18127"]);

/** Catégories Wikipédia moissonnées (profondeur = sous-catégories parcourues). */
export const WIKI_CATEGORIES: { lang: WikiLang; title: string; depth: number }[] = [
  { lang: "en", title: "Category:Internet memes", depth: 2 },
  { lang: "en", title: "Category:Viral videos", depth: 1 },
  { lang: "en", title: "Category:Internet slang", depth: 0 },
  { lang: "fr", title: "Catégorie:Mème Internet", depth: 2 },
  { lang: "fr", title: "Catégorie:Phénomène Internet", depth: 0 },
  { lang: "fr", title: "Catégorie:Vidéo virale", depth: 1 },
];

async function wikiApi<T>(lang: WikiLang, params: Record<string, string>): Promise<T | null> {
  const qs = new URLSearchParams({ format: "json", formatversion: "2", ...params });
  return getJson<T>(`https://${lang}.wikipedia.org/w/api.php?${qs}`);
}

async function categoryPages(lang: WikiLang, root: string, depth: number, max = 3000): Promise<string[]> {
  const pages = new Set<string>();
  const seenCats = new Set<string>();
  let level = [root];
  for (let d = 0; d <= depth && level.length; d++) {
    const next: string[] = [];
    for (const cat of level) {
      if (seenCats.has(cat)) continue;
      seenCats.add(cat);
      let cont: string | undefined;
      do {
        type R = { query?: { categorymembers?: { ns: number; title: string }[] }; continue?: { cmcontinue: string } };
        const r: R | null = await wikiApi<R>(lang, { action: "query", list: "categorymembers", cmtitle: cat, cmtype: "page|subcat", cmlimit: "500", ...(cont ? { cmcontinue: cont } : {}) });
        for (const m of r?.query?.categorymembers ?? []) {
          if (m.ns === 14) next.push(m.title);
          else if (m.ns === 0 && !/^(List(e|s)? (of|de|des)|Liste)\b/i.test(m.title)) pages.add(m.title);
        }
        cont = r?.continue?.cmcontinue;
      } while (cont && pages.size < max);
      if (pages.size >= max) break;
    }
    level = next;
  }
  return [...pages];
}

/** Articles des catégories, ramenés à des éléments Wikidata (vidéo, image, année via les déclarations). */
export async function fetchCategoryMemes(log: (m: string) => void = () => {}): Promise<WdMeme[]> {
  const byId = new Map<string, WdMeme>();
  for (const c of WIKI_CATEGORIES) {
    const titles = await categoryPages(c.lang, c.title, c.depth);
    log(`Wikipédia ${c.lang} « ${c.title} » : ${titles.length} articles.`);
    for (let i = 0; i < titles.length; i += 50) {
      type P = { title: string; pageprops?: { wikibase_item?: string } };
      const r = await wikiApi<{ query?: { pages?: P[] } }>(c.lang, { action: "query", prop: "pageprops", ppprop: "wikibase_item", titles: titles.slice(i, i + 50).join("|") });
      for (const p of r?.query?.pages ?? []) {
        const id = p.pageprops?.wikibase_item;
        if (!id) continue;
        const label = p.title.replace(/\s*\((meme|mème|internet meme|mème internet|video|vidéo|song|chanson)\)$/i, "");
        const m = byId.get(id) ?? { id, labelFr: null, labelEn: null, descFr: null, descEn: null, year: null, image: null, youtube: null, frTitle: null, enTitle: null, sitelinks: 1, aliases: [] };
        if (c.lang === "fr") { m.frTitle = p.title; m.labelFr = label; } else { m.enTitle = p.title; m.labelEn = label; }
        byId.set(id, m);
      }
    }
  }
  // Déclarations Wikidata utiles : vidéo YouTube, image, date, libellés et liens manquants
  const ids = [...byId.keys()];
  for (let i = 0; i < ids.length; i += 50) {
    type C = { mainsnak?: { datavalue?: { value: unknown } } }[];
    type E = { claims?: Record<string, C>; labels?: Record<string, { value: string }>; sitelinks?: Record<string, { title: string }> };
    const r = await getJson<{ entities?: Record<string, E> }>(
      `https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims|labels|sitelinks&languages=fr|en&sitefilter=frwiki|enwiki&ids=${ids.slice(i, i + 50).join("|")}`,
    );
    for (const [id, e] of Object.entries(r?.entities ?? {})) {
      const m = byId.get(id);
      if (!m) continue;
      const val = (p: string) => e.claims?.[p]?.[0]?.mainsnak?.datavalue?.value;
      const kinds = (e.claims?.P31 ?? []).map((c) => (c.mainsnak?.datavalue?.value as { id?: string } | undefined)?.id).filter(Boolean) as string[];
      if (kinds.some((k) => NOT_MEME.has(k))) m.excluded = true;
      const yt = val("P1651"); if (typeof yt === "string") m.youtube = yt;
      const img = val("P18"); if (typeof img === "string") m.image = img;
      const t = val("P571") as { time?: string } | undefined;
      const y = t?.time ? Number(t.time.slice(1, 5)) : NaN; if (y > 1800 && y < 2100) m.year = y;
      m.labelFr ??= e.labels?.fr?.value ?? null;
      m.labelEn ??= e.labels?.en?.value ?? null;
      m.frTitle ??= e.sitelinks?.frwiki?.title ?? null;
      m.enTitle ??= e.sitelinks?.enwiki?.title ?? null;
    }
  }
  return [...byId.values()];
}

interface Summary { extract?: string; type?: string; thumbnail?: { source: string }; originalimage?: { source: string }; content_urls?: { desktop?: { page?: string } } }

export async function wikiSummary(lang: "fr" | "en", title: string): Promise<Summary | null> {
  const s = await getJson<Summary>(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}`);
  return s && s.type !== "disambiguation" ? s : null;
}

/** Deux à trois phrases, sans dépasser ~460 caractères. */
export function shortExtract(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  // Coupe seulement entre deux phrases (ponctuation + espace + majuscule), jamais dans « Smile.dk » ou « U.S.A. »
  const sentences = clean.split(/(?<=[.!?…])\s+(?=[A-ZÀ-ÖØ-Ý«"“(0-9])/);
  let out = "";
  for (const s of sentences) {
    if (out && (out + " " + s).length > 460) break;
    out = out ? `${out} ${s}` : s;
  }
  if (out.length > 520) out = `${out.slice(0, 500).replace(/\s+\S*$/, "")}…`;
  return out.trim();
}

/** Un résumé commencé en plein milieu d'une phrase (ancien découpage). */
export function looksTruncated(desc: string): boolean {
  return /^[^A-ZÀ-ÖØ-Ý0-9«"“'(¿¡]/.test(desc.trim());
}

/** Choisit le meilleur média disponible : vidéo YouTube, image Commons, puis image de l'article. */
async function bestMedia(m: WdMeme, summary: Summary | null): Promise<EmbedInfo | null> {
  if (m.youtube) {
    const e = await resolveEmbed(`https://www.youtube.com/watch?v=${m.youtube}`);
    if (e) return e;
  }
  if (m.image) {
    const e = await resolveEmbed(`https://commons.wikimedia.org/wiki/File:${m.image.replace(/ /g, "_")}`);
    if (e) return e;
  }
  const img = summary?.thumbnail?.source ?? summary?.originalimage?.source;
  if (img && /^https:\/\/upload\.wikimedia\.org\//.test(img)) {
    const page = summary?.content_urls?.desktop?.page ?? img;
    return {
      provider: "wikimedia", externalUrl: page, embedUrl: null, thumbUrl: img, previewUrl: /\.gif$/i.test(img) ? img : null,
      title: null, attribution: "Wikipédia", license: null, mediaType: /\.gif$/i.test(img) ? "gif" : "image",
    };
  }
  return null;
}

async function pool<T>(items: T[], size: number, fn: (t: T) => Promise<void>) {
  let i = 0;
  await Promise.all(Array.from({ length: size }, async () => {
    while (i < items.length) await fn(items[i++]);
  }));
}

export async function runWikidataImport(opts: { limit?: number; categories?: boolean; log?: (m: string) => void } = {}) {
  const log = opts.log ?? console.log;
  const sql = db();
  const wd = await fetchWikidataMemes(opts.limit ?? 5000).catch((e) => { log(`Wikidata indisponible : ${(e as Error).message}`); return [] as WdMeme[]; });
  log(`Wikidata : ${wd.length} memes recensés.`);
  const cats = opts.categories === false ? [] : await fetchCategoryMemes(log).catch((e) => { log(`Catégories Wikipédia indisponibles : ${(e as Error).message}`); return [] as WdMeme[]; });
  const seenIds = new Set(wd.map((m) => m.id));
  const memes = [...wd, ...cats.filter((m) => !seenIds.has(m.id))];
  log(`Total à traiter : ${memes.length} éléments (dont ${memes.length - wd.length} venus des catégories Wikipédia).`);

  // Index des fiches existantes par titre, slug, alias et identifiant Wikidata
  const refs = await sql<{ id: string; slug: string; title: string; wikidata_id: string | null; has_media: boolean; description?: string; imported?: boolean }[]>`
    SELECT id, slug, title, wikidata_id, description, origin_label IN ('Recensé sur Wikidata', 'Article Wikipédia') AS imported, (thumb_url IS NOT NULL OR embed_url IS NOT NULL OR primary_media_id IS NOT NULL) AS has_media FROM refs`;
  const terms = await sql<{ ref_id: string; term: string }[]>`SELECT ref_id, term FROM ref_terms WHERE kind IN ('alias', 'misspelling')`;
  const byKey = new Map<string, (typeof refs)[number]>();
  const byWd = new Map<string, (typeof refs)[number]>();
  const byId = new Map(refs.map((r) => [r.id, r]));
  for (const r of refs) {
    byKey.set(key(r.title), r);
    byKey.set(key(r.slug.replace(/-/g, " ")), r);
    if (r.wikidata_id) byWd.set(r.wikidata_id, r);
  }
  for (const t of terms) {
    const r = byId.get(t.ref_id);
    if (r && key(t.term).length >= 4 && !byKey.has(key(t.term))) byKey.set(key(t.term), r);
  }

  const [cat] = await sql<{ id: number }[]>`SELECT id FROM categories WHERE slug = 'internet-historique'`;
  const [vidCat] = await sql<{ id: number }[]>`SELECT id FROM categories WHERE slug = 'videos-virales'`;
  let enriched = 0, created = 0, blocked = 0, thin = 0;

  await pool(memes, 6, async (m) => {
    const labels = [m.labelFr, m.labelEn, ...m.aliases].filter(Boolean) as string[];
    if (m.excluded || isBlocked(...labels, m.descFr, m.descEn)) {
      // Retire une fiche importée automatiquement qui ne passe plus les filtres (jamais une fiche écrite à la main)
      await sql`UPDATE refs SET moderation_status = 'archived' WHERE wikidata_id = ${m.id}
        AND origin_label IN ('Recensé sur Wikidata', 'Article Wikipédia') AND moderation_status = 'published'`;
      blocked++;
      return;
    }
    const existing = byWd.get(m.id) ?? labels.map((l) => byKey.get(key(l))).find(Boolean);

    if (existing) {
      if (!existing.wikidata_id) await sql`UPDATE refs SET wikidata_id = ${m.id} WHERE id = ${existing.id} AND wikidata_id IS NULL`.catch(() => {});
      if (existing.imported && existing.description && looksTruncated(existing.description)) {
        const s = (m.frTitle ? await wikiSummary("fr", m.frTitle) : null) ?? (m.enTitle ? await wikiSummary("en", m.enTitle) : null);
        if (s?.extract) {
          existing.description = shortExtract(s.extract);
          await sql`UPDATE refs SET description = ${existing.description} WHERE id = ${existing.id}`;
          await reindexRef(existing.id);
        }
      }
      if (existing.has_media) return;
      const summary = m.frTitle ? await wikiSummary("fr", m.frTitle) : m.enTitle ? await wikiSummary("en", m.enTitle) : null;
      const e = await bestMedia(m, summary);
      if (!e) return;
      await sql`UPDATE refs SET external_url = coalesce(external_url, ${e.externalUrl}), embed_url = ${e.embedUrl}, thumb_url = ${e.thumbUrl},
        preview_url = ${e.previewUrl}, embed_provider = ${e.provider}, attribution = ${e.attribution}
        WHERE id = ${existing.id} AND thumb_url IS NULL AND embed_url IS NULL`;
      existing.has_media = true;
      enriched++;
      return;
    }

    // Nouvelle fiche : résumé de l'article (français d'abord)
    const fr = m.frTitle ? await wikiSummary("fr", m.frTitle) : null;
    const en = !fr?.extract && m.enTitle ? await wikiSummary("en", m.enTitle) : null;
    const summary = fr?.extract ? fr : en;
    const desc = summary?.extract ? shortExtract(summary.extract) : (m.descFr ?? m.descEn ?? "");
    if (desc.length < 40) { thin++; return; }
    if (isBlocked(desc)) {
      await sql`UPDATE refs SET moderation_status = 'archived' WHERE wikidata_id = ${m.id}
        AND origin_label IN ('Recensé sur Wikidata', 'Article Wikipédia') AND moderation_status = 'published'`;
      blocked++;
      return;
    }
    const title = (m.labelFr ?? m.labelEn)!.slice(0, 140);
    const e = await bestMedia(m, summary);
    let slug = slugify(title);
    if (byKey.has(key(slug.replace(/-/g, " "))) || (await sql`SELECT 1 FROM refs WHERE slug = ${slug}`).length) slug = `${slug}-${m.id.toLowerCase()}`;
    const pageUrl = summary?.content_urls?.desktop?.page ?? null;
    const [row] = await sql<{ id: string }[]>`
      INSERT INTO refs (slug, title, description, context, media_type, language, era_start, era_end, origin_label, origin_platform, origin_status,
        moderation_status, rights_status, published_at, wikidata_id, external_url, embed_url, thumb_url, preview_url, embed_provider, attribution, fun)
      VALUES (${slug}, ${title}, ${desc}, ${summary?.extract ? `Résumé tiré de Wikipédia (${fr?.extract ? "fr" : "en"}), licence CC BY-SA 4.0.` : null},
        ${e?.mediaType ?? "image"}, 'multi', ${m.year}, ${m.year}, ${m.sitelinks > 1 ? "Recensé sur Wikidata" : "Article Wikipédia"}, ${e?.provider === "youtube" ? "YouTube" : null}, 'estimated',
        'published', 'link_only', now() - (random() * interval '60 days'), ${m.id},
        ${e?.externalUrl ?? null}, ${e?.embedUrl ?? null}, ${e?.thumbUrl ?? null}, ${e?.previewUrl ?? null}, ${e?.provider ?? null}, ${e?.attribution ?? null}, ${m.sitelinks > 1 && e ? 1 : 0})
      ON CONFLICT DO NOTHING RETURNING id`;
    if (!row) return;
    created++;
    byKey.set(key(title), { id: row.id, slug, title, wikidata_id: m.id, has_media: !!e });
    for (const a of new Set([m.labelEn, m.labelFr, ...m.aliases].filter((x): x is string => !!x && x !== title))) {
      await sql`INSERT INTO ref_terms (ref_id, term, kind) VALUES (${row.id}, ${a.slice(0, 200)}, 'alias') ON CONFLICT DO NOTHING`;
    }
    if (cat) await sql`INSERT INTO ref_categories (ref_id, category_id) VALUES (${row.id}, ${cat.id}) ON CONFLICT DO NOTHING`;
    if (vidCat && e?.provider === "youtube") await sql`INSERT INTO ref_categories (ref_id, category_id) VALUES (${row.id}, ${vidCat.id}) ON CONFLICT DO NOTHING`;
    if (pageUrl) await sql`INSERT INTO ref_sources (ref_id, url, label, kind, license, verified) VALUES (${row.id}, ${pageUrl}, 'Wikipédia', 'article', 'CC BY-SA 4.0', true)`;
    await sql`INSERT INTO ref_sources (ref_id, url, label, kind, license, verified) VALUES (${row.id}, ${`https://www.wikidata.org/wiki/${m.id}`}, 'Wikidata', 'reference', 'CC0', true)`;
    await reindexRef(row.id);
  });

  log(`Wikidata : ${enriched} fiches existantes illustrées, ${created} nouvelles fiches, ${blocked} écartées (sujets sensibles), ${thin} trop peu documentées.`);
  return { total: memes.length, enriched, created, blocked, thin };
}

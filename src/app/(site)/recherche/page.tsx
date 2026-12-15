import { decadeLabel } from "@/lib/format";
import { Fragment } from "react";
import "@/server/heavy/ai-runtime";
import type { Metadata } from "next";
import Link from "next/link";
import { RefCard, RefWall } from "@/components/RefCard";
import { Moods } from "@/components/Rayons";
import { FiltersDone, SortSelect } from "@/components/client/SearchControls";
import { Sponsored } from "@/components/Sponsored";
import { pickAd } from "@/server/ads";
import { currentUser } from "@/server/auth";
import { categoriesWithCounts, popularRefs } from "@/server/catalog/queries";
import { topSearches } from "@/server/trends";
import { db } from "@/server/db";
import { logSearch, search, SORTS, type SearchFilters, type Sort } from "@/server/search/engine";
import { currentVisitor } from "@/server/visitor";

export const dynamic = "force-dynamic";

type SP = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const q = String((await searchParams).q ?? "").slice(0, 80);
  return { title: q ? `« ${q} »` : "Recherche", robots: { index: false } };
}

const TYPES = [
  ["image", "Images"],
  ["gif", "GIF"],
  ["video", "Vidéos"],
  ["text", "Répliques"],
] as const;
const LANGS = [
  ["fr", "Français"],
  ["en", "Anglais"],
  ["multi", "International"],
] as const;
const DECADES = [1970, 1980, 1990, 2000, 2010, 2020];
const SORT_LABELS: Record<Sort, string> = { pertinence: "Pertinence", recent: "Ajouts récents", populaire: "Les plus vus", ancien: "Les plus anciens" };

export default async function SearchPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k]?.[0] : sp[k]) as string | undefined;
  const q = (one("q") ?? "").slice(0, 300);
  const filters: SearchFilters = {
    type: (["image", "gif", "video", "text"] as const).find((t) => t === one("type")),
    lang: LANGS.some(([l]) => l === one("langue")) ? one("langue") : undefined,
    decade: DECADES.includes(Number(one("epoque"))) ? Number(one("epoque")) : undefined,
    category: one("rayon")?.slice(0, 60) || undefined,
    sort: (SORTS as readonly string[]).includes(one("tri") ?? "") ? (one("tri") as Sort) : "pertinence",
  };
  const page = Math.min(50, Math.max(1, Number(one("page") ?? 1) || 1));

  const href = (patch: Record<string, string | number | undefined>) => {
    const p = new URLSearchParams();
    const cur: Record<string, string | undefined> = {
      q,
      type: filters.type,
      langue: filters.lang,
      epoque: filters.decade?.toString(),
      rayon: filters.category,
      tri: filters.sort === "pertinence" ? undefined : filters.sort,
    };
    for (const [k, v] of Object.entries({ ...cur, ...patch })) if (v !== undefined && v !== "") p.set(k, String(v));
    return `/recherche?${p.toString()}`;
  };

  const [cats, user, visitor] = await Promise.all([categoriesWithCounts(), currentUser(), currentVisitor()]);
  const result = q ? await search(q, filters, page) : null;
  if (result && page === 1) {
    await logSearch(result, visitor);
    if (user) await db()`INSERT INTO search_history (user_id, query) SELECT ${user.id}, ${q} FROM users WHERE id = ${user.id} AND coalesce(preferences->>'save_history', 'true') <> 'false'`;
  }
  const ad = result && result.total > 8 ? await pickAd("search_results", { lang: filters.lang, category: filters.category, visitor }) : null;
  const pages = result ? Math.ceil(result.total / result.pageSize) : 0;
  const activeFilters = [filters.type, filters.lang, filters.decade, filters.category].filter(Boolean).length;
  const hasFilters = activeFilters > 0;
  // Pas de résultat ou pas de recherche : on relance plutôt que de laisser une impasse
  const [popular, searches] = !result || result.total === 0 ? await Promise.all([popularRefs(10), topSearches(7, 2, 8)]) : [[], []];
  const relaunch = (
    <div className="relaunch">
      <Moods />
      {searches.length > 0 && (
        <div className="relaunch-block">
          <h2 className="ref-h">Ce que les gens cherchent cette semaine</h2>
          <div className="chips">{searches.map((s) => <Link key={s.q} className="chip" href={`/recherche?q=${encodeURIComponent(s.q)}`}>{s.q}</Link>)}</div>
        </div>
      )}
      {popular.length > 0 && (
        <div className="relaunch-block">
          <h2 className="ref-h">Les plus vues en ce moment</h2>
          <RefWall items={popular} />
        </div>
      )}
    </div>
  );

  return (
    <div className="container">
      <div className="results-layout">
        <details className="filters-panel">
          <summary className="btn" style={{ listStyle: "none", marginBottom: 12 }}>
            Filtres{activeFilters > 0 ? ` (${activeFilters})` : ""}
          </summary>
          <div className="filters">
            <div className="filters-sheet-head">
              <strong>Filtres</strong>
              {hasFilters && <Link href={q ? `/recherche?q=${encodeURIComponent(q)}` : "/recherche"} className="small">Tout effacer</Link>}
            </div>
            <fieldset>
              <legend>Format</legend>
              <div className="chips">
                <Link className="chip" aria-current={!filters.type} href={href({ type: undefined, page: undefined })}>Tous</Link>
                {TYPES.map(([v, l]) => (
                  <Link key={v} className="chip" aria-current={filters.type === v} href={href({ type: v, page: undefined })}>{l}</Link>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>Langue</legend>
              <div className="chips">
                <Link className="chip" aria-current={!filters.lang} href={href({ langue: undefined, page: undefined })}>Toutes</Link>
                {LANGS.map(([v, l]) => (
                  <Link key={v} className="chip" aria-current={filters.lang === v} href={href({ langue: v, page: undefined })}>{l}</Link>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>Époque</legend>
              <div className="chips">
                <Link className="chip" aria-current={!filters.decade} href={href({ epoque: undefined, page: undefined })}>Toutes</Link>
                {DECADES.map((d) => (
                  <Link key={d} className="chip" aria-current={filters.decade === d} href={href({ epoque: d, page: undefined })}>{decadeLabel(d)}</Link>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>Rayon</legend>
              <div className="chips">
                <Link className="chip" aria-current={!filters.category} href={href({ rayon: undefined, page: undefined })}>Tous</Link>
                {cats.map((c) => (
                  <Link key={c.slug} className="chip" aria-current={filters.category === c.slug} href={href({ rayon: c.slug, page: undefined })}>{c.name}</Link>
                ))}
              </div>
            </fieldset>
            <FiltersDone label={result ? `Voir ${result.total > 0 ? `les ${result.total} résultat${result.total > 1 ? "s" : ""}` : "les résultats"}` : "Fermer"} />
          </div>
        </details>

        <section aria-live="polite" aria-busy={false}>
          {!q && (
            <>
              <div className="empty">
                <h3>Qu&apos;est-ce que tu cherches ?</h3>
                <p>Tape une réplique, décris une scène ou une tête. Les fautes et les approximations sont permises.</p>
              </div>
              {relaunch}
            </>
          )}

          {result && (
            <>
              <div className="results-head">
                <h1 className="results-title">
                  {result.total > 0 ? (
                    <>
                      <b>{result.total}</b> réf{result.total > 1 ? "s" : ""} pour « {q} »
                    </>
                  ) : (
                    `Rien trouvé pour « ${q} »`
                  )}
                </h1>
                {result.total > 1 && (
                  <SortSelect
                    options={SORTS.map((s) => [s, SORT_LABELS[s]])}
                    current={filters.sort ?? "pertinence"}
                    hrefs={Object.fromEntries(SORTS.map((s) => [s, href({ tri: s === "pertinence" ? undefined : s, page: undefined })]))}
                  />
                )}
              </div>

              {result.didYouMean && (
                <p className="callout" style={{ marginBottom: 16 }}>
                  <span>
                    Tu pensais à <Link href={href({ q: result.didYouMean, page: undefined })}><strong>{result.didYouMean}</strong></Link> ?
                  </span>
                </p>
              )}

              {result.confidence === "low" && result.total > 0 && (
                <p className="callout" style={{ marginBottom: 16 }}>
                  Pas de correspondance nette. Voici les pistes les plus proches : ajoute un détail (une réplique, l&apos;année, l&apos;émission) pour affiner.
                </p>
              )}

              {result.total === 0 ? (
                <>
                <div className="empty">
                  <h3>On ne l&apos;a pas encore, ou pas sous ce nom</h3>
                  <p>
                    {hasFilters
                      ? "Les filtres réduisent peut-être trop la recherche. Retire-les pour élargir."
                      : "Essaie avec d'autres mots : ce qu'on voit à l'écran, ce que la personne dit, l'émotion, l'époque."}
                  </p>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
                    {hasFilters && <Link className="btn" href={`/recherche?q=${encodeURIComponent(q)}`}>Retirer les filtres</Link>}
                    <Link className="btn" href={`/proposer?titre=${encodeURIComponent(q)}`}>Proposer cette référence</Link>
                  </div>
                </div>
                {relaunch}
                </>
              ) : (
                <div className="wall">
                  {result.hits.map((h, i) => (
                    <Fragment key={h.id}>
                      {i === 7 && <Sponsored ad={ad} variant="tile" slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_FEED} />}
                      <RefCard r={h} why={h.why} priority={i < 4} />
                    </Fragment>
                  ))}
                </div>
              )}

              {pages > 1 && (
                <nav className="pager" aria-label="Pages de résultats">
                  {page > 1 && <Link className="btn" href={href({ page: page - 1 })}>Page précédente</Link>}
                  <span className="btn btn-ghost" aria-current="page">{page} / {pages}</span>
                  {page < pages && <Link className="btn" href={href({ page: page + 1 })}>Page suivante</Link>}
                </nav>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

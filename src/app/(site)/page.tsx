import Link from "next/link";
import { eraTone } from "@/lib/format";
import { SearchBox } from "@/components/client/SearchBox";
import { RefCard, RefWall } from "@/components/RefCard";
import { Sparkline } from "@/components/Sparkline";
import { Sponsored } from "@/components/Sponsored";
import { pickAd } from "@/server/ads";
import { currentUser } from "@/server/auth";
import {
  categoriesWithCounts,
  decadesWithCounts,
  editorialCollections,
  editorialSlots,
  funnyRefs,
  latestRefs,
  refOfTheDay,
  refsByIds,
} from "@/server/catalog/queries";
import { db } from "@/server/db";
import { publicTrends, topSearches } from "@/server/trends";
import { currentVisitor } from "@/server/visitor";

export const dynamic = "force-dynamic";

const MEMORIES = [
  "le mec qui cligne des yeux",
  "c'est pas faux",
  "le chien dans le feu",
  "la dame qui calcule",
  "la petite fille qui regarde bizarrement",
  "kamelott",
  "le singe gêné",
];

export default async function Home() {
  const user = await currentUser();
  const visitor = await currentVisitor();
  const [latest, today, decades, collections, categories, trends, searches, heroSlots, ad, funny] = await Promise.all([
    latestRefs(12),
    refOfTheDay(),
    decadesWithCounts(),
    editorialCollections(4),
    categoriesWithCounts(),
    publicTrends(6),
    topSearches(7, 3, 8),
    editorialSlots("home_picks"),
    pickAd("home_editorial", { visitor }),
    funnyRefs(12),
  ]);
  const picks = await refsByIds(heroSlots.map((s) => s.ref_id).filter((x): x is string => !!x));

  // Suggestions personnelles : références proches de celles que l'utilisateur a gardées.
  let forYou: Awaited<ReturnType<typeof refsByIds>> = [];
  if (user) {
    const rows = await db()<{ id: string }[]>`
      SELECT DISTINCT r2.id FROM favorites f
      JOIN ref_categories a ON a.ref_id = f.ref_id
      JOIN ref_categories b ON b.category_id = a.category_id
      JOIN refs r2 ON r2.id = b.ref_id AND r2.moderation_status = 'published'
      WHERE f.user_id = ${user.id} AND r2.id NOT IN (SELECT ref_id FROM favorites WHERE user_id = ${user.id})
      LIMIT 8`;
    forYou = await refsByIds(rows.map((r) => r.id));
  }

  return (
    <div className="container">
      <section className="counter" aria-labelledby="guichet">
        <h1 id="guichet" className="counter-title">
          Décris ce dont tu te souviens. Une réplique, une tête, une scène, même de travers.
        </h1>
        <SearchBox variant="big" placeholders={MEMORIES} />
        <div className="memories" aria-label="Exemples de recherches">
          {MEMORIES.slice(0, 5).map((m) => (
            <Link key={m} className="chip" href={`/recherche?q=${encodeURIComponent(m)}`}>
              {m}
            </Link>
          ))}
        </div>
      </section>

      {funny.length > 0 && (
        <section className="section" aria-labelledby="t-fun">
          <div className="section-head">
            <h2 id="t-fun">De quoi rire aujourd'hui</h2>
            <Link href="/hasard">Une au hasard</Link>
          </div>
          <div className="grid-cards">
            {funny.map((r) => (
              <RefCard key={r.id} r={r} />
            ))}
          </div>
        </section>
      )}

      {(trends.length > 0 || searches.length > 0) && (
        <section className="section" aria-labelledby="t-trends">
          <div className="section-head">
            <h2 id="t-trends">Ça circule en ce moment</h2>
            <Link href="/tendances">Toutes les tendances</Link>
          </div>
          {trends.length > 0 ? (
            <div className="rail">
              {trends.map((t) => (
                <Link key={t.id} href={t.ref_slug ? `/ref/${t.ref_slug}` : `/recherche?q=${encodeURIComponent(t.label)}`} className="fiche" style={{ padding: 16, display: "grid", gap: 10 }}>
                  <strong style={{ fontFamily: "var(--font-display)", fontSize: "1.25rem" }}>{t.ref_title ?? t.label}</strong>
                  <Sparkline series={t.series} label={`Activité sur 15 jours pour ${t.label}`} />
                </Link>
              ))}
            </div>
          ) : (
            <div className="memories" style={{ marginTop: 0 }}>
              {searches.map((s) => (
                <Link key={s.q} className="chip" href={`/recherche?q=${encodeURIComponent(s.q)}`}>
                  {s.q}
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {picks.length > 0 && (
        <section className="section" aria-labelledby="t-picks">
          <div className="section-head">
            <h2 id="t-picks">La sélection</h2>
          </div>
          <div className="grid-cards">
            {picks.map((r) => (
              <RefCard key={r.id} r={r} />
            ))}
          </div>
        </section>
      )}

      {forYou.length > 0 && (
        <section className="section" aria-labelledby="t-foryou">
          <div className="section-head">
            <h2 id="t-foryou">Dans la lignée de tes favoris</h2>
          </div>
          <div className="rail">
            {forYou.map((r) => (
              <RefCard key={r.id} r={r} />
            ))}
          </div>
        </section>
      )}

      <section className="section" aria-labelledby="t-latest">
        <div className="section-head">
          <h2 id="t-latest">Arrivées récentes</h2>
          <Link href="/explorer/nouveautes">Tout voir</Link>
        </div>
        <div style={{ display: "grid", gap: "var(--s-5)", gridTemplateColumns: "minmax(0, 1fr)" }}>
          {today && (
            <div className="callout today">
              <RefCard r={today} priority />
              <div className="stack">
                <h3 style={{ fontSize: "var(--t-xl)" }}>La ref du jour</h3>
                <p className="muted">Une référence tirée chaque jour dans le catalogue. Demain, une autre.</p>
                <Link className="btn" href="/hasard" prefetch={false}>
                  Une autre, au hasard
                </Link>
              </div>
            </div>
          )}
          <RefWall items={latest} />
        </div>
      </section>

      {decades.length > 0 && (
        <section className="section" aria-labelledby="t-time">
          <div className="section-head">
            <h2 id="t-time">Remonter le temps</h2>
            <p>Les références classées par époque d&apos;origine. Chaque époque a sa couleur, de la prune des plus anciennes au bleu ciel des plus récentes.</p>
          </div>
          <nav className="timeline" aria-label="Époques">
            {decades.map((d) => (
              <Link key={d.decade} href={`/epoques/${d.decade}`} data-tone={eraTone(d.decade)}>
                <strong>{d.decade}s</strong>
                <span>
                  {d.count} référence{d.count > 1 ? "s" : ""}
                </span>
              </Link>
            ))}
          </nav>
        </section>
      )}

      {collections.length > 0 && (
        <section className="section" aria-labelledby="t-coll">
          <div className="section-head">
            <h2 id="t-coll">Collections</h2>
            <Link href="/collections">Toutes les collections</Link>
          </div>
          <div className="grid-cards">
            {collections.map((c) => (
              <Link key={c.id} href={`/collections/${c.id}`} className="stack-card">
                <div className="pile" aria-hidden="true">
                  <div>{c.samples[2] ?? ""}</div>
                  <div>{c.samples[1] ?? ""}</div>
                  <div>{c.samples[0]}</div>
                </div>
                <h3>{c.title}</h3>
                <span className="small muted">{c.description}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <Sponsored ad={ad} />

      <section className="section" aria-labelledby="t-cats">
        <div className="section-head">
          <h2 id="t-cats">Par rayon</h2>
        </div>
        <div className="memories" style={{ marginTop: 0 }}>
          {categories.map((c) => (
            <Link key={c.slug} className="chip" href={`/explorer/${c.slug}`}>
              {c.name} <span className="faint">{c.count}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

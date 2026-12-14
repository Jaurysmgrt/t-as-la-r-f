import Link from "next/link";
import { eraTone } from "@/lib/format";
import { RefCard, RefWall } from "@/components/RefCard";
import { Sparkline } from "@/components/Sparkline";
import { Sponsored } from "@/components/Sponsored";
import { Moods, Rayons } from "@/components/Rayons";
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
import { publicTrends } from "@/server/trends";
import { currentVisitor } from "@/server/visitor";

export const dynamic = "force-dynamic";


export default async function Home() {
  const user = await currentUser();
  const visitor = await currentVisitor();
  const [latest, today, decades, collections, categories, trends, heroSlots, ad, funny] = await Promise.all([
    latestRefs(18),
    refOfTheDay(),
    decadesWithCounts(),
    editorialCollections(4),
    categoriesWithCounts(),
    publicTrends(6),
    editorialSlots("home_picks"),
    pickAd("feed", { visitor }),
    funnyRefs(24),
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
    <div className="container home">
      <h1 className="sr-only">T&apos;as la ref ? Le moteur de recherche des memes et des références d&apos;Internet</h1>
      <Moods />

      {funny.length > 0 && (
        <section className="block" aria-labelledby="t-fun">
          <div className="block-head">
            <h2 id="t-fun">Ça fait rire aujourd&apos;hui</h2>
            <Link href="/hasard" prefetch={false}>Au hasard</Link>
          </div>
          <RefWall items={funny} ad={<Sponsored ad={ad} variant="tile" slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_FEED} />} />
        </section>
      )}

      {today && (
        <section className="today-strip" aria-labelledby="t-today">
          <div className="today-tile"><RefCard r={today} /></div>
          <div className="today-text">
            <h2 id="t-today">La ref du jour</h2>
            <p>{today.title}</p>
            <Link className="btn btn-sm" href={`/ref/${today.slug}`}>Voir la fiche</Link>
          </div>
        </section>
      )}

      {trends.length > 0 && (
        <section className="block" aria-labelledby="t-trends">
          <div className="block-head">
            <h2 id="t-trends">Ça circule</h2>
            <Link href="/tendances">Tendances</Link>
          </div>
          <div className="rail">
            {trends.map((t) => (
              <Link key={t.id} href={t.ref_slug ? `/ref/${t.ref_slug}` : `/recherche?q=${encodeURIComponent(t.label)}`} className="trend">
                <strong>{t.ref_title ?? t.label}</strong>
                <Sparkline series={t.series} label={`Activité sur 15 jours pour ${t.label}`} />
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="block" aria-labelledby="t-cats">
        <div className="block-head">
          <h2 id="t-cats">Rayons</h2>
          <Link href="/explorer">Explorer</Link>
        </div>
        <Rayons items={categories} />
      </section>

      {picks.length > 0 && (
        <section className="block" aria-labelledby="t-picks">
          <div className="block-head"><h2 id="t-picks">La sélection</h2></div>
          <RefWall items={picks} />
        </section>
      )}

      {forYou.length > 0 && (
        <section className="block" aria-labelledby="t-foryou">
          <div className="block-head"><h2 id="t-foryou">Pour toi</h2></div>
          <div className="rail">{forYou.map((r) => <RefCard key={r.id} r={r} />)}</div>
        </section>
      )}

      {decades.length > 0 && (
        <section className="block" aria-labelledby="t-time">
          <div className="block-head">
            <h2 id="t-time">Par époque</h2>
            <Link href="/epoques">Toutes</Link>
          </div>
          <nav className="timeline" aria-label="Époques">
            {decades.map((d) => (
              <Link key={d.decade} href={`/epoques/${d.decade}`} data-tone={eraTone(d.decade)}>
                <strong>{d.decade}s</strong>
                <span>{d.count} réf{d.count > 1 ? "s" : ""}</span>
              </Link>
            ))}
          </nav>
        </section>
      )}

      <section className="block" aria-labelledby="t-latest">
        <div className="block-head">
          <h2 id="t-latest">Dernières arrivées</h2>
          <Link href="/explorer/nouveautes">Tout voir</Link>
        </div>
        <RefWall items={latest} />
      </section>

      {collections.length > 0 && (
        <section className="block" aria-labelledby="t-coll">
          <div className="block-head">
            <h2 id="t-coll">Collections</h2>
            <Link href="/collections">Toutes</Link>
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
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

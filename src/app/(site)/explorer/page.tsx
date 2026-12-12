import type { Metadata } from "next";
import Link from "next/link";
import { RefCard, RefWall } from "@/components/RefCard";
import { Sponsored } from "@/components/Sponsored";
import { pickAd } from "@/server/ads";
import { categoriesWithCounts, classicRefs, popularRefs, randomRefs } from "@/server/catalog/queries";
import { currentVisitor } from "@/server/visitor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Explorer", description: "Parcourir les références par rayon, époque, popularité ou au hasard." };

export default async function Explore() {
  const [cats, popular, classics, random, ad] = await Promise.all([
    categoriesWithCounts(),
    popularRefs(8),
    classicRefs(8),
    randomRefs(8),
    currentVisitor().then((v) => pickAd("explore_feed", { visitor: v })),
  ]);
  return (
    <div className="container">
      <header className="page-head">
        <h1>Explorer</h1>
        <p>Pas d&apos;idée précise ? Flâne par rayon, par époque, ou laisse le hasard choisir.</p>
      </header>
      <nav className="memories" aria-label="Raccourcis" style={{ marginTop: "var(--s-5)" }}>
        <Link className="chip" href="/explorer/nouveautes">Nouveautés</Link>
        <Link className="chip" href="/explorer/populaires">Les plus vues</Link>
        <Link className="chip" href="/explorer/cultes">Cultes</Link>
        <Link className="chip" href="/epoques">Par époque</Link>
        <Link className="chip" href="/stickers">Stickers</Link>
        <Link className="chip" href="/hasard" prefetch={false}>Au hasard</Link>
      </nav>

      <section className="section">
        <div className="section-head"><h2>Rayons</h2></div>
        <div className="grid-cards">
          {cats.map((c, i) => (
            <Link key={c.slug} href={`/explorer/${c.slug}`} className="fiche" data-tone={(i % 6) + 1}>
              <div className="fiche-quote" style={{ minHeight: 110 }}>{c.name}</div>
              <div className="fiche-body">
                <span className="fiche-desc">{c.description}</span>
                <span className="fiche-meta">{c.count} référence{c.count > 1 ? "s" : ""}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head"><h2>Les plus vues</h2><Link href="/explorer/populaires">Tout voir</Link></div>
        <div className="rail">{popular.map((r) => <RefCard key={r.id} r={r} />)}</div>
      </section>
      <Sponsored ad={ad} />
      <section className="section">
        <div className="section-head"><h2>Les cultes</h2><p>Nées avant 2012 et toujours en circulation.</p></div>
        <div className="rail">{classics.map((r) => <RefCard key={r.id} r={r} />)}</div>
      </section>
      <section className="section">
        <div className="section-head"><h2>Pioche au hasard</h2><Link href="/explorer" prefetch={false}>Rebattre les cartes</Link></div>
        <RefWall items={random} />
      </section>
    </div>
  );
}

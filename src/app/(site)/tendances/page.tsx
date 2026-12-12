import type { Metadata } from "next";
import Link from "next/link";
import { RefWall } from "@/components/RefCard";
import { Sparkline } from "@/components/Sparkline";
import { popularRefs } from "@/server/catalog/queries";
import { publicTrends, topSearches } from "@/server/trends";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Tendances", description: "Les références qui montent, détectées à partir de données réelles." };

const CONF: Record<string, string> = { high: "Signal fort", medium: "Signal net", low: "Signal faible", insufficient: "Données insuffisantes" };

export default async function Tendances() {
  const [trends, searches, popular] = await Promise.all([publicTrends(20), topSearches(7, 3, 12), popularRefs(8)]);
  return (
    <div className="container">
      <header className="page-head">
        <h1>Tendances</h1>
        <p>
          Une tendance, ce n&apos;est pas ce qui a le plus de vues : c&apos;est ce qui accélère. On compare l&apos;activité des dernières 24 h à celle des
          deux semaines précédentes, et l&apos;équipe valide avant publication.
        </p>
      </header>

      <section className="section">
        <div className="section-head"><h2>Ce qui monte</h2></div>
        {trends.length ? (
          <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 12 }}>
            {trends.map((t) => (
              <li key={t.id} className="callout" style={{ gridTemplateColumns: "1fr auto", alignItems: "center" }}>
                <div>
                  <Link href={t.ref_slug ? `/ref/${t.ref_slug}` : `/recherche?q=${encodeURIComponent(t.label)}`} style={{ fontFamily: "var(--font-display)", fontSize: "var(--t-xl)", fontWeight: 650, textDecoration: "none" }}>
                    {t.ref_title ?? t.label}
                  </Link>
                  <p className="small muted">
                    {CONF[t.confidence]} · activité multipliée par {(1 + t.velocity).toFixed(1)} par rapport à la moyenne
                  </p>
                </div>
                <Sparkline series={t.series} label={`Activité quotidienne sur 15 jours pour ${t.label}`} />
              </li>
            ))}
          </ol>
        ) : (
          <div className="empty">
            <h3>Pas encore de tendance validée</h3>
            <p>
              Il faut assez de recherches, de consultations ou de nouveautés des sources pour distinguer un vrai mouvement du bruit. Plutôt que
              d&apos;afficher un chiffre inventé, on attend.
            </p>
          </div>
        )}
      </section>

      {searches.length > 0 && (
        <section className="section">
          <div className="section-head"><h2>Recherches de la semaine</h2><p>Comptées une fois par visiteur.</p></div>
          <div className="memories" style={{ marginTop: 0 }}>
            {searches.map((s) => <Link key={s.q} className="chip" href={`/recherche?q=${encodeURIComponent(s.q)}`}>{s.q}</Link>)}
          </div>
        </section>
      )}

      <section className="section">
        <div className="section-head"><h2>Les plus consultées</h2><Link href="/explorer/populaires">Tout voir</Link></div>
        <RefWall items={popular} />
      </section>
    </div>
  );
}

import Link from "next/link";
import { db } from "@/server/db";
import { requireStudio } from "@/server/studio";
import { formatNumber } from "@/lib/format";
import { monthlyAiSpendMicroUsd } from "@/server/ai/embeddings";

export const metadata = { title: "Statistiques" };

function Bars({ rows, hrefBase }: { rows: { slug?: string; title?: string; q?: string; n: number }[]; hrefBase?: string }) {
  const max = Math.max(1, ...rows.map((x) => x.n));
  return (
    <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 8 }} className="small">
      {rows.map((r, i) => (
        <li key={i} style={{ display: "grid", gap: 4 }}>
          <span style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
            {r.slug ? <Link href={`${hrefBase}${r.slug}`}>{r.title}</Link> : <span>{r.q}</span>}<span className="faint">{formatNumber(r.n)}</span>
          </span>
          <span className="bar"><i style={{ width: `${(r.n / max) * 100}%` }} /></span>
        </li>
      ))}
      {!rows.length && <li className="muted">Pas encore de données sur la période.</li>}
    </ul>
  );
}

export default async function Stats({ searchParams }: { searchParams: Promise<{ jours?: string }> }) {
  await requireStudio("studio.access", "/studio/statistiques");
  const days = [7, 30, 90].includes(Number((await searchParams).jours)) ? Number((await searchParams).jours) : 30;
  const sql = db();
  const [k] = await sql<Record<string, number>[]>`
    SELECT
      (SELECT count(DISTINCT visitor_hash) FROM events WHERE created_at > now() - make_interval(days => ${days}))::int AS visitors,
      (SELECT count(DISTINCT user_id) FROM events WHERE user_id IS NOT NULL AND created_at > now() - make_interval(days => ${days}))::int AS active_users,
      (SELECT count(*) FROM search_log WHERE created_at > now() - make_interval(days => ${days}))::int AS searches,
      (SELECT count(*) FROM search_log WHERE results_count = 0 AND created_at > now() - make_interval(days => ${days}))::int AS zero,
      (SELECT count(*) FROM events WHERE kind = 'view' AND created_at > now() - make_interval(days => ${days}))::int AS views,
      (SELECT count(*) FROM events WHERE kind IN ('share','copy_image','copy_link','download','sticker') AND created_at > now() - make_interval(days => ${days}))::int AS shares,
      (SELECT count(*) FROM collections WHERE owner_id IS NOT NULL AND created_at > now() - make_interval(days => ${days}))::int AS collections,
      (SELECT count(*) FROM favorites WHERE created_at > now() - make_interval(days => ${days}))::int AS favorites,
      (SELECT count(DISTINCT visitor_hash) FROM events e WHERE created_at > now() - make_interval(days => ${days})
         AND EXISTS (SELECT 1 FROM events e2 WHERE e2.visitor_hash IS NOT NULL AND e2.user_id IS NOT DISTINCT FROM e.user_id AND e.user_id IS NOT NULL
           AND e2.created_at::date <> e.created_at::date))::int AS returning_users`;
  // Taux de clic : recherches suivies d'une consultation d'une fiche par le même visiteur dans les 10 minutes
  const [ctr] = await sql<{ rate: number | null }[]>`
    SELECT avg(CASE WHEN EXISTS (SELECT 1 FROM events e WHERE e.kind = 'view' AND e.visitor_hash = s.visitor_hash
      AND e.created_at BETWEEN s.created_at AND s.created_at + interval '10 minutes') THEN 1 ELSE 0 END)::float AS rate
    FROM search_log s WHERE s.created_at > now() - make_interval(days => ${days}) AND s.results_count > 0`;
  const topViewed = await sql<{ slug: string; title: string; n: number }[]>`
    SELECT r.slug, r.title, count(*)::int AS n FROM events e JOIN refs r ON r.id = e.ref_id
    WHERE e.kind = 'view' AND e.created_at > now() - make_interval(days => ${days}) GROUP BY r.id ORDER BY n DESC LIMIT 10`;
  const topShared = await sql<{ slug: string; title: string; n: number }[]>`
    SELECT r.slug, r.title, count(*)::int AS n FROM events e JOIN refs r ON r.id = e.ref_id
    WHERE e.kind IN ('share','copy_image','copy_link','download','sticker') AND e.created_at > now() - make_interval(days => ${days}) GROUP BY r.id ORDER BY n DESC LIMIT 10`;
  const topQueries = await sql<{ q: string; n: number; zero: boolean }[]>`
    SELECT min(query) AS q, count(*)::int AS n, bool_and(results_count = 0) AS zero FROM search_log
    WHERE created_at > now() - make_interval(days => ${days}) GROUP BY normalized ORDER BY n DESC LIMIT 15`;
  const modes = await sql<{ mode: string; n: number }[]>`SELECT mode, count(*)::int AS n FROM search_log WHERE created_at > now() - make_interval(days => ${days}) GROUP BY mode`;
  const trendPerf = await sql<{ label: string; status: string; views: number }[]>`
    SELECT t.label, t.status, (SELECT count(*) FROM events e JOIN trend_refs tr ON tr.ref_id = e.ref_id WHERE tr.trend_id = t.id AND e.kind = 'view'
      AND e.created_at > now() - make_interval(days => ${days}))::int AS views
    FROM trends t WHERE t.status IN ('validated','featured') ORDER BY views DESC LIMIT 10`;
  const ai = await monthlyAiSpendMicroUsd();
  return (
    <>
      <header className="studio-head">
        <div><h1>Statistiques</h1><p>Mesure sans cookie : visiteurs comptés via un identifiant anonyme renouvelé chaque jour. Les visiteurs sur plusieurs jours ne sont donc pas dédoublonnés.</p></div>
        <nav className="tabs" style={{ marginBottom: 0, borderBottom: 0 }}>
          {[7, 30, 90].map((d) => <Link key={d} href={`?jours=${d}`} aria-current={d === days ? "page" : undefined}>{d} jours</Link>)}
        </nav>
      </header>
      <div className="kpis">
        {[
          ["Visiteurs (somme quotidienne)", k.visitors], ["Membres actifs", k.active_users], ["Recherches", k.searches], ["Sans résultat", k.zero],
          ["Fiches consultées", k.views], ["Partages et copies", k.shares], ["Collections créées", k.collections], ["Favoris ajoutés", k.favorites],
          ["Membres revenus", k.returning_users],
        ].map(([l, v]) => <div key={String(l)} className="kpi"><b>{formatNumber(Number(v))}</b><span>{l}</span></div>)}
        <div className="kpi"><b>{ctr.rate == null ? "—" : `${Math.round(ctr.rate * 100)} %`}</b><span>Recherches suivies d&apos;un clic</span></div>
        <div className="kpi"><b>{(ai / 1_000_000).toFixed(2)} $</b><span>Dépense IA ce mois-ci</span></div>
      </div>
      <div className="panels">
        <section className="panel"><h2>Fiches les plus consultées</h2><Bars rows={topViewed} hrefBase="/ref/" /></section>
        <section className="panel"><h2>Les plus partagées</h2><Bars rows={topShared} hrefBase="/ref/" /></section>
        <section className="panel"><h2>Recherches fréquentes</h2><Bars rows={topQueries} /></section>
        <section className="panel">
          <h2>Modes de recherche</h2>
          <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>{modes.map((m) => <li key={m.mode}>{m.mode === "text" ? "Texte et voix" : m.mode === "image_ocr" ? "Image (texte détecté)" : m.mode} : {formatNumber(m.n)}</li>)}</ul>
          <h2>Tendances publiées</h2>
          <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>{trendPerf.length ? trendPerf.map((t) => <li key={t.label}>{t.label} : {formatNumber(t.views)} consultations liées</li>) : <li className="muted">Aucune tendance publiée.</li>}</ul>
        </section>
      </div>
    </>
  );
}

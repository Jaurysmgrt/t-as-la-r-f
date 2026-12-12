import Link from "next/link";
import { ActButton, ActForm } from "../widgets";
import { createTrend, linkTrendRef, setTrendStatus, unlinkTrendRef } from "../actions";
import { Sparkline } from "@/components/Sparkline";
import { db } from "@/server/db";
import { requireStudio } from "@/server/studio";
import { formatDateTime } from "@/lib/format";

export const metadata = { title: "Tendances" };
const CONF: Record<string, [string, string]> = { high: ["Signal fort", "ok"], medium: ["Signal net", "info"], low: ["Signal faible", "warn"], insufficient: ["Données insuffisantes", ""] };
const STATUS: Record<string, string> = { detected: "Détectée", validated: "Validée", rejected: "Rejetée", featured: "En avant" };

export default async function Trends({ searchParams }: { searchParams: Promise<{ statut?: string }> }) {
  await requireStudio("trends.manage", "/studio/tendances");
  const st = (await searchParams).statut ?? "detected";
  const rows = await db()<{ id: string; key: string; label: string; status: string; score: number | null; confidence: string; velocity: number | null; sources_count: number; mentions_window: number; mentions_baseline: number; series: number[]; last_computed_at: Date; refs: { id: string; slug: string; title: string }[] }[]>`
    SELECT t.id, t.key, t.label, t.status, t.score::float AS score, t.confidence, t.velocity::float AS velocity, t.sources_count, t.mentions_window,
      t.mentions_baseline::float AS mentions_baseline, t.series, t.last_computed_at,
      coalesce((SELECT json_agg(json_build_object('id', r.id, 'slug', r.slug, 'title', r.title)) FROM trend_refs tr JOIN refs r ON r.id = tr.ref_id WHERE tr.trend_id = t.id), '[]') AS refs
    FROM trends t WHERE t.status = ${st} ORDER BY t.score DESC NULLS LAST, t.last_computed_at DESC LIMIT 60`;
  const KIND: Record<string, string> = { q: "Recherche", ref: "Consultations", x: "Sources externes", manual: "Éditoriale" };
  return (
    <>
      <header className="studio-head">
        <div>
          <h1>Tendances</h1>
          <p>Calculées chaque heure : activité des 24 dernières heures comparée à la moyenne des 14 jours précédents, pondérée par la diversité des visiteurs et des sources. Rien n&apos;est publié sans validation.</p>
        </div>
        <nav className="tabs" style={{ marginBottom: 0, borderBottom: 0 }}>
          {Object.entries(STATUS).map(([k, l]) => <Link key={k} href={`?statut=${k}`} aria-current={st === k ? "page" : undefined}>{l}</Link>)}
        </nav>
      </header>
      <ActForm action={createTrend} className="toolbar" reset>
        <div className="field" style={{ flex: 1 }}><label htmlFor="label">Créer une tendance éditoriale (sans score)</label><input id="label" name="label" className="input" placeholder="Nom de la tendance" required /></div>
        <button className="btn">Créer</button>
      </ActForm>
      {!rows.length && <div className="empty"><h3>Aucune tendance « {STATUS[st]} »</h3><p>Les détections apparaissent quand le volume de recherches, de consultations ou de nouveautés des sources le justifie.</p></div>}
      <div style={{ display: "grid", gap: 12 }}>
        {rows.map((t) => (
          <article key={t.id} className="panel">
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
              <div>
                <h2>{t.label}</h2>
                <p className="small faint">{KIND[t.key.split(":")[0]] ?? "Signal"} · calculée {formatDateTime(t.last_computed_at)}</p>
              </div>
              <Sparkline series={t.series.length ? t.series : [0]} label={`Activité de ${t.label}`} />
            </div>
            <p className="small">
              <span className={`status ${CONF[t.confidence][1]}`}>{CONF[t.confidence][0]}</span>
              {t.score != null && t.confidence !== "insufficient" && <> · score {t.score.toFixed(2)} · 24 h : {t.mentions_window} (moyenne {t.mentions_baseline.toFixed(1)}/j) · {t.sources_count} type(s) de signal</>}
            </p>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
              {t.refs.map((r) => (
                <span key={r.id} className="tag">
                  <Link href={`/ref/${r.slug}`} target="_blank">{r.title}</Link>&nbsp;
                  <ActButton action={unlinkTrendRef.bind(null, t.id, r.id)} label="×" className="btn btn-sm btn-ghost" />
                </span>
              ))}
              <ActForm action={linkTrendRef.bind(null, t.id)} className="toolbar" reset style={{ marginBottom: 0 }}>
                <input name="target" className="input" placeholder="Associer : identifiant de page" aria-label="Référence à associer" style={{ minWidth: 220 }} />
                <button className="btn btn-sm">Associer</button>
              </ActForm>
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {t.status !== "validated" && <ActButton action={setTrendStatus.bind(null, t.id, "validated")} label="Valider" className="btn btn-sm btn-primary" />}
              {t.status !== "featured" && <ActButton action={setTrendStatus.bind(null, t.id, "featured")} label="Mettre en avant sur l'accueil" />}
              {t.status !== "rejected" && <ActButton action={setTrendStatus.bind(null, t.id, "rejected")} label="Rejeter" className="btn btn-sm btn-danger" />}
              {t.status !== "detected" && <ActButton action={setTrendStatus.bind(null, t.id, "detected")} label="Remettre en attente" className="btn btn-sm btn-ghost" />}
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

import Link from "next/link";
import { AckAlertButton } from "./widgets";
import { Sparkline } from "@/components/Sparkline";
import { db } from "@/server/db";
import { requireStudio } from "@/server/studio";
import { formatDateTime, formatNumber } from "@/lib/format";

export const metadata = { title: "Tableau de bord" };

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ refuse?: string }> }) {
  await requireStudio();
  const sp = await searchParams;
  const sql = db();
  const [k] = await sql<Record<string, number>[]>`
    SELECT
      (SELECT count(*) FROM refs WHERE moderation_status = 'published')::int AS refs,
      (SELECT count(*) FROM refs WHERE moderation_status IN ('draft','pending'))::int AS drafts,
      (SELECT count(*) FROM refs r JOIN media m ON m.id = r.primary_media_id WHERE r.moderation_status = 'published' AND m.kind = 'image')::int AS photos,
      (SELECT count(*) FROM refs r JOIN media m ON m.id = r.primary_media_id WHERE r.moderation_status = 'published' AND m.kind = 'video')::int AS videos,
      (SELECT count(*) FROM refs r JOIN media m ON m.id = r.primary_media_id WHERE r.moderation_status = 'published' AND m.kind = 'gif')::int AS gifs,
      (SELECT count(*) FROM refs WHERE moderation_status = 'published' AND primary_media_id IS NULL)::int AS textonly,
      (SELECT count(*) FROM users WHERE status <> 'deleted')::int AS users,
      (SELECT count(*) FROM users WHERE created_at > now() - interval '7 days')::int AS new_users,
      (SELECT count(*) FROM search_log WHERE created_at > now() - interval '24 hours')::int AS searches_24h,
      (SELECT count(*) FROM search_log WHERE created_at > now() - interval '7 days')::int AS searches_7d,
      (SELECT count(*) FROM search_log WHERE created_at > now() - interval '7 days' AND results_count = 0)::int AS zero_7d,
      (SELECT count(*) FROM trends WHERE status = 'detected' AND confidence <> 'insufficient')::int AS trends,
      (SELECT count(*) FROM contributions WHERE status = 'pending')::int AS contrib,
      (SELECT count(*) FROM reports WHERE status = 'open')::int AS reports,
      (SELECT count(*) FROM jobs WHERE status = 'failed' AND finished_at > now() - interval '7 days')::int AS failed_jobs,
      (SELECT count(*) FROM sources WHERE status IN ('error','missing_credentials') AND enabled)::int AS bad_sources`;
  const series = await sql<{ d: string; n: number; z: number }[]>`
    SELECT to_char(d, 'YYYY-MM-DD') AS d, count(s.id)::int AS n, count(s.id) FILTER (WHERE s.results_count = 0)::int AS z
    FROM generate_series(current_date - 13, current_date, interval '1 day') d
    LEFT JOIN search_log s ON s.created_at::date = d::date GROUP BY d ORDER BY d`;
  const zero = await sql<{ q: string; n: number }[]>`
    SELECT min(query) AS q, count(*)::int AS n FROM search_log WHERE results_count = 0 AND created_at > now() - interval '14 days'
    GROUP BY normalized ORDER BY n DESC LIMIT 10`;
  const alerts = await sql<{ id: number; level: string; message: string; created_at: Date }[]>`
    SELECT id, level, message, created_at FROM alerts WHERE acknowledged_at IS NULL ORDER BY created_at DESC LIMIT 8`;
  const activity = await sql<{ action: string; created_at: Date; username: string | null; target_type: string | null }[]>`
    SELECT a.action, a.created_at, u.username, a.target_type FROM audit_log a LEFT JOIN users u ON u.id = a.actor_id
    WHERE a.action NOT LIKE 'auth.%' ORDER BY a.created_at DESC LIMIT 10`;
  const autos = await sql<{ name: string; last_status: string | null; last_run_at: Date | null; enabled: boolean }[]>`
    SELECT name, last_status, last_run_at, enabled FROM automations ORDER BY name`;
  const sources = await sql<{ name: string; status: string; enabled: boolean; last_sync_at: Date | null }[]>`
    SELECT name, status, enabled, last_sync_at FROM sources ORDER BY enabled DESC, name`;

  const kpi = (label: string, v: number, href?: string, warn = false) => {
    const inner = (<><b>{formatNumber(v)}</b><span>{label}</span></>);
    return href ? <Link key={label} href={href} className={`kpi ${warn && v > 0 ? "warn" : ""}`}>{inner}</Link> : <div key={label} className={`kpi ${warn && v > 0 ? "warn" : ""}`}>{inner}</div>;
  };
  const zeroRate = k.searches_7d ? Math.round((k.zero_7d / k.searches_7d) * 100) : 0;

  return (
    <>
      <header className="studio-head">
        <div>
          <h1>Tableau de bord</h1>
          <p>Chiffres calculés en direct depuis la base.</p>
        </div>
        <Link className="btn btn-primary" href="/studio/catalogue/nouveau">Ajouter une référence</Link>
      </header>
      {sp.refuse && <p className="callout callout-lemon" style={{ marginBottom: 14 }}>Cette section demande un rôle supérieur au tien.</p>}

      <div className="kpis">
        {kpi("Références publiées", k.refs, "/studio/catalogue")}
        {kpi("Avec photo", k.photos)}
        {kpi("Avec vidéo", k.videos)}
        {kpi("Avec GIF", k.gifs)}
        {kpi("Sans média", k.textonly, "/studio/qualite")}
        {kpi("Brouillons", k.drafts, "/studio/catalogue?statut=draft")}
        {kpi("Utilisateurs", k.users, "/studio/utilisateurs")}
        {kpi("Nouveaux (7 j)", k.new_users)}
        {kpi("Recherches (24 h)", k.searches_24h, "/studio/statistiques")}
        {kpi("Sans résultat (7 j)", k.zero_7d, "/studio/statistiques", true)}
        {kpi("Tendances à revoir", k.trends, "/studio/tendances")}
        {kpi("Propositions", k.contrib, "/studio/moderation", true)}
        {kpi("Signalements", k.reports, "/studio/signalements", true)}
        {kpi("Tâches en échec (7 j)", k.failed_jobs, "/studio/automatisations", true)}
        {kpi("Sources en erreur", k.bad_sources, "/studio/sources", true)}
      </div>

      <div className="panels">
        <section className="panel">
          <h2>Recherches, 14 jours</h2>
          <Sparkline series={series.map((s) => s.n)} label="Recherches par jour sur 14 jours" />
          <p className="small muted">{formatNumber(k.searches_7d)} recherches cette semaine, dont {zeroRate} % sans résultat.</p>
        </section>
        <section className="panel">
          <h2>Recherches sans résultat</h2>
          {zero.length ? (
            <ol className="small" style={{ margin: 0, paddingLeft: 18 }}>
              {zero.map((z) => (
                <li key={z.q}>
                  « {z.q} » <span className="faint">× {z.n}</span> · <Link href={`/studio/catalogue/nouveau?titre=${encodeURIComponent(z.q)}`}>Créer la fiche</Link>
                </li>
              ))}
            </ol>
          ) : <p className="small muted">Aucune pour l&apos;instant.</p>}
        </section>
        <section className="panel">
          <h2>Alertes</h2>
          {alerts.length ? (
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 8 }}>
              {alerts.map((a) => (
                <li key={a.id} style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                  <span className={`status ${a.level === "error" ? "err" : a.level === "warning" ? "warn" : "info"}`}>{a.message}</span>
                  <AckAlertButton id={a.id} />
                </li>
              ))}
            </ul>
          ) : <p className="small muted">Rien à signaler.</p>}
        </section>
        <section className="panel">
          <h2>Automatisations</h2>
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 6 }} className="small">
            {autos.map((a) => (
              <li key={a.name} style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <span className={`status ${!a.enabled ? "" : a.last_status === "error" ? "err" : a.last_status === "ok" ? "ok" : "info"}`}>{a.name}</span>
                <span className="faint">{a.enabled ? (a.last_run_at ? formatDateTime(a.last_run_at) : "jamais lancée") : "désactivée"}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="panel">
          <h2>Sources</h2>
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 6 }} className="small">
            {sources.map((s) => (
              <li key={s.name} style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <span className={`status ${!s.enabled ? "" : s.status === "ok" ? "ok" : s.status === "idle" ? "info" : "err"}`}>{s.name}</span>
                <span className="faint">{s.enabled ? (s.last_sync_at ? formatDateTime(s.last_sync_at) : "en attente") : "inactive"}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="panel">
          <h2>Activité de l&apos;équipe</h2>
          {activity.length ? (
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 6 }} className="small">
              {activity.map((a, i) => (
                <li key={i}><span className="faint">{formatDateTime(a.created_at)}</span> · @{a.username ?? "système"} · {a.action}</li>
              ))}
            </ul>
          ) : <p className="small muted">Aucune action récente.</p>}
        </section>
      </div>
    </>
  );
}

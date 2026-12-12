import Link from "next/link";
import { ActButton, ActForm } from "../widgets";
import { ignoreSourceItem, importSourceItem, syncSourceNow, toggleSource, updateSource } from "../actions";
import { db } from "@/server/db";
import { requireStudio } from "@/server/studio";
import { formatDateTime } from "@/lib/format";

export const metadata = { title: "Sources" };
const STATUS: Record<string, [string, string]> = { idle: ["En attente", "info"], ok: ["Connectée", "ok"], error: ["Erreur", "err"], missing_credentials: ["Clé manquante", "warn"], disabled: ["Inactive", ""] };

export default async function Sources({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  await requireStudio("sources.manage", "/studio/sources");
  const sel = Number((await searchParams).id ?? 0);
  const rows = await db()<{ id: number; slug: string; name: string; connector: string; config: unknown; enabled: boolean; access_mode: string; limits: string | null; reuse_terms: string | null; reliability: number; requires_key: string | null; sync_interval_minutes: number; status: string; last_sync_at: Date | null; last_error: string | null; items: number; new_items: number; last_run: { fetched: number; created: number } | null }[]>`
    SELECT s.*, (SELECT count(*) FROM source_items i WHERE i.source_id = s.id)::int AS items,
      (SELECT count(*) FROM source_items i WHERE i.source_id = s.id AND i.status = 'new')::int AS new_items,
      (SELECT json_build_object('fetched', fetched, 'created', created) FROM sync_runs r WHERE r.source_id = s.id ORDER BY started_at DESC LIMIT 1) AS last_run
    FROM sources s ORDER BY s.enabled DESC, s.name`;
  const selected = rows.find((r) => r.id === sel) ?? null;
  const [runs, items] = selected
    ? await Promise.all([
        db()<{ started_at: Date; status: string; fetched: number; created: number; error: string | null }[]>`SELECT started_at, status, fetched, created, error FROM sync_runs WHERE source_id = ${sel} ORDER BY started_at DESC LIMIT 15`,
        db()<{ id: number; title: string | null; url: string | null; media_url: string | null; author: string | null; published_at: Date | null; status: string }[]>`
          SELECT id, title, url, media_url, author, published_at, status FROM source_items WHERE source_id = ${sel} AND status = 'new' ORDER BY coalesce(published_at, created_at) DESC LIMIT 40`,
      ])
    : [[], []];
  return (
    <>
      <header className="studio-head">
        <div><h1>Sources</h1><p>Registre des sources : mode d&apos;accès, limites, conditions de réutilisation. Seules les API officielles et les flux publics sont interrogés ; les éléments récupérés deviennent des brouillons uniquement sur ta décision.</p></div>
      </header>
      <div className="table-wrap">
        <table className="data">
          <thead><tr><th>Source</th><th>Statut</th><th>Accès</th><th>Limites</th><th>Réutilisation</th><th className="num">Fiabilité</th><th>Fréquence</th><th>Dernière synchro</th><th className="num">À trier</th><th></th></tr></thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.id}>
                <td><Link href={`?id=${s.id}`}><strong>{s.name}</strong></Link><br /><span className="faint small">{s.connector}{s.requires_key ? ` · ${s.requires_key}` : ""}</span></td>
                <td><span className={`status ${STATUS[s.status][1]}`}>{STATUS[s.status][0]}</span>{s.last_error && <><br /><span className="small faint">{s.last_error.slice(0, 120)}</span></>}</td>
                <td className="small">{s.access_mode}</td>
                <td className="small">{s.limits}</td>
                <td className="small">{s.reuse_terms}</td>
                <td className="num">{s.reliability}/5</td>
                <td>{s.connector === "manual" ? "—" : `${Math.round(s.sync_interval_minutes / 60 * 10) / 10} h`}</td>
                <td className="small">{s.last_sync_at ? formatDateTime(s.last_sync_at) : "jamais"}{s.last_run ? ` (${s.last_run.fetched} lus, ${s.last_run.created} nouveaux)` : ""}</td>
                <td className="num">{s.new_items}</td>
                <td style={{ whiteSpace: "nowrap" }}>
                  {s.connector !== "manual" && (
                    <>
                      <ActButton action={toggleSource.bind(null, s.id)} label={s.enabled ? "Suspendre" : "Activer"} />{" "}
                      <ActButton action={syncSourceNow.bind(null, s.id)} label="Synchroniser" className="btn btn-sm btn-ghost" />
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {selected && (
        <div className="panels">
          <section className="panel">
            <h2>{selected.name} : réglages</h2>
            {selected.connector === "manual" ? (
              <p className="small muted">Aucune API publique ne permet de synchroniser cette plateforme. Ajoute ses contenus à la main depuis le catalogue, avec le lien d&apos;intégration officiel.</p>
            ) : (
              <ActForm action={updateSource.bind(null, selected.id)}>
                <div className="field"><label htmlFor="interval">Fréquence (minutes)</label><input id="interval" name="interval" type="number" min={15} className="input" defaultValue={selected.sync_interval_minutes} /></div>
                <div className="field"><label htmlFor="config">Configuration (JSON)</label><textarea id="config" name="config" className="textarea" style={{ fontFamily: "ui-monospace, monospace", fontSize: 13 }} defaultValue={JSON.stringify(selected.config, null, 2)} /></div>
                <button className="btn">Enregistrer</button>
              </ActForm>
            )}
            <h2>Historique des synchronisations</h2>
            {runs.length ? (
              <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>
                {runs.map((r, i) => <li key={i}><span className={`status ${r.status === "ok" ? "ok" : r.status === "error" ? "err" : "info"}`}>{formatDateTime(r.started_at)}</span> · {r.fetched} lus, {r.created} nouveaux {r.error ? `· ${r.error}` : ""}</li>)}
              </ul>
            ) : <p className="small muted">Jamais synchronisée.</p>}
          </section>
          <section className="panel">
            <h2>Nouveautés à trier ({items.length})</h2>
            {items.length ? (
              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 8 }}>
                {items.map((it) => (
                  <li key={it.id} style={{ display: "grid", gap: 4, borderBottom: "1px solid var(--line)", paddingBottom: 8 }}>
                    <span>{it.url ? <a href={it.url} target="_blank" rel="noopener noreferrer">{it.title ?? "Sans titre"}</a> : it.title}</span>
                    <span className="small faint">{it.author ?? ""} {it.published_at ? `· ${formatDateTime(it.published_at)}` : ""}</span>
                    <span style={{ display: "flex", gap: 6 }}>
                      <ActButton action={importSourceItem.bind(null, it.id)} label="Créer un brouillon" />
                      <ActButton action={ignoreSourceItem.bind(null, it.id)} label="Ignorer" className="btn btn-sm btn-ghost" />
                    </span>
                  </li>
                ))}
              </ul>
            ) : <p className="small muted">Rien à trier.</p>}
          </section>
        </div>
      )}
    </>
  );
}

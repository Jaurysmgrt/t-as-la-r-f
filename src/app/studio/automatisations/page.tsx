import { ActButton, ActForm } from "../widgets";
import { retryJob, runAutomationNow, toggleAutomation, updateAutomation } from "../actions";
import { db } from "@/server/db";
import { requireStudio } from "@/server/studio";
import { formatDateTime } from "@/lib/format";

export const metadata = { title: "Automatisations" };
const JOB: Record<string, [string, string]> = { queued: ["En file", "info"], running: ["En cours", "info"], done: ["Terminée", "ok"], failed: ["Échec", "err"], cancelled: ["Annulée", ""] };

export default async function Automations() {
  await requireStudio("automations.manage", "/studio/automatisations");
  const autos = await db()<{ id: number; slug: string; name: string; description: string | null; job_kind: string; interval_minutes: number; enabled: boolean; alert_on_failure: boolean; last_run_at: Date | null; next_run_at: Date | null; last_status: string | null }[]>`
    SELECT * FROM automations ORDER BY name`;
  const jobs = await db()<{ id: number; kind: string; status: string; attempts: number; created_at: Date; finished_at: Date | null; last_error: string | null; logs: string[]; automation: string | null }[]>`
    SELECT j.id, j.kind, j.status, j.attempts, j.created_at, j.finished_at, j.last_error, j.logs, a.name AS automation
    FROM jobs j LEFT JOIN automations a ON a.id = j.automation_id ORDER BY j.created_at DESC LIMIT 40`;
  const [worker] = await db()<{ last: Date | null }[]>`SELECT max(finished_at) AS last FROM jobs`;
  return (
    <>
      <header className="studio-head">
        <div>
          <h1>Automatisations</h1>
          <p>Exécutées par le worker (<code>npm run worker</code>) ou par l&apos;appel programmé <code>/api/cron/tick</code>. Dernière exécution enregistrée : {worker?.last ? formatDateTime(worker.last) : "aucune"}.</p>
        </div>
      </header>
      <div className="panels" style={{ marginTop: 0 }}>
        {autos.map((a) => (
          <section key={a.id} className="panel">
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
              <h2>{a.name}</h2>
              <span className={`status ${!a.enabled ? "" : a.last_status === "error" ? "err" : a.last_status === "ok" ? "ok" : "info"}`}>{a.enabled ? (a.last_status === "error" ? "En échec" : a.last_status === "ok" ? "OK" : "Planifiée") : "Suspendue"}</span>
            </div>
            <p className="small muted">{a.description}</p>
            <p className="small">Dernière : {a.last_run_at ? formatDateTime(a.last_run_at) : "jamais"} · Prochaine : {a.enabled && a.next_run_at ? formatDateTime(a.next_run_at) : "—"}</p>
            <ActForm action={updateAutomation.bind(null, a.id)} className="toolbar" style={{ marginBottom: 0 }}>
              <div className="field" style={{ minWidth: 120 }}><label htmlFor={`i-${a.id}`}>Toutes les (min)</label><input id={`i-${a.id}`} name="interval" type="number" min={5} className="input" defaultValue={a.interval_minutes} /></div>
              <label className="check" style={{ alignSelf: "center" }}><input type="checkbox" name="alert" defaultChecked={a.alert_on_failure} /> Alerte en cas d&apos;échec</label>
              <button className="btn btn-sm">Enregistrer</button>
            </ActForm>
            <div style={{ display: "flex", gap: 6 }}>
              <ActButton action={runAutomationNow.bind(null, a.id)} label="Lancer maintenant" className="btn btn-sm btn-primary" />
              <ActButton action={toggleAutomation.bind(null, a.id)} label={a.enabled ? "Suspendre" : "Activer"} />
            </div>
          </section>
        ))}
      </div>
      <h2 style={{ margin: "28px 0 12px", fontSize: "var(--t-xl)" }}>Historique des tâches</h2>
      <div className="table-wrap">
        <table className="data">
          <thead><tr><th>Tâche</th><th>Statut</th><th className="num">Essais</th><th>Créée</th><th>Terminée</th><th>Journal</th><th></th></tr></thead>
          <tbody>
            {jobs.map((j) => (
              <tr key={j.id}>
                <td><strong>{j.automation ?? j.kind}</strong><br /><span className="small faint">{j.kind}</span></td>
                <td><span className={`status ${JOB[j.status][1]}`}>{JOB[j.status][0]}</span></td>
                <td className="num">{j.attempts}</td>
                <td className="small">{formatDateTime(j.created_at)}</td>
                <td className="small">{j.finished_at ? formatDateTime(j.finished_at) : "—"}</td>
                <td style={{ maxWidth: 420 }}>{(j.logs.length || j.last_error) ? <details><summary className="small">Voir</summary><pre className="logs">{[...j.logs, j.last_error ? `Erreur : ${j.last_error}` : ""].filter(Boolean).join("\n")}</pre></details> : <span className="faint small">—</span>}</td>
                <td>{j.status === "failed" && <ActButton action={retryJob.bind(null, j.id)} label="Relancer" />}</td>
              </tr>
            ))}
            {!jobs.length && <tr><td colSpan={7} className="muted">Aucune tâche exécutée pour l&apos;instant.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}

import Link from "next/link";
import { ActForm } from "../widgets";
import { resolveReport } from "../actions";
import { db } from "@/server/db";
import { requireStudio } from "@/server/studio";
import { formatDateTime } from "@/lib/format";

export const metadata = { title: "Signalements" };
const REASONS: Record<string, string> = {
  copyright: "Droit d'auteur", sensitive: "Sensible", harassment: "Harcèlement", illegal: "Illégal", dangerous: "Dangereux",
  misleading: "Trompeur", wrong_info: "Infos fausses", duplicate: "Doublon", other: "Autre",
};

export default async function Reports({ searchParams }: { searchParams: Promise<{ statut?: string }> }) {
  await requireStudio("reports.handle", "/studio/signalements");
  const open = (await searchParams).statut !== "traites";
  const rows = await db()<{ id: string; target_type: string; target_id: string; reason: string; details: string | null; contact_email: string | null; status: string; resolution: string | null; created_at: Date; reporter: string | null; label: string | null; link: string | null; same: number }[]>`
    SELECT r.id, r.target_type, r.target_id, r.reason, r.details, r.contact_email, r.status, r.resolution, r.created_at, u.username AS reporter,
      CASE r.target_type WHEN 'ref' THEN (SELECT title FROM refs WHERE id = r.target_id) WHEN 'user' THEN (SELECT '@' || username FROM users WHERE id = r.target_id)
        ELSE (SELECT title FROM collections WHERE id = r.target_id) END AS label,
      CASE r.target_type WHEN 'ref' THEN '/ref/' || (SELECT slug FROM refs WHERE id = r.target_id) WHEN 'user' THEN '/u/' || (SELECT username FROM users WHERE id = r.target_id)
        ELSE '/collections/' || r.target_id END AS link,
      (SELECT count(*) FROM reports x WHERE x.target_id = r.target_id AND x.status = 'open')::int AS same
    FROM reports r LEFT JOIN users u ON u.id = r.reporter_id
    WHERE ${open ? db()`r.status = 'open'` : db()`r.status <> 'open'`}
    ORDER BY (r.reason IN ('illegal','copyright','harassment','dangerous')) DESC, r.created_at ${open ? db()`ASC` : db()`DESC`} LIMIT 60`;
  return (
    <>
      <header className="studio-head">
        <div><h1>Signalements</h1><p>Les motifs graves (illégal, droits, harcèlement, danger) remontent en premier. Chaque décision est journalisée.</p></div>
        <nav className="tabs" style={{ marginBottom: 0, borderBottom: 0 }}>
          <Link href="/studio/signalements" aria-current={open ? "page" : undefined}>Ouverts</Link>
          <Link href="/studio/signalements?statut=traites" aria-current={!open ? "page" : undefined}>Traités</Link>
        </nav>
      </header>
      {!rows.length && <div className="empty"><h3>Aucun signalement {open ? "ouvert" : "traité"}</h3></div>}
      <div style={{ display: "grid", gap: 12 }}>
        {rows.map((r) => (
          <article key={r.id} className="panel">
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
              <h2>{r.link ? <Link href={r.link} target="_blank">{r.label ?? "Élément supprimé"}</Link> : r.label}</h2>
              <span className={`status ${["illegal", "copyright", "harassment", "dangerous"].includes(r.reason) ? "err" : "warn"}`}>{REASONS[r.reason]}</span>
            </div>
            <p className="small faint">
              {r.target_type} · {formatDateTime(r.created_at)} · par {r.reporter ? `@${r.reporter}` : "visiteur"}{r.contact_email ? ` (${r.contact_email})` : ""}
              {r.same > 1 && ` · ${r.same} signalements ouverts sur cet élément`}
            </p>
            {r.details && <p>{r.details}</p>}
            {open ? (
              <ActForm action={resolveReport.bind(null, r.id)} className="toolbar" style={{ marginBottom: 0 }}>
                <select name="action" className="select" aria-label="Décision" defaultValue={r.reason === "copyright" ? "takedown" : "none"} style={{ width: "auto" }}>
                  <option value="none">Classer sans suite</option>
                  {r.target_type === "ref" && <option value="takedown">Retirer le média (droits)</option>}
                  {r.target_type === "ref" && <option value="sensitive">Marquer comme sensible</option>}
                  <option value="unpublish">Dépublier</option>
                  {r.target_type !== "ref" && <option value="suspend">Suspendre le compte</option>}
                </select>
                <input name="note" className="input" placeholder="Note interne / réponse" style={{ flex: 1, minWidth: 200 }} aria-label="Note" />
                <button className="btn btn-primary">Appliquer</button>
              </ActForm>
            ) : <p className="small"><span className="status ok">{r.status === "resolved" ? "Traité" : "Classé"}</span> {r.resolution}</p>}
          </article>
        ))}
      </div>
    </>
  );
}

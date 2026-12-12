import Link from "next/link";
import { ActButton, ActForm } from "../widgets";
import { setUserRole, setUserStatus } from "../actions";
import { db } from "@/server/db";
import { can, ROLE_LABELS, ROLES } from "@/server/permissions";
import { requireStudio } from "@/server/studio";
import { formatDate, formatDateTime } from "@/lib/format";

export const metadata = { title: "Utilisateurs" };

export default async function Users({ searchParams }: { searchParams: Promise<{ q?: string; id?: string }> }) {
  const me = await requireStudio("users.view", "/studio/utilisateurs");
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 100);
  const rows = await db()<{ id: string; email: string; username: string; role: string; status: string; created_at: Date; email_verified_at: Date | null; favs: number; contribs: number; reports: number }[]>`
    SELECT u.id, u.email, u.username, u.role, u.status, u.created_at, u.email_verified_at,
      (SELECT count(*) FROM favorites f WHERE f.user_id = u.id)::int AS favs,
      (SELECT count(*) FROM contributions c WHERE c.user_id = u.id)::int AS contribs,
      (SELECT count(*) FROM reports r WHERE r.target_type = 'user' AND r.target_id = u.id)::int AS reports
    FROM users u
    WHERE ${q ? db()`(u.email ILIKE ${"%" + q + "%"} OR u.username ILIKE ${"%" + q + "%"})` : db()`true`}
    ORDER BY u.created_at DESC LIMIT 100`;
  const selected = sp.id ? rows.find((r) => r.id === sp.id) ?? null : null;
  const events = selected
    ? await db()<{ action: string; created_at: Date; data: Record<string, unknown> }[]>`
        SELECT action, created_at, data FROM audit_log WHERE actor_id = ${selected.id} OR (target_type = 'user' AND target_id = ${selected.id}) ORDER BY created_at DESC LIMIT 25`
    : [];
  return (
    <>
      <header className="studio-head"><div><h1>Utilisateurs</h1><p>Seules les informations utiles à la modération sont affichées.</p></div></header>
      <form className="toolbar" method="get">
        <div className="field"><label htmlFor="q">E-mail ou pseudo</label><input id="q" name="q" className="input" defaultValue={q} /></div>
        <button className="btn">Rechercher</button>
      </form>
      <div className="table-wrap">
        <table className="data">
          <thead><tr><th>Pseudo</th><th>E-mail</th><th>Rôle</th><th>Statut</th><th className="num">Favoris</th><th className="num">Propositions</th><th className="num">Signalé</th><th>Inscrit</th></tr></thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id}>
                <td><Link href={`?q=${encodeURIComponent(q)}&id=${u.id}`}>@{u.username}</Link></td>
                <td>{u.email}{!u.email_verified_at && <span className="faint"> (non confirmé)</span>}</td>
                <td>{ROLE_LABELS[u.role as keyof typeof ROLE_LABELS]}</td>
                <td><span className={`status ${u.status === "active" ? "ok" : "err"}`}>{u.status === "active" ? "Actif" : "Suspendu"}</span></td>
                <td className="num">{u.favs}</td><td className="num">{u.contribs}</td><td className="num">{u.reports}</td>
                <td className="faint">{formatDate(u.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {selected && (
        <div className="panels">
          <section className="panel">
            <h2>@{selected.username}</h2>
            <p className="small muted">{selected.email}</p>
            {selected.status === "active" ? (
              can(me.role, "users.suspend") && selected.id !== me.id && (
                <ActForm action={setUserStatus.bind(null, selected.id, "suspended")}>
                  <input name="reason" className="input" placeholder="Motif (journalisé)" required aria-label="Motif" />
                  <button className="btn btn-danger">Suspendre et déconnecter</button>
                </ActForm>
              )
            ) : (
              can(me.role, "users.suspend") && <ActButton action={setUserStatus.bind(null, selected.id, "active")} label="Réactiver le compte" />
            )}
            {can(me.role, "users.roles") && selected.id !== me.id && (
              <ActForm action={setUserRole.bind(null, selected.id)} className="toolbar" style={{ marginBottom: 0 }}>
                <select name="role" className="select" defaultValue={selected.role} aria-label="Rôle" style={{ width: "auto" }}>
                  {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                </select>
                <button className="btn">Changer le rôle</button>
              </ActForm>
            )}
            <p className="small muted">Suppression : l&apos;utilisateur la déclenche lui-même depuis ses paramètres (avec export de ses données).</p>
          </section>
          <section className="panel">
            <h2>Événements</h2>
            {events.length ? <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>{events.map((e, i) => <li key={i}>{formatDateTime(e.created_at)} · {e.action}</li>)}</ul> : <p className="small muted">Aucun événement.</p>}
          </section>
        </div>
      )}
    </>
  );
}

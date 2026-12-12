import Link from "next/link";
import { db } from "@/server/db";
import { requireStudio } from "@/server/studio";
import { formatDateTime } from "@/lib/format";

export const metadata = { title: "Journal" };

export default async function Journal({ searchParams }: { searchParams: Promise<{ vue?: string; action?: string }> }) {
  await requireStudio("audit.view", "/studio/journal");
  const sp = await searchParams;
  const mails = sp.vue === "emails";
  const rows = mails
    ? await db()<{ id: string; to_email: string; subject: string; body: string; status: string; error: string | null; created_at: Date }[]>`SELECT * FROM outbox_emails ORDER BY created_at DESC LIMIT 100`
    : await db()<{ id: number; action: string; target_type: string | null; target_id: string | null; data: Record<string, unknown>; created_at: Date; username: string | null }[]>`
        SELECT a.id, a.action, a.target_type, a.target_id, a.data, a.created_at, u.username FROM audit_log a LEFT JOIN users u ON u.id = a.actor_id
        WHERE ${sp.action ? db()`a.action LIKE ${sp.action + "%"}` : db()`true`} ORDER BY a.created_at DESC LIMIT 200`;
  return (
    <>
      <header className="studio-head">
        <div><h1>{mails ? "Boîte d'envoi" : "Journal d'audit"}</h1><p>{mails ? "Sans fournisseur d'e-mail configuré, les messages sont conservés ici (lien de confirmation, réinitialisation…)." : "Toutes les actions sensibles, conservées 2 ans."}</p></div>
        <nav className="tabs" style={{ marginBottom: 0, borderBottom: 0 }}>
          <Link href="/studio/journal" aria-current={!mails ? "page" : undefined}>Journal</Link>
          <Link href="/studio/journal?vue=emails" aria-current={mails ? "page" : undefined}>E-mails</Link>
        </nav>
      </header>
      {!mails && (
        <nav className="memories" style={{ marginTop: 0, marginBottom: 14 }}>
          {["", "catalog", "moderation", "report", "user", "auth", "source", "automation", "ads", "settings"].map((a) => (
            <Link key={a} className="chip" aria-current={(sp.action ?? "") === a} href={a ? `?action=${a}` : "?"}>{a || "Tout"}</Link>
          ))}
        </nav>
      )}
      <div className="table-wrap">
        <table className="data">
          {mails ? (
            <>
              <thead><tr><th>Date</th><th>Destinataire</th><th>Objet</th><th>Statut</th><th>Contenu</th></tr></thead>
              <tbody>
                {(rows as { id: string; to_email: string; subject: string; body: string; status: string; created_at: Date }[]).map((m) => (
                  <tr key={m.id}><td className="small">{formatDateTime(m.created_at)}</td><td>{m.to_email}</td><td>{m.subject}</td><td>{m.status}</td>
                    <td><details><summary className="small">Lire</summary><pre className="logs">{m.body}</pre></details></td></tr>
                ))}
              </tbody>
            </>
          ) : (
            <>
              <thead><tr><th>Date</th><th>Auteur</th><th>Action</th><th>Cible</th><th>Détails</th></tr></thead>
              <tbody>
                {(rows as { id: number; action: string; target_type: string | null; target_id: string | null; data: Record<string, unknown>; created_at: Date; username: string | null }[]).map((r) => (
                  <tr key={r.id}><td className="small">{formatDateTime(r.created_at)}</td><td>{r.username ? `@${r.username}` : "système"}</td><td>{r.action}</td>
                    <td className="small">{r.target_type === "ref" && r.target_id ? <Link href={`/studio/catalogue/${r.target_id}`}>fiche</Link> : `${r.target_type ?? ""} ${r.target_id?.slice(0, 12) ?? ""}`}</td>
                    <td className="small faint">{Object.keys(r.data).length ? JSON.stringify(r.data).slice(0, 140) : ""}</td></tr>
                ))}
              </tbody>
            </>
          )}
        </table>
      </div>
    </>
  );
}

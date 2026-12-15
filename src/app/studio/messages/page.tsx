import Link from "next/link";
import { ActForm } from "../widgets";
import { closeContact } from "../actions";
import { db } from "@/server/db";
import { requireStudio } from "@/server/studio";
import { formatDateTime } from "@/lib/format";

export const metadata = { title: "Messages" };
const TOPICS: Record<string, string> = {
  question: "Question", donnees: "Données personnelles (RGPD)", signalement: "Contenu illicite", autorite: "Autorité", publicite: "Publicité", autre: "Autre",
};

export default async function Messages({ searchParams }: { searchParams: Promise<{ statut?: string }> }) {
  await requireStudio("reports.handle", "/studio/messages");
  const open = (await searchParams).statut !== "traites";
  const rows = await db()<{ id: string; topic: string; email: string; message: string; created_at: Date; username: string | null }[]>`
    SELECT m.id, m.topic, m.email, m.message, m.created_at, u.username
    FROM contact_messages m LEFT JOIN users u ON u.id = m.user_id
    WHERE m.status = ${open ? "open" : "done"}
    ORDER BY (m.topic IN ('autorite','signalement','donnees')) DESC, m.created_at ${open ? db()`ASC` : db()`DESC`} LIMIT 80`;
  return (
    <>
      <header className="studio-head">
        <div><h1>Messages</h1><p>Formulaire de contact. Les demandes d&apos;autorités, de signalement et RGPD passent en premier : réponds aux demandes RGPD sous un mois.</p></div>
        <nav className="tabs" style={{ marginBottom: 0, borderBottom: 0 }}>
          <Link href="/studio/messages" aria-current={open ? "page" : undefined}>À traiter</Link>
          <Link href="/studio/messages?statut=traites" aria-current={!open ? "page" : undefined}>Traités</Link>
        </nav>
      </header>
      {!rows.length && <div className="empty"><h3>Aucun message {open ? "à traiter" : "traité"}</h3></div>}
      <div style={{ display: "grid", gap: 12 }}>
        {rows.map((m) => (
          <article key={m.id} className="panel stack">
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
              <strong>{TOPICS[m.topic] ?? m.topic}</strong>
              <span className="small muted">{formatDateTime(m.created_at)}{m.username ? ` · @${m.username}` : ""}</span>
            </div>
            <p style={{ whiteSpace: "pre-wrap", margin: 0 }}>{m.message}</p>
            <div className="toolbar" style={{ marginBottom: 0 }}>
              <a className="btn" href={`mailto:${m.email}?subject=${encodeURIComponent("Re: ton message à Trouve ta ref")}`}>Répondre à {m.email}</a>
              {open && (
                <ActForm action={closeContact.bind(null, m.id)} className="toolbar" style={{ marginBottom: 0 }}>
                  <button className="btn btn-ghost">Marquer traité</button>
                </ActForm>
              )}
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

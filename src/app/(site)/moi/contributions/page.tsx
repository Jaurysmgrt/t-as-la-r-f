import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { formatDate } from "@/lib/format";
import { MeTabs } from "../MeTabs";

export const metadata: Metadata = { title: "Mes contributions", robots: { index: false } };
export const dynamic = "force-dynamic";
const STATUS: Record<string, string> = { pending: "En attente", approved: "Publiée", rejected: "Refusée", changes_requested: "À compléter" };

export default async function Page() {
  const u = await requireUser("/moi/contributions");
  const rows = await db()<{ id: string; payload: { title: string }; status: string; review_note: string | null; created_at: Date; slug: string | null }[]>`
    SELECT c.id, c.payload, c.status, c.review_note, c.created_at, r.slug FROM contributions c LEFT JOIN refs r ON r.id = c.ref_id
    WHERE c.user_id = ${u.id} ORDER BY c.created_at DESC`;
  return (
    <div className="container">
      <header className="page-head"><h1>Mes contributions</h1></header>
      <div style={{ marginTop: "var(--s-5)" }}>
        <MeTabs current="contributions" />
        {rows.length ? (
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 8 }}>
            {rows.map((c) => (
              <li key={c.id} className="callout" style={{ gridTemplateColumns: "1fr auto" }}>
                <div>
                  <strong>{c.slug && c.status === "approved" ? <Link href={`/ref/${c.slug}`}>{c.payload.title}</Link> : c.payload.title}</strong>
                  <p className="small faint">Envoyée le {formatDate(c.created_at)}</p>
                  {c.review_note && <p className="small">Note de l&apos;équipe : {c.review_note}</p>}
                </div>
                <span className="tag">{STATUS[c.status]}</span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty"><h3>Aucune proposition</h3><p>Il manque une référence ? Propose-la.</p><Link className="btn btn-primary" href="/proposer">Proposer</Link></div>
        )}
      </div>
    </div>
  );
}

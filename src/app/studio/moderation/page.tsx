import "@/server/heavy/ai-runtime";
import Link from "next/link";
import { ActForm } from "../widgets";
import { approveContribution, reviewContribution } from "../actions";
import { db } from "@/server/db";
import { requireStudio } from "@/server/studio";
import { formatDateTime, mediaUrl } from "@/lib/format";

export const metadata = { title: "Propositions" };
const RIGHTS: Record<string, string> = { own: "Auteur ou autorisé", link: "Lien seulement", licensed: "Licence libre déclarée" };

export default async function Moderation({ searchParams }: { searchParams: Promise<{ statut?: string }> }) {
  await requireStudio("moderation.review", "/studio/moderation");
  const status = (await searchParams).statut === "traitees" ? "done" : "pending";
  const rows = await db()<{
    id: string; payload: { title: string; description: string; quotes: string[]; aliases: string[]; keywords: string[]; origin: string | null; source_url: string | null; era: number | null; language: string; rights: string };
    status: string; created_at: Date; username: string | null; media_id: string | null; media_kind: string | null; dup_slug: string | null; dup_title: string | null;
    target_slug: string | null; review_note: string | null; user_approved: number;
  }[]>`
    SELECT c.id, c.payload, c.status, c.created_at, u.username, c.media_id, m.kind AS media_kind, d.slug AS dup_slug, d.title AS dup_title,
      t.slug AS target_slug, c.review_note,
      (SELECT count(*) FROM contributions x WHERE x.user_id = c.user_id AND x.status = 'approved')::int AS user_approved
    FROM contributions c LEFT JOIN users u ON u.id = c.user_id LEFT JOIN media m ON m.id = c.media_id
    LEFT JOIN refs d ON d.id = c.duplicate_of LEFT JOIN refs t ON t.id = c.ref_id AND c.kind = 'edit_ref'
    WHERE ${status === "pending" ? db()`c.status IN ('pending','changes_requested')` : db()`c.status IN ('approved','rejected')`}
    ORDER BY c.created_at ${status === "pending" ? db()`ASC` : db()`DESC`} LIMIT 50`;
  return (
    <>
      <header className="studio-head">
        <div><h1>Propositions</h1><p>Compare avec le catalogue, vérifie la source et les droits, puis décide. Le contributeur voit ta note.</p></div>
        <nav className="tabs" style={{ marginBottom: 0, borderBottom: 0 }}>
          <Link href="/studio/moderation" aria-current={status === "pending" ? "page" : undefined}>À traiter</Link>
          <Link href="/studio/moderation?statut=traitees" aria-current={status === "done" ? "page" : undefined}>Traitées</Link>
        </nav>
      </header>
      {!rows.length && <div className="empty"><h3>File vide</h3><p>Aucune proposition {status === "pending" ? "en attente" : "traitée récemment"}.</p></div>}
      <div style={{ display: "grid", gap: 14 }}>
        {rows.map((c) => (
          <article key={c.id} className="panel" style={{ gridTemplateColumns: c.media_id ? "minmax(0,220px) 1fr" : "1fr", gap: 18 }}>
            {c.media_id && (
              <a href={mediaUrl(c.media_id, "original")} target="_blank" rel="noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={mediaUrl(c.media_id, c.media_kind === "video" ? "poster" : "thumb")} alt="Média proposé" style={{ borderRadius: 10, width: "100%" }} />
              </a>
            )}
            <div style={{ display: "grid", gap: 10 }}>
              <div>
                <h2>{c.payload.title}</h2>
                <p className="small faint">
                  @{c.username ?? "compte supprimé"} ({c.user_approved} acceptée{c.user_approved > 1 ? "s" : ""}) · {formatDateTime(c.created_at)} · {c.payload.language} · Droits : {RIGHTS[c.payload.rights] ?? c.payload.rights}
                  {c.status === "changes_requested" && " · complément demandé"}
                </p>
              </div>
              {c.target_slug && <p className="callout">Complète la fiche existante <Link href={`/ref/${c.target_slug}`} target="_blank">{c.target_slug}</Link>.</p>}
              {c.dup_slug && <p className="callout callout-lemon">Doublon possible : <Link href={`/ref/${c.dup_slug}`} target="_blank">{c.dup_title}</Link>. Fusionne si c&apos;est la même référence.</p>}
              <p>{c.payload.description}</p>
              <dl className="facts">
                {c.payload.quotes.length > 0 && <><dt>Répliques</dt><dd>{c.payload.quotes.join(" / ")}</dd></>}
                {c.payload.aliases.length > 0 && <><dt>Autres noms</dt><dd>{c.payload.aliases.join(", ")}</dd></>}
                {c.payload.keywords.length > 0 && <><dt>Mots-clés</dt><dd>{c.payload.keywords.join(", ")}</dd></>}
                {c.payload.origin && <><dt>Origine</dt><dd>{c.payload.origin}{c.payload.era ? ` (${c.payload.era})` : ""}</dd></>}
                {c.payload.source_url && <><dt>Source</dt><dd><a href={c.payload.source_url} target="_blank" rel="nofollow noopener noreferrer">{c.payload.source_url}</a></dd></>}
              </dl>
              {status === "pending" ? (
                <div className="form-grid" style={{ alignItems: "start" }}>
                  <ActForm action={approveContribution.bind(null, c.id)}>
                    <select name="mode" className="select" aria-label="Mode d'acceptation" defaultValue={c.target_slug ? "merge" : "publish"}>
                      <option value="publish">Publier telle quelle</option>
                      <option value="draft">Accepter en brouillon (à compléter)</option>
                      <option value="merge">Fusionner dans une fiche existante</option>
                    </select>
                    <input name="target" className="input" placeholder="Fiche cible (si fusion)" defaultValue={c.target_slug ?? c.dup_slug ?? ""} aria-label="Fiche cible" />
                    <input name="note" className="input" placeholder="Note au contributeur (facultatif)" aria-label="Note" />
                    <button className="btn btn-primary">Accepter</button>
                  </ActForm>
                  <ActForm action={reviewContribution.bind(null, c.id, "changes_requested")}>
                    <textarea name="note" className="textarea" style={{ minHeight: 60 }} placeholder="Ce qu'il manque (source, origine…)" aria-label="Demande de complément" />
                    <button className="btn">Demander un complément</button>
                  </ActForm>
                  <ActForm action={reviewContribution.bind(null, c.id, "rejected")}>
                    <textarea name="note" className="textarea" style={{ minHeight: 60 }} placeholder="Raison du refus" aria-label="Raison du refus" />
                    <button className="btn btn-danger">Refuser</button>
                  </ActForm>
                </div>
              ) : (
                <p className="small"><span className={`status ${c.status === "approved" ? "ok" : "err"}`}>{c.status === "approved" ? "Acceptée" : "Refusée"}</span> {c.review_note ? `— ${c.review_note}` : ""}</p>
              )}
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

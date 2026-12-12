import type { Metadata } from "next";
import Link from "next/link";
import { ClearHistoryButton, NewCollectionForm, ResendVerification } from "@/components/client/MeWidgets";
import { RefWall } from "@/components/RefCard";
import { requireUser } from "@/server/auth";
import { refsByIds } from "@/server/catalog/queries";
import { db } from "@/server/db";
import { formatDateTime } from "@/lib/format";
import { MeTabs } from "./MeTabs";

export const metadata: Metadata = { title: "Ma bibliothèque", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Me({ searchParams }: { searchParams: Promise<{ vue?: string; bienvenue?: string; mdp?: string }> }) {
  const user = await requireUser("/moi");
  const sp = await searchParams;
  const view = sp.vue === "collections" ? "collections" : sp.vue === "historique" ? "historique" : "favoris";

  return (
    <div className="container">
      <header className="page-head">
        <h1>Ma bibliothèque</h1>
        {sp.bienvenue && <p className="callout callout-lemon">Bienvenue ! Un e-mail de confirmation t&apos;attend.</p>}
        {sp.mdp && <p className="callout">Nouveau mot de passe enregistré.</p>}
        {!user.emailVerified && (
          <p className="small muted">
            Adresse e-mail pas encore confirmée. <ResendVerification />
          </p>
        )}
      </header>
      <div style={{ marginTop: "var(--s-5)" }}>
        <MeTabs current={view} />
        {view === "favoris" && <Favorites userId={user.id} />}
        {view === "collections" && <Collections userId={user.id} />}
        {view === "historique" && <History userId={user.id} />}
      </div>
    </div>
  );
}

async function Favorites({ userId }: { userId: string }) {
  const rows = await db()<{ ref_id: string }[]>`SELECT ref_id FROM favorites WHERE user_id = ${userId} ORDER BY created_at DESC LIMIT 200`;
  const items = await refsByIds(rows.map((r) => r.ref_id));
  return items.length ? (
    <RefWall items={items} />
  ) : (
    <div className="empty">
      <h3>Aucun favori pour l&apos;instant</h3>
      <p>Sur une fiche, le bouton « Favori » la garde ici pour la retrouver en un geste.</p>
      <Link className="btn btn-primary" href="/explorer">Explorer le catalogue</Link>
    </div>
  );
}

async function Collections({ userId }: { userId: string }) {
  const rows = await db()<{ id: string; title: string; visibility: string; count: number; samples: string[] | null }[]>`
    SELECT c.id, c.title, c.visibility, count(i.ref_id)::int AS count,
      (array_agg(r.title ORDER BY i.position) FILTER (WHERE r.id IS NOT NULL))[1:3] AS samples
    FROM collections c LEFT JOIN collection_items i ON i.collection_id = c.id LEFT JOIN refs r ON r.id = i.ref_id
    WHERE c.owner_id = ${userId} GROUP BY c.id ORDER BY c.updated_at DESC`;
  const VIS: Record<string, string> = { private: "Privée", unlisted: "Par lien", public: "Publique" };
  return (
    <div className="stack" style={{ display: "grid", gap: "var(--s-6)" }}>
      <NewCollectionForm />
      {rows.length ? (
        <div className="grid-cards">
          {rows.map((c) => (
            <Link key={c.id} href={`/moi/collections/${c.id}`} className="stack-card">
              <div className="pile" aria-hidden="true">
                <div>{c.samples?.[2] ?? ""}</div>
                <div>{c.samples?.[1] ?? ""}</div>
                <div>{c.samples?.[0] ?? "Vide"}</div>
              </div>
              <h3>{c.title}</h3>
              <span className="small muted">{VIS[c.visibility]} · {c.count} référence{c.count > 1 ? "s" : ""}</span>
            </Link>
          ))}
        </div>
      ) : (
        <div className="empty"><h3>Pas encore de collection</h3><p>Crée-en une ci-dessus, ou directement depuis une fiche avec « Collection ».</p></div>
      )}
    </div>
  );
}

async function History({ userId }: { userId: string }) {
  const rows = await db()<{ query: string; created_at: Date }[]>`
    SELECT DISTINCT ON (lower(query)) query, created_at FROM search_history WHERE user_id = ${userId} ORDER BY lower(query), created_at DESC`;
  rows.sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
  return rows.length ? (
    <div className="stack">
      <ClearHistoryButton />
      <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 4 }}>
        {rows.slice(0, 100).map((r) => (
          <li key={r.query} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "10px 0", borderBottom: "1px solid var(--line)" }}>
            <Link href={`/recherche?q=${encodeURIComponent(r.query)}`}>{r.query}</Link>
            <span className="small faint">{formatDateTime(r.created_at)}</span>
          </li>
        ))}
      </ul>
    </div>
  ) : (
    <div className="empty"><h3>Historique vide</h3><p>Tes recherches apparaîtront ici. Tu peux désactiver l&apos;historique dans les paramètres.</p></div>
  );
}

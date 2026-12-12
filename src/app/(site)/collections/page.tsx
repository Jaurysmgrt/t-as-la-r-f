import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/server/db";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Collections" };

export default async function Collections() {
  const rows = await db()<{ id: string; title: string; description: string | null; editorial: boolean; owner: string | null; count: number; samples: string[] }[]>`
    SELECT c.id, c.title, c.description, c.is_editorial AS editorial, u.username AS owner, count(i.ref_id)::int AS count,
      (array_agg(r.title ORDER BY i.position))[1:3] AS samples
    FROM collections c LEFT JOIN users u ON u.id = c.owner_id
    JOIN collection_items i ON i.collection_id = c.id JOIN refs r ON r.id = i.ref_id AND r.moderation_status = 'published'
    WHERE c.visibility = 'public' AND (u.id IS NULL OR u.status = 'active')
    GROUP BY c.id, u.username ORDER BY c.is_editorial DESC, c.updated_at DESC LIMIT 60`;
  return (
    <div className="container">
      <header className="page-head">
        <h1>Collections</h1>
        <p>Des sélections de l&apos;équipe et de la communauté. Crée les tiennes depuis n&apos;importe quelle fiche.</p>
      </header>
      <div className="grid-cards section" style={{ marginTop: "var(--s-6)" }}>
        {rows.map((c) => (
          <Link key={c.id} href={`/collections/${c.id}`} className="stack-card">
            <div className="pile" aria-hidden="true">
              <div>{c.samples[2] ?? ""}</div>
              <div>{c.samples[1] ?? ""}</div>
              <div>{c.samples[0]}</div>
            </div>
            <h3>{c.title}</h3>
            <span className="small muted">
              {c.editorial ? "Sélection de l'équipe" : `Par @${c.owner}`} · {c.count} référence{c.count > 1 ? "s" : ""}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

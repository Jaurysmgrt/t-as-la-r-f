import type { Metadata } from "next";
import Link from "next/link";
import { RefWall } from "@/components/RefCard";
import { db } from "@/server/db";
import { stickerRefs } from "@/server/catalog/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Stickers", description: "Des références prêtes à coller dans tes conversations." };

export default async function Stickers() {
  const [items, packs] = await Promise.all([
    stickerRefs(60),
    db()<{ id: string; title: string; count: number }[]>`
      SELECT c.id, c.title, count(i.ref_id)::int AS count FROM collections c JOIN collection_items i ON i.collection_id = c.id
      WHERE c.is_sticker_pack AND c.visibility = 'public' GROUP BY c.id ORDER BY c.updated_at DESC LIMIT 12`,
  ]);
  return (
    <div className="container">
      <header className="page-head">
        <h1>Stickers</h1>
        <p>
          Des références au format carré, fond transparent quand c&apos;est possible. Sur chaque fiche, « Sticker » télécharge un PNG de 512 px,
          accepté par la plupart des messageries. L&apos;insertion directe dépend de l&apos;application qui le reçoit.
        </p>
      </header>
      {packs.length > 0 && (
        <nav className="memories" aria-label="Packs de stickers">
          {packs.map((p) => <Link key={p.id} className="chip" href={`/collections/${p.id}`}>{p.title} <span className="faint">{p.count}</span></Link>)}
        </nav>
      )}
      <div className="section" style={{ marginTop: "var(--s-6)" }}>
        {items.length ? <div className="square-wall"><RefWall items={items} /></div> : <div className="empty"><h3>Aucun sticker pour l&apos;instant</h3><p>L&apos;équipe marque les références qui s&apos;y prêtent depuis le studio.</p></div>}
      </div>
    </div>
  );
}

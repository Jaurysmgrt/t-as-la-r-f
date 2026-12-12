import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyButton } from "@/components/client/CopyButton";
import { RefWall } from "@/components/RefCard";
import { currentUser } from "@/server/auth";
import { refsByIds } from "@/server/catalog/queries";
import { db } from "@/server/db";

export const dynamic = "force-dynamic";
type Params = Promise<{ id: string }>;
type SP = Promise<{ t?: string }>;

async function load(id: string, token: string | undefined) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const [c] = await db()<{ id: string; title: string; description: string | null; visibility: string; owner_id: string | null; owner: string | null; share_token: string | null; is_editorial: boolean }[]>`
    SELECT c.id, c.title, c.description, c.visibility, c.owner_id, u.username AS owner, c.share_token, c.is_editorial
    FROM collections c LEFT JOIN users u ON u.id = c.owner_id WHERE c.id = ${id}`;
  if (!c) return null;
  const user = await currentUser();
  const allowed = c.visibility === "public" || user?.id === c.owner_id || (c.visibility === "unlisted" && token && token === c.share_token);
  return allowed ? { c, user } : null;
}

export async function generateMetadata({ params, searchParams }: { params: Params; searchParams: SP }): Promise<Metadata> {
  const r = await load((await params).id, (await searchParams).t);
  return r ? { title: r.c.title, description: r.c.description ?? undefined, robots: r.c.visibility === "public" ? undefined : { index: false } } : { title: "Collection" };
}

export default async function CollectionPage({ params, searchParams }: { params: Params; searchParams: SP }) {
  const r = await load((await params).id, (await searchParams).t);
  if (!r) notFound();
  const { c, user } = r;
  const ids = await db()<{ ref_id: string }[]>`SELECT ref_id FROM collection_items WHERE collection_id = ${c.id} ORDER BY position, added_at`;
  const items = await refsByIds(ids.map((x) => x.ref_id));
  const shareUrl = `${process.env.APP_URL ?? ""}/collections/${c.id}${c.visibility === "unlisted" ? `?t=${c.share_token}` : ""}`;
  return (
    <div className="container">
      <header className="page-head">
        <span className="small muted">
          {c.is_editorial ? "Sélection de l'équipe" : <>Collection de <Link href={`/u/${c.owner}`}>@{c.owner}</Link></>}
        </span>
        <h1>{c.title}</h1>
        {c.description && <p>{c.description}</p>}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {c.visibility !== "private" && <CopyButton text={shareUrl} label="Copier le lien de la collection" done="Lien de la collection copié" />}
          {user?.id === c.owner_id && <Link className="btn" href={`/moi/collections/${c.id}`}>Modifier</Link>}
        </div>
      </header>
      <div className="section" style={{ marginTop: "var(--s-6)" }}>
        {items.length ? <RefWall items={items} /> : <div className="empty"><h3>Collection vide</h3><p>Ajoute des références depuis leur fiche avec le bouton « Collection ».</p></div>}
      </div>
    </div>
  );
}

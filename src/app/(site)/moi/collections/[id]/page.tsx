import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CollectionEditor } from "@/components/client/CollectionEditor";
import { requireUser } from "@/server/auth";
import { refsByIds } from "@/server/catalog/queries";
import { db } from "@/server/db";

export const metadata: Metadata = { title: "Modifier la collection", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/moi/collections/${id}`);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [c] = await db()<{ id: string; title: string; description: string | null; visibility: string; share_token: string | null }[]>`
    SELECT id, title, description, visibility, share_token FROM collections WHERE id = ${id} AND owner_id = ${user.id}`;
  if (!c) notFound();
  const rows = await db()<{ ref_id: string }[]>`SELECT ref_id FROM collection_items WHERE collection_id = ${id} ORDER BY position, added_at`;
  const items = await refsByIds(rows.map((r) => r.ref_id));
  return (
    <div className="container">
      <header className="page-head">
        <Link href="/moi?vue=collections" className="small">Mes collections</Link>
        <h1>{c.title}</h1>
      </header>
      <CollectionEditor
        collection={{ ...c, description: c.description ?? "" }}
        items={items.map((r) => ({ id: r.id, slug: r.slug, title: r.title }))}
      />
    </div>
  );
}

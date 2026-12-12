import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RefWall } from "@/components/RefCard";
import { refsByIds } from "@/server/catalog/queries";
import { db } from "@/server/db";
import { mediaUrl } from "@/lib/format";

export const dynamic = "force-dynamic";
type Params = Promise<{ username: string }>;

async function load(username: string) {
  const [u] = await db()<{ id: string; username: string; display_name: string | null; bio: string | null; avatar_media_id: string | null; preferences: Record<string, boolean> }[]>`
    SELECT id, username, display_name, bio, avatar_media_id, preferences FROM users WHERE username = ${username} AND status = 'active'`;
  return u ?? null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const u = await load((await params).username);
  return { title: u ? (u.display_name ?? `@${u.username}`) : "Profil" };
}

export default async function Profile({ params }: { params: Params }) {
  const u = await load((await params).username);
  if (!u) notFound();
  const colls = await db()<{ id: string; title: string; count: number }[]>`
    SELECT c.id, c.title, count(i.ref_id)::int AS count FROM collections c LEFT JOIN collection_items i ON i.collection_id = c.id
    WHERE c.owner_id = ${u.id} AND c.visibility = 'public' GROUP BY c.id ORDER BY c.updated_at DESC`;
  const favs = u.preferences.public_favorites
    ? await refsByIds((await db()<{ ref_id: string }[]>`SELECT ref_id FROM favorites WHERE user_id = ${u.id} ORDER BY created_at DESC LIMIT 24`).map((r) => r.ref_id))
    : [];
  return (
    <div className="container">
      <header className="page-head" style={{ gridTemplateColumns: "auto 1fr", alignItems: "center", columnGap: 20 }}>
        {u.avatar_media_id ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={mediaUrl(u.avatar_media_id, "thumb")} alt="" width={88} height={88} style={{ borderRadius: "50%", objectFit: "cover", width: 88, height: 88 }} />
        ) : (
          <span aria-hidden="true" style={{ width: 88, height: 88, borderRadius: "50%", background: "var(--periwinkle-soft)", display: "grid", placeItems: "center", fontFamily: "var(--font-display)", fontSize: 36 }}>{u.username[0].toUpperCase()}</span>
        )}
        <div className="stack">
          <h1 style={{ fontSize: "var(--t-2xl)" }}>{u.display_name ?? `@${u.username}`}</h1>
          <p className="muted">@{u.username}{u.bio ? ` · ${u.bio}` : ""}</p>
        </div>
      </header>
      <section className="section">
        <div className="section-head"><h2>Collections publiques</h2></div>
        {colls.length ? (
          <div className="memories" style={{ marginTop: 0 }}>{colls.map((c) => <Link key={c.id} className="chip" href={`/collections/${c.id}`}>{c.title} <span className="faint">{c.count}</span></Link>)}</div>
        ) : <p className="muted">Aucune collection publique.</p>}
      </section>
      {favs.length > 0 && (
        <section className="section"><div className="section-head"><h2>Favoris</h2></div><RefWall items={favs} /></section>
      )}
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { DeleteAccountForm, LogoutButton, PasswordForm, ProfileForm } from "@/components/forms/AccountForms";
import { requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { MeTabs } from "../MeTabs";

export const metadata: Metadata = { title: "Paramètres", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Settings() {
  const u = await requireUser("/moi/parametres");
  const [p] = await db()<{ display_name: string | null; bio: string | null; preferences: Record<string, boolean> }[]>`
    SELECT display_name, bio, preferences FROM users WHERE id = ${u.id}`;
  const sessions = await db()<{ n: number }[]>`SELECT count(*)::int AS n FROM sessions WHERE user_id = ${u.id} AND expires_at > now()`;
  return (
    <div className="container">
      <header className="page-head"><h1>Paramètres</h1></header>
      <div style={{ marginTop: "var(--s-5)" }}>
        <MeTabs current="parametres" />
        <div style={{ display: "grid", gap: "var(--s-7)", maxWidth: 620 }}>
          <section className="stack">
            <h2 style={{ fontSize: "var(--t-xl)" }}>Profil</h2>
            <p className="small muted">E-mail : {u.email} · Pseudo : @{u.username} · <Link href={`/u/${u.username}`}>Voir mon profil public</Link></p>
            <ProfileForm initial={{ display_name: p.display_name ?? "", bio: p.bio ?? "", save_history: p.preferences.save_history !== false, public_favorites: !!p.preferences.public_favorites }} />
          </section>
          <section className="stack">
            <h2 style={{ fontSize: "var(--t-xl)" }}>Sécurité</h2>
            <p className="small muted">{sessions[0].n} session{sessions[0].n > 1 ? "s" : ""} active{sessions[0].n > 1 ? "s" : ""}.</p>
            <PasswordForm />
            <LogoutButton />
          </section>
          <section className="stack">
            <h2 style={{ fontSize: "var(--t-xl)" }}>Mes données</h2>
            <p className="small muted">Télécharge tout ce que nous savons de ton compte, dans un fichier JSON lisible.</p>
            {/* Téléchargement d'un fichier : un vrai lien, pas une navigation client */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a className="btn" href="/api/me/export" download>Exporter mes données</a>
          </section>
          <section className="stack" id="supprimer">
            <h2 style={{ fontSize: "var(--t-xl)" }}>Supprimer le compte</h2>
            <DeleteAccountForm />
          </section>
        </div>
      </div>
    </div>
  );
}

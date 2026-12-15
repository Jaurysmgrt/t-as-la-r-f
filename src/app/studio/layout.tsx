import type { Metadata } from "next";
import Link from "next/link";
import { currentUser } from "@/server/auth";
import { db } from "@/server/db";
import { can, ROLE_LABELS } from "@/server/permissions";
import { StudioNav, type NavGroup } from "./StudioNav";

export const metadata: Metadata = { title: { default: "Studio", template: "%s · Studio" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function StudioLayout({ children }: { children: React.ReactNode }) {
  const u = await currentUser();
  if (!u || !can(u.role, "studio.access")) {
    // Les pages appellent requireStudio() qui redirige ; ici on n'affiche rien de sensible.
    return <main id="contenu">{children}</main>;
  }
  const [c] = await db()<{ contrib: number; reports: number; messages: number; trends: number; alerts: number }[]>`
    SELECT (SELECT count(*) FROM contributions WHERE status = 'pending')::int AS contrib,
      (SELECT count(*) FROM reports WHERE status = 'open')::int AS reports,
      (SELECT count(*) FROM contact_messages WHERE status = 'open')::int AS messages,
      (SELECT count(*) FROM trends WHERE status = 'detected' AND confidence <> 'insufficient')::int AS trends,
      (SELECT count(*) FROM alerts WHERE acknowledged_at IS NULL)::int AS alerts`;
  const groups: NavGroup[] = [
    { title: "Pilotage", items: [{ href: "/studio", label: "Tableau de bord", count: c.alerts }, { href: "/studio/statistiques", label: "Statistiques" }] },
    {
      title: "Contenus",
      items: [
        ...(can(u.role, "catalog.edit") ? [{ href: "/studio/catalogue", label: "Catalogue" }, { href: "/studio/qualite", label: "Qualité" }] : []),
        { href: "/studio/moderation", label: "Propositions", count: c.contrib },
        { href: "/studio/signalements", label: "Signalements", count: c.reports },
        { href: "/studio/messages", label: "Messages", count: c.messages },
        ...(can(u.role, "trends.manage") ? [{ href: "/studio/tendances", label: "Tendances", count: c.trends }] : []),
        ...(can(u.role, "editorial.manage") ? [{ href: "/studio/editorial", label: "Éditorial" }] : []),
      ],
    },
    {
      title: "Système",
      items: [
        { href: "/studio/utilisateurs", label: "Utilisateurs" },
        ...(can(u.role, "sources.manage") ? [{ href: "/studio/sources", label: "Sources" }] : []),
        ...(can(u.role, "automations.manage") ? [{ href: "/studio/automatisations", label: "Automatisations" }] : []),
        ...(can(u.role, "ads.manage") ? [{ href: "/studio/publicites", label: "Publicités" }] : []),
        ...(can(u.role, "audit.view") ? [{ href: "/studio/journal", label: "Journal & e-mails" }] : []),
        { href: "/studio/securite", label: "Sécurité du compte" },
      ],
    },
  ];
  return (
    <div className="studio">
      <aside className="studio-side">
        <Link href="/studio" className="wordmark">
          Trouve ta <b>ref</b>
          <small>Studio · {ROLE_LABELS[u.role]}</small>
        </Link>
        <StudioNav groups={groups} />
        <div style={{ display: "grid", gap: 6, padding: "0 8px" }}>
          <Link className="small" href="/">Voir le site public</Link>
          <span className="small faint">@{u.username}</span>
        </div>
      </aside>
      <main className="studio-main" id="contenu">{children}</main>
    </div>
  );
}

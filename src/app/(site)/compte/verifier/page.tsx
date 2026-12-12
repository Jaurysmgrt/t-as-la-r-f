import type { Metadata } from "next";
import Link from "next/link";
import { consumeEmailToken } from "@/server/auth";
import { audit } from "@/server/audit";
import { db } from "@/server/db";

export const metadata: Metadata = { title: "Confirmation de l'adresse", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ jeton?: string }> }) {
  const token = (await searchParams).jeton ?? "";
  const userId = token ? await consumeEmailToken(token, "verify") : null;
  if (userId) {
    await db()`UPDATE users SET email_verified_at = now() WHERE id = ${userId}`;
    await audit(userId, "auth.email_verified");
  }
  return (
    <div className="container">
      <div className="auth-card">
        <h1>{userId ? "Adresse confirmée" : "Lien invalide"}</h1>
        <p className="muted">{userId ? "Merci, ton compte est complet." : "Ce lien a expiré ou a déjà été utilisé. Tu peux en demander un nouveau depuis ton espace."}</p>
        <Link className="btn btn-primary" href="/moi">Aller à ma bibliothèque</Link>
      </div>
    </div>
  );
}

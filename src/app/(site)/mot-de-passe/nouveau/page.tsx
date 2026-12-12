import type { Metadata } from "next";
import Link from "next/link";
import { ResetForm } from "@/components/forms/AuthForms";

export const metadata: Metadata = { title: "Nouveau mot de passe", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ jeton?: string }> }) {
  const token = (await searchParams).jeton;
  return (
    <div className="container">
      <div className="auth-card">
        <h1>Nouveau mot de passe</h1>
        {token ? <ResetForm token={token} /> : <p className="muted">Lien incomplet. <Link href="/mot-de-passe">Demande un nouveau lien</Link>.</p>}
      </div>
    </div>
  );
}

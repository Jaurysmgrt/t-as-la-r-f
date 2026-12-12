import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/forms/AuthForms";
import { currentUser } from "@/server/auth";

export const metadata: Metadata = { title: "Connexion", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ suite?: string }> }) {
  const next = (await searchParams).suite ?? "/moi";
  if (await currentUser()) redirect(next.startsWith("/") ? next : "/moi");
  return (
    <div className="container">
      <div className="auth-card">
        <h1>Connexion</h1>
        <p className="muted">Pour retrouver tes favoris, tes collections et ton historique.</p>
        <LoginForm next={next} />
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import { SignupForm } from "@/components/forms/AuthForms";

export const metadata: Metadata = { title: "Créer un compte", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ suite?: string }> }) {
  const next = (await searchParams).suite ?? "/moi";
  return (
    <div className="container">
      <div className="auth-card">
        <h1>Créer un compte</h1>
        <p className="muted">Gratuit. On ne demande que le strict nécessaire : un e-mail, un pseudo, un mot de passe.</p>
        <SignupForm next={next} />
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import { ResetRequestForm } from "@/components/forms/AuthForms";

export const metadata: Metadata = { title: "Mot de passe oublié", robots: { index: false } };

export default function Page() {
  return (
    <div className="container">
      <div className="auth-card">
        <h1>Mot de passe oublié</h1>
        <p className="muted">Indique ton e-mail : on t&apos;envoie un lien pour en choisir un nouveau.</p>
        <ResetRequestForm />
      </div>
    </div>
  );
}

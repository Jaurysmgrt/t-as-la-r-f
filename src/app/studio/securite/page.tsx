import { TwoFactor } from "./TwoFactor";
import { requireStudio } from "@/server/studio";
import { env } from "@/server/env";

export const metadata = { title: "Sécurité du compte" };

export default async function Security() {
  const u = await requireStudio("studio.access", "/studio/securite");
  const required = env().STUDIO_REQUIRE_2FA === "true";
  return (
    <>
      <header className="studio-head">
        <div>
          <h1>Sécurité du compte</h1>
          <p>La double authentification protège le studio : un code à 6 chiffres d&apos;une application (Google Authenticator, Authy, 1Password…) est demandé toutes les 12 heures. {required ? "Elle est obligatoire sur cette installation." : "Elle est conseillée ; mets STUDIO_REQUIRE_2FA=true pour l'imposer à toute l'équipe."}</p>
        </div>
      </header>
      <TwoFactor enabled={u.totpEnabled} verified={u.studioVerified} />
    </>
  );
}

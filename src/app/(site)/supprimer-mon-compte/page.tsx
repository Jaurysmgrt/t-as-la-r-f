import type { Metadata } from "next";
import Link from "next/link";
import { ContactRef, LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Supprimer mon compte" };

export default function Page() {
  return (
    <LegalPage title="Supprimer mon compte" intro="Tu peux supprimer ton compte et tes données à tout moment, depuis le site comme depuis l'application.">
      <h2>Depuis le site ou l&apos;application</h2>
      <ol>
        <li>Connecte-toi.</li>
        <li>Ouvre <Link href="/moi/parametres#supprimer">Ma bibliothèque › Paramètres</Link>.</li>
        <li>Dans « Supprimer le compte », entre ton mot de passe et tape SUPPRIMER.</li>
      </ol>
      <p>Avant, tu peux <Link href="/moi/parametres">exporter tes données</Link> au format JSON.</p>

      <h2>Sans accès à ton compte</h2>
      <p>Écris via <ContactRef topic="donnees" /> depuis l&apos;adresse e-mail du compte. On vérifie que la demande vient bien de toi, puis on supprime le compte sous un mois au plus tard.</p>

      <h2>Ce qui est supprimé, ce qui est gardé</h2>
      <ul>
        <li><strong>Supprimé immédiatement</strong> : e-mail, pseudo, mot de passe, profil, favoris, collections, historique de recherche, sessions.</li>
        <li><strong>Gardé de façon anonyme</strong> : les références que tu as proposées et qui ont été publiées restent dans le catalogue, sans lien avec toi.</li>
        <li><strong>Gardé un temps limité</strong> : le journal de modération (2 ans) quand il concerne une décision sur un contenu, pour répondre à une contestation ou à une autorité.</li>
      </ul>
    </LegalPage>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { ConsentLink } from "@/components/client/ConsentBanner";
import { ContactRef, LegalPage } from "@/components/LegalPage";
import { EMBED_PROVIDERS } from "@/lib/legal";

export const metadata: Metadata = { title: "Cookies et traceurs" };

const ads = !!process.env.NEXT_PUBLIC_ADSENSE_CLIENT;

export default function Page() {
  return (
    <LegalPage title="Cookies et traceurs" intro="Ce que le site dépose sur ton appareil, pourquoi, et comment changer d'avis.">
      <p><strong>Ton choix actuel :</strong> <ConsentLink /> pour le revoir ou le modifier. Il est gardé 6 mois, puis on te redemande.</p>

      <h2>Cookies indispensables</h2>
      <p>Pas besoin de ton accord pour ceux-là (article 82 de la loi Informatique et Libertés) : sans eux, le site ne marche pas.</p>
      <div className="table-wrap">
        <table className="data">
          <thead><tr><th>Nom</th><th>À quoi il sert</th><th>Durée</th></tr></thead>
          <tbody>
            <tr><td><code>tlr_session</code></td><td>Te garder connecté à ton compte. Illisible par les scripts de la page.</td><td>30 jours sans visite</td></tr>
            <tr><td><code>tlr_consent</code></td><td>Retenir ton choix sur les cookies, pour ne pas te reposer la question.</td><td>6 mois</td></tr>
            <tr><td><code>tlr_acces</code></td><td>Uniquement si le site est fermé par un code d&apos;accès (phase de test).</td><td>1 an</td></tr>
          </tbody>
        </table>
      </div>
      <p>Aucun cookie de mesure d&apos;audience. Pour compter les vues et limiter la répétition des pubs, le serveur calcule une empreinte du jour à partir de l&apos;adresse IP et du navigateur, mélangée à une clé secrète : rien n&apos;est déposé sur ton appareil, l&apos;empreinte change chaque jour et ne permet pas de retrouver l&apos;adresse IP.</p>

      <h2>Lecteurs vidéo et GIF (avec ton accord)</h2>
      <p>Les vidéos et GIF des fiches viennent de plateformes tierces. Quand leur lecteur se charge, ces plateformes peuvent déposer leurs propres cookies et voir que tu regardes ce contenu, selon leurs règles :</p>
      <ul>
        {Object.values(EMBED_PROVIDERS).filter((p, i, a) => a.findIndex((x) => x.name === p.name) === i).map((p) => (
          <li key={p.name}><a href={p.policy} rel="noopener noreferrer">{p.name}</a></li>
        ))}
      </ul>
      <p>Si tu refuses, aucun lecteur ne se charge tout seul : la fiche montre une image fixe, et la plateforme n&apos;est appelée que si tu cliques sur « Lancer la vidéo ». Ce clic vaut accord pour ce contenu-là seulement. Les vignettes d&apos;aperçu sont chargées sans cookie et sans transmettre la page d&apos;où tu viens.</p>

      <h2>Publicité</h2>
      {ads ? (
        <p>Les annonces Google AdSense ne sont personnalisées qu&apos;avec ton accord, recueilli par la fenêtre de consentement de Google (certifiée IAB TCF). Sans accord, Google peut afficher des annonces non personnalisées qui utilisent des cookies limités, notamment contre la fraude. Les annonces vendues directement par {`Trouve ta ref`} ne déposent aucun cookie.</p>
      ) : (
        <p>Les annonces affichées sur le site sont vendues directement : elles ne déposent aucun cookie et ne dépendent pas de ton profil, seulement de la page (rubrique, langue). Si une régie publicitaire est ajoutée un jour, elle ne déposera rien sans ton accord et cette page sera mise à jour.</p>
      )}

      <h2>Dans l&apos;application mobile</h2>
      <p>L&apos;application garde ta session de façon sécurisée sur ton téléphone et applique le même choix pour les lecteurs vidéo. Elle n&apos;utilise pas l&apos;identifiant publicitaire de ton appareil et ne te suit pas d&apos;une application à l&apos;autre.</p>

      <h2>Changer d&apos;avis</h2>
      <p>À tout moment via <ConsentLink /> (en bas de chaque page), ou en effaçant les cookies de ton navigateur. Une question : <ContactRef topic="donnees" />. Voir aussi la <Link href="/confidentialite">politique de confidentialité</Link>.</p>
    </LegalPage>
  );
}

import type { Metadata } from "next";

export const metadata: Metadata = { title: "Confidentialité" };

export default function Page() {
  return (
    <div className="container">
      <header className="page-head"><h1>Confidentialité</h1><p>Le minimum de données, pour le minimum de temps.</p></header>
      <div className="prose" style={{ marginTop: "var(--s-6)" }}>
        <h2>Sans compte</h2>
        <p>Aucun cookie de mesure ni de publicité. Pour compter les visites et repérer les tendances, nous calculons un identifiant anonyme à partir de l&apos;adresse IP et du navigateur, mélangé à une clé secrète qui change chaque jour : il est impossible de te suivre d&apos;un jour à l&apos;autre ou de retrouver ton adresse IP. Les recherches sont enregistrées sans lien avec ton identité, pour améliorer le moteur.</p>
        <h2>Avec un compte</h2>
        <ul>
          <li>Données conservées : e-mail, pseudo, mot de passe chiffré (Argon2id), favoris, collections, historique de recherche (désactivable), propositions.</li>
          <li>Un seul cookie, strictement nécessaire : la session de connexion (HttpOnly, sécurisé).</li>
          <li>Export complet à tout moment depuis Paramètres, au format JSON.</li>
          <li>Suppression définitive du compte depuis Paramètres.</li>
        </ul>
        <h2>Durées de conservation</h2>
        <ul>
          <li>Journal des recherches anonymes : 6 mois.</li>
          <li>Événements d&apos;usage anonymes : 13 mois.</li>
          <li>Journal d&apos;audit des actions de modération : 2 ans.</li>
          <li>Sessions : 30 jours sans activité.</li>
        </ul>
        <h2>Publicité</h2>
        <p>Si des emplacements sponsorisés sont activés, ils sont signalés comme tels et ne reposent sur aucune donnée personnelle : seulement la langue et la rubrique de la page.</p>
      </div>
    </div>
  );
}

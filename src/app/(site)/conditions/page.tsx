import type { Metadata } from "next";

export const metadata: Metadata = { title: "Conditions d'utilisation" };

export default function Page() {
  return (
    <div className="container">
      <header className="page-head"><h1>Conditions d&apos;utilisation</h1></header>
      <div className="prose" style={{ marginTop: "var(--s-6)" }}>
        <h2>Utiliser le service</h2>
        <p>T&apos;as la ref ? est gratuit. Tu peux chercher, consulter, partager des liens et organiser des collections. Les médias restent la propriété de leurs auteurs : leur réutilisation se fait sous ta responsabilité et dans le respect des droits indiqués sur chaque fiche.</p>
        <h2>Proposer du contenu</h2>
        <p>En proposant une référence, tu garantis disposer des droits sur les fichiers envoyés ou indiques un simple lien. Sont refusés : contenus illégaux, haineux, sexuellement explicites, harcelants, visant une personne privée, ou trompeurs.</p>
        <h2>Modération</h2>
        <p>Toute proposition est relue. Un compte peut être suspendu en cas d&apos;abus répétés ; chaque décision est journalisée.</p>
      </div>
    </div>
  );
}

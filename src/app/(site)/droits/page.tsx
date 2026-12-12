import type { Metadata } from "next";

export const metadata: Metadata = { title: "Droits d'auteur et demandes de retrait" };

export default function Page() {
  return (
    <div className="container">
      <header className="page-head"><h1>Droits d&apos;auteur et retrait</h1><p>Une image visible en ligne n&apos;est pas libre de droits pour autant. Voici comment nous procédons.</p></header>
      <div className="prose" style={{ marginTop: "var(--s-6)" }}>
        <h2>Ce que nous hébergeons</h2>
        <ul>
          <li>Des fiches descriptives rédigées pour le site : titre, description, contexte, répliques courtes, mots-clés.</li>
          <li>Des médias uniquement lorsqu&apos;ils sont sous licence compatible, fournis par leur auteur, ou intégrés via le lecteur officiel d&apos;une plateforme (YouTube, GIPHY, Tenor) selon ses conditions.</li>
          <li>Pour le reste, la fiche renvoie vers la source d&apos;origine.</li>
        </ul>
        <h2>Demander un retrait</h2>
        <p>Sur chaque fiche, le bouton « Signaler », motif « Je suis l&apos;ayant droit et demande le retrait », ouvre une demande. Indique ton adresse e-mail, l&apos;œuvre concernée et ta qualité d&apos;ayant droit. Le média est masqué dès la prise en charge, puis la demande est tranchée et journalisée. Nous répondons à l&apos;adresse fournie.</p>
        <h2>Attribution</h2>
        <p>Chaque média hébergé affiche sa source, sa licence et l&apos;attribution demandée par l&apos;auteur. Si une attribution est incorrecte, signale-la de la même façon.</p>
      </div>
    </div>
  );
}

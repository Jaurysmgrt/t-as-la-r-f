import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "À propos" };

export default function Page() {
  return (
    <div className="container">
      <header className="page-head"><h1>À propos</h1><p>Retrouver une référence quand on ne se souvient que d&apos;un bout.</p></header>
      <div className="prose" style={{ marginTop: "var(--s-6)" }}>
        <p>On se souvient rarement du nom d&apos;un meme. On se souvient d&apos;une tête, d&apos;un mot, d&apos;une situation. T&apos;as la ref ? part de là : décris ce que tu as en tête et le moteur cherche dans les titres, les répliques, les surnoms, les fautes courantes, les émotions et les situations associées à chaque référence.</p>
        <h2>Comment marche la recherche</h2>
        <ul>
          <li>Plein texte en français et en anglais, avec les accents et les fautes de frappe tolérés.</li>
          <li>Rapprochement phonétique : « kamelott » retrouve « Kaamelott ».</li>
          <li>Descriptions libres : « le mec qui fait une tête choquée » est rapproché des références marquées « choqué », « surpris », « incrédule ».</li>
          <li>Recherche par image : empreinte visuelle et lecture du texte incrusté.</li>
          <li>Recherche sémantique par vecteurs quand elle est activée, sans jamais remplacer les autres signaux.</li>
        </ul>
        <h2>Ce qu&apos;on promet, et ce qu&apos;on ne promet pas</h2>
        <p>Le catalogue ne contient pas « tout Internet ». Il grandit chaque jour grâce à l&apos;équipe, aux sources autorisées et aux propositions de la communauté. Quand une origine n&apos;est pas documentée, la fiche le dit. Quand les données manquent pour parler de tendance, on n&apos;affiche pas de chiffre.</p>
        <p>Il manque quelque chose ? <Link href="/proposer">Propose une référence</Link>.</p>
      </div>
    </div>
  );
}

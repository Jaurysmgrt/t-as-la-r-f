import type { Metadata } from "next";
import Link from "next/link";
import { ContactRef, LegalPage } from "@/components/LegalPage";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Conditions d'utilisation" };

const TOC: [string, string][] = [
  ["service", "Le service"],
  ["compte", "Ton compte"],
  ["contenus", "Ce que tu publies"],
  ["interdit", "Ce qui est interdit"],
  ["moderation", "Signalement et modération"],
  ["classement", "Comment les résultats sont classés"],
  ["pubs", "Publicité"],
  ["droits", "Droits d'auteur"],
  ["responsabilite", "Responsabilité"],
  ["fin", "Évolutions et litiges"],
];

export default function Page() {
  return (
    <LegalPage title="Conditions d'utilisation" intro="Les règles du jeu, sur le site comme dans l'application. Les utiliser, c'est les accepter." toc={TOC}>
      <h2 id="service">Le service</h2>
      <p>{LEGAL.site} est un moteur de recherche gratuit de memes et de références d&apos;Internet, édité par {LEGAL.editor} (voir les <Link href="/mentions-legales">mentions légales</Link>). Tu peux chercher, consulter, partager des liens et, avec un compte, garder des favoris, créer des collections et proposer des références. Le service est fourni tel quel : il peut évoluer, être interrompu pour maintenance ou fermer, et une fonction peut disparaître.</p>

      <h2 id="compte">Ton compte</h2>
      <ul>
        <li>Il faut avoir au moins {LEGAL.minAge} ans, ou l&apos;accord d&apos;un parent.</li>
        <li>Une adresse e-mail valide et un mot de passe qui n&apos;appartient qu&apos;à toi. Tu es responsable de ce qui se fait avec ton compte.</li>
        <li>Ton pseudo est public sur tes collections publiques : pas de pseudo injurieux ni d&apos;usurpation d&apos;identité.</li>
        <li>Tu peux <Link href="/supprimer-mon-compte">supprimer ton compte</Link> quand tu veux.</li>
      </ul>

      <h2 id="contenus">Ce que tu publies</h2>
      <p>En proposant une référence, un texte, une image ou une collection publique, tu garantis en avoir le droit, ou tu te contentes d&apos;indiquer un lien vers la source. Tu autorises {LEGAL.site} à l&apos;afficher, l&apos;adapter (recadrage, compression, correction d&apos;une fiche) et le diffuser sur le site et l&apos;application, gratuitement, pour la durée de la publication. Une proposition validée peut rester au catalogue après la suppression de ton compte, sans ton nom.</p>

      <h2 id="interdit">Ce qui est interdit</h2>
      <ul>
        <li>Les contenus illégaux : haine ou discrimination, apologie du terrorisme ou de crimes, harcèlement, menaces, pédocriminalité, atteinte à la vie privée ou au droit à l&apos;image.</li>
        <li>Les contenus sexuellement explicites ou choquants (violence réelle, mutilation).</li>
        <li>Viser une personne privée, publier ses coordonnées ou se moquer d&apos;elle en la rendant identifiable.</li>
        <li>Les fausses informations présentées comme vraies, le spam, la publicité déguisée.</li>
        <li>Contourner les limites techniques, aspirer le catalogue en masse ou perturber le service.</li>
      </ul>

      <h2 id="moderation">Signalement et modération</h2>
      <p>Chaque fiche a un bouton « Signaler ». Tu peux aussi écrire via <ContactRef topic="signalement" />. Un signalement utile précise le contenu visé, la raison pour laquelle il te semble illicite, ton nom et ton e-mail (sauf pour les contenus pédocriminels ou terroristes, que tu peux signaler anonymement). Les signalements graves passent en premier.</p>
      <p>Toutes les propositions sont relues avant publication. Quand on retire ou masque un contenu, ou qu&apos;on suspend un compte, on t&apos;explique pourquoi et sur quelle règle on s&apos;appuie, sauf si la loi l&apos;interdit. Tu peux contester une décision via <ContactRef topic="signalement" /> : une autre personne que celle qui a décidé la réexamine. Tu gardes la possibilité de saisir un organe de règlement extrajudiciaire agréé ou un tribunal. Un compte qui abuse de façon répétée, ou qui envoie des signalements manifestement infondés, peut être suspendu.</p>

      <h2 id="classement">Comment les résultats sont classés</h2>
      <p>Pour chaque recherche, le moteur compare ce que tu tapes au titre, aux répliques, aux surnoms, aux fautes de frappe courantes, aux émotions et aux situations associées à chaque référence, et à son sens général. Les références les plus proches passent en premier. À pertinence égale, on avance celles qui ont une image ou une vidéo, les plus drôles selon l&apos;équipe, et les plus consultées. Aucun résultat n&apos;est placé contre paiement. La page d&apos;accueil mélange chaque jour une sélection différente. Tu peux trier les résultats par date ou par popularité.</p>

      <h2 id="pubs">Publicité</h2>
      <p>Le site peut afficher des annonces pour rester gratuit. Elles sont toujours marquées « Sponsorisé » avec le nom de l&apos;annonceur, et séparées des résultats. Elles sont choisies selon la page (rubrique, langue), pas selon ton profil, sauf si tu acceptes la publicité personnalisée d&apos;une régie (voir la <Link href="/cookies">page cookies</Link>). Pour annoncer : <ContactRef topic="publicite" />.</p>

      <h2 id="droits">Droits d&apos;auteur</h2>
      <p>Les memes et médias référencés restent la propriété de leurs auteurs. Si tu les réutilises, c&apos;est sous ta responsabilité. Un ayant droit peut demander un retrait : voir <Link href="/droits">Droits d&apos;auteur et retrait</Link>.</p>

      <h2 id="responsabilite">Responsabilité</h2>
      <p>{LEGAL.site} héberge les contenus proposés par les utilisateurs au sens de l&apos;article 6 de la LCEN : il les retire promptement dès qu&apos;il a connaissance de leur caractère illicite. Les fiches sont rédigées avec soin mais peuvent contenir des erreurs. Les sites et lecteurs tiers vers lesquels on renvoie ont leurs propres règles.</p>

      <h2 id="fin">Évolutions et litiges</h2>
      <p>Ces conditions peuvent changer. En cas de changement important, on te prévient sur le site ou par e-mail si tu as un compte. Elles sont régies par le droit français. En cas de désaccord, écris d&apos;abord via <ContactRef /> pour trouver une solution à l&apos;amiable. À défaut, les tribunaux français sont compétents, sans te priver des règles plus protectrices de ton pays de résidence si tu es consommateur.</p>
    </LegalPage>
  );
}

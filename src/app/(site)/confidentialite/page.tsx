import type { Metadata } from "next";
import Link from "next/link";
import { ContactRef, LegalPage } from "@/components/LegalPage";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Politique de confidentialité" };

const TOC: [string, string][] = [
  ["responsable", "Qui est responsable"],
  ["donnees", "Ce qu'on collecte et pourquoi"],
  ["durees", "Combien de temps"],
  ["destinataires", "Qui y a accès"],
  ["transferts", "Hors de l'Union européenne"],
  ["droits", "Tes droits"],
  ["mineurs", "Âge minimum"],
  ["securite", "Sécurité"],
];

export default function Page() {
  return (
    <LegalPage title="Politique de confidentialité" intro="Le minimum de données, pour le minimum de temps. Voici exactement ce qu'on fait, sur le site comme dans l'application." toc={TOC}>
      <h2 id="responsable">Qui est responsable</h2>
      <p>Le responsable du traitement est {LEGAL.editor}, éditeur de {LEGAL.site} (voir les <Link href="/mentions-legales">mentions légales</Link>). Pour toute question sur tes données : <ContactRef topic="donnees" />.</p>

      <h2 id="donnees">Ce qu&apos;on collecte et pourquoi</h2>
      <div className="table-wrap">
        <table className="data">
          <thead><tr><th>Données</th><th>Pourquoi</th><th>Base légale (RGPD, art. 6)</th></tr></thead>
          <tbody>
            <tr><td>Recherches tapées, sans lien avec ton identité</td><td>Faire marcher et améliorer le moteur, repérer les tendances</td><td>Intérêt légitime</td></tr>
            <tr><td>Empreinte du jour (adresse IP + navigateur + clé secrète, non réversible)</td><td>Compter les vues, limiter les abus et la répétition des pubs</td><td>Intérêt légitime</td></tr>
            <tr><td>Image envoyée pour une recherche par image</td><td>Trouver la référence. Analysée puis jetée, jamais conservée</td><td>Exécution du service demandé</td></tr>
            <tr><td>Compte : e-mail, pseudo, mot de passe chiffré (Argon2id), profil facultatif</td><td>Créer et sécuriser ton compte</td><td>Contrat (conditions d&apos;utilisation)</td></tr>
            <tr><td>Favoris, collections, historique de recherche (désactivable)</td><td>Ta bibliothèque personnelle</td><td>Contrat</td></tr>
            <tr><td>Propositions de références, signalements</td><td>Enrichir et modérer le catalogue</td><td>Contrat et obligations légales (LCEN, DSA)</td></tr>
            <tr><td>Messages du formulaire de contact</td><td>Te répondre</td><td>Intérêt légitime ou obligation légale selon la demande</td></tr>
            <tr><td>Sessions et journal de sécurité (empreinte d&apos;IP, navigateur)</td><td>Te garder connecté, détecter les connexions suspectes</td><td>Intérêt légitime</td></tr>
          </tbody>
        </table>
      </div>
      <p>Pas de profilage, pas de revente, pas de publicité ciblée sans ton accord. Les suggestions « Pour toi » viennent uniquement des rubriques de tes favoris, et rien d&apos;autre.</p>

      <h2 id="durees">Combien de temps</h2>
      <ul>
        <li>Compte et bibliothèque : tant que le compte existe. Supprimés immédiatement quand tu le supprimes.</li>
        <li>Sessions : 30 jours sans activité.</li>
        <li>Journal des recherches anonymes : 6 mois.</li>
        <li>Événements d&apos;usage anonymes : 13 mois.</li>
        <li>Messages de contact : 1 an.</li>
        <li>Journal de modération et de sécurité : 2 ans, pour pouvoir répondre à une contestation ou à une autorité.</li>
      </ul>
      <p>Un nettoyage automatique tourne chaque jour pour appliquer ces durées.</p>

      <h2 id="destinataires">Qui y a accès</h2>
      <p>Seulement l&apos;éditeur et, pour la modération, les modérateurs du site. Des prestataires techniques traitent les données pour notre compte, sans pouvoir s&apos;en servir pour eux-mêmes :</p>
      <ul>
        <li><strong>{LEGAL.host.name}</strong> : hébergement du site et des serveurs.</li>
        <li><strong>{LEGAL.database.name}</strong> : base de données, sur des {LEGAL.database.region}.</li>
        <li><strong>Resend</strong>, si activé : envoi des e-mails de compte (confirmation, mot de passe oublié).</li>
      </ul>
      <p>Les plateformes dont on intègre les lecteurs (YouTube, TikTok, Instagram, GIPHY…) ne reçoivent rien de nous. Elles ne voient ta visite que si leur lecteur se charge, avec ton accord : voir la <Link href="/cookies">page cookies</Link>. On ne transmet des données à une autorité que sur demande légale.</p>

      <h2 id="transferts">Hors de l&apos;Union européenne</h2>
      <p>La base de données est en France. L&apos;hébergeur du site est une société américaine : quand un transfert vers les États-Unis a lieu, il est encadré par le cadre de protection des données UE–États-Unis (Data Privacy Framework) quand le prestataire y adhère, et sinon par les clauses contractuelles types de la Commission européenne.</p>

      <h2 id="droits">Tes droits</h2>
      <p>Tu peux accéder à tes données, les rectifier, les effacer, t&apos;opposer à un traitement, en limiter l&apos;usage et les récupérer dans un format lisible (articles 15 à 21 du RGPD). Tu peux aussi donner des directives sur leur sort après ton décès.</p>
      <ul>
        <li>Tout de suite, sans rien demander : <Link href="/moi/parametres">export JSON, modification du profil, arrêt de l&apos;historique</Link>, <Link href="/supprimer-mon-compte">suppression du compte</Link>.</li>
        <li>Pour le reste : <ContactRef topic="donnees" />. Réponse sous un mois.</li>
      </ul>
      <p>Si tu estimes que tes droits ne sont pas respectés, tu peux saisir la CNIL (<a href="https://www.cnil.fr/fr/plaintes" rel="noopener noreferrer">cnil.fr/plaintes</a>).</p>

      <h2 id="mineurs">Âge minimum</h2>
      <p>La recherche est ouverte à tous. Pour créer un compte, il faut avoir au moins {LEGAL.minAge} ans, ou l&apos;accord d&apos;un parent en dessous (article 45 de la loi Informatique et Libertés). Si on apprend qu&apos;un compte a été créé sans cet accord, il est supprimé.</p>

      <h2 id="securite">Sécurité</h2>
      <p>Connexion chiffrée (HTTPS), mots de passe hachés avec Argon2id, cookie de session illisible par les scripts, limitation des tentatives, double authentification pour l&apos;équipe, accès à la base restreint. En cas de fuite présentant un risque, on prévient la CNIL sous 72 heures et les personnes concernées.</p>
    </LegalPage>
  );
}

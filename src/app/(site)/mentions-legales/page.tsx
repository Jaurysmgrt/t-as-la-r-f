import type { Metadata } from "next";
import Link from "next/link";
import { ContactRef, LegalPage } from "@/components/LegalPage";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Mentions légales" };

export default function Page() {
  return (
    <LegalPage title="Mentions légales" intro="Qui édite le site et l'application, et qui les héberge.">
      <h2>Éditeur</h2>
      <p>
        {LEGAL.site} ({LEGAL.url.replace(/^https?:\/\//, "")}) et son application mobile sont édités par <strong>{LEGAL.editor}</strong>, {LEGAL.editorStatus}.
        {LEGAL.editorAddress ? <> Adresse : {LEGAL.editorAddress}.</> : <> Conformément à l&apos;article 6, III, 2 de la loi pour la confiance dans l&apos;économie numérique (LCEN), l&apos;éditeur non professionnel a communiqué ses coordonnées personnelles à l&apos;hébergeur et peut ne pas les publier ici.</>}
      </p>
      <p>Directeur de la publication : {LEGAL.editor}.</p>
      <p>Contact : <ContactRef />. C&apos;est aussi le point de contact unique pour les autorités et les utilisateurs au sens des articles 11 et 12 du règlement européen sur les services numériques (DSA). Langues acceptées : français et anglais.</p>

      <h2>Hébergement</h2>
      <p><strong>Site et serveurs applicatifs</strong> : {LEGAL.host.name}, {LEGAL.host.address} (<a href={LEGAL.host.site}>vercel.com</a>).</p>
      <p><strong>Base de données</strong> : {LEGAL.database.name}, {LEGAL.database.address} (<a href={LEGAL.database.site}>supabase.com</a>), sur des {LEGAL.database.region}.</p>

      <h2>Propriété intellectuelle</h2>
      <p>Le nom, le logo, la charte graphique, les textes des fiches rédigés pour le site et le code sont la propriété de l&apos;éditeur. Les memes, images, vidéos et extraits référencés restent la propriété de leurs auteurs et ayants droit : ils sont cités, intégrés via le lecteur officiel de leur plateforme, ou hébergés selon leur licence. Pour toute demande de retrait, voir <Link href="/droits">Droits d&apos;auteur et retrait</Link>.</p>

      <h2>Signaler un contenu illicite</h2>
      <p>Chaque fiche a un bouton « Signaler ». Tu peux aussi écrire via <ContactRef topic="signalement" /> en précisant l&apos;adresse du contenu, la raison pour laquelle il te semble illicite, ton nom et ton e-mail. Les signalements sont traités rapidement et la décision est motivée.</p>

      <h2>Données personnelles et cookies</h2>
      <p>Voir la <Link href="/confidentialite">politique de confidentialité</Link> et la <Link href="/cookies">page cookies</Link>. Les règles d&apos;usage sont dans les <Link href="/conditions">conditions d&apos;utilisation</Link>.</p>
    </LegalPage>
  );
}

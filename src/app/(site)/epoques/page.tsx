import type { Metadata } from "next";
import Link from "next/link";
import { RefCard } from "@/components/RefCard";
import { decadeLabel, eraTone } from "@/lib/format";
import { decadeSamples, decadesWithCounts } from "@/server/catalog/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Époques", description: "La frise des références d'Internet, décennie par décennie." };

const BLURB: Record<number, string> = {
  1920: "Cinéma muet et premiers dessins animés, recyclés en GIF un siècle plus tard.",
  1930: "Cartoons et films en noir et blanc devenus images de réaction.",
  1940: "Actualités filmées, affiches et cartoons de l'époque.",
  1950: "Télé naissante, publicités et films dont on garde une image culte.",
  1960: "Séries, dessins animés et musique pop qui reviennent en boucle.",
  1970: "Télé hertzienne, cinéma populaire : les répliques qu'on se transmet encore.",
  1980: "Clips, VHS et premières images réutilisées des décennies plus tard.",
  1990: "Marionnettes, sitcoms, anime : la matière première des memes à venir.",
  2000: "Forums, webcams, premiers YouTube : Internet invente ses propres références.",
  2010: "Réseaux sociaux, formats d'image à légender, GIF de réaction.",
  2020: "Vidéos courtes, formats éclairs, tendances mondiales en quelques heures.",
};

export default async function Epoques() {
  const decades = await decadesWithCounts();
  const samples = await Promise.all(decades.map((d) => decadeSamples(d.decade, 5)));
  return (
    <div className="container">
      <header className="page-head">
        <h1>Remonter le temps</h1>
        <p>Chaque référence est rangée selon l&apos;époque de sa source d&apos;origine, quand on la connaît.</p>
      </header>
      <ol className="frise">
        {decades.map((d, i) => (
          <li key={d.decade} data-tone={eraTone(d.decade)}>
            <Link href={`/epoques/${d.decade}`} className="frise-head">
              <span className="frise-year">{decadeLabel(d.decade)}</span>
              {BLURB[d.decade] && <span className="muted">{BLURB[d.decade]}</span>}
              <span className="small faint">{d.count} référence{d.count > 1 ? "s" : ""}</span>
            </Link>
            {samples[i].length > 0 && (
              <div className="frise-rail">
                {samples[i].map((r) => <RefCard key={r.id} r={r} />)}
              </div>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { decadesWithCounts } from "@/server/catalog/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Époques", description: "La frise des références d'Internet, décennie par décennie." };

const BLURB: Record<number, string> = {
  1970: "Télé hertzienne, cinéma populaire : les répliques qu'on se transmet encore.",
  1980: "Clips, VHS et premières images réutilisées des décennies plus tard.",
  1990: "Marionnettes, sitcoms, anime : la matière première des memes à venir.",
  2000: "Forums, webcams, premiers YouTube : Internet invente ses propres références.",
  2010: "Réseaux sociaux, formats d'image à légender, GIF de réaction.",
  2020: "Vidéos courtes, formats éclairs, tendances mondiales en quelques heures.",
};

export default async function Epoques() {
  const decades = await decadesWithCounts();
  return (
    <div className="container">
      <header className="page-head">
        <h1>Remonter le temps</h1>
        <p>Chaque référence est rangée selon l&apos;époque de sa source d&apos;origine, quand on la connaît.</p>
      </header>
      <ol style={{ listStyle: "none", padding: 0, marginTop: "var(--s-7)", display: "grid", gap: "var(--s-6)", borderLeft: "2px solid var(--ink)", paddingLeft: "var(--s-6)" }}>
        {decades.map((d) => (
          <li key={d.decade} style={{ position: "relative" }}>
            <span aria-hidden="true" style={{ position: "absolute", left: "calc(-1 * var(--s-6) - 8px)", top: 14, width: 14, height: 14, borderRadius: "50%", background: "var(--cobalt)" }} />
            <Link href={`/epoques/${d.decade}`} style={{ textDecoration: "none", display: "grid", gap: 6 }}>
              <span style={{ fontFamily: "var(--font-display)", fontSize: "var(--t-3xl)", fontWeight: 700, letterSpacing: "-0.03em" }}>{d.decade}s</span>
              <span className="muted">{BLURB[d.decade] ?? ""}</span>
              <span className="small faint">{d.count} référence{d.count > 1 ? "s" : ""}</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

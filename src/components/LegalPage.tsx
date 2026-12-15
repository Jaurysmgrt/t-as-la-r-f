import { LEGAL } from "@/lib/legal";

/** Gabarit commun des pages légales : titre, chapeau, sommaire, date de mise à jour. */
export function LegalPage({ title, intro, toc, children }: { title: string; intro: React.ReactNode; toc?: [string, string][]; children: React.ReactNode }) {
  return (
    <div className="container">
      <header className="page-head">
        <h1>{title}</h1>
        <p>{intro}</p>
      </header>
      <div className="legal">
        {toc && (
          <nav className="legal-toc" aria-label="Sommaire">
            <ol>{toc.map(([id, label]) => <li key={id}><a href={`#${id}`}>{label}</a></li>)}</ol>
          </nav>
        )}
        <div className="prose">
          {children}
          <p className="small faint">Mise à jour le {LEGAL.updatedAt}.</p>
        </div>
      </div>
    </div>
  );
}

/** Adresse de contact : l'e-mail public s'il est configuré, sinon le formulaire. */
export function ContactRef({ topic }: { topic?: string }) {
  const href = `/contact${topic ? `?sujet=${topic}` : ""}`;
  return LEGAL.contactEmail ? (
    <>
      <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a> ou le <a href={href}>formulaire de contact</a>
    </>
  ) : (
    <a href={href}>le formulaire de contact</a>
  );
}

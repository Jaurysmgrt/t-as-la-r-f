import Link from "next/link";

/** Une collection : son nom sur la carte du dessus, deux cartes décalées derrière pour l'effet de pile. */
export function CollectionCard({ id, title, samples, meta, href }: { id: string; title: string; samples: string[]; meta?: string; href?: string }) {
  return (
    <Link href={href ?? `/collections/${id}`} className="stack-card">
      <div className="pile" aria-hidden="true">
        <div />
        <div />
        <div><span className="pile-title">{title}</span></div>
      </div>
      <h3 className="sr-only">{title}</h3>
      {samples.length > 0 && <span className="small muted pile-samples">{samples.slice(0, 3).join(", ")}</span>}
      {meta && <span className="small faint">{meta}</span>}
    </Link>
  );
}

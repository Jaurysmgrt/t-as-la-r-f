import Link from "next/link";
import { runQualityScan, QUALITY_LABELS, type QualityKind } from "@/server/quality";
import { requireStudio } from "@/server/studio";

export const metadata = { title: "Qualité du catalogue" };

export default async function Quality({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  await requireStudio("catalog.edit", "/studio/qualite");
  const type = (await searchParams).type as QualityKind | undefined;
  const r = await runQualityScan({ checkLinks: false });
  const list = type ? r.issues.filter((i) => i.kind === type) : r.issues;
  return (
    <>
      <header className="studio-head">
        <div><h1>Qualité du catalogue</h1><p>Calculé à l&apos;ouverture de la page. Les liens morts sont vérifiés par l&apos;automatisation « Contrôler la qualité » (liens testés au plus une fois par semaine).</p></div>
      </header>
      <div className="kpis">
        <Link href="/studio/qualite" className="kpi"><b>{r.total}</b><span>Tous les points</span></Link>
        {(Object.keys(QUALITY_LABELS) as QualityKind[]).map((k) => (
          <Link key={k} href={`?type=${k}`} className={`kpi ${["possible_duplicate", "dead_link", "missing_file"].includes(k) ? "warn" : ""}`}>
            <b>{r.byKind[k] ?? 0}</b><span>{QUALITY_LABELS[k]}</span>
          </Link>
        ))}
      </div>
      <div className="table-wrap" style={{ marginTop: 14 }}>
        <table className="data">
          <thead><tr><th>Référence</th><th>Point</th><th>Détail</th></tr></thead>
          <tbody>
            {list.slice(0, 300).map((i, n) => (
              <tr key={n}><td><Link href={`/studio/catalogue/${i.ref_id}`}>{i.title}</Link></td><td>{QUALITY_LABELS[i.kind]}</td><td className="small faint">{i.detail}</td></tr>
            ))}
            {!list.length && <tr><td colSpan={3} className="muted">Rien à corriger ici.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}

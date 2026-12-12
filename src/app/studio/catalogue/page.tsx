import Link from "next/link";
import { BulkBar, SelectAll } from "../widgets";
import { db } from "@/server/db";
import { normalize } from "@/server/search/text";
import { requireStudio } from "@/server/studio";
import { formatDate, MEDIA_LABELS } from "@/lib/format";

export const metadata = { title: "Catalogue" };

const STATUS: Record<string, [string, string]> = {
  published: ["Publiée", "ok"], draft: ["Brouillon", "info"], pending: ["En attente", "warn"], rejected: ["Refusée", "err"], archived: ["Archivée", ""],
};
const ORIGIN: Record<string, string> = { confirmed: "Documentée", estimated: "Estimée", unknown: "Inconnue" };

export default async function Catalogue({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStudio("catalog.edit", "/studio/catalogue");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? 1) || 1);
  const q = (sp.q ?? "").slice(0, 100);
  const params: unknown[] = [];
  const p = (v: unknown) => (params.push(v), `$${params.length}`);
  const where: string[] = ["true"];
  if (q) where.push(`(f_unaccent(lower(r.title)) LIKE ${p(`%${normalize(q)}%`)} OR r.search_text LIKE ${p(`%${normalize(q)}%`)} OR r.slug = ${p(q)})`);
  if (sp.statut && STATUS[sp.statut]) where.push(`r.moderation_status = ${p(sp.statut)}`);
  if (sp.type && ["image", "gif", "video", "text"].includes(sp.type)) where.push(`r.media_type = ${p(sp.type)}`);
  if (sp.media === "sans") where.push("r.primary_media_id IS NULL");
  if (sp.media === "avec") where.push("r.primary_media_id IS NOT NULL");
  if (sp.origine && ORIGIN[sp.origine]) where.push(`r.origin_status = ${p(sp.origine)}`);
  const order = sp.tri === "vues" ? "r.views DESC" : sp.tri === "titre" ? "r.title" : "r.updated_at DESC";
  const rows = await db().unsafe(
    `SELECT r.id, r.slug, r.title, r.moderation_status, r.media_type, r.origin_status, r.views, r.updated_at, r.primary_media_id IS NOT NULL AS has_media,
       (SELECT count(*) FROM ref_terms t WHERE t.ref_id = r.id)::int AS terms, count(*) OVER ()::int AS total
     FROM refs r WHERE ${where.join(" AND ")} ORDER BY ${order} LIMIT 50 OFFSET ${(page - 1) * 50}`,
    params as never[],
  );
  const total = rows[0]?.total ?? 0;
  const qs = (patch: Record<string, string | number | undefined>) => {
    const u = new URLSearchParams(Object.entries({ ...sp, ...patch }).filter(([, v]) => v !== undefined && v !== "") as [string, string][]);
    return `?${u}`;
  };
  return (
    <>
      <header className="studio-head">
        <div><h1>Catalogue</h1><p>{total} référence{total > 1 ? "s" : ""} pour ces filtres.</p></div>
        <Link className="btn btn-primary" href="/studio/catalogue/nouveau">Ajouter une référence</Link>
      </header>
      <form className="toolbar" method="get">
        <div className="field"><label htmlFor="q">Recherche</label><input id="q" name="q" className="input" defaultValue={q} placeholder="Titre, alias, identifiant…" /></div>
        <div className="field"><label htmlFor="statut">Statut</label>
          <select id="statut" name="statut" className="select" defaultValue={sp.statut ?? ""}><option value="">Tous</option>{Object.entries(STATUS).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</select></div>
        <div className="field"><label htmlFor="type">Format</label>
          <select id="type" name="type" className="select" defaultValue={sp.type ?? ""}><option value="">Tous</option>{Object.entries(MEDIA_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
        <div className="field"><label htmlFor="media">Média</label>
          <select id="media" name="media" className="select" defaultValue={sp.media ?? ""}><option value="">Peu importe</option><option value="avec">Avec média</option><option value="sans">Sans média</option></select></div>
        <div className="field"><label htmlFor="origine">Origine</label>
          <select id="origine" name="origine" className="select" defaultValue={sp.origine ?? ""}><option value="">Toutes</option>{Object.entries(ORIGIN).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
        <div className="field"><label htmlFor="tri">Tri</label>
          <select id="tri" name="tri" className="select" defaultValue={sp.tri ?? ""}><option value="">Dernière modif.</option><option value="vues">Vues</option><option value="titre">Titre</option></select></div>
        <button className="btn">Filtrer</button>
      </form>
      <div style={{ marginBottom: 10 }}><BulkBar formId="cat-form" /></div>
      <form id="cat-form" className="table-wrap">
        <table className="data">
          <thead><tr><th><SelectAll formId="cat-form" /></th><th>Titre</th><th>Statut</th><th>Format</th><th>Média</th><th>Origine</th><th className="num">Termes</th><th className="num">Vues</th><th>Modifiée</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td><input type="checkbox" name="sel" value={r.id} aria-label={`Sélectionner ${r.title}`} /></td>
                <td><Link href={`/studio/catalogue/${r.id}`}><strong>{r.title}</strong></Link><br /><span className="faint small">{r.slug}</span></td>
                <td><span className={`status ${STATUS[r.moderation_status][1]}`}>{STATUS[r.moderation_status][0]}</span></td>
                <td>{MEDIA_LABELS[r.media_type]}</td>
                <td>{r.has_media ? "Oui" : <span className="faint">Non</span>}</td>
                <td>{ORIGIN[r.origin_status]}</td>
                <td className="num">{r.terms}</td>
                <td className="num">{r.views}</td>
                <td className="faint">{formatDate(r.updated_at)}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={9} className="muted">Aucune référence ne correspond.</td></tr>}
          </tbody>
        </table>
      </form>
      {total > 50 && (
        <nav className="pager">
          {page > 1 && <Link className="btn" href={qs({ page: page - 1 })}>Précédente</Link>}
          <span className="btn btn-ghost">{page} / {Math.ceil(total / 50)}</span>
          {page * 50 < total && <Link className="btn" href={qs({ page: page + 1 })}>Suivante</Link>}
        </nav>
      )}
    </>
  );
}

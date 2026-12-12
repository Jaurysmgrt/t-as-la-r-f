import Link from "next/link";
import { ActButton, ActForm } from "../widgets";
import { addEditorialSlot, deleteEditorialCollection, removeEditorialSlot, saveEditorialCollection, setSetting } from "../actions";
import { getSetting } from "@/server/ads";
import { db } from "@/server/db";
import { requireStudio } from "@/server/studio";
import { formatDateTime } from "@/lib/format";

export const metadata = { title: "Éditorial" };
const ZONES: Record<string, string> = { home_picks: "Accueil — La sélection", home_hero: "Accueil — Haut de page", home_collections: "Accueil — Collections", explore_banner: "Explorer — Bannière" };

export default async function Editorial({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  await requireStudio("editorial.manage", "/studio/editorial");
  const editId = (await searchParams).edit;
  const slots = await db()<{ id: number; zone: string; headline: string | null; starts_at: Date | null; ends_at: Date | null; title: string | null; slug: string | null; live: boolean }[]>`
    SELECT s.id, s.zone, s.headline, s.starts_at, s.ends_at, r.title, r.slug, (coalesce(s.starts_at <= now(), true) AND coalesce(s.ends_at > now(), true)) AS live FROM editorial_slots s LEFT JOIN refs r ON r.id = s.ref_id ORDER BY s.zone, s.position`;
  const colls = await db()<{ id: string; title: string; description: string | null; is_sticker_pack: boolean; slugs: string[] }[]>`
    SELECT c.id, c.title, c.description, c.is_sticker_pack, coalesce(array_agg(r.slug ORDER BY i.position) FILTER (WHERE r.id IS NOT NULL), '{}') AS slugs
    FROM collections c LEFT JOIN collection_items i ON i.collection_id = c.id LEFT JOIN refs r ON r.id = i.ref_id
    WHERE c.is_editorial GROUP BY c.id ORDER BY c.updated_at DESC`;
  const editing = colls.find((c) => c.id === editId);
  const contribOpen = await getSetting("contributions_open", true);
  return (
    <>
      <header className="studio-head"><div><h1>Éditorial</h1><p>Ce qui apparaît sur l&apos;accueil et dans l&apos;exploration, avec programmation par dates.</p></div></header>
      <div className="panels" style={{ marginTop: 0 }}>
        <section className="panel">
          <h2>Mises en avant</h2>
          {slots.length ? (
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 8 }} className="small">
              {slots.map((s) => {
                const live = s.live;
                return (
                  <li key={s.id} style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                    <span>
                      <span className={`status ${live ? "ok" : "info"}`}>{live ? "En ligne" : "Programmée"}</span> {ZONES[s.zone]} · <Link href={`/ref/${s.slug}`}>{s.title}</Link>
                      {(s.starts_at || s.ends_at) && <span className="faint"> · {s.starts_at ? formatDateTime(s.starts_at) : "maintenant"} → {s.ends_at ? formatDateTime(s.ends_at) : "sans fin"}</span>}
                    </span>
                    <ActButton action={removeEditorialSlot.bind(null, s.id)} label="Retirer" className="btn btn-sm btn-ghost" />
                  </li>
                );
              })}
            </ul>
          ) : <p className="small muted">Aucune mise en avant : l&apos;accueil affiche alors les nouveautés et la ref du jour.</p>}
          <ActForm action={addEditorialSlot} reset>
            <div className="form-grid">
              <select name="zone" className="select" aria-label="Emplacement">{Object.entries(ZONES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
              <input name="target" className="input" placeholder="Identifiant de page (ex. this-is-fine)" required aria-label="Référence" />
              <div className="field"><label htmlFor="sa">Début</label><input id="sa" name="starts_at" type="datetime-local" className="input" /></div>
              <div className="field"><label htmlFor="ea">Fin</label><input id="ea" name="ends_at" type="datetime-local" className="input" /></div>
            </div>
            <input name="headline" className="input" placeholder="Accroche (facultatif)" aria-label="Accroche" />
            <button className="btn btn-primary">Programmer</button>
          </ActForm>
        </section>
        <section className="panel">
          <h2>{editing ? `Modifier « ${editing.title} »` : "Nouvelle collection éditoriale"}</h2>
          <ActForm action={saveEditorialCollection} reset={!editing} key={editing?.id ?? "new"}>
            {editing && <input type="hidden" name="id" value={editing.id} />}
            <input name="title" className="input" placeholder="Titre" defaultValue={editing?.title} required aria-label="Titre" />
            <textarea name="description" className="textarea" placeholder="Description" defaultValue={editing?.description ?? ""} aria-label="Description" style={{ minHeight: 60 }} />
            <textarea name="refs" className="textarea" placeholder="Identifiants de page, un par ligne, dans l'ordre" defaultValue={editing?.slugs.join("\n")} aria-label="Références" />
            <label className="check"><input type="checkbox" name="sticker" defaultChecked={editing?.is_sticker_pack} /> Pack de stickers</label>
            <button className="btn btn-primary">Enregistrer</button>
          </ActForm>
          <h2>Collections éditoriales</h2>
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 6 }} className="small">
            {colls.map((c) => (
              <li key={c.id} style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <span><Link href={`/collections/${c.id}`}>{c.title}</Link> <span className="faint">· {c.slugs.length} réf.{c.is_sticker_pack ? " · stickers" : ""}</span></span>
                <span style={{ display: "flex", gap: 4 }}>
                  <Link className="btn btn-sm btn-ghost" href={`?edit=${c.id}`}>Modifier</Link>
                  <ActButton action={deleteEditorialCollection.bind(null, c.id)} label="Supprimer" className="btn btn-sm btn-ghost btn-danger" confirm={`Supprimer « ${c.title} » ?`} />
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section className="panel">
          <h2>Propositions de la communauté</h2>
          <p className="small muted">Actuellement {contribOpen ? "ouvertes" : "fermées"}.</p>
          <ActButton action={setSetting.bind(null, "contributions_open", !contribOpen)} label={contribOpen ? "Fermer temporairement" : "Rouvrir les propositions"} />
        </section>
      </div>
    </>
  );
}

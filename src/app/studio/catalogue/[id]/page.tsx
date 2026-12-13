import "@/server/heavy/ai-runtime";
import "@/server/heavy/media-runtime";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActButton, ActForm } from "../../widgets";
import { addRefSource, addRelation, clearPrimaryMedia, deleteRef, removeGalleryMedia, removeRefSource, removeRelation, saveTranscript, transcribeNow, uploadRefMedia } from "../../actions";
import { db } from "@/server/db";
import { can } from "@/server/permissions";
import { requireStudio } from "@/server/studio";
import { formatDateTime, mediaUrl, RELATION_LABELS } from "@/lib/format";
import { RefEditor } from "../RefEditor";

export const metadata = { title: "Modifier la référence" };

export default async function EditRef({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireStudio("catalog.edit", `/studio/catalogue/${id}`);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const sql = db();
  const [r] = await sql<Record<string, unknown>[]>`SELECT r.*, m.kind AS media_kind, m.width, m.height, m.bytes, m.ocr_text FROM refs r LEFT JOIN media m ON m.id = r.primary_media_id WHERE r.id = ${id}`;
  if (!r) notFound();
  const [terms, cats, allCats, sources, rels, gallery, transcript, history] = await Promise.all([
    sql<{ term: string; kind: string }[]>`SELECT term, kind FROM ref_terms WHERE ref_id = ${id} ORDER BY id`,
    sql<{ category_id: number }[]>`SELECT category_id FROM ref_categories WHERE ref_id = ${id}`,
    sql<{ id: number; name: string }[]>`SELECT id, name FROM categories ORDER BY position`,
    sql<{ id: string; url: string; label: string | null; kind: string; license: string | null; verified: boolean; last_status: number | null }[]>`SELECT id, url, label, kind, license, verified, last_status FROM ref_sources WHERE ref_id = ${id} ORDER BY created_at`,
    sql<{ from_id: string; to_id: string; kind: string; title: string; slug: string; dir: string }[]>`
      SELECT x.from_id, x.to_id, x.kind, r2.title, r2.slug, 'out' AS dir FROM ref_relations x JOIN refs r2 ON r2.id = x.to_id WHERE x.from_id = ${id}
      UNION ALL SELECT x.from_id, x.to_id, x.kind, r2.title, r2.slug, 'in' FROM ref_relations x JOIN refs r2 ON r2.id = x.from_id WHERE x.to_id = ${id}`,
    sql<{ media_id: string; label: string | null; kind: string }[]>`SELECT rm.media_id, rm.label, m.kind FROM ref_media rm JOIN media m ON m.id = rm.media_id WHERE rm.ref_id = ${id} ORDER BY rm.position`,
    sql<{ start_ms: number | null; text: string; source: string }[]>`SELECT start_ms, text, source FROM transcripts WHERE ref_id = ${id} ORDER BY start_ms NULLS LAST, id`,
    sql<{ action: string; created_at: Date; username: string | null }[]>`SELECT a.action, a.created_at, u.username FROM audit_log a LEFT JOIN users u ON u.id = a.actor_id WHERE a.target_type = 'ref' AND a.target_id = ${id} ORDER BY a.created_at DESC LIMIT 15`,
  ]);
  const by = (k: string) => terms.filter((t) => t.kind === k).map((t) => t.term).join("\n");
  const s = (k: string) => (r[k] == null ? "" : String(r[k]));
  const transcriptText = transcript.filter((t) => t.source !== "ocr").map((t) => `${t.start_ms != null ? (t.start_ms / 1000).toFixed(1) + " " : ""}${t.text}`).join("\n");

  return (
    <>
      <header className="studio-head">
        <div>
          <Link href="/studio/catalogue" className="small">Catalogue</Link>
          <h1>{s("title")}</h1>
          <p>Vues : {s("views")} · Partages : {s("shares")} · Créée le {formatDateTime(r.created_at as Date)}</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Link className="btn" href={`/ref/${s("slug")}`} target="_blank">Voir la fiche</Link>
        </div>
      </header>

      <RefEditor
        categories={allCats}
        initial={{
          id, title: s("title"), slug: s("slug"), description: s("description"), context: s("context"), media_type: s("media_type"), language: s("language"),
          origin_label: s("origin_label"), origin_platform: s("origin_platform"), origin_country: s("origin_country"), era_start: s("era_start"), era_end: s("era_end"),
          origin_status: s("origin_status"), metadata_status: s("metadata_status"), moderation_status: s("moderation_status"), rights_status: s("rights_status"),
          license: s("license"), external_url: s("external_url"), embed_url: s("embed_url"), is_sticker: !!r.is_sticker, sensitive: !!r.sensitive,
          terms: Object.fromEntries(["alias", "quote", "misspelling", "work", "character", "person", "emotion", "situation", "keyword"].map((k) => [k, by(k)])),
          categories: cats.map((c) => c.category_id),
        }}
      />

      <div className="panels">
        <section className="panel">
          <h2>Média principal</h2>
          {r.primary_media_id ? (
            <>
              {r.media_kind === "video" ? (
                <video src={mediaUrl(String(r.primary_media_id), "original")} poster={mediaUrl(String(r.primary_media_id), "poster")} controls style={{ borderRadius: 10, maxHeight: 260 }} />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={mediaUrl(String(r.primary_media_id), "thumb")} alt="" style={{ borderRadius: 10, maxHeight: 260, objectFit: "contain" }} />
              )}
              <p className="small muted">{String(r.media_kind)} · {String(r.width)}×{String(r.height)} · {Math.round(Number(r.bytes) / 1024)} Ko</p>
              {r.ocr_text ? <p className="small">Texte détecté : « {String(r.ocr_text).slice(0, 200)} »</p> : null}
              <ActButton action={clearPrimaryMedia.bind(null, id)} label="Retirer le média principal" className="btn btn-sm btn-danger" confirm="Retirer le média principal de cette fiche ?" />
            </>
          ) : <p className="small muted">Aucun média. Vérifie les droits avant d&apos;ajouter un fichier.</p>}
          <ActForm action={uploadRefMedia.bind(null, id)} reset>
            <div className="field"><label htmlFor="file">Fichier (image, GIF, MP4/WebM)</label><input id="file" name="file" type="file" className="input" accept="image/*,video/mp4,video/webm" required /></div>
            <div style={{ display: "flex", gap: 12 }}>
              <label className="check"><input type="radio" name="as" value="primary" defaultChecked /> Média principal</label>
              <label className="check"><input type="radio" name="as" value="gallery" /> Variante visuelle</label>
            </div>
            <input name="label" className="input" placeholder="Libellé de la variante (facultatif)" />
            <button className="btn btn-primary">Téléverser</button>
          </ActForm>
          {gallery.length > 0 && (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {gallery.map((g) => (
                <div key={g.media_id} style={{ display: "grid", gap: 4, width: 120 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={mediaUrl(g.media_id, "thumb")} alt={g.label ?? ""} style={{ borderRadius: 8 }} />
                  <span className="small faint">{g.label ?? g.kind}</span>
                  <ActButton action={removeGalleryMedia.bind(null, id, g.media_id)} label="Retirer" className="btn btn-sm btn-ghost" />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="panel">
          <h2>Sources et provenance</h2>
          {sources.length ? (
            <ul className="small" style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 6 }}>
              {sources.map((so) => (
                <li key={so.id}>
                  <a href={so.url} target="_blank" rel="noopener noreferrer">{so.label ?? so.url}</a> · {so.kind}{so.license ? ` · ${so.license}` : ""}{so.verified ? " · vérifiée" : ""}
                  {so.last_status != null && (so.last_status === 0 || so.last_status >= 400) && <span className="status err"> lien mort ({so.last_status || "injoignable"})</span>}{" "}
                  <ActButton action={removeRefSource.bind(null, so.id)} label="Retirer" className="btn btn-sm btn-ghost" />
                </li>
              ))}
            </ul>
          ) : <p className="small muted">Aucune source.</p>}
          <ActForm action={addRefSource.bind(null, id)} reset>
            <input name="url" type="url" className="input" placeholder="https://…" required aria-label="Adresse de la source" />
            <div className="form-grid">
              <input name="label" className="input" placeholder="Libellé" aria-label="Libellé" />
              <select name="kind" className="select" aria-label="Type de source" defaultValue="reference">
                <option value="original">Source originale</option><option value="reference">Référence</option><option value="archive">Archive</option><option value="license">Licence</option><option value="article">Article</option>
              </select>
              <input name="license" className="input" placeholder="Licence" aria-label="Licence" />
              <input name="attribution" className="input" placeholder="Attribution" aria-label="Attribution" />
            </div>
            <label className="check"><input type="checkbox" name="verified" /> Source vérifiée</label>
            <button className="btn">Ajouter la source</button>
          </ActForm>
        </section>

        <section className="panel">
          <h2>Variantes et liens</h2>
          {rels.length ? (
            <ul className="small" style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 6 }}>
              {rels.map((x) => (
                <li key={`${x.from_id}${x.to_id}${x.kind}`}>
                  {RELATION_LABELS[x.kind]} {x.dir === "in" ? "de" : "→"} <Link href={`/studio/catalogue/${x.dir === "out" ? x.to_id : x.from_id}`}>{x.title}</Link>{" "}
                  <ActButton action={removeRelation.bind(null, x.from_id, x.to_id, x.kind)} label="Retirer" className="btn btn-sm btn-ghost" />
                </li>
              ))}
            </ul>
          ) : <p className="small muted">Aucun lien.</p>}
          <ActForm action={addRelation.bind(null, id)} reset>
            <div className="form-grid">
              <select name="kind" className="select" aria-label="Type de lien" defaultValue="variant">
                {Object.entries(RELATION_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
              <input name="target" className="input" placeholder="Identifiant de page cible" required aria-label="Référence cible" />
            </div>
            <input name="note" className="input" placeholder="Note (facultatif)" aria-label="Note" />
            <button className="btn">Lier</button>
          </ActForm>
        </section>

        <section className="panel">
          <h2>Transcription / sous-titres</h2>
          {r.media_kind === "video" && (
            <ActButton action={transcribeNow.bind(null, id)} label="Transcrire automatiquement (IA locale, gratuite)" className="btn btn-sm btn-primary" />
          )}
          <p className="small muted">Une ligne par réplique. Préfixe facultatif en secondes ou mm:ss (ex. « 1:02.5 C&apos;est pas faux »). Le texte est indexé par la recherche.</p>
          <ActForm action={saveTranscript.bind(null, id)}>
            <textarea name="transcript" className="textarea" defaultValue={transcriptText} style={{ minHeight: 140 }} aria-label="Transcription" />
            <select name="source" className="select" defaultValue="manual" aria-label="Origine de la transcription">
              <option value="manual">Saisie manuelle</option><option value="subtitles">Sous-titres</option><option value="asr">Transcription automatique</option>
            </select>
            <button className="btn">Enregistrer la transcription</button>
          </ActForm>
        </section>

        <section className="panel">
          <h2>Historique</h2>
          {history.length ? (
            <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>{history.map((h, i) => <li key={i}>{formatDateTime(h.created_at)} · @{h.username ?? "système"} · {h.action}</li>)}</ul>
          ) : <p className="small muted">Aucune modification journalisée.</p>}
          {can(user.role, "catalog.delete") && (
            <ActButton action={deleteRef.bind(null, id)} label="Supprimer définitivement" className="btn btn-sm btn-danger" confirm="Suppression définitive : fiche, termes, liens et statistiques. Préfère l'archivage si tu as un doute. Continuer ?" redirectTo="/studio/catalogue" />
          )}
        </section>
      </div>
    </>
  );
}

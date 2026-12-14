import { ActButton, ActForm } from "../widgets";
import { addAdvertiser, addCampaign, setCampaignStatus, setSetting } from "../actions";
import { getSetting } from "@/server/ads";
import { db } from "@/server/db";
import { requireStudio } from "@/server/studio";
import { formatDate, formatNumber } from "@/lib/format";

export const metadata = { title: "Publicités" };
const PLACEMENTS: Record<string, string> = { feed: "Vignette dans les murs (accueil, rayons)", search_results: "Vignette dans les résultats de recherche", ref_page: "Encart sur la fiche d'une réf", explore_feed: "Fil Explorer", home_editorial: "Accueil, bloc éditorial (ancien)" };
const ST: Record<string, [string, string]> = { draft: ["Brouillon", "info"], active: ["Active", "ok"], paused: ["En pause", "warn"], ended: ["Terminée", ""] };

export default async function Ads() {
  await requireStudio("ads.manage", "/studio/publicites");
  const enabled = await getSetting("ads_enabled", false);
  const advertisers = await db()<{ id: number; name: string; contact_email: string | null }[]>`SELECT id, name, contact_email FROM advertisers ORDER BY name`;
  const campaigns = await db()<{ id: number; name: string; advertiser: string; placement: string; status: string; starts_at: Date | null; ends_at: Date | null; budget_cents: number | null; frequency_cap: number; impressions: number; clicks: number; targeting: Record<string, string[]> }[]>`
    SELECT c.id, c.name, a.name AS advertiser, c.placement, c.status, c.starts_at, c.ends_at, c.budget_cents, c.frequency_cap, c.targeting,
      (SELECT count(*) FROM ad_events e WHERE e.campaign_id = c.id AND e.kind = 'impression')::int AS impressions,
      (SELECT count(*) FROM ad_events e WHERE e.campaign_id = c.id AND e.kind = 'click')::int AS clicks
    FROM ad_campaigns c JOIN advertisers a ON a.id = c.advertiser_id ORDER BY c.created_at DESC`;
  return (
    <>
      <header className="studio-head">
        <div>
          <h1>Publicités</h1>
          <p>Architecture prête, désactivée par défaut. Chaque emplacement est étiqueté « Sponsorisé ». Ciblage limité à la langue et au rayon de la page, sans donnée personnelle ni cookie.</p>
        </div>
        <ActButton action={setSetting.bind(null, "ads_enabled", !enabled)} label={enabled ? "Désactiver la publicité sur le site" : "Activer la publicité sur le site"} className={`btn ${enabled ? "btn-danger" : "btn-primary"}`} confirm={enabled ? undefined : "Les campagnes actives commenceront à s'afficher. Continuer ?"} />
      </header>
      <p className="callout" style={{ marginBottom: 14 }}>État global : <strong>{enabled ? "activée" : "désactivée"}</strong>. Une campagne ne s&apos;affiche que si la publicité est activée et la campagne « Active » dans ses dates.</p>
      <div className="table-wrap">
        <table className="data">
          <thead><tr><th>Campagne</th><th>Emplacement</th><th>Statut</th><th>Dates</th><th className="num">Budget</th><th className="num">Affichages</th><th className="num">Clics</th><th className="num">Taux</th><th></th></tr></thead>
          <tbody>
            {campaigns.map((c) => (
              <tr key={c.id}>
                <td><strong>{c.name}</strong><br /><span className="small faint">{c.advertiser} · plafond {c.frequency_cap}/jour{c.targeting.languages ? ` · ${c.targeting.languages.join(",")}` : ""}{c.targeting.categories ? ` · ${c.targeting.categories.join(",")}` : ""}</span></td>
                <td>{PLACEMENTS[c.placement]}</td>
                <td><span className={`status ${ST[c.status][1]}`}>{ST[c.status][0]}</span></td>
                <td className="small">{c.starts_at ? formatDate(c.starts_at) : "—"} → {c.ends_at ? formatDate(c.ends_at) : "—"}</td>
                <td className="num">{c.budget_cents != null ? `${formatNumber(c.budget_cents / 100)} €` : "—"}</td>
                <td className="num">{formatNumber(c.impressions)}</td>
                <td className="num">{formatNumber(c.clicks)}</td>
                <td className="num">{c.impressions ? `${((c.clicks / c.impressions) * 100).toFixed(1)} %` : "—"}</td>
                <td style={{ whiteSpace: "nowrap" }}>
                  {c.status !== "active" && <ActButton action={setCampaignStatus.bind(null, c.id, "active")} label="Activer" />}{" "}
                  {c.status === "active" && <ActButton action={setCampaignStatus.bind(null, c.id, "paused")} label="Pause" />}{" "}
                  {c.status !== "ended" && <ActButton action={setCampaignStatus.bind(null, c.id, "ended")} label="Terminer" className="btn btn-sm btn-ghost" />}
                </td>
              </tr>
            ))}
            {!campaigns.length && <tr><td colSpan={9} className="muted">Aucune campagne.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="panels">
        <section className="panel">
          <h2>Nouvelle campagne</h2>
          {advertisers.length ? (
            <ActForm action={addCampaign} reset>
              <div className="form-grid">
                <select name="advertiser_id" className="select" aria-label="Annonceur">{advertisers.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
                <input name="name" className="input" placeholder="Nom de la campagne" required aria-label="Nom" />
                <select name="placement" className="select" aria-label="Emplacement">{Object.entries(PLACEMENTS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
                <select name="format" className="select" aria-label="Format"><option value="card">Carte</option><option value="banner">Bannière</option></select>
              </div>
              <input name="headline" className="input" placeholder="Titre de l'annonce" required aria-label="Titre de l'annonce" maxLength={90} />
              <input name="body" className="input" placeholder="Texte (facultatif)" aria-label="Texte" maxLength={200} />
              <input name="url" type="url" className="input" placeholder="https://destination" required aria-label="Destination" />
              <div className="form-grid">
                <div className="field"><label htmlFor="cs">Début</label><input id="cs" name="starts_at" type="date" className="input" /></div>
                <div className="field"><label htmlFor="ce">Fin</label><input id="ce" name="ends_at" type="date" className="input" /></div>
                <div className="field"><label htmlFor="cb">Budget (€)</label><input id="cb" name="budget" type="number" min={0} step="0.01" className="input" /></div>
                <div className="field"><label htmlFor="cf">Plafond / visiteur / jour</label><input id="cf" name="frequency_cap" type="number" min={1} max={50} defaultValue={3} className="input" /></div>
                <input name="languages" className="input" placeholder="Langues (fr,en)" aria-label="Langues ciblées" />
                <input name="categories" className="input" placeholder="Rayons (reactions,sport)" aria-label="Rayons ciblés" />
              </div>
              <button className="btn btn-primary">Créer en brouillon</button>
            </ActForm>
          ) : <p className="small muted">Ajoute d&apos;abord un annonceur.</p>}
        </section>
        <section className="panel">
          <h2>Annonceurs</h2>
          <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>{advertisers.map((a) => <li key={a.id}>{a.name}{a.contact_email ? ` · ${a.contact_email}` : ""}</li>)}</ul>
          <ActForm action={addAdvertiser} reset>
            <input name="name" className="input" placeholder="Nom" required aria-label="Nom de l'annonceur" />
            <input name="email" type="email" className="input" placeholder="Contact (e-mail)" aria-label="E-mail" />
            <input name="notes" className="input" placeholder="Notes" aria-label="Notes" />
            <button className="btn">Ajouter</button>
          </ActForm>
        </section>
      </div>
    </>
  );
}

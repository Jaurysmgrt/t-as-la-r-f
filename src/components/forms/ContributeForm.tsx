"use client";

import Link from "next/link";
import { useActionState } from "react";
import { submitContribution, type FormState } from "@/app/actions/contribute";

export function ContributeForm({ initialTitle, targetRef }: { initialTitle: string; targetRef: string }) {
  const [s, action, pending] = useActionState<FormState, FormData>(submitContribution, null);
  const err = (f: string) => (s && !s.ok ? s.fields?.[f] : undefined);
  if (s?.ok) {
    return (
      <div className="empty" style={{ marginTop: "var(--s-6)" }}>
        <h3>Merci !</h3>
        <p>{s.message}</p>
        <div style={{ display: "flex", gap: 8 }}>
          <Link className="btn" href="/moi/contributions">Mes contributions</Link>
          <Link className="btn btn-primary" href="/proposer">Proposer une autre</Link>
        </div>
      </div>
    );
  }
  return (
    <form action={action} className="stack" style={{ maxWidth: 680, marginTop: "var(--s-6)" }}>
      <input type="hidden" name="target_ref" value={targetRef} />
      {targetRef && <p className="callout">Tu complètes la fiche existante « {targetRef} ».</p>}
      <div className="field">
        <label htmlFor="title">Nom ou réplique la plus connue</label>
        <input id="title" name="title" className="input" defaultValue={initialTitle} required maxLength={120} aria-invalid={!!err("title")} />
        {err("title") && <span className="form-error">{err("title")}</span>}
      </div>
      <div className="field">
        <label htmlFor="description">Ce qu&apos;on y voit</label>
        <textarea id="description" name="description" className="textarea" required maxLength={1500} placeholder="Un homme regarde la caméra, choqué, puis détourne les yeux…" aria-invalid={!!err("description")} />
        {err("description") && <span className="form-error">{err("description")}</span>}
      </div>
      <div className="field">
        <label htmlFor="quotes">Répliques ou texte affiché</label>
        <textarea id="quotes" name="quotes" className="textarea" style={{ minHeight: 70 }} placeholder="Une par ligne" />
      </div>
      <div className="field">
        <label htmlFor="aliases">Autres noms, fautes fréquentes</label>
        <textarea id="aliases" name="aliases" className="textarea" style={{ minHeight: 70 }} placeholder="Une par ligne" />
      </div>
      <div className="field">
        <label htmlFor="keywords">Émotions, situations, mots-clés</label>
        <textarea id="keywords" name="keywords" className="textarea" style={{ minHeight: 70 }} placeholder="gêné, réunion, lundi matin…" />
      </div>
      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
        <div className="field">
          <label htmlFor="origin">Origine connue</label>
          <input id="origin" name="origin" className="input" placeholder="Film, émission, vidéo…" maxLength={200} />
        </div>
        <div className="field">
          <label htmlFor="era">Année</label>
          <input id="era" name="era" className="input" inputMode="numeric" pattern="\d{4}" placeholder="2009" aria-invalid={!!err("era")} />
        </div>
        <div className="field">
          <label htmlFor="language">Langue</label>
          <select id="language" name="language" className="select" defaultValue="fr">
            <option value="fr">Français</option><option value="en">Anglais</option><option value="multi">International</option><option value="pt">Portugais</option><option value="ja">Japonais</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="media_type">Format</label>
          <select id="media_type" name="media_type" className="select" defaultValue="image">
            <option value="image">Image</option><option value="gif">GIF</option><option value="video">Vidéo</option><option value="text">Réplique seule</option>
          </select>
        </div>
      </div>
      <div className="field">
        <label htmlFor="source_url">Lien vers la source</label>
        <input id="source_url" name="source_url" type="url" className="input" placeholder="https://" aria-invalid={!!err("source_url")} />
        {err("source_url") && <span className="form-error">{err("source_url")}</span>}
      </div>
      <div className="field">
        <label htmlFor="media">Image, GIF ou vidéo (facultatif)</label>
        <input id="media" name="media" type="file" accept="image/*,video/mp4,video/webm" className="input" />
        <span className="hint">15 Mo pour une image, 60 Mo pour une vidéo. Le fichier reste privé jusqu&apos;à validation.</span>
      </div>
      <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
        <legend className="label">D&apos;où vient le média ?</legend>
        <label className="check"><input type="radio" name="rights" value="link" defaultChecked /> Je ne fournis pas de fichier, seulement un lien vers la source</label>
        <label className="check"><input type="radio" name="rights" value="own" /> J&apos;en suis l&apos;auteur ou j&apos;ai l&apos;autorisation de l&apos;auteur</label>
        <label className="check"><input type="radio" name="rights" value="licensed" /> Il est sous licence libre (je l&apos;indique dans la source)</label>
        {err("rights") && <span className="form-error">{err("rights")}</span>}
      </fieldset>
      {s && !s.ok && <p className="form-error" role="alert">{s.error}</p>}
      <button className="btn btn-primary" disabled={pending}>{pending ? "Envoi…" : "Envoyer la proposition"}</button>
    </form>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { toast } from "@/components/client/toast";
import { saveRef } from "../actions";

export interface EditorRef {
  id?: string;
  title: string; slug: string; description: string; context: string; media_type: string; language: string;
  origin_label: string; origin_platform: string; origin_country: string; era_start: string; era_end: string;
  origin_status: string; metadata_status: string; moderation_status: string; rights_status: string; license: string;
  external_url: string; embed_url: string; is_sticker: boolean; sensitive: boolean;
  terms: Record<string, string>;
  categories: number[];
}

const TERM_FIELDS: [string, string, string][] = [
  ["alias", "Autres noms", "Un par ligne : surnoms, titres anglais…"],
  ["quote", "Répliques / texte affiché", "Une par ligne"],
  ["misspelling", "Fautes fréquentes", "kamelott, kaamelot…"],
  ["work", "Œuvre / émission", "Kaamelott"],
  ["character", "Personnages", "Perceval"],
  ["person", "Personnes publiques", "Uniquement des personnalités publiques"],
  ["emotion", "Émotions", "choqué, gêné, fier…"],
  ["situation", "Situations d'usage", "réunion, faire semblant de comprendre…"],
  ["keyword", "Mots-clés", "chien, feu, bureau…"],
];

export function RefEditor({ initial, categories }: { initial: EditorRef; categories: { id: number; name: string }[] }) {
  const [state, action, pending] = useActionState(saveRef, null);
  const router = useRouter();
  useEffect(() => {
    if (!state) return;
    toast(state.ok ? (state.message ?? "Enregistré") : state.error);
    if (state.ok && !initial.id && state.data?.id) router.push(`/studio/catalogue/${state.data.id}`);
    else if (state.ok) router.refresh();
  }, [state, initial.id, router]);

  const T = (name: keyof EditorRef, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className="field">
      <label htmlFor={`f-${name}`}>{label}</label>
      <input id={`f-${name}`} name={name} className="input" defaultValue={String(initial[name] ?? "")} {...props} />
    </div>
  );
  const S = (name: keyof EditorRef, label: string, opts: [string, string][]) => (
    <div className="field">
      <label htmlFor={`f-${name}`}>{label}</label>
      <select id={`f-${name}`} name={name} className="select" defaultValue={String(initial[name] ?? "")}>
        {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </div>
  );

  return (
    <form action={action} className="panel" style={{ gap: 18 }}>
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <div className="form-grid">
        {T("title", "Titre", { required: true, maxLength: 140 })}
        {T("slug", "Identifiant de page", { placeholder: "généré depuis le titre", maxLength: 90 })}
        {S("moderation_status", "Statut", [["draft", "Brouillon"], ["pending", "En attente"], ["published", "Publiée"], ["rejected", "Refusée"], ["archived", "Archivée"]])}
        {S("media_type", "Format", [["image", "Image"], ["gif", "GIF"], ["video", "Vidéo"], ["text", "Réplique seule"]])}
        {S("language", "Langue", [["fr", "Français"], ["en", "Anglais"], ["multi", "International"], ["pt", "Portugais"], ["ja", "Japonais"], ["es", "Espagnol"], ["de", "Allemand"], ["it", "Italien"]])}
      </div>
      <div className="field">
        <label htmlFor="f-description">Description (ce qu&apos;on voit, à quoi ça sert)</label>
        <textarea id="f-description" name="description" className="textarea" defaultValue={initial.description} maxLength={3000} />
      </div>
      <div className="field">
        <label htmlFor="f-context">Contexte culturel et origine (texte)</label>
        <textarea id="f-context" name="context" className="textarea" defaultValue={initial.context} maxLength={3000} />
      </div>
      <div className="form-grid">
        {T("origin_label", "Origine", { placeholder: "Film « … », émission…" })}
        {T("origin_platform", "Plateforme d'origine", { placeholder: "Télévision, YouTube…" })}
        {T("origin_country", "Pays (code)", { placeholder: "fr", maxLength: 4 })}
        {T("era_start", "Année de début", { inputMode: "numeric", pattern: "\\d{4}" })}
        {T("era_end", "Année de fin", { inputMode: "numeric", pattern: "\\d{4}" })}
        {S("origin_status", "Fiabilité de l'origine", [["confirmed", "Documentée"], ["estimated", "Estimée"], ["unknown", "Inconnue"]])}
        {S("metadata_status", "Métadonnées", [["manual", "Saisie manuelle"], ["verified", "Vérifiées"], ["ai_suggested", "Suggérées par IA (à vérifier)"]])}
      </div>
      <div className="form-grid">
        {S("rights_status", "Droits du média", [["link_only", "Lien seulement (pas de fichier public)"], ["licensed", "Sous licence"], ["user_owned", "Fourni par l'auteur"], ["fair_use_review", "À vérifier"], ["takedown", "Retiré (ayant droit)"]])}
        {T("license", "Licence / attribution", { placeholder: "CC BY-SA 4.0 — Auteur" })}
        {T("external_url", "Lien de la plateforme d’origine (YouTube, GIPHY, Tenor, TikTok, Commons…) — lecteur, miniature et crédit récupérés à l’enregistrement", { type: "url" })}
        {T("embed_url", "Lecteur intégré", { placeholder: "https://www.youtube-nocookie.com/embed/…" })}
      </div>
      <div style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
        <label className="check"><input type="checkbox" name="is_sticker" defaultChecked={initial.is_sticker} /> Disponible en sticker</label>
        <label className="check"><input type="checkbox" name="sensitive" defaultChecked={initial.sensitive} /> Contenu sensible</label>
      </div>
      <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
        <legend className="label">Rayons</legend>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 16px" }}>
          {categories.map((c) => (
            <label key={c.id} className="check"><input type="checkbox" name="categories" value={c.id} defaultChecked={initial.categories.includes(c.id)} /> {c.name}</label>
          ))}
        </div>
      </fieldset>
      <div className="form-grid">
        {TERM_FIELDS.map(([k, l, h]) => (
          <div key={k} className="field">
            <label htmlFor={`t-${k}`}>{l}</label>
            <textarea id={`t-${k}`} name={`terms_${k}`} className="textarea" style={{ minHeight: 84 }} defaultValue={initial.terms[k] ?? ""} placeholder={h} />
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <button className="btn btn-primary" disabled={pending}>{pending ? "Enregistrement…" : initial.id ? "Enregistrer" : "Créer la référence"}</button>
      </div>
    </form>
  );
}

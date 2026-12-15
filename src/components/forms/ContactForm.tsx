"use client";

import { useActionState } from "react";
import { sendContact } from "@/app/actions/contact";

const TOPICS: [string, string][] = [
  ["question", "Une question sur le site"],
  ["donnees", "Mes données personnelles (accès, rectification, effacement…)"],
  ["signalement", "Signaler un contenu illicite"],
  ["autorite", "Je contacte au nom d'une autorité"],
  ["publicite", "Publicité et partenariats"],
  ["autre", "Autre chose"],
];

export function ContactForm({ email, topic }: { email?: string; topic?: string }) {
  const [state, action, pending] = useActionState(sendContact, null);
  const err = (f: string) => (state && !state.ok ? state.fields?.[f] : undefined);
  if (state?.ok) return <p className="form-ok" role="status">{state.message}</p>;
  return (
    <form action={action} className="stack" noValidate>
      <div className="field">
        <label htmlFor="topic">Sujet</label>
        <select id="topic" name="topic" className="input" defaultValue={TOPICS.some(([v]) => v === topic) ? topic : "question"}>
          {TOPICS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor="email">Ton e-mail</label>
        <input id="email" name="email" type="email" className="input" autoComplete="email" required defaultValue={email} aria-invalid={err("email") ? true : undefined} />
        <span className="hint">Seulement pour te répondre.</span>
        {err("email") && <span className="form-error">{err("email")}</span>}
      </div>
      <div className="field">
        <label htmlFor="message">Message</label>
        <textarea id="message" name="message" className="input" rows={7} required maxLength={5000} aria-invalid={err("message") ? true : undefined} />
        {err("message") && <span className="form-error">{err("message")}</span>}
      </div>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="sr-only" />
      {state && !state.ok && <p className="form-error" role="alert">{state.error}</p>}
      <button className="btn btn-primary" disabled={pending}>{pending ? "Envoi…" : "Envoyer le message"}</button>
    </form>
  );
}

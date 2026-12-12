"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { resendVerification } from "@/app/actions/auth";
import { clearSearchHistory, createCollection } from "@/app/actions/library";
import { toast } from "./toast";

export function ResendVerification() {
  const [pending, start] = useTransition();
  return (
    <button className="btn btn-sm" disabled={pending} onClick={() => start(async () => { const r = await resendVerification(); toast(r.ok ? r.message! : r.error); })}>
      Renvoyer l&apos;e-mail
    </button>
  );
}

export function ClearHistoryButton() {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button className="btn btn-sm btn-danger" disabled={pending} onClick={() => start(async () => { const r = await clearSearchHistory(); toast(r.ok ? r.message! : r.error); router.refresh(); })}>
      Effacer l&apos;historique
    </button>
  );
}

export function NewCollectionForm() {
  const [title, setTitle] = useState("");
  const [visibility, setVisibility] = useState("private");
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <form
      className="callout"
      style={{ gridTemplateColumns: "1fr auto auto", alignItems: "end" }}
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await createCollection({ title, visibility });
          if (r.ok) {
            toast("Collection créée");
            router.push(`/moi/collections/${r.data!.id}`);
          } else toast(r.error);
        });
      }}
    >
      <div className="field">
        <label htmlFor="nc-title">Nouvelle collection</label>
        <input id="nc-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="Réactions pour le boulot" required />
      </div>
      <div className="field">
        <label htmlFor="nc-vis">Visibilité</label>
        <select id="nc-vis" className="select" value={visibility} onChange={(e) => setVisibility(e.target.value)}>
          <option value="private">Privée</option>
          <option value="unlisted">Par lien</option>
          <option value="public">Publique</option>
        </select>
      </div>
      <button className="btn btn-primary" disabled={pending || !title.trim()}>Créer</button>
    </form>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { addToCollection, deleteCollection, reorderCollection, updateCollection } from "@/app/actions/library";
import { Icon } from "../Icon";
import { toast } from "./toast";

interface Props {
  collection: { id: string; title: string; description: string; visibility: string; share_token: string | null };
  items: { id: string; slug: string; title: string }[];
}

export function CollectionEditor({ collection, items: initial }: Props) {
  const router = useRouter();
  const [title, setTitle] = useState(collection.title);
  const [description, setDescription] = useState(collection.description);
  const [visibility, setVisibility] = useState(collection.visibility);
  const [items, setItems] = useState(initial);
  const [dirtyOrder, setDirtyOrder] = useState(false);
  const [pending, start] = useTransition();

  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    setItems(next);
    setDirtyOrder(true);
  };

  const shareUrl = `/collections/${collection.id}${visibility === "unlisted" ? `?t=${collection.share_token}` : ""}`;

  return (
    <div style={{ display: "grid", gap: "var(--s-6)", marginTop: "var(--s-5)", maxWidth: 760 }}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await updateCollection(collection.id, { title, description, visibility });
            toast(r.ok ? r.message! : r.error);
            if (r.ok) router.refresh();
          });
        }}
      >
        <div className="field">
          <label htmlFor="c-title">Nom</label>
          <input id="c-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} required />
        </div>
        <div className="field">
          <label htmlFor="c-desc">Description</label>
          <textarea id="c-desc" className="textarea" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} />
        </div>
        <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="label">Visibilité</legend>
          {[
            ["private", "Privée", "Toi seul la vois."],
            ["unlisted", "Par lien", "Visible par les personnes qui ont le lien."],
            ["public", "Publique", "Visible sur ton profil et dans les collections."],
          ].map(([v, l, h]) => (
            <label key={v} className="check">
              <input type="radio" name="visibility" value={v} checked={visibility === v} onChange={() => setVisibility(v)} />
              <span><strong>{l}</strong> — {h}</span>
            </label>
          ))}
        </fieldset>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button className="btn btn-primary" disabled={pending}>Enregistrer</button>
          {visibility !== "private" && (
            <button
              type="button"
              className="btn"
              onClick={async () => {
                await navigator.clipboard.writeText(window.location.origin + shareUrl).then(() => toast("Lien copié"), () => toast("Copie impossible ici."));
              }}
            >
              <Icon name="link" size={18} /> Copier le lien
            </button>
          )}
          <Link className="btn btn-ghost" href={shareUrl}>Voir la page</Link>
        </div>
      </form>

      <section className="stack">
        <h2 style={{ fontSize: "var(--t-xl)" }}>Contenu ({items.length})</h2>
        {items.length === 0 ? (
          <p className="muted">Ajoute des références depuis leur fiche avec le bouton « Collection ».</p>
        ) : (
          <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 6 }}>
            {items.map((it, i) => (
              <li key={it.id} className="callout" style={{ gridTemplateColumns: "1fr auto", alignItems: "center", padding: "10px 14px" }}>
                <Link href={`/ref/${it.slug}`}>{it.title}</Link>
                <span style={{ display: "flex", gap: 4 }}>
                  <button className="btn btn-sm btn-ghost" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Monter ${it.title}`}>▲</button>
                  <button className="btn btn-sm btn-ghost" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label={`Descendre ${it.title}`}>▼</button>
                  <button
                    className="btn btn-sm btn-ghost btn-danger"
                    aria-label={`Retirer ${it.title}`}
                    onClick={() =>
                      start(async () => {
                        const r = await addToCollection(collection.id, it.id);
                        if (r.ok) {
                          setItems((xs) => xs.filter((x) => x.id !== it.id));
                          toast(r.message!);
                        } else toast(r.error);
                      })
                    }
                  >
                    <Icon name="x" size={16} />
                  </button>
                </span>
              </li>
            ))}
          </ol>
        )}
        {dirtyOrder && (
          <button
            className="btn btn-primary"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const r = await reorderCollection(collection.id, items.map((x) => x.id));
                toast(r.ok ? r.message! : r.error);
                if (r.ok) setDirtyOrder(false);
              })
            }
          >
            Enregistrer l&apos;ordre
          </button>
        )}
      </section>

      <section className="stack">
        <h2 style={{ fontSize: "var(--t-lg)" }}>Supprimer la collection</h2>
        <p className="small muted">Les références restent dans le catalogue ; seule ta collection disparaît.</p>
        <button
          className="btn btn-danger"
          disabled={pending}
          onClick={() => {
            if (!window.confirm(`Supprimer « ${collection.title} » ?`)) return;
            start(async () => {
              const r = await deleteCollection(collection.id);
              toast(r.ok ? r.message! : r.error);
              if (r.ok) router.push("/moi?vue=collections");
            });
          }}
        >
          <Icon name="trash" size={18} /> Supprimer
        </button>
      </section>
    </div>
  );
}

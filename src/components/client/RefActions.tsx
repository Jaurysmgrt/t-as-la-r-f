"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { collectionsFor, createCollection, addToCollection, toggleFavorite } from "@/app/actions/library";
import { submitReport } from "@/app/actions/report";
import { Icon } from "../Icon";
import { toast, track } from "./toast";

interface Props {
  refId: string;
  slug: string;
  title: string;
  mediaId: string | null;
  mediaKind: string | null;
  canDownload: boolean;
  isSticker: boolean;
  isFavorite: boolean;
  loggedIn: boolean;
  infoText: string;
}

/** Barre d'actions d'une fiche : chaque bouton a un effet réel et un retour visible. */
export function RefActions(p: Props) {
  const router = useRouter();
  const [fav, setFav] = useState(p.isFavorite);
  const [pending, start] = useTransition();
  const collDialog = useRef<HTMLDialogElement>(null);
  const reportDialog = useRef<HTMLDialogElement>(null);
  const [colls, setColls] = useState<{ id: string; title: string; has: boolean }[] | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const url = typeof window !== "undefined" ? `${window.location.origin}/ref/${p.slug}` : `/ref/${p.slug}`;

  const needLogin = () => {
    toast("Connecte-toi pour garder des références.");
    router.push(`/connexion?suite=/ref/${p.slug}`);
  };

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      toast("Lien copié");
      track("copy_link", p.refId);
    } catch {
      toast("Copie impossible ici. Sélectionne l'adresse dans la barre du navigateur.");
    }
  }

  async function copyImage() {
    if (!p.mediaId) return;
    try {
      // Le presse-papiers accepte le PNG partout ; on convertit côté serveur.
      const item = new ClipboardItem({ "image/png": fetch(`/api/media/${p.mediaId}/png`).then((r) => { if (!r.ok) throw new Error(); return r.blob(); }) });
      await navigator.clipboard.write([item]);
      toast(p.mediaKind === "gif" ? "Image copiée (première image du GIF)" : "Image copiée");
      track("copy_image", p.refId);
    } catch {
      toast("Ce navigateur ne permet pas de copier une image. Utilise « Télécharger ».");
    }
  }

  async function share() {
    const data: ShareData = { title: p.title, text: `${p.title} — trouvé sur Trouve ta ref`, url };
    try {
      if (p.mediaId && p.canDownload && navigator.canShare) {
        const res = await fetch(`/api/media/${p.mediaId}/${p.mediaKind === "video" ? "original" : p.mediaKind === "gif" ? "original" : "png"}`);
        const blob = await res.blob();
        const ext = blob.type.split("/")[1]?.replace("jpeg", "jpg") ?? "bin";
        const file = new File([blob], `${p.slug}.${ext}`, { type: blob.type });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ ...data, files: [file] });
          track("share", p.refId, { with: "file" });
          return;
        }
      }
      if (navigator.share) {
        await navigator.share(data);
        track("share", p.refId, { with: "link" });
        return;
      }
      await copyLink();
    } catch (e) {
      if ((e as Error).name !== "AbortError") await copyLink();
    }
  }

  async function copyInfo() {
    try {
      await navigator.clipboard.writeText(p.infoText);
      toast("Infos copiées");
      track("copy_link", p.refId, { info: true });
    } catch {
      toast("Copie impossible ici.");
    }
  }

  function onFav() {
    if (!p.loggedIn) return needLogin();
    start(async () => {
      const r = await toggleFavorite(p.refId);
      if (r.ok) {
        setFav(!!r.data?.favorite);
        toast(r.message!);
      } else toast(r.error);
    });
  }

  function openCollections() {
    if (!p.loggedIn) return needLogin();
    collDialog.current?.showModal();
    start(async () => {
      const r = await collectionsFor(p.refId);
      if (r.ok) setColls(r.data ?? []);
      else toast(r.error);
    });
  }

  return (
    <>
      <div className="ref-actions">
        {p.mediaId && (
          <button className="btn btn-primary" onClick={copyImage}>
            <Icon name="copy" size={18} /> Copier l&apos;image
          </button>
        )}
        <button className="btn" onClick={share}>
          <Icon name="share" size={18} /> Partager
        </button>
        <button className="btn" onClick={copyLink}>
          <Icon name="link" size={18} /> Copier le lien
        </button>
        {p.mediaId && p.canDownload && (
          <a className="btn" href={`/api/media/${p.mediaId}/original?download=1`} onClick={() => track("download", p.refId)}>
            <Icon name="download" size={18} /> Télécharger
          </a>
        )}
        {p.mediaId && p.isSticker && p.canDownload && p.mediaKind !== "video" && (
          <a className="btn" href={`/api/media/${p.mediaId}/sticker?download=1`} onClick={() => track("sticker", p.refId)}>
            <Icon name="sticker" size={18} /> Sticker
          </a>
        )}
        <button className="btn" onClick={onFav} aria-pressed={fav} disabled={pending}>
          <Icon name="heart" size={18} /> {fav ? "Dans tes favoris" : "Favori"}
        </button>
        <button className="btn" onClick={openCollections}>
          <Icon name="plus" size={18} /> Collection
        </button>
        <button className="btn btn-ghost" onClick={copyInfo}>
          <Icon name="copy" size={18} /> Copier les infos
        </button>
        <button className="btn btn-ghost" onClick={() => reportDialog.current?.showModal()}>
          <Icon name="flag" size={18} /> Signaler
        </button>
      </div>

      <dialog ref={collDialog} className="sheet" aria-labelledby="coll-title" onClick={(e) => e.target === collDialog.current && collDialog.current?.close()}>
        <div className="sheet-body">
          <h2 id="coll-title" style={{ fontSize: "var(--t-xl)" }}>Ranger dans une collection</h2>
          {!colls ? (
            <div className="skeleton" style={{ height: 80 }} />
          ) : colls.length === 0 ? (
            <p className="muted">Tu n&apos;as pas encore de collection. Crée la première ci-dessous.</p>
          ) : (
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 6 }}>
              {colls.map((c) => (
                <li key={c.id}>
                  <label className="check" style={{ padding: "8px 4px" }}>
                    <input
                      type="checkbox"
                      checked={c.has}
                      onChange={() =>
                        start(async () => {
                          const r = await addToCollection(c.id, p.refId);
                          if (r.ok) {
                            setColls((xs) => xs!.map((x) => (x.id === c.id ? { ...x, has: !!r.data?.added } : x)));
                            toast(r.message!);
                          } else toast(r.error);
                        })
                      }
                    />
                    {c.title}
                  </label>
                </li>
              ))}
            </ul>
          )}
          <form
            style={{ display: "flex", gap: 8 }}
            onSubmit={(e) => {
              e.preventDefault();
              start(async () => {
                const r = await createCollection({ title: newTitle, refId: p.refId });
                if (r.ok) {
                  setColls((xs) => [{ id: r.data!.id, title: newTitle, has: true }, ...(xs ?? [])]);
                  setNewTitle("");
                  toast("Collection créée avec cette référence");
                } else toast(r.error);
              });
            }}
          >
            <label className="sr-only" htmlFor="new-coll">Nom de la nouvelle collection</label>
            <input id="new-coll" className="input" placeholder="Nouvelle collection" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} maxLength={80} />
            <button className="btn btn-primary" disabled={!newTitle.trim() || pending}>Créer</button>
          </form>
          <button className="btn" onClick={() => collDialog.current?.close()}>Fermer</button>
        </div>
      </dialog>

      <dialog ref={reportDialog} className="sheet" aria-labelledby="report-title">
        <form
          className="sheet-body"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            start(async () => {
              const r = await submitReport({
                targetType: "ref",
                targetId: p.refId,
                reason: String(f.get("reason")) as "other",
                details: String(f.get("details") ?? ""),
                contactEmail: String(f.get("email") ?? ""),
              });
              toast(r.ok ? r.message! : r.error);
              if (r.ok) reportDialog.current?.close();
            });
          }}
        >
          <h2 id="report-title" style={{ fontSize: "var(--t-xl)" }}>Signaler cette référence</h2>
          <div className="field">
            <label htmlFor="reason">Motif</label>
            <select id="reason" name="reason" className="select" required defaultValue="wrong_info">
              <option value="wrong_info">Informations fausses ou incomplètes</option>
              <option value="duplicate">Doublon</option>
              <option value="copyright">Je suis l&apos;ayant droit et demande le retrait</option>
              <option value="sensitive">Contenu choquant ou sensible</option>
              <option value="harassment">Harcèlement d&apos;une personne</option>
              <option value="illegal">Contenu illégal</option>
              <option value="dangerous">Contenu dangereux</option>
              <option value="misleading">Contenu trompeur</option>
              <option value="other">Autre</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="details">Précisions</label>
            <textarea id="details" name="details" className="textarea" maxLength={2000} />
          </div>
          {!p.loggedIn && (
            <div className="field">
              <label htmlFor="email">Ton e-mail (obligatoire pour une demande de retrait)</label>
              <input id="email" name="email" type="email" className="input" autoComplete="email" />
            </div>
          )}
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <button type="button" className="btn" onClick={() => reportDialog.current?.close()}>Annuler</button>
            <button className="btn btn-primary" disabled={pending}>Envoyer le signalement</button>
          </div>
        </form>
      </dialog>
    </>
  );
}

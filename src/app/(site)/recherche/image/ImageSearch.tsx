"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { RefCard } from "@/components/RefCard";
import type { CardRef } from "@/lib/types";

type Hit = CardRef & { why?: string[] };

export function ImageSearch() {
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [res, setRes] = useState<{ visual: Hit[]; textual: Hit[]; ocr: string | null } | null>(null);
  const [drag, setDrag] = useState(false);

  async function send(file: File) {
    setError(null);
    setRes(null);
    setPreview(URL.createObjectURL(file));
    setBusy(true);
    try {
      const fd = new FormData();
      fd.set("image", file);
      const r = await fetch("/api/search/image", { method: "POST", body: fd });
      const data = await r.json();
      if (!r.ok) setError(data.error ?? "La recherche a échoué.");
      else setRes(data);
    } catch {
      setError("Connexion interrompue. Réessaie.");
    } finally {
      setBusy(false);
    }
  }

  const textualOnly = res ? res.textual.filter((t) => !res.visual.some((v) => v.id === t.id)) : [];

  return (
    <div className="section" style={{ marginTop: "var(--s-6)" }}>
      <label
        className="empty"
        style={{ cursor: "pointer", borderColor: drag ? "var(--cobalt)" : undefined, background: drag ? "var(--periwinkle-soft)" : undefined }}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          const f = e.dataTransfer.files?.[0];
          if (f) void send(f);
        }}
        onPaste={(e) => {
          const f = [...e.clipboardData.files][0];
          if (f) void send(f);
        }}
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Image envoyée" style={{ maxHeight: 220, borderRadius: 12 }} />
        ) : (
          <Icon name="camera" size={40} />
        )}
        <h3>{busy ? "Analyse en cours…" : "Glisse une image ici, colle-la, ou choisis un fichier"}</h3>
        <p className="small">JPEG, PNG, WebP, GIF ou AVIF, 10 Mo maximum.</p>
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void send(f);
          }}
        />
        <span className="btn btn-primary">Choisir une image</span>
      </label>

      {error && <p className="form-error" role="alert" style={{ marginTop: 16 }}>{error}</p>}

      {res && (
        <div style={{ marginTop: "var(--s-6)", display: "grid", gap: "var(--s-6)" }}>
          {res.ocr && <p className="callout">Texte lu dans l&apos;image : « {res.ocr} »</p>}
          {res.visual.length > 0 && (
            <section>
              <div className="section-head"><h2>Visuellement proches</h2></div>
              <div className="wall">{res.visual.map((r) => <RefCard key={r.id} r={r} why={r.why} />)}</div>
            </section>
          )}
          {textualOnly.length > 0 && (
            <section>
              <div className="section-head"><h2>D&apos;après le texte de l&apos;image</h2></div>
              <div className="wall">{textualOnly.map((r) => <RefCard key={r.id} r={r} why={r.why} />)}</div>
            </section>
          )}
          {res.visual.length === 0 && textualOnly.length === 0 && (
            <div className="empty">
              <h3>Aucune image du catalogue ne lui ressemble</h3>
              <p>Le catalogue ne compare que les références qui ont un média hébergé. Décris plutôt ce que tu vois dans la recherche texte.</p>
              <Link href="/recherche" className="btn">Recherche par description</Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

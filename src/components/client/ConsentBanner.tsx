"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { CONSENT_COOKIE, readConsent, saveConsent, type Consent } from "@/lib/consent";

function subscribe(cb: () => void) {
  window.addEventListener("tlr:consent", cb);
  return () => window.removeEventListener("tlr:consent", cb);
}
/** Valeur brute du cookie de choix : "" si aucun choix, null côté serveur. */
function rawConsent(): string {
  return document.cookie.split("; ").find((c) => c.startsWith(`${CONSENT_COOKIE}=`)) ?? "";
}

/** Le choix en cours, partagé par les composants qui en dépendent (lecteurs intégrés). */
export function useConsent(): Consent | null {
  const raw = useSyncExternalStore(subscribe, rawConsent, () => null);
  return useMemo(() => (raw ? readConsent() : null), [raw]);
}

/**
 * Bandeau de consentement conforme aux lignes directrices de la CNIL :
 * « Tout refuser » aussi visible que « Tout accepter », aucun traceur non nécessaire avant le choix,
 * choix modifiable à tout moment (lien « Gérer les cookies » en pied de page).
 */
export function ConsentBanner() {
  const raw = useSyncExternalStore(subscribe, rawConsent, () => null);
  const [reopened, setReopened] = useState(false);
  const [details, setDetails] = useState(false);
  const [embeds, setEmbeds] = useState(false);

  useEffect(() => {
    const reopen = () => {
      setEmbeds(readConsent()?.embeds ?? false);
      setDetails(true);
      setReopened(true);
    };
    window.addEventListener("tlr:consent-open", reopen);
    return () => window.removeEventListener("tlr:consent-open", reopen);
  }, []);

  const open = reopened || raw === "" || (raw !== null && !readConsent());
  if (!open) return null;
  const choose = (v: boolean) => {
    saveConsent(v);
    setReopened(false);
    setDetails(false);
  };

  return (
    <div className="consent" role="dialog" aria-modal="false" aria-labelledby="consent-title">
      <h2 id="consent-title">Cookies et contenus intégrés</h2>
      <p>
        On n&apos;utilise que des cookies indispensables. Les lecteurs YouTube, TikTok, Instagram ou GIPHY peuvent déposer les leurs&nbsp;: à toi de choisir. <Link href="/cookies">En savoir plus</Link>
      </p>

      {details && (
        <div className="consent-options">
          <label className="consent-row">
            <span>
              <strong>Indispensables</strong>
              <small>Connexion à ton compte, sécurité, mémoire de ce choix. Toujours actifs.</small>
            </span>
            <input type="checkbox" checked disabled aria-label="Cookies indispensables, toujours actifs" />
          </label>
          <label className="consent-row">
            <span>
              <strong>Lecteurs vidéo et GIF</strong>
              <small>Charger automatiquement YouTube, TikTok, Instagram, GIPHY… Refusé : chaque vidéo demande un clic avant de se charger.</small>
            </span>
            <input type="checkbox" checked={embeds} onChange={(e) => setEmbeds(e.target.checked)} />
          </label>
          {process.env.NEXT_PUBLIC_ADSENSE_CLIENT && (
            <p className="small faint">Les choix liés à la publicité Google s&apos;effectuent dans la fenêtre de Google qui s&apos;affiche séparément.</p>
          )}
        </div>
      )}

      <div className="consent-actions">
        <button type="button" className="btn" onClick={() => choose(false)}>Tout refuser</button>
        <button type="button" className="btn" onClick={() => choose(true)}>Tout accepter</button>
        {details ? (
          <button type="button" className="btn btn-primary" onClick={() => choose(embeds)}>Enregistrer mes choix</button>
        ) : (
          <button type="button" className="btn btn-ghost" onClick={() => setDetails(true)}>Personnaliser</button>
        )}
      </div>
    </div>
  );
}

/** Lien de pied de page pour revenir sur son choix. */
export function ConsentLink() {
  return (
    <button type="button" className="linklike" onClick={() => window.dispatchEvent(new Event("tlr:consent-open"))}>
      Gérer les cookies
    </button>
  );
}

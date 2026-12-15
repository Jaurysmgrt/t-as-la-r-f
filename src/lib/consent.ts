/**
 * Choix de consentement aux traceurs, gardé 6 mois dans un cookie propre au site
 * (durée recommandée par la CNIL avant de redemander).
 */
export const CONSENT_COOKIE = "tlr_consent";
export const CONSENT_VERSION = 1;
export const CONSENT_MAX_AGE = 60 * 60 * 24 * 182;

export interface Consent {
  v: number;
  /** Lecteurs vidéo et GIF tiers chargés automatiquement */
  embeds: boolean;
  /** Date du choix (ms) */
  at: number;
}

export function readConsent(): Consent | null {
  if (typeof document === "undefined") return null;
  const raw = document.cookie.split("; ").find((c) => c.startsWith(`${CONSENT_COOKIE}=`));
  if (!raw) return null;
  try {
    const c = JSON.parse(decodeURIComponent(raw.slice(CONSENT_COOKIE.length + 1))) as Consent;
    return c.v === CONSENT_VERSION ? c : null;
  } catch {
    return null;
  }
}

export function saveConsent(embeds: boolean): Consent {
  const c: Consent = { v: CONSENT_VERSION, embeds, at: Date.now() };
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${CONSENT_COOKIE}=${encodeURIComponent(JSON.stringify(c))}; Max-Age=${CONSENT_MAX_AGE}; Path=/; SameSite=Lax${secure}`;
  window.dispatchEvent(new CustomEvent("tlr:consent", { detail: c }));
  return c;
}

/** Rouvre le panneau de choix (lien « Gérer les cookies »). */
export function openConsentPanel() {
  window.dispatchEvent(new Event("tlr:consent-open"));
}

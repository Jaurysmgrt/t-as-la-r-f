"use client";

/** Affiche un message bref (consommé par <Toaster />). */
export function toast(message: string) {
  window.dispatchEvent(new CustomEvent("tlr:toast", { detail: message }));
}

/** Enregistre un événement d'usage anonyme (copie, partage…), sans bloquer l'interface. */
export function track(kind: string, refId?: string, meta?: Record<string, unknown>) {
  try {
    const body = JSON.stringify({ kind, refId, meta });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/events", new Blob([body], { type: "application/json" }));
    else void fetch("/api/events", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true });
  } catch {
    /* la mesure ne doit jamais gêner l'usage */
  }
}

/**
 * Au démarrage d'un serveur Node durable (local, conteneur, VPS), on charge le modèle de recherche
 * sémantique en arrière-plan : la première recherche n'attend pas ~1 s de chargement.
 * Sur Vercel, chaque instance est éphémère : le modèle se charge à la première requête qui en a besoin.
 */
export function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.VERCEL || process.env.AI_WARMUP === "false") return;
  setTimeout(() => {
    import("./server/ai/embeddings")
      .then((m) => m.embedQuery("préchauffage"))
      .catch(() => {});
  }, 0);
}

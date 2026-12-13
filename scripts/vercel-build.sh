#!/usr/bin/env bash
# Construction sur Vercel. Avec SEED_ON_BUILD=1, remplit (ou met à jour) le catalogue de départ
# puis calcule la recherche par sens avant de construire le site. Tout est idempotent.
set -euo pipefail
if [ "${SEED_ON_BUILD:-}" = "1" ]; then
  echo "▸ Catalogue de départ"
  npx tsx scripts/seed.ts
  echo "▸ Wikidata et Wikipédia : médias et nouvelles références"
  npx tsx scripts/wikidata-import.ts || echo "Import Wikidata reporté (source indisponible)."
  echo "▸ Recherche par sens (modèle local)"
  npx tsx scripts/ai-index.ts || echo "Indexation reportée : elle se fera au prochain passage de la tâche planifiée."
fi
npx next build

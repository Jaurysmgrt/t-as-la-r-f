# Notes techniques

- **Next.js 16** : `middleware` s'appelle désormais `proxy` ; les `params` et `searchParams` des pages sont des promesses ; Cache Components désactivé (voir DECISIONS 7). La doc embarquée est dans `node_modules/next/dist/docs`.
- **Polices** : chargées depuis les paquets npm (`@fontsource-variable/bricolage-grotesque`, `geist`), pas de requête vers Google Fonts au build ni à l'exécution.
- **Recherche** : modifier le poids d'un signal se fait dans `src/server/search/engine.ts` (bloc `scored`). Ajouter une famille de concepts : `CONCEPTS` dans `src/server/search/text.ts`. Après une modification de l'indexation : `npm run reindex`.
- **Ajouter un connecteur** : une fonction dans `src/server/connectors/index.ts` qui renvoie des `SourceItem`, une ligne dans `sources` (seed ou SQL). Ne récupérer que des métadonnées et des liens.
- **Ajouter une tâche planifiée** : un handler dans `src/server/jobs.ts`, une ligne dans `automations`.
- **Ajouter une permission** : `PERMISSIONS` dans `src/server/permissions.ts`, puis `assertPermission` dans l'action et `requireStudio` dans la page.
- **Médias** : jamais servis directement depuis le stockage ; `/api/media/{id}/{original|thumb|poster|png|sticker}` contrôle la visibilité et les retraits pour droits.
- **pgbouncer (Supabase transaction pooler)** : les requêtes préparées sont désactivées automatiquement si l'URL contient `pooler`.
- **Captures de contrôle** : `node scripts/shot.mjs /chemin 390 /tmp/x.png [dark]` (Chrome système).
- **Données de test e2e** : les parcours créent des comptes `test-…@exemple.test` et des fiches « Capture de test… » ; à lancer sur une base de test, jamais en production.

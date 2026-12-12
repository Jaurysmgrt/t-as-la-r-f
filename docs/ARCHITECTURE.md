# Architecture

Monolithe modulaire Next.js 16 (App Router) + PostgreSQL 16. Un seul service à héberger, une seule base. Les deux interfaces (site public et studio) partagent la même couche serveur mais ont des routes, des layouts et des permissions séparés.

```
src/
  app/
    (site)/            Site public : accueil, recherche, fiches, explorer, époques, tendances,
                       collections, stickers, comptes, bibliothèque, contributions, pages légales
    studio/            Studio d'administration (layout, garde, actions serveur, pages)
    actions/           Actions serveur publiques (auth, compte, bibliothèque, signalement, contribution)
    api/               suggest, media, events, search/image, me/export, ads/click, cron/tick, health
  components/          Composants serveur (RefCard, Sparkline…) et client/ (SearchBox, RefActions…)
  lib/                 Fonctions pures et types partagés client/serveur
  server/              Règles métier (jamais importées côté client)
    db.ts, env.ts      Connexion PostgreSQL, configuration validée (zod)
    auth.ts            Sessions, utilisateur courant, garde de permissions
    permissions.ts     Rôles et matrice de permissions (RBAC)
    security.ts        Jetons, hash visiteur, limiteur de débit en base, TOTP
    search/            text.ts (normalisation, phonétique, concepts) et engine.ts (recherche hybride)
    catalog/           indexing.ts (champs de recherche) et queries.ts (lectures publiques)
    media/process.ts   Pipeline médias : validation, WebP, miniatures, dHash, OCR, ffmpeg
    storage.ts         Stockage objet local ou S3 (R2, Supabase Storage…)
    connectors/        Wikimedia, Internet Archive, GIPHY, Tenor, YouTube, Reddit, RSS
    jobs.ts            File de tâches en base, automatisations, handlers
    trends.ts          Détection de tendances
    quality.ts         Contrôles qualité du catalogue
    ads.ts             Sélection des campagnes (désactivé par défaut)
    ai/embeddings.ts   Embeddings optionnels avec budget et cache
db/migrations/         SQL versionné
db/seed/               Catalogue de départ, sources, automatisations
scripts/               migrate, seed, reindex, worker, captures
tests/                 Vitest (unitaires) et Playwright (e2e)
```

## Recherche

Une requête passe par `parseQuery` (normalisation, mots porteurs, racine légère, phonétique, concepts FR/EN, format suggéré, détection d'une description libre), puis une seule requête SQL qui :

1. génère les candidats : plein texte `simple_unaccent` (préfixes), plein texte `fr_unaccent` (racines françaises, vecteur séparé), trigrammes sur le texte de recherche, trigrammes sur les clés phonétiques, et vecteurs si un fournisseur est configuré ;
2. classe : correspondance exacte (titre, alias, réplique, faute connue), part des mots de la requête couverts, rangs plein texte, similarité, phonétique, concepts communs, similarité vectorielle, puis un bonus de popularité plafonné (logarithmique) ;
3. qualifie la confiance (forte, moyenne, faible) et propose « Tu pensais à… ».

Chaque fiche porte des termes typés (alias, répliques, fautes, œuvre, personnages, émotions, situations, mots-clés) pondérés A à D dans l'index. Les transcriptions et le texte lu dans les images (OCR) sont indexés en poids D.

Recherche par image : dHash 64 bits comparé en SQL (distance de Hamming via `bit_count`), plus OCR de l'image envoyée relancé dans la recherche texte. L'image n'est pas conservée.

## Données

Tables principales : `refs`, `ref_terms`, `ref_categories`, `ref_relations` (variantes), `ref_media`, `ref_sources`, `transcripts`, `media`, `users`, `sessions`, `favorites`, `collections`, `contributions`, `reports`, `audit_log`, `search_log`, `events`, `sources`, `source_items`, `sync_runs`, `jobs`, `automations`, `alerts`, `trends`, `editorial_slots`, `advertisers`, `ad_campaigns`, `ad_events`, `settings`, `rate_limits`, `ai_usage`, `ref_embeddings`, `embedding_cache`.

## Tâches de fond

Table `jobs` avec verrou `FOR UPDATE SKIP LOCKED`, nouvelles tentatives à délai exponentiel, journaux par tâche. Deux moteurs possibles : `npm run worker` (serveur classique) ou `GET /api/cron/tick` protégé par `CRON_SECRET` (hébergement serverless, déclenché par GitHub Actions ou un cron externe).

## Sécurité

Sessions opaques (jeton aléatoire, seul son SHA-256 est stocké), cookie HttpOnly + SameSite=Lax + Secure en production, Argon2id, vérification des permissions côté serveur dans chaque action et page, double authentification TOTP pour le studio (obligatoire avec `STUDIO_REQUIRE_2FA=true`), limiteur de débit en base, CSP et en-têtes de sécurité, médias servis via une route qui contrôle la visibilité, type de fichier détecté par signature, ré-encodage des images (suppression EXIF), requêtes SQL paramétrées partout.

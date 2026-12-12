# T'as la ref ?

Le moteur de recherche des memes et des références d'Internet. On décrit ce dont on se souvient, même vaguement (une réplique, une tête, une scène, une faute de frappe), et le moteur retrouve la référence. Un studio d'administration séparé pilote le catalogue, la modération, les sources, les tendances, l'éditorial et la publicité.

## Démarrage local

Prérequis : Node 22+, PostgreSQL 16 avec les extensions `pg_trgm`, `unaccent`, `fuzzystrmatch`, `citext` et `vector` (pgvector). Facultatif : `ffmpeg` (vidéos) et `tesseract` avec les langues `fra` et `eng` (texte dans les images).

```bash
npm install
cp .env.example .env.local        # puis renseigner DATABASE_URL et APP_SECRET
npm run migrate                    # crée le schéma
SEED_ADMIN_PASSWORD='un-mot-de-passe-long' npm run seed   # catalogue de départ + compte admin
npm run dev                        # http://localhost:3000
npm run worker                     # (autre terminal) automatisations et file de tâches
```

Compte administrateur créé par le seed : `admin@tas-la-ref.local` (modifiable avec `SEED_ADMIN_EMAIL`). Le studio est sur `/studio`.

## Commandes

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` / `npm start` | Build et serveur de production |
| `npm run migrate` | Applique les migrations SQL de `db/migrations` |
| `npm run seed` | Charge le catalogue de départ (idempotent) |
| `npm run reindex` | Recalcule l'index de recherche de toutes les fiches |
| `npm run worker` | Exécute automatisations et tâches en continu |
| `npm run check` | Types, lint et tests unitaires |
| `npm run e2e` | Tests de bout en bout (Playwright) |

## Documentation

- [État du projet](docs/PROJECT_STATUS.md) : ce qui marche, ce qui reste
- [Architecture](docs/ARCHITECTURE.md) et [décisions](docs/DECISIONS.md)
- [Design system](docs/DESIGN.md)
- [Déploiement](docs/DEPLOYMENT.md)
- [Notes techniques](docs/TECHNICAL_NOTES.md), [problèmes connus](docs/KNOWN_ISSUES.md), [à faire](docs/TODO.md), [feuille de route](docs/ROADMAP.md), [journal des versions](docs/CHANGELOG.md)
- [Brief d'origine](docs/MISSION.md)

# Déploiement (offres gratuites)

Rien n'est encore déployé : la mise en ligne attend ta décision. Voici le chemin prévu, 100 % gratuit au départ.

## 1. Base de données : Supabase (gratuit)

1. Crée un projet sur supabase.com (région Europe).
2. Database → Extensions : active `pg_trgm`, `unaccent`, `fuzzystrmatch`, `citext`, `vector`.
3. Récupère l'URL de connexion « Session pooler » (port 5432) pour les migrations et l'URL « Transaction pooler » (port 6543) pour l'application.
4. En local : `DATABASE_URL=<url session> npm run migrate` puis `SEED_ADMIN_EMAIL=... SEED_ADMIN_PASSWORD=... DATABASE_URL=<url session> npm run seed`.

Alternative équivalente : Neon (gratuit, pgvector disponible).

## 2. Stockage des médias : Cloudflare R2 ou Supabase Storage (gratuit jusqu'à 10 Go / 1 Go)

Crée un bucket privé, puis renseigne `STORAGE_DRIVER=s3`, `S3_ENDPOINT`, `S3_BUCKET`, `S3_REGION` (`auto` pour R2), `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`. Les fichiers ne sont jamais publics : ils passent par `/api/media`, qui vérifie la visibilité.

## 3. Application : Vercel (gratuit, offre Hobby)

1. Importe le dépôt `Jaurysmgrt/t-as-la-r-f` sur vercel.com.
2. Variables d'environnement : `DATABASE_URL` (transaction pooler), `APP_URL` (ex. https://tas-la-ref.vercel.app), `APP_SECRET` (`openssl rand -hex 32`), stockage S3, `CRON_SECRET`, `STUDIO_REQUIRE_2FA=true`.
3. Déploie. HTTPS est automatique.

Sur Vercel, ffmpeg et l'OCR viennent des paquets npm : vidéo et lecture du texte des images fonctionnent. Mets `EMBEDDINGS_PROVIDER=local` : le modèle de recherche (130 Mo) se télécharge dans /tmp au premier appel de chaque instance. La transcription Whisper (250 Mo, ~1× le temps réel) est possible mais lente à froid ; pour beaucoup de vidéos, fais tourner `npm run ai:setup && npm run worker` sur une machine durable (Render, Fly.io, un vieux PC).

État actuel (13/12/2026) : **en ligne en privé** sur https://tas-la-ref-jau6.vercel.app, protégé par un code d'accès (variable `SITE_ACCESS_CODE`, demandé une fois par appareil ; l'application mobile l'envoie dans l'en-tête `x-tlr-acces`). Base Supabase `tas-la-ref` (Paris) avec un rôle dédié `tlr_app` (droits limités aux tables de l'appli, politiques RLS dédiées), connecté par le pooler en mode session (port 5432). À chaque construction, `SEED_ON_BUILD=1` remplit ou met à jour le catalogue de départ et calcule la recherche par sens. Les dépendances lourdes (IA, ffmpeg, OCR) ne sont embarquées que par les routes qui en ont besoin (`src/server/heavy`, `next.config.ts`) : le plan gratuit de Vercel limite un déploiement à 12 fonctions de 250 Mo. Pour rendre le site public plus tard : brancher un vrai envoi d'e-mails (Resend), supprimer `SITE_ACCESS_CODE`, ajouter un domaine.

## 4. Automatisations

Le cron Vercel gratuit ne tourne qu'une fois par jour. Pour un passage toutes les heures, gratuitement : dans GitHub → Settings → Secrets and variables → Actions, ajoute les secrets `APP_URL` et `CRON_SECRET`, et la variable `CRON_ENABLED=true`. Le workflow `.github/workflows/cron.yml` appelle alors `/api/cron/tick` chaque heure.

## 5. E-mails (facultatif) : Resend (gratuit, 3 000 e-mails/mois)

`MAIL_DRIVER=resend`, `RESEND_API_KEY`, `MAIL_FROM` (adresse d'un domaine vérifié). Sans cela, les e-mails restent dans le studio → Journal → E-mails.

## 6. Clés facultatives

| Variable | Sert à | Coût |
| --- | --- | --- |
| `GIPHY_API_KEY` | Source GIPHY | Gratuit (clé bêta) |
| `TENOR_API_KEY` | Source Tenor | Gratuit (Google Cloud) |
| `YOUTUBE_API_KEY` | Source YouTube | Gratuit (10 000 unités/jour) |
| `REDDIT_CLIENT_ID` / `REDDIT_CLIENT_SECRET` | Source Reddit | Gratuit pour un usage non commercial |
| `EMBEDDINGS_PROVIDER` + `OPENAI_API_KEY` ou `MISTRAL_API_KEY` + `AI_MONTHLY_BUDGET_USD` | Recherche sémantique par vecteurs | Payant à l'usage, plafonné par le budget |

## Sauvegardes et restauration

Supabase gratuit : sauvegardes quotidiennes conservées 1 jour (7 jours en offre payante). Complément gratuit conseillé : `pg_dump "$DATABASE_URL" -Fc > sauvegarde.dump` programmé chaque semaine (GitHub Actions + stockage R2). Restauration : `pg_restore -d "$DATABASE_URL" --clean sauvegarde.dump`.

## Vérifications après mise en ligne

`/api/health` répond `{"ok":true}`, connexion au studio avec double authentification, téléversement d'une image test, recherche « kamelott », recherche par image de cette image, lancement manuel de « Calculer les tendances » dans Studio → Automatisations.

# État du projet — 12 décembre 2026

## Ce qui fonctionne (testé)

**Site public**
- Accueil « guichet » : saisie géante, exemples de souvenirs, tendances validées ou recherches de la semaine (affichées seulement si le volume est significatif), sélection éditoriale programmable, ref du jour, nouveautés, frise des époques, collections, rayons, suggestions personnelles pour les membres.
- Recherche hybride : fautes, phonétique (« kamelott »), descriptions libres (« le gars qui fait une tête choquée »), répliques, concepts FR/EN, filtres (format, langue, époque, rayon), tris, pagination, « Tu pensais à… », niveau de confiance, état sans résultat avec proposition de fiche. Suggestions instantanées au clavier.
- Dictée vocale (API du navigateur, repli si indisponible). Recherche par image (empreinte visuelle + texte lu dans l'image).
- Fiches : média, vidéo ou lecteur intégré, réplique, origine avec niveau de fiabilité, autres noms, émotions et situations cliquables, transcription, sources et droits, variantes, références similaires, données structurées.
- Actions réelles : copier l'image (PNG), copier le lien, partager (fichier ou lien selon l'appareil), télécharger et sticker PNG 512 px (si les droits le permettent), favori, collection, copier les infos, signaler.
- Explorer, rayons, nouveautés, populaires, cultes, époques, tendances, collections, stickers, hasard, profils publics.
- Comptes : inscription, connexion, déconnexion, confirmation d'e-mail, mot de passe oublié, changement de mot de passe, profil, avatar, historique désactivable, export JSON, suppression définitive.
- Bibliothèque : favoris, collections (privée, par lien, publique), réordonnancement, partage, historique, suivi des propositions.
- Propositions avec média privé jusqu'à validation et détection de doublons (image et texte).
- Pages droits d'auteur / retrait, confidentialité, conditions, à propos. PWA (manifeste, icônes), sitemap, robots, raccourcis « / » et « h ».

**Studio** (`/studio`, rôles et permissions côté serveur, double authentification TOTP)
- Tableau de bord en données réelles, statistiques sur 7/30/90 jours, coût IA.
- Catalogue : filtres, actions groupées, édition complète, termes typés, rayons, médias (principal et variantes), sources, variantes et liens, transcription, historique, suppression.
- Propositions (publier, brouillon, fusionner, compléter, refuser), signalements (retrait pour droits, dépublication, sensible, suspension), utilisateurs (suspension, rôles, événements).
- Tendances (valider, rejeter, mettre en avant, associer), éditorial (mises en avant programmées, collections, packs de stickers, ouverture des propositions), qualité du catalogue.
- Sources (registre, activation, synchronisation manuelle, historique, tri des nouveautés en brouillons), automatisations (planification, exécution manuelle, journaux, relance, alertes), publicité (désactivée, annonceurs, campagnes, statistiques), journal d'audit et boîte d'envoi des e-mails.

## Tests réalisés

- 23 tests unitaires (normalisation, phonétique, analyse de requête, TOTP RFC 6238, score de tendance, signatures de fichiers, empreinte visuelle, permissions, liens de plateformes).
- IA locale vérifiée : 14 requêtes floues évaluées en recherche sémantique ; transcription française d'une vidéo de test exacte, puis retrouvée par la recherche ; OCR et ffmpeg sans binaire système.
- 6 parcours de bout en bout Playwright : recherche approximative, suggestions et fiche, description et absence de résultat, inscription → favori → collection → proposition → export, studio → création → téléversement → recherche par image, modération.
- Typage strict, lint, build de production, captures desktop / mobile / mode sombre de toutes les pages du studio et des principales pages publiques, sans erreur console.

## En cours / reste à faire

Voir [TODO.md](TODO.md) et [KNOWN_ISSUES.md](KNOWN_ISSUES.md). Points principaux : enrichir le catalogue (médias avec droits), activer les sources avec leurs clés, déployer.

## Blocages (décision ou accès requis)

- Mise en ligne : choix de l'hébergeur et création des comptes (Supabase, Vercel, R2) — voir [DEPLOYMENT.md](DEPLOYMENT.md).
- Clés des sources (GIPHY, Tenor, YouTube, Reddit) : facultatives, gratuites.

## Prochaine action prioritaire

Ajouter des médias aux 51 fiches de départ (uniquement ceux dont les droits le permettent) et créer des fiches à partir des recherches sans résultat, puis déployer.

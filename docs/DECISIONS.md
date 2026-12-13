# Décisions

Format : décision, raison, alternative écartée.

1. **Monolithe Next.js + PostgreSQL seul.** Un service, une base, offres gratuites suffisantes (Vercel, Supabase ou Neon). Microservices, Redis et moteur de recherche séparé écartés : inutiles à ce volume, coûteux à maintenir.
2. **Recherche dans PostgreSQL** (plein texte + `pg_trgm` + phonétique maison + `pgvector`). Une seule source de vérité, transactions, aucun service à synchroniser. Meilisearch, Typesense et Elasticsearch écartés pour l'instant : à reconsidérer au-delà de quelques centaines de milliers de fiches ou si la latence dépasse 150 ms.
3. **Deux vecteurs plein texte** (`search_tsv` sans racinisation, `search_tsv_fr` avec). Un seul vecteur mélangeant les deux faisait correspondre « danse » (racine `dans`) au mot « dans ».
4. **Racinisation légère côté application** (choquée → choqu) en plus de `french_stem`, parce que `unaccent` passe avant la racinisation et dégrade les racines des mots accentués.
5. **Embeddings optionnels, désactivés par défaut.** Budget IA à 0 € demandé. Le moteur reste pertinent sans vecteurs grâce aux concepts et aux termes typés ; l'interface est prête pour OpenAI ou Mistral avec budget mensuel, cache et suivi des coûts.
6. **SQL écrit à la main avec `postgres.js`** plutôt qu'un ORM. La recherche repose sur des fonctions PostgreSQL avancées ; un ORM aurait ajouté une couche sans gain. Migrations SQL versionnées.
7. **Cache Components de Next 16 désactivé** (`cacheComponents: false`). Toutes les pages dépendent de la session ou de données vivantes ; le modèle classique est plus simple et sans risque de fuite de cache entre utilisateurs.
8. **Catalogue de départ sans médias.** Republier des images protégées en masse est exclu. Les 51 fiches de départ sont des métadonnées rédigées pour le projet ; les médias s'ajoutent depuis le studio avec un statut de droits explicite.
9. **Sources limitées aux API officielles et flux publics.** Instagram et TikTok sont dans le registre en « ajout manuel » : aucune API ouverte ne permet de les synchroniser légalement.
10. **Tendances jamais publiées automatiquement.** L'algorithme détecte (vitesse et diversité, pas volume brut), l'équipe valide. Sans données suffisantes, l'interface le dit au lieu d'afficher un chiffre.
11. **Mesure sans cookie.** Hash quotidien salé (IP + navigateur) : pas de bannière de consentement nécessaire, pas de suivi d'un jour à l'autre. Contrepartie : les visiteurs ne sont pas dédoublonnés sur plusieurs jours.
12. **Direction artistique « Nuit électrique » (13/12/2026)**, qui remplace le « guichet des souvenirs flous » jugé trop fade par le propriétaire. Fond nuit teinté de bleu, bleu électrique pour les actions, couleurs franches pour les fiches ; Unbounded pour les titres, Instrument Sans pour le texte. Choisie parmi trois pistes (Outremer et corail, Nuit électrique, Papier et bleu Klein), elles-mêmes issues d'un mélange des pistes « Autocollant » et « Verre liquide ». Écarté explicitement : le rendu cartoon (gros contours, ombres décalées) et les tics visuels d'interfaces générées.
13. **E-mails en « boîte d'envoi » sans fournisseur.** Les liens de confirmation et de réinitialisation sont consultables dans le studio tant qu'aucun service d'envoi n'est branché (Resend a une offre gratuite).
14. **Recherche vocale via l'API Web Speech du navigateur.** Gratuit, sans serveur ; repli explicite quand le navigateur ne la propose pas.

# Problèmes connus et limites

- **Catalogue sans médias hébergés.** Les 51 fiches de départ sont textuelles : les cartes affichent la réplique ou le titre. Choix volontaire (droits d'auteur). La recherche par image ne trouve donc que les fiches auxquelles un média a été ajouté.
- **Connecteurs non testés en conditions réelles.** L'environnement de développement bloque les appels réseau sortants. Le code suit les API documentées ; à valider au premier lancement (Studio → Sources → Synchroniser), les erreurs s'affichent dans l'historique.
- **ffmpeg et tesseract absents sur l'hébergement serverless** : pas d'import vidéo ni d'OCR sur Vercel. Fonctionnent en local, en CI et sur un hébergement Docker.
- **Visiteurs non dédoublonnés sur plusieurs jours** : conséquence assumée de la mesure sans cookie.
- **Recherche sémantique par vecteurs désactivée** (budget IA à 0). Les descriptions très éloignées du vocabulaire du catalogue peuvent donner des résultats de confiance faible ; c'est indiqué à l'utilisateur.
- **Limiteur de connexion par compte** : après 8 échecs en 15 minutes, le compte est temporairement bloqué, même pour son propriétaire. Compromis contre la force brute.
- **Dictée vocale** : dépend du navigateur (Chrome, Edge, Safari) ; Firefox ne la propose pas, un message l'explique.
- **Copie d'image** : un GIF est copié en PNG fixe (limite du presse-papiers des navigateurs).

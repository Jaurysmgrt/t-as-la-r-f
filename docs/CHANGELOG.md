# Journal des versions

## 0.1.0 — 12 décembre 2026
Première version complète en local : moteur de recherche hybride, site public, comptes et bibliothèque, contributions, studio d'administration (catalogue, modération, signalements, utilisateurs, tendances, sources, automatisations, éditorial, publicité, statistiques, audit, 2FA), pipeline médias, connecteurs, file de tâches, tests unitaires et de bout en bout, CI.

## 13 décembre 2026
- IA locale gratuite activée par défaut : recherche sémantique (multilingual-e5-small), transcription des vidéos (Whisper small), OCR français + anglais.
- ffmpeg, ffprobe et OCR fournis par npm : import vidéo et OCR possibles sans binaire système (serverless).
- Visuels intégrés légalement : lien YouTube, GIPHY, Tenor, TikTok, Vimeo, Dailymotion ou Wikimedia Commons → lecteur, miniature et crédit officiels.
- API publique v1 en lecture, CORS ouvert, limitée par visiteur.
- `npm run ai:setup` : installation vérifiée (SHA-256) des modèles.
- Application mobile Expo (`mobile/`) branchée sur l'API v1.

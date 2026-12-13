# À faire

## Contenu
- [ ] Coller le lien officiel (YouTube, GIPHY, Tenor, TikTok, Commons) de chacune des 51 fiches de départ dans le studio.
- [ ] Vérifier les origines marquées « estimée » (9 fiches) et compléter les sources.
- [ ] Élargir le catalogue (objectif : 500 fiches) en partant des recherches sans résultat du tableau de bord.

## Produit
- [x] Transcription automatique des vidéos (Whisper local, gratuit), lancée à l'import et à la demande.
- [x] Recherche sémantique activée (modèle local gratuit).
- [x] Visuels intégrés depuis les plateformes officielles (lien collé dans le studio).
- [x] API publique v1 en lecture (`/api/v1/search`, `/refs/:slug`, `/random`, `/trends`, `/suggest`) pour le mobile et les extensions.
- [ ] Description automatique des images par un modèle de vision, marquée « suggérée par IA » (le statut existe déjà).
- [ ] Stickers animés (WebP animé) ; aujourd'hui PNG fixe, le GIF d'origine reste téléchargeable.
- [ ] Collections collaboratives, classements communautaires, palette de commandes.
- [ ] Glisser-déposer pour réordonner les collections (boutons monter/descendre aujourd'hui).

## Technique
- [ ] Déployer (voir DEPLOYMENT.md) puis vérifier en production.
- [ ] Tester chaque connecteur avec une vraie clé (le code suit les documentations officielles mais n'a pas pu être appelé depuis l'environnement de développement).
- [ ] Scan de sécurité dynamique (HawkScan ou OWASP ZAP) sur l'URL de préproduction.
- [ ] Envoi réel des e-mails (Resend).
- [ ] Sauvegarde hebdomadaire `pg_dump` automatisée.

## Plus tard (évalué, non commencé)
- Application mobile, extension de partage iOS (Share Extension) et Android (Sharesheet), claviers personnalisés (iOS Keyboard Extension, Android Commit Content API). La PWA couvre déjà le partage par la feuille de partage du système quand le navigateur le permet.

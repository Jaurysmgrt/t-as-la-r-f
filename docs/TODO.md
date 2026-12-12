# À faire

## Contenu
- [ ] Ajouter des médias aux fiches de départ quand les droits le permettent (licences libres, intégrations officielles).
- [ ] Vérifier les origines marquées « estimée » (9 fiches) et compléter les sources.
- [ ] Élargir le catalogue (objectif : 500 fiches) en partant des recherches sans résultat du tableau de bord.

## Produit
- [ ] Transcription automatique des vidéos (fournisseur Whisper ou équivalent, avec budget) ; aujourd'hui la transcription est saisie ou collée depuis des sous-titres.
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

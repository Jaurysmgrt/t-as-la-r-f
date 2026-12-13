# T'as la ref ? — application mobile (Expo)

Recherche floue, fiche, copie de la réplique, partage. Toute l'intelligence (orthographe, phonétique, sens proche) est côté serveur, via l'API publique v1.

## Lancer sur ton téléphone

1. Installe **Expo Go** (App Store / Play Store).
2. `cd mobile && npm install && npx expo start`, puis scanne le QR code.
3. Adresse du serveur : `extra.apiUrl` dans `app.json`. Tant que le site est privé, ajoute le code dans `extra.accessCode` (ne le publie pas dans le dépôt). Tant que le site n'est pas en ligne, mets l'adresse de ton ordinateur sur le même Wi-Fi (ex. `http://192.168.1.20:3000`) avec `npm run dev` lancé à la racine.

## Publier (quand le site sera en ligne)

`npx eas build --platform android` (gratuit, compte Expo) et `--platform ios` (compte Apple Developer, 99 $/an).

## Vérifié ici

Typage strict et bundle Android (Metro) qui compile. Pas testé sur un vrai téléphone : l'environnement de développement n'a ni émulateur ni accès à Expo.

## Pas encore fait

Clavier personnalisé (iOS Keyboard Extension, Android IME avec Commit Content API) et extension de partage : demandent du code natif et un build EAS, voir docs/TODO.md.

# Design system

Concept : **le guichet des souvenirs flous.** On vient avec un souvenir approximatif, on repart avec la référence. Tout est calme sauf la saisie de l'accueil.

## Couleurs (variables CSS dans `src/app/globals.css`)

| Rôle | Clair | Sombre |
| --- | --- | --- |
| `--paper` fond | #EEF0F7 papier givré | #10132A |
| `--ink` texte | #161A33 encre bleue | #E7E9F6 |
| `--periwinkle` surfaces d'accent | #A9B4F2 | #8F9CF0 |
| `--cobalt` actions, focus, liens actifs | #2E3FD9 | #7B88FF |
| `--lemon` touche rare : sélection, « sponsorisé », compteurs du studio | #E8F06A | idem |
| `--tone-1…6` fonds de fiches sans média, désaturés | | |

Règles : le cobalt ne sert jamais à décorer ; le citron apparaît au plus une fois par écran ; pas de dégradé hors du guichet de l'accueil.

## Typographie

- **Bricolage Grotesque Variable** (OFL) : titres, saisie de recherche, répliques sur les fiches. Largeur réduite (`font-stretch: 92%`) et approche serrée pour les grands corps.
- **Geist Sans** (OFL) : texte courant, interface.
- Échelle ~1,25, tailles fluides `clamp()` pour `--t-xl` à `--t-3xl`. Lignes de texte ≤ 70 caractères.
- Pas de capitales, pas d'étiquettes au-dessus des titres, pas de mot isolé mis en couleur.

## Formes et profondeur

Rayons hiérarchisés : puces 999 px, champs 8 px, fiches 14 px, panneaux 28 px. Ombres bleutées uniquement au survol et pour les éléments flottants. Verre dépoli (`backdrop-filter`) réservé à l'en-tête collant, aux suggestions et à la barre d'onglets mobile. Grain SVG fin sur le guichet.

## Composants

Boutons (`.btn`, `-primary`, `-ghost`, `-danger`, `-sm`, `-icon`), champs (`.input`, `.select`, `.textarea`, `.check`), puces (`.chip`, `aria-current` pour l'état actif), étiquettes (`.tag`, `-estimate` pointillés pour les infos non vérifiées, `-sponsored`), fiches (`.fiche` avec média ou réplique), murs (`.wall` en colonnes), rails horizontaux (`.rail`), frise (`.timeline`), piles de collections (`.stack-card`), états vides (`.empty`), squelettes (`.skeleton`), toasts, dialogues (`dialog.sheet`). Studio : `.kpi`, `.panel`, `table.data`, `.status` (ok, warn, err, info).

## Mouvement

Une seule animation remarquable : l'éventail des piles de collections au survol. Le reste répond aux actions : apparition des suggestions, toasts à ressort, soulèvement des fiches au survol, transitions de page natives (View Transitions). Tout est coupé avec `prefers-reduced-motion`, y compris le défilement des exemples dans la saisie.

## Rédaction

Tutoiement, phrases courtes, verbes d'action (« Retrouver », « Copier l'image », « Proposer cette référence »). Une erreur dit ce qui s'est passé et quoi faire. Un écran vide invite à agir. Une information non vérifiée est marquée comme telle.

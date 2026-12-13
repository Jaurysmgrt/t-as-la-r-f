# Design system

Concept : **Nuit électrique.** Un fond nuit teinté de bleu, sur lequel les memes et les fiches ressortent en couleurs franches. Le bleu électrique sert à agir. Choisie le 13/12/2026 parmi trois pistes (canevas « T'as la ref ? — pistes de DA »), d'après le brief `docs/DA_REFERENCES.md`.

## Couleurs (variables CSS dans `src/app/globals.css`, `mobile/src/theme.ts`)

| Rôle | Valeur |
| --- | --- |
| `--paper` fond | #0C0E22 nuit |
| `--paper-2` surfaces en retrait | #14173A |
| `--card` fiches, panneaux | #181C45 |
| `--ink` texte | #F4F5FF |
| `--ink-2` / `--ink-3` texte secondaire / discret | #B9BEE6 / #8F95C4 |
| `--cobalt` actions, état actif | #3D4BFF bleu électrique |
| `--cobalt-ink` liens sur fond nuit | #9AA3FF |
| `--lemon` rare : sélection, sponsorisé, compteurs | #C9BCFF lilas |
| `--tone-1…6` fiches sans média, **selon l'époque** | avant 2000 #C2389E prune, 2000–2009 #9B4DFF violet, 2010–2014 #6236FF ultraviolet, 2015–2019 #3D4BFF électrique, depuis 2020 #1793FF bleu ciel, inconnue #2A2F7A ; texte blanc. On lit l'âge d'une ref à sa couleur. |

Règles : un seul thème, sombre. Le bleu électrique ne décore pas, il signale ce qu'on peut faire. Pas de jaune ni de multicolore : les fiches restent dans la famille bleu–violet, ce sont les vrais médias qui apportent la couleur. Pas de dégradé décoratif, pas de contour épais, pas d'ombre décalée.

## Typographie

- **Unbounded** (OFL) : titres, marque, répliques sur les fiches. Large et ronde, en graisse 600–700, approche légèrement négative.
- **Instrument Sans** (OFL) : texte courant, interface.
- Échelle mesurée (Unbounded est large) : `--t-3xl` plafonne à 3,6 rem. `text-wrap: balance` sur les titres.

## Formes et profondeur

Rayons doux : puces 999 px, champs 12 px, fiches 22 px, panneaux 30 px. Ombres profondes uniquement au survol et pour les éléments flottants. Verre dépoli (`backdrop-filter`) réservé à l'en-tête collant, aux suggestions et à la barre d'onglets mobile. Barre de recherche blanche, seule surface claire de l'écran.

## Composants

Boutons (`.btn`, `-primary`, `-ghost`, `-danger`, `-sm`, `-icon`), champs (`.input`, `.select`, `.textarea`, `.check`), puces (`.chip`, `aria-current` pour l'état actif), étiquettes (`.tag`, `-estimate` pointillés pour les infos non vérifiées, `-sponsored`), fiches (`.fiche` avec média ou réplique), murs (`.wall` en colonnes), rails horizontaux (`.rail`), frise (`.timeline`), piles de collections (`.stack-card`), états vides (`.empty`), squelettes (`.skeleton`), toasts, dialogues (`dialog.sheet`). Studio : `.kpi`, `.panel`, `table.data`, `.status` (ok, warn, err, info).

## Mouvement

Une seule animation remarquable : l'éventail des piles de collections au survol. Le reste répond aux actions : apparition des suggestions, toasts à ressort, soulèvement des fiches au survol, transitions de page natives (View Transitions). Tout est coupé avec `prefers-reduced-motion`, y compris le défilement des exemples dans la saisie.

## Rédaction

Tutoiement, phrases courtes, verbes d'action (« Retrouver », « Copier l'image », « Proposer cette référence »). Une erreur dit ce qui s'est passé et quoi faire. Un écran vide invite à agir. Une information non vérifiée est marquée comme telle.

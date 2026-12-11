# Design : « Envies »

Direction choisie par Ugo le 11 décembre 2026 (option F parmi six maquettes). Pour toute évolution, la skill `ui-ux-pro-max` sert de référence.

## Idée
Un ciel du soir : dégradé lavande puis pêche en haut de chaque page, qui se fond dans une page blanche (ou violet nuit en mode sombre). Les affiches apportent la couleur, l'interface reste calme.

## Couleurs
| Rôle | Clair | Sombre |
|---|---|---|
| Fond | `#FFFFFF` | `#16121F` |
| Ciel haut / bas | `#ECE7FF` / `#FFEBDF` | `#2A2150` / `#3A2232` |
| Texte | `#1B1530` | `#F2EFFA` |
| Texte secondaire | `#5E5874` (6,7:1) | `#ABA4C2` (7,7:1) |
| Accent violet | `#5B3DF5` (6,1:1) | `#A593FF` |

## Typographie
Figtree (variable, auto-hébergée via @fontsource), graisses 400 à 800. Titres en 800, interlettrage serré.

## Composants clés
- **Noter** : recherche en haut ; sans recherche, « Envie de quoi ce soir ? » avec des pastilles (durée, ambiance, ma liste), un titre proposé avec l'heure de fin, puis deux autres idées.
- **Note** : une piste à 10 crans ; le cran choisi devient un grand curseur rond ; les flèches du clavier déplacent la note et le focus.
- **Cartes** : coins 22 px, ombre douce décalée (`--lift`), pas de bordure.
- **Onglets** : barre blanche en bas sur téléphone, onglet actif en violet gras.

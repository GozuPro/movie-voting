# Mode Livres — design court

**Pourquoi** : Ugo aime l'app films et veut la même chose pour ses lectures : noter des livres de 1 à 10, en découvrir, garder une liste « À lire ».

**Décidé par Ugo (2026-12-13)** : les livres s'ajoutent aux films (pas de remplacement). Un bouton Films / Livres permet de basculer. À chaque ouverture, l'app démarre sur les films.

## Approches envisagées
1. **Même carnet, nouveau type `book`** (retenu) : un livre est un « titre » de type `book` rangé avec les notes, la liste et les skips existants. Toutes les pages (Découvrir, Noter, Mes titres, fiche) se réutilisent et filtrent selon le mode. Aucun changement des règles Firestore.
2. Collections séparées et pages livres à part : plus étanche mais double presque tout le code.
3. Remplacer TMDB par une source livres : exclu, Ugo garde les films.

## Source des données
Google Books (gratuit, couvertures et résumés en français). Clé facultative `VITE_GOOGLE_BOOKS_API_KEY` (variable GitHub `GOOGLE_BOOKS_API_KEY`) ; sans clé, les appels partent sans clé (quota partagé, risque de blocage). Réponses gardées 12 h comme pour TMDB.

## Ce que voit Ugo en mode Livres
- Sélecteur **Films | Livres** en haut à gauche des pages principales (compte en haut à droite). Onglets : Découvrir, Noter, **Mes livres**.
- **Découvrir** : recherche de livres/auteurs ; **Pour toi** (dès 5 livres notés, à partir des livres notés 8+ : même auteur, même genre) ; **À lire** ; rangées par genre (Romans, Polars et thrillers, Science-fiction et fantasy, BD et mangas).
- **Noter** : mêmes cartes Skip / Valider / **À lire**, idées tirées des livres aimés + livres des rangées de genre.
- **Mes livres** : même grille et filtres (sans Films/Séries ni « À contre-courant », pas de moyenne publique fiable pour les livres).
- **Fiche livre** : couverture, auteur, année, genres, nombre de pages, résumé, « Écrit par » (auteur cliquable → page auteur avec ses livres).
- **Exporter pour une IA** suit le mode (texte sur les livres en mode Livres).

## Non-objectifs
Pas de tendances ni de « plus lus de l'année » (aucune source gratuite fiable), pas de moyenne publique, pas d'import Goodreads/Babelio.

## Limites connues
Google Books a plusieurs éditions d'un même livre : les suggestions écartent aussi les livres dont le titre est déjà noté, listé ou passé. Les couvertures Google sont en petite taille.

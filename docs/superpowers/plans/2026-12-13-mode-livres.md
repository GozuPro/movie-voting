# Mode Livres Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Noter, découvrir et lister des livres à côté des films, avec un sélecteur Films | Livres (films par défaut).
**Architecture:** Un livre est un `Title` de type `'book'` (id Google Books dans `tmdbId`), rangé dans les mêmes collections Firestore. Un contexte `mode` filtre chaque page ; `lib/catalog.ts` aiguille détails et idées vers TMDB ou Google Books.
**Tech Stack:** React 19, Vite, Firebase, TMDB, Google Books v1, Vitest.
**Spec:** docs/superpowers/specs/2026-12-13-mode-livres-design.md

## Global Constraints
- Textes en français ; films par défaut à chaque ouverture (état en mémoire, jamais sauvegardé).
- Aucun changement de `firestore.rules`. Pas de nouvelle dépendance.
- Clé `VITE_GOOGLE_BOOKS_API_KEY` facultative ; jamais commitée.

## Review Focus
- Un compte neuf (0 note) en mode Livres : Découvrir et Noter s'affichent sans skeleton infini.
- Google Books en erreur (429/quota) : message « … n'ont pas pu être chargés », pas de blocage.
- Livre sans couverture / sans auteur / sans date : affiche l'initiale, pas de « undefined ».
- Autre édition d'un livre déjà noté : n'est pas reproposée (filtre par titre).
- Les livres n'apparaissent jamais en mode Films (Mes titres, Découvrir, Noter, export) et inversement.

### Task 1: Google Books client + catalogue
**Files:** Create `src/lib/books.ts`, `src/lib/books.test.ts`, `src/lib/catalog.ts`; Modify `src/lib/tmdb.ts` (export `fetchKept`, `Kind`, `Title.by`, `TitleDetails.pages`, `posterUrl` accepte une URL complète).
**Interfaces:** `searchBooks(q, opts?: {fr?: boolean; page?: number; newest?: boolean}): Promise<Title[]>`, `getBook(id: string): Promise<TitleDetails>`, `bookIdeas(seed: Title): Promise<Title[]>`, `BOOK_SHELVES: [label, query][]`; `getDetails(type: Kind, id: string|number)`, `getIdeas(t: Title)`.
- [ ] Tests : volume → Title (https, sans edge=curl, année, premier auteur), doublons d'édition retirés, détails (résumé sans HTML, genres découpés, pages, auteurs en crew), erreur 429 rejetée.
- [ ] Implémenter, `npm test` vert, commit.

### Task 2: Mode et sélecteur
**Files:** Create `src/lib/mode.ts`; Modify `src/App.tsx`, `src/styles.css`, `src/lib/labels.ts` (`watchLabel`, `typeLabel('book')`).
- [ ] Test App : sélecteur visible, « Livres » change l'onglet en « Mes livres ».
- [ ] Implémenter, commit.

### Task 3: Pages en mode Livres
**Files:** Modify DiscoverPage, SwipePage, MyTitlesPage, TitlePage, PersonPage (+ `/auteur/:name`), SearchTitles, TitleAbout, useForYou, ExportPage, lib/export.ts, ratings.ts, AccountPage.
- [ ] Tests : Discover livres (rangées de genre, Pour toi « Parce que tu as aimé »), Noter livres (« À lire »), Mes livres filtre par mode, export livres.
- [ ] Implémenter, `npm test` + `npm run build`, commit.

### Task 4: Vérification
- [ ] Captures clair/sombre (données simulées), parcours nouveau compte sur émulateur, SETUP.md (clé Google Books), workflow (variable), PR.

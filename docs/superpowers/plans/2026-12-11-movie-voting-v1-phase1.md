# Movie Voting v1, phase 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A deployed, Google-gated app where an allowlisted user searches films/series, rates them 1–10 and browses their own rated titles.

**Architecture:** Static React SPA on GitHub Pages; Firebase Auth (Google) + Firestore, privacy enforced by Firestore rules; TMDB called from the browser.

**Tech Stack:** Vite 8, React 19, TypeScript, react-router (HashRouter), firebase 13, vitest 5 + Testing Library, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-12-11-movie-voting-design.md`

## Global Constraints
- UI copy in French. Vite `base: '/movie-voting/'`. HashRouter.
- Env vars only via `import.meta.env`: `VITE_TMDB_API_KEY`, `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`. No `.env` committed; `.env.example` lists them.
- TMDB: `https://api.themoviedb.org/3`, `language=fr-FR`, posters `https://image.tmdb.org/t/p/w342{poster_path}`.
- Colors/typography exactly as the spec's Design section. Geist via `@fontsource-variable/geist`.

## Review Focus
- TMDB search returns people and titles without poster or date → people dropped, missing poster shows a neutral placeholder, missing year shows nothing (Task 2 test).
- Signed-in Google account not in the allowlist → "Accès réservé" screen with a sign-out button, no data read (Task 3 test).
- Network/TMDB failure during search → an inline error "La recherche n'a pas abouti. Vérifie ta connexion et réessaie.", no crash (Task 5 test).
- Rating an already-rated title → the existing rating is shown and replaced, not duplicated (doc id `{type}-{tmdbId}`, Task 4 test).
- Empty "Mes titres" → message "Aucun titre noté pour l'instant." with a link to Noter (Task 5 test).

---

### Task 1: Scaffold, CI and Pages deploy
**Files:** Create `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/styles.css`, `src/App.test.tsx`, `.env.example`, `.gitignore`, `.github/workflows/ci.yml`, `.github/workflows/deploy.yml`, `public/manifest.webmanifest`, `public/icon.svg`, `README.md`, `CLAUDE.md`.
**Produces:** `App` with routes `/` (Noter), `/mes-titres`, `/titre/:type/:id`, `/a-propos`; bottom tab bar.
- [ ] Test `App.test.tsx`: renders tab bar with links "Noter", "Mes titres".
- [ ] Run `npm test` → FAIL; implement; → PASS. `npm run build` succeeds.
- [ ] `ci.yml`: on pull_request: `npm ci && npm test && npm run build`. `deploy.yml`: on push to main: build with `vars`/`secrets` mapped to the VITE_* env, `actions/upload-pages-artifact` (`dist`), `actions/deploy-pages`.
- [ ] Commit `chore: scaffold app, CI and Pages deploy`.

### Task 2: TMDB client
**Files:** `src/lib/tmdb.ts`, `src/lib/tmdb.test.ts`.
**Produces:** `type MediaType = 'movie' | 'tv'`; `interface Title { type: MediaType; tmdbId: number; title: string; year: number | null; posterPath: string | null; genreIds: number[] }`; `interface TitleDetails extends Title { genres: string[]; overview: string; people: string[] /* directors or creators */; runtime: number | null; seasons: number | null }`; `searchTitles(q: string): Promise<Title[]>` (`/search/multi`); `getTitleDetails(type, id): Promise<TitleDetails>` (`append_to_response=credits` for movies); `posterUrl(path: string | null): string | null`.
- [ ] Tests with mocked `fetch`: multi results with `media_type: 'person'` dropped; tv `name`/`first_air_date` mapped to `title`/`year`; empty date → `year: null`; non-2xx → throws.
- [ ] Implement; tests pass; commit `feat: TMDB client`.

### Task 3: Firebase, Google sign-in, allowlist gate, rules
**Files:** `src/lib/firebase.ts`, `src/auth/AuthGate.tsx`, `src/auth/AuthGate.test.tsx`, `firestore.rules`, `firebase.json`.
**Produces:** `auth`, `db` exports; `useSession(): { status: 'loading' | 'signedOut' | 'denied' | 'allowed'; user: User | null }`; `AuthGate` renders children only when `allowed`.
- [ ] Tests (mock `useSession`): signedOut → button "Continuer avec Google"; denied → "Accès réservé" + "Se déconnecter"; allowed → children.
- [ ] Allowed = `getDoc(allowlist/{email lowercased})` exists. Rules per spec: `allowlist/{email}` read if `request.auth.token.email == email`, write if admin; `admins/{uid}` read own; `users/{uid}/{document=**}` read/write if `request.auth.uid == uid` and allowlisted.
- [ ] Tests pass; commit `feat: Google sign-in with allowlist`.

### Task 4: Ratings store and filtering
**Files:** `src/lib/ratings.ts`, `src/lib/filter.ts`, `src/lib/filter.test.ts`, `src/lib/ratings.test.ts`.
**Produces:** `interface Rating extends Title { genres: string[]; rating: number; ratedAt: number }`; `ratingId(t: Title): string` → `` `${type}-${tmdbId}` ``; `saveRating(uid, title: TitleDetails, rating: number)` (setDoc, rating integer 1–10 else throw); `deleteRating(uid, id)`; `useRatings(uid): Rating[] | null` (onSnapshot); `filterRatings(list, f: { query?: string; type?: MediaType; minRating?: number; genre?: string; year?: number }, sort: 'date' | 'rating' | 'title'): Rating[]`.
- [ ] Tests: `ratingId` stable; `saveRating` rejects 0 and 11 and 7.5; filter by accent-insensitive query ("amelie" finds "Amélie"), type, minRating, genre, year; sorts (date desc, rating desc then title, title fr collation).
- [ ] Commit `feat: ratings store and filters`.

### Task 5: Screens
**Files:** `src/components/RatingBar.tsx`, `src/pages/RatePage.tsx`, `src/pages/MyTitlesPage.tsx`, `src/pages/TitlePage.tsx`, `src/pages/AboutPage.tsx`, tests beside each.
**Consumes:** Tasks 2–4.
- [ ] `RatingBar({ value: number | null; onChange(n: number) })`: 10 buttons `aria-label="Note n sur 10"`, big digit. Test: click 8 calls onChange(8); arrow keys move.
- [ ] RatePage: debounced (300 ms) search, results with poster/year/type, select → details + RatingBar + "Enregistrer la note" → toast "Note enregistrée". Tests: error copy from Review Focus; existing rating preselected.
- [ ] MyTitlesPage: search field, Films/Séries switch, filters, sort, empty state copy from Review Focus. TitlePage: details + edit/remove. AboutPage: TMDB logo + exact attribution sentence.
- [ ] Use the frontend-design skill for styling; check at 375 px and 1280 px.
- [ ] Commit `feat: rate, my titles, title and about screens`.

### Task 6: Setup guide
**Files:** `docs/SETUP.md` (French, step by step: Firebase project, enable Google provider, add authorized domain `gozupro.github.io`, create Firestore, publish rules, add own email to `allowlist` and uid to `admins`, TMDB key, GitHub Pages source = GitHub Actions, Actions variables/secrets).
- [ ] Commit `docs: setup guide`.

# Movie Voting — design

Approved by Ugo on 2026-12-11. Full proposal (French): https://claude.ai/artifact/3xvCXVp5VdQF73GVoqFNqF

## Intent
A personal notebook of films and TV series. Each user rates what they watched from 1 to 10, finds their history fast,
and gets suggestions and recommendations from their own tastes. Mobile first. UI in French.

## Goals (v1)
- Google sign-in only. Only allowlisted emails get in; others see "Accès réservé".
- Search films and series (TMDB, fr-FR), rate 1–10, edit or remove a rating. A series is rated as a whole.
- "Mes titres vus": list, search by title, filter by type (film/série), rating, genre, year; sort by date, rating, title.
- Title sheet: poster, title, year, genres, director or creator, synopsis, runtime or number of seasons, my rating.
- Phase 2 of v1: Discover (trending, not yet rated), recommendations (seeded by ratings >= 8, boosted when recommended
  by several liked titles, genres averaging <= 4 pushed down, already rated / to-watch removed, each with
  "Parce que tu as aimé X"), shown from 5 ratings; "À voir" list; Administration page to manage the allowlist.

## Non-goals / anti-goals
- No sharing: nobody sees anyone else's ratings. A leak between notebooks is a failure.
- No per-season ratings, no reviews, no store apps, no import, no cinema theme.

## Constraints
- Free hosting: public GitHub repo `GozuPro/movie-voting`, GitHub Pages at `https://gozupro.github.io/movie-voting/`.
- Firebase Spark plan (no card): Authentication (Google) + Firestore. No Cloud Functions (Blaze only).
- No secret in the repo. Firebase web config and the TMDB read key are injected at build from GitHub Actions variables/secrets.
- TMDB attribution in an "À propos" page: logo + "This product uses the TMDB API but is not endorsed or certified by TMDB."
- Personal data (emails) never committed: the allowlist lives in Firestore only.

## Approaches considered
- A. GitHub Pages + Firebase — chosen by Ugo (fewest accounts, no pause, github.io link).
- B. Vercel + Neon + Auth.js — rejected: 5 accounts, longer Google setup.
- (Earlier) Supabase — rejected by Ugo (7-day pause). Private GitHub Pages — needs Enterprise.

## Design
- Static SPA: React + Vite + TypeScript, HashRouter (Pages has no SPA fallback), `base: '/movie-voting/'`.
- Firestore data: `allowlist/{email}` (empty doc), `admins/{uid}` (created by hand in the console),
  `users/{uid}/ratings/{type}-{tmdbId}`, later `users/{uid}/watchlist/{type}-{tmdbId}`.
- Security rules are the privacy boundary: a user reads/writes only `users/{own uid}/**` and only if
  `allowlist/{token.email}` exists; a user can read only their own allowlist doc; admins manage the allowlist.
- Visual: modern, neutral, light/dark from the system; Geist font; colors Givre #F4F6F9, Graphite #1C2230,
  Acier #6B7385, Ligne #DDE2EA, Outremer #2F4BFF; posters bring the color; rating = 10-segment bar + large digit;
  bottom tab bar Noter / Mes titres / Découvrir.
- Deploy: GitHub Actions — tests + build on PRs; on push to `main`, build and deploy to Pages.

## Left to the builder
Component structure, exact copy beyond what is above, icons, empty states (each must say what to do next).

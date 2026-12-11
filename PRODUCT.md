# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Ugo and a few people he invites, each using the app alone for themselves. Main situation: just after watching a film or an episode, phone in hand, they record a 1–10 rating; later they look up what they already saw or look for what to watch next.

## Product Purpose
Movie Voting is a personal notebook of films and TV series. Each member rates what they watched from 1 to 10, finds their history fast, and gets suggestions and recommendations drawn from their own likes and dislikes. Success: rating a title takes a few seconds on a phone, and recommendations feel personal.

## Positioning
A private notebook, not a social network: no feed, no followers, no public reviews. Recommendations come only from your own ratings and say why ("Parce que tu as aimé…").

## Operating Context
Used mostly on a phone (installable on the home screen), also on a computer. Data about titles (posters, year, genres, director or creator, synopsis) comes from TMDB in French. Sign-in with a Google account; only invited addresses get in.

## Capabilities and Constraints
- Rate films and series 1–10 (a series is rated as a whole, not per season), edit or remove a rating.
- "Mes titres": search, filter by type, rating, genre; sort by date, rating, title.
- "Découvrir": recommendations from titles rated 8+ (from 5 ratings), "À voir" list, weekly trends.
- Strictly private: nobody sees another member's ratings or lists.
- Static app on GitHub Pages, Firebase (Google sign-in, Firestore, free plan), TMDB API (attribution required on an "À propos" page).
- UI language: French. Owner is not a developer.
- Undecided: an admin page to manage invited addresses.

## Brand Commitments
- Name: Movie Voting.
- Owner asked for something modern; he rejected a cinema-theater theme (velvet, usherette, marquee) in the first proposal.

## Evidence on Hand
Real content comes from TMDB at runtime (posters, titles, synopses). No testimonials, metrics or press: do not invent any.

## Product Principles
- Rating is the main gesture: it must be fast and satisfying on a phone.
- Posters are the content; the interface stays out of their way.
- Private by default: nothing suggests sharing or an audience.
- Every recommendation explains itself.

## Accessibility & Inclusion
WCAG AA contrast and touch targets (see the 2026-12-11 audit). Light and dark following the system setting.

# Movie Voting

- Owner (Ugo) is not a developer and writes in French: UI copy, docs and PR descriptions in French.
- Static React + Vite SPA on GitHub Pages; Firebase Auth (Google) + Firestore; TMDB from the browser. No server code: Firebase Spark plan (no Cloud Functions).
- Privacy boundary = `firestore.rules`. Nobody sees another user's data. Never commit emails, `.env*` (except `.env.example`) or keys.
- HashRouter and Vite `base: '/movie-voting/'` are required by GitHub Pages.
- Use the `ponytail` skill (smallest complete change) for coding work and the frontend-design or `impeccable` skill for UI (Impeccable: skill only, no hook, telemetry off).
- Design and plans: `docs/superpowers/`.
- Checks: `npm test` and `npm run build` must pass before a PR.

# Movie Voting

Carnet personnel de films et de séries : note de 1 à 10 ce que tu as vu, retrouve ton historique et découvre des recommandations tirées de tes goûts.

- Application : https://gozupro.github.io/movie-voting/ (accès sur invitation, connexion Google)
- Conception : [docs/superpowers/specs/2026-12-11-movie-voting-design.md](docs/superpowers/specs/2026-12-11-movie-voting-design.md)
- Mise en place (Firebase, TMDB, GitHub Pages) : [docs/SETUP.md](docs/SETUP.md)

## Développement

```bash
cp .env.example .env.local   # puis remplis les valeurs
npm install
npm run dev
npm test
```

Chaque push sur `main` est construit et publié automatiquement sur GitHub Pages.

## Crédits

Les données et images des films et séries viennent de [TMDB](https://www.themoviedb.org/).
This product uses the TMDB API but is not endorsed or certified by TMDB.

La skill `.claude/skills/ui-ux-pro-max` vient de [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) (licence MIT, voir son fichier LICENSE). Elle sert de référence pour le design et fonctionne entièrement en local.

La skill `.claude/skills/ponytail` vient de [dietrichgebert/ponytail](https://github.com/dietrichgebert/ponytail) (licence MIT, voir son fichier LICENSE).

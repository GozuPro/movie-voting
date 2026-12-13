# Mise en place de Movie Voting

Trois comptes gratuits à configurer une seule fois : Firebase (connexion Google et données), TMDB (infos des films et séries) et GitHub Pages (mise en ligne). Compte environ 20 minutes.

## 1. Firebase

1. Va sur [console.firebase.google.com](https://console.firebase.google.com) avec ton compte Google, clique sur **Créer un projet**, nomme-le `movie-voting`. Tu peux désactiver Google Analytics.
2. **Connexion Google** : menu **Authentication** > **Commencer** > onglet **Sign-in method** > **Google** > active-le, choisis ton e-mail d'assistance > **Enregistrer**.
3. Toujours dans Authentication, onglet **Paramètres** > **Domaines autorisés** > **Ajouter un domaine** > `gozupro.github.io`.
4. **Base de données** : menu **Firestore Database** > **Créer une base de données** > emplacement en Europe (`eur3`) > **mode production**.
5. **Règles d'accès** : dans Firestore, onglet **Règles**, remplace tout le contenu par celui du fichier [`firestore.rules`](../firestore.rules) du repository, puis **Publier**. Ce sont ces règles qui garantissent que chacun ne voit que son propre carnet.
6. **Ta place sur la liste d'accès** : onglet **Données** > **Commencer une collection** > identifiant `allowlist` > identifiant du document = ton adresse Gmail en minuscules > ajoute un champ `ajoute` de type booléen à `true` > **Enregistrer**. Fais de même pour chaque personne que tu veux inviter.
7. **Identifiants de l'appli** : roue crantée > **Paramètres du projet** > en bas, **Ajouter une application** > icône Web `</>` > nom `movie-voting` (sans Firebase Hosting). Firebase affiche un bloc `firebaseConfig` : garde de côté `apiKey`, `authDomain`, `projectId` et `appId`. Ces valeurs ne sont pas secrètes.

## 2. TMDB

1. Crée un compte sur [themoviedb.org](https://www.themoviedb.org/signup) et confirme ton e-mail.
2. Va dans **Paramètres** > **API** > demande une clé de type **Developer**, usage personnel et non commercial. Indique l'adresse `https://gozupro.github.io/movie-voting/`.
3. Copie la **Clé d'API** (la valeur courte, pas le long « jeton d'accès »).

## 3. GitHub Pages

Dans le repository [GozuPro/movie-voting](https://github.com/GozuPro/movie-voting) :

1. **Settings** > **Pages** > **Source** : choisis **GitHub Actions**.
2. **Settings** > **Secrets and variables** > **Actions** :
   - onglet **Secrets** > **New repository secret** : nom `TMDB_API_KEY`, valeur = ta clé TMDB ;
   - onglet **Variables** > **New repository variable**, quatre fois : `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID`, `FIREBASE_APP_ID`, avec les valeurs de l'étape 1.7.
3. Onglet **Actions** > **Deploy to GitHub Pages** > **Run workflow**. Deux minutes plus tard, l'appli est sur [gozupro.github.io/movie-voting](https://gozupro.github.io/movie-voting/).

Ensuite, chaque modification fusionnée dans `main` est mise en ligne automatiquement.

## 4. Livres (Google Books)

Le mode Livres lit les infos des livres sur Google Books. Sans clé, Google peut refuser les recherches ; avec une clé gratuite, c'est fiable.

1. Va sur [console.cloud.google.com](https://console.cloud.google.com) et choisis en haut le projet `movie-voting` (celui de Firebase).
2. **API et services** > **Bibliothèque** > cherche **Books API** > **Activer**.
3. **API et services** > **Identifiants** > **Créer des identifiants** > **Clé API**. Copie la clé. Tu peux la limiter : **Restrictions relatives aux applications** > **Sites web** > `https://gozupro.github.io/*`, et **Restrictions relatives aux API** > **Books API**.
4. Dans le repository GitHub : **Settings** > **Secrets and variables** > **Actions** > onglet **Variables** > **New repository variable** : nom `GOOGLE_BOOKS_API_KEY`, valeur = la clé. Relance ensuite **Actions** > **Deploy to GitHub Pages** > **Run workflow**.

## 5. Administrateur

Pour ouvrir la page **Compte > Gérer les accès** (ajouter ou retirer des emails autorisés) : après ta première connexion, va dans Firebase > **Authentication** > **Users**, copie ton **UID**, puis dans Firestore crée une collection `admins` avec un document dont l'identifiant est cet UID (champ `role` = `admin`). Seul ce compte verra la page ; les règles Firestore refusent la liste des accès à tous les autres.

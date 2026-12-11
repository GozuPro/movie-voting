import { logOut, useSession } from '../auth/session'

export function AccountPage() {
  const { user } = useSession()
  return (
    <section>
      <h1>Compte</h1>
      <div className="panel">
        <p>Connecté avec {user?.email}</p>
        <button onClick={logOut}>Se déconnecter</button>
      </div>
      <h2>À propos</h2>
      <p>Movie Voting est un carnet personnel : tes notes ne sont visibles que par toi.</p>
      <p>
        Les informations et affiches des films et séries viennent de{' '}
        <a href="https://www.themoviedb.org/" target="_blank" rel="noreferrer">TMDB</a>.
      </p>
      <p lang="en" className="facts">This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
    </section>
  )
}

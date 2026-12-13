import { Link } from 'react-router'
import { logOut, useSession } from '../auth/session'

export function AccountPage() {
  const { user, isAdmin } = useSession()
  return (
    <section>
      <h1>Compte</h1>
      <div className="panel">
        <p>Connecté avec {user?.email}</p>
        <button onClick={logOut}>Se déconnecter</button>
      </div>
      <h2>Demander des idées à une IA</h2>
      <p>Un texte avec tes notes, tes goûts et ce qu'il faut éviter, à coller dans Claude, ChatGPT ou Gemini.</p>
      <Link className="button-link" to="/exporter">Exporter pour une IA</Link>
      {isAdmin && (
        <>
          <h2>Administration</h2>
          <p>Choisis qui peut se connecter à l'application.</p>
          <Link className="button-link" to="/administration">Gérer les accès</Link>
        </>
      )}
      <h2>À propos</h2>
      <p>Movie Voting est un carnet personnel : tes notes ne sont visibles que par toi.</p>
      <p>
        Les informations et affiches des films et séries viennent de{' '}
        <a href="https://www.themoviedb.org/" target="_blank" rel="noreferrer">TMDB</a>.
      </p>
      <p>
        Celles des livres viennent de{' '}
        <a href="https://books.google.fr/" target="_blank" rel="noreferrer">Google Books</a>.
      </p>
      <p lang="en" className="facts">This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
    </section>
  )
}

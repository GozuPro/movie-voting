import { Link } from 'react-router'
import { logOut, useSession } from '../auth/session'
import { Icon, type IconName } from '../components/Icon'
import { useRatings } from '../lib/ratings'
import { useWatchlist } from '../lib/watchlist'

/** One line of the menu: icon, title, short help, chevron. */
function MenuLink({ to, icon, title, text }: { to: string; icon: IconName; title: string; text: string }) {
  return (
    <li>
      <Link to={to}>
        <span className="menu-icon"><Icon name={icon} /></span>
        <span className="menu-text"><strong>{title}</strong><small>{text}</small></span>
        <Icon name="chevron" size={20} />
      </Link>
    </li>
  )
}

export function AccountPage() {
  const { user, isAdmin } = useSession()
  const ratings = useRatings(user!.uid)
  const watchlist = useWatchlist(user!.uid)
  const count = <T extends { type: string }>(l: T[] | null, books: boolean) => (l ? l.filter((t) => (t.type === 'book') === books).length : '–')
  const name = user?.displayName || user?.email?.split('@')[0] || ''
  const stats: [number | string, string][] = [
    [count(ratings, false), 'films et séries notés'],
    [count(ratings, true), 'livres notés'],
    [watchlist ? watchlist.length : '–', 'à voir ou à lire'],
  ]
  return (
    <section className="account">
      <h1>Compte</h1>
      <div className="profile">
        {user?.photoURL
          ? <img className="face lg" src={user.photoURL} alt="" referrerPolicy="no-referrer" />
          : <span className="face lg empty" aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>}
        <div>
          <p className="profile-name">{name}</p>
          <p className="facts">{user?.email}</p>
        </div>
      </div>
      <ul className="stats">
        {stats.map(([n, label]) => <li key={label}><strong>{n}</strong><span>{label}</span></li>)}
      </ul>
      <ul className="menu">
        <MenuLink to="/exporter" icon="copy" title="Exporter pour une IA" text="Tes goûts en texte, à coller dans Claude, ChatGPT ou Gemini" />
        {isAdmin && <MenuLink to="/administration" icon="users" title="Gérer les accès" text="Choisis qui peut se connecter" />}
      </ul>
      <button type="button" className="logout" onClick={logOut}><Icon name="logout" size={20} /> Se déconnecter</button>
      <footer className="about">
        <p>Movie Voting est un carnet personnel : tes notes ne sont visibles que par toi.</p>
        <p>
          Films et séries : <a href="https://www.themoviedb.org/" target="_blank" rel="noreferrer">TMDB</a>. Livres :{' '}
          <a href="https://books.google.fr/" target="_blank" rel="noreferrer">Google Books</a>.
        </p>
        <p lang="en">This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
      </footer>
    </section>
  )
}

import { Link } from 'react-router'
import { photoUrl, type Person, type TitleDetails } from '../lib/tmdb'

/** What a title is about, under the rating: summary, who made it, who plays. Same block on the sheet and in Noter. */
export function TitleAbout({ t }: { t: TitleDetails }) {
  return (
    <>
      {t.overview && <p className="overview">{t.overview}</p>}
      {t.crew.length > 0 && (
        <>
          <h2>{t.type === 'movie' ? 'Réalisation' : t.type === 'tv' ? 'Création' : 'Écrit par'}</h2>
          <ul className="row cast">{t.crew.map((p) => <PersonItem key={p.name} p={p} />)}</ul>
        </>
      )}
      {t.cast.length > 0 && (
        <>
          <h2>Casting</h2>
          <ul className="row cast">{t.cast.map((p) => <PersonItem key={p.id} p={p} />)}</ul>
        </>
      )}
    </>
  )
}

/** Round photo and name, opening the person's page with their other titles (an author's page with their books). */
function PersonItem({ p }: { p: Person }) {
  const photo = photoUrl(p.photoPath)
  return (
    <li>
      <Link to={p.id ? `/personne/${p.id}` : `/auteur/${encodeURIComponent(p.name)}`}>
        {photo ? <img className="face" src={photo} alt="" loading="lazy" /> : <span className="face empty" aria-hidden="true">{p.name.slice(0, 1)}</span>}
        <span className="grid-title">{p.name}</span>
        {p.role && !['Réalisation', 'Création', 'Écrit par'].includes(p.role) && <small className="row-caption">{p.role}</small>}
      </Link>
    </li>
  )
}

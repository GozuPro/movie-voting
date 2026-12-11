import { Link } from 'react-router'
import type { Title } from '../lib/tmdb'
import { Poster } from './Poster'

/** Horizontal row of posters linking to their sheets, with an optional caption per title. */
export function TitleRow({ titles, caption }: { titles: Title[]; caption?: (t: Title) => string }) {
  return (
    <ul className="row">
      {titles.map((t) => (
        <li key={`${t.type}-${t.tmdbId}`}>
          <Link to={`/titre/${t.type}/${t.tmdbId}`}>
            <Poster path={t.posterPath} title={t.title} />
            <span className="grid-title">{t.title}</span>
            {caption && <small className="row-caption">{caption(t)}</small>}
          </Link>
        </li>
      ))}
    </ul>
  )
}

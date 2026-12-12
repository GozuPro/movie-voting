import { Link } from 'react-router'
import { browseState, titlePath } from '../lib/browse'
import { average } from '../lib/labels'
import type { Title } from '../lib/tmdb'
import { Poster } from './Poster'

/** Horizontal row of posters linking to their sheets, with an optional caption per title. */
/** `mine`: your own note, shown like in Mes titres (violet, top right). */
export function TitleRow({ titles, caption, mine }: { titles: Title[]; caption?: (t: Title) => string; mine?: (t: Title) => number | undefined }) {
  return (
    <ul className="row">
      {titles.map((t) => (
        <li key={`${t.type}-${t.tmdbId}`}>
          <Link to={titlePath(t)} state={browseState(titles)}>
            <Poster path={t.posterPath} title={t.title} />
            {mine?.(t) != null && <span className="badge" aria-label={`Ta note ${mine(t)} sur 10`}>{mine(t)}</span>}
            {t.voteAverage ? <span className="badge public" aria-label={`Public ${average(t.voteAverage)} sur 10`}>{average(t.voteAverage)}</span> : null}
            <span className="grid-title">{t.title}</span>
            {caption && <small className="row-caption">{caption(t)}</small>}
          </Link>
        </li>
      ))}
    </ul>
  )
}

import { Link } from 'react-router'
import { browseState, titlePath } from '../lib/browse'
import { average } from '../lib/labels'
import type { Title } from '../lib/tmdb'
import { Poster } from './Poster'

/** Horizontal row of posters linking to their sheets, with an optional caption per title. */
export function TitleRow({ titles, caption }: { titles: Title[]; caption?: (t: Title) => string }) {
  return (
    <ul className="row">
      {titles.map((t) => (
        <li key={`${t.type}-${t.tmdbId}`}>
          <Link to={titlePath(t)} state={browseState(titles)}>
            <Poster path={t.posterPath} title={t.title} />
            {t.voteAverage ? <span className="badge public" aria-label={`Public ${average(t.voteAverage)} sur 10`}>{average(t.voteAverage)}</span> : null}
            <span className="grid-title">{t.title}</span>
            {caption && <small className="row-caption">{caption(t)}</small>}
          </Link>
        </li>
      ))}
    </ul>
  )
}

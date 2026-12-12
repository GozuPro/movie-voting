import { useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router'
import { browseState, titlePath } from '../lib/browse'
import { average } from '../lib/labels'
import type { Title } from '../lib/tmdb'
import { Poster } from './Poster'

const scrolled = new Map<string, number>() // kept until the app is closed

/** Horizontal row of posters linking to their sheets, with an optional caption per title. */
/** `mine`: your own note, shown like in Mes titres (violet, top right). */
/** `remember`: name under which the row keeps its scroll position while you visit other pages. */
export function TitleRow({ titles, caption, mine, remember }: { titles: Title[]; caption?: (t: Title) => string; mine?: (t: Title) => number | undefined; remember?: string }) {
  const ref = useRef<HTMLUListElement>(null)
  useLayoutEffect(() => {
    if (remember && ref.current) ref.current.scrollLeft = scrolled.get(remember) ?? 0
  }, [remember, titles.length]) // also once the titles have arrived
  return (
    <ul className="row" ref={ref} onScroll={remember ? (e) => scrolled.set(remember, e.currentTarget.scrollLeft) : undefined}>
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

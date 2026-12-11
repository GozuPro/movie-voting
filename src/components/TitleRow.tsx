import { useState, type UIEvent } from 'react'
import { Link } from 'react-router'
import { browseState, titlePath } from '../lib/browse'
import type { Title } from '../lib/tmdb'
import { Poster } from './Poster'

const LOOP_MIN = 4
const MAX_COPIES = 40

/** Horizontal row of posters linking to their sheets, with an optional caption per title. */
export function TitleRow({ titles, caption }: { titles: Title[]; caption?: (t: Title) => string }) {
  // Endless row: near the end, the list starts again from the beginning
  const [copies, setCopies] = useState(1)
  const loops = titles.length >= LOOP_MIN
  const onScroll = (e: UIEvent<HTMLUListElement>) => {
    const el = e.currentTarget
    if (loops && copies < MAX_COPIES && el.scrollLeft + el.clientWidth > el.scrollWidth - 400) setCopies((c) => c + 1)
  }
  const items = Array.from({ length: loops ? copies : 1 }, (_, copy) => titles.map((t) => ({ t, copy }))).flat()
  return (
    <ul className="row" onScroll={onScroll}>
      {items.map(({ t, copy }) => (
        <li key={`${t.type}-${t.tmdbId}-${copy}`} aria-hidden={copy > 0 || undefined}>
          <Link to={titlePath(t)} state={browseState(titles)} tabIndex={copy > 0 ? -1 : undefined}>
            <Poster path={t.posterPath} title={t.title} />
            <span className="grid-title">{t.title}</span>
            {caption && <small className="row-caption">{caption(t)}</small>}
          </Link>
        </li>
      ))}
    </ul>
  )
}

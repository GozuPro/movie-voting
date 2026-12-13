import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useSession } from '../auth/session'
import { Empty } from '../components/Empty'
import { Poster } from '../components/Poster'
import { GridSkeleton, Loading } from '../components/Skeletons'
import { YearPicker } from '../components/YearPicker'
import { browseState, titlePath } from '../lib/browse'
import { filterRatings, type Rating, type RatingSort } from '../lib/filter'
import { inMode, useMode } from '../lib/mode'
import { ratingId, useRatings } from '../lib/ratings'
import type { MediaType } from '../lib/tmdb'

const PAGE = 30

/** « Afficher plus » that presses itself when it scrolls into view. */
function MoreButton({ onMore }: { onMore: () => void }) {
  const el = useRef<HTMLButtonElement>(null)
  const more = useRef(onMore)
  more.current = onMore
  // Watch once: a new observer at each render would press the button again and again
  useEffect(() => {
    if (!el.current || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && more.current(), { rootMargin: '600px' })
    io.observe(el.current)
    return () => io.disconnect()
  }, [])
  return <button type="button" className="more" ref={el} onClick={onMore}>Afficher plus</button>
}

export function MyTitles({ ratings, books = false }: { ratings: Rating[]; books?: boolean }) {
  const [query, setQuery] = useState('')
  const [type, setType] = useState<MediaType | ''>('')
  const [year, setYear] = useState(0)
  const [sort, setSort] = useState<RatingSort>('date')
  const years = useMemo(() => [...new Set(ratings.map((r) => r.year).filter((y): y is number => !!y))].sort((a, b) => b - a), [ratings])
  const shown = filterRatings(ratings, { query, type: type || undefined, year }, sort)
  const [limit, setLimit] = useState(PAGE)
  useEffect(() => setLimit(PAGE), [query, type, year, sort])

  if (ratings.length === 0)
    return (
      books ? (
        <Empty icon="book" title="Ta bibliothèque est vide" action={{ to: '/noter', label: 'Noter mes premiers livres' }}>
          Note les livres que tu as lus : tes idées de lecture partent de là.
        </Empty>
      ) : (
        <Empty icon="film" title="Ton carnet est vide" action={{ to: '/noter', label: 'Noter mes premiers titres' }}>
          Note les films et séries que tu as vus : tes recommandations partent de là.
        </Empty>
      )
    )

  return (
    <>
      <input className="search" type="search" placeholder={books ? 'Chercher dans mes livres' : 'Chercher dans mes titres'} aria-label={books ? 'Chercher dans mes livres' : 'Chercher dans mes titres'} value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="years" role="group" aria-label="Type et tri">
        {!books && <>
          {([['', 'Tout'], ['movie', 'Films'], ['tv', 'Séries']] as const).map(([v, label]) => (
            <button key={v} type="button" className="chip" aria-pressed={type === v} onClick={() => setType(v)}>{label}</button>
          ))}
          <span className="chip-sep" aria-hidden="true" />
        </>}
        {/* Books have no reliable audience rating, so no « À contre-courant » */}
        {([['date', 'Récents'], ['rating', 'Mieux notés'], ...(books ? [] : [['gap', 'À contre-courant']] as const), ['title', 'A à Z']] as const).map(([v, label]) => (
          <button key={v} type="button" className="chip" aria-pressed={sort === v} onClick={() => setSort(v)}>{label}</button>
        ))}
      </div>
      {years.length > 1 && <YearPicker value={year} onChange={setYear} years={years} />}
      <p className="count">{shown.length} {books ? 'livre' : 'titre'}{shown.length > 1 ? 's' : ''}</p>
      {shown.length === 0 && (
        <Empty compact icon="filter" title="Rien ne correspond" action={{ onClick: () => { setQuery(''); setType(''); setYear(0) }, label: 'Tout afficher' }}>
          Aucun {books ? 'livre' : 'titre'} avec ces filtres.
        </Empty>
      )}
      <ul className="grid">
        {shown.slice(0, limit).map((r) => (
          <li key={ratingId(r)}>
            <Link to={titlePath(r)} state={browseState(shown)} aria-label={`${r.title}, noté ${r.rating} sur 10`}>
              <Poster path={r.posterPath} title={r.title} />
              <span className="badge">{r.rating}</span>
              <span className="grid-title">{r.title}</span>
              {sort === 'gap' && r.voteAverage ? <small className="row-caption">Public {r.voteAverage.toLocaleString('fr-FR', { maximumFractionDigits: 1, minimumFractionDigits: 1 })}</small> : null}
            </Link>
          </li>
        ))}
      </ul>
      {shown.length > limit && <MoreButton onMore={() => setLimit((n) => n + PAGE)} />}
    </>
  )
}

export function MyTitlesPage() {
  const mode = useMode()
  const all = useRatings(useSession().user!.uid)
  const ratings = useMemo(() => all && all.filter((r) => inMode(mode, r)), [all, mode])
  const books = mode === 'livres'
  return (
    <section>
      <h1>{books ? 'Mes livres' : 'Mes titres'}</h1>
      {ratings === null ? <Loading><GridSkeleton /></Loading> : <MyTitles ratings={ratings} books={books} />}
    </section>
  )
}

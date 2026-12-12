import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useSession } from '../auth/session'
import { Poster } from '../components/Poster'
import { GridSkeleton, Loading } from '../components/Skeletons'
import { YearPicker } from '../components/YearPicker'
import { browseState, titlePath } from '../lib/browse'
import { filterRatings, type Rating, type RatingSort } from '../lib/filter'
import { ratingId, useRatings } from '../lib/ratings'
import type { MediaType } from '../lib/tmdb'

const PAGE = 30

/** « Afficher plus » that presses itself when it scrolls into view. */
function MoreButton({ onMore }: { onMore: () => void }) {
  const watch = (el: HTMLButtonElement | null) => {
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && onMore(), { rootMargin: '600px' })
    io.observe(el)
    return () => io.disconnect()
  }
  return <button type="button" className="more" ref={watch} onClick={onMore}>Afficher plus</button>
}

export function MyTitles({ ratings }: { ratings: Rating[] }) {
  const [query, setQuery] = useState('')
  const [type, setType] = useState<MediaType | ''>('')
  const [minRating, setMinRating] = useState(0)
  const [genre, setGenre] = useState('')
  const [year, setYear] = useState(0)
  const [sort, setSort] = useState<RatingSort>('date')
  const genres = useMemo(() => [...new Set(ratings.flatMap((r) => r.genres))].sort((a, b) => a.localeCompare(b, 'fr')), [ratings])
  const years = useMemo(() => [...new Set(ratings.map((r) => r.year).filter((y): y is number => !!y))].sort((a, b) => b - a), [ratings])
  const shown = filterRatings(ratings, { query, type: type || undefined, minRating, genre, year }, sort)
  const [limit, setLimit] = useState(PAGE)
  useEffect(() => setLimit(PAGE), [query, type, minRating, genre, year, sort])

  if (ratings.length === 0)
    return (
      <p className="note">
        Aucun titre noté pour l'instant. <Link to="/noter">Note ton premier film ou ta première série</Link>.
      </p>
    )

  return (
    <>
      <input className="search" type="search" placeholder="Chercher dans mes titres" aria-label="Chercher dans mes titres" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="segmented" role="group" aria-label="Type">
        {([['', 'Tout'], ['movie', 'Films'], ['tv', 'Séries']] as const).map(([v, label]) => (
          <button key={v} aria-pressed={type === v} onClick={() => setType(v)}>{label}</button>
        ))}
      </div>
      {years.length > 1 && <YearPicker value={year} onChange={setYear} years={years} />}
      <div className="filters">
        <label>Note<select value={minRating} onChange={(e) => setMinRating(Number(e.target.value))}>
          <option value={0}>Toutes</option>
          {[9, 8, 7, 6, 5].map((n) => <option key={n} value={n}>{n} et plus</option>)}
        </select></label>
        <label>Genre<select value={genre} onChange={(e) => setGenre(e.target.value)}>
          <option value="">Tous</option>
          {genres.map((g) => <option key={g}>{g}</option>)}
        </select></label>
        <label>Tri<select value={sort} onChange={(e) => setSort(e.target.value as RatingSort)}>
          <option value="date">Plus récents</option>
          <option value="rating">Mieux notés</option>
          <option value="title">Titre</option>
        </select></label>
      </div>
      <p className="count">{shown.length} titre{shown.length > 1 ? 's' : ''}</p>
      {shown.length === 0 && <p className="note">Aucun titre ne correspond. Élargis les filtres.</p>}
      <ul className="grid">
        {shown.slice(0, limit).map((r) => (
          <li key={ratingId(r)}>
            <Link to={titlePath(r)} state={browseState(shown)} aria-label={`${r.title}, noté ${r.rating} sur 10`}>
              <Poster path={r.posterPath} title={r.title} />
              <span className="badge">{r.rating}</span>
              <span className="grid-title">{r.title}</span>
            </Link>
          </li>
        ))}
      </ul>
      {shown.length > limit && <MoreButton onMore={() => setLimit((n) => n + PAGE)} />}
    </>
  )
}

export function MyTitlesPage() {
  const ratings = useRatings(useSession().user!.uid)
  return (
    <section>
      <h1>Mes titres</h1>
      {ratings === null ? <Loading><GridSkeleton /></Loading> : <MyTitles ratings={ratings} />}
    </section>
  )
}

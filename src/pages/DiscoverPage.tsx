import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useSession } from '../auth/session'
import { TitleRow } from '../components/TitleRow'
import type { Rating } from '../lib/filter'
import { buildDeck } from '../lib/deck'
import { ratingId, useRatings } from '../lib/ratings'
import { MIN_RATINGS, pickSeeds, type Recommendation } from '../lib/recommend'
import { getTopOfYear, type Title } from '../lib/tmdb'
import { useForYou } from '../lib/useForYou'
import { useWatchlist, type WatchItem } from '../lib/watchlist'

const LAST_YEARS = 10

/** Scrollable row of the last ten years; touching the chosen year again shows all years. */
export function YearPicker({ value, onChange, thisYear = new Date().getFullYear() }: { value: number; onChange: (y: number) => void; thisYear?: number }) {
  const years = Array.from({ length: LAST_YEARS }, (_, i) => thisYear - i)
  return (
    <div className="years" role="group" aria-label="Année">
      <button type="button" className="chip" aria-pressed={value === 0} onClick={() => onChange(0)}>Toutes</button>
      {years.map((y) => (
        <button key={y} type="button" className="chip" aria-pressed={value === y} onClick={() => onChange(value === y ? 0 : y)}>{y}</button>
      ))}
    </div>
  )
}

export function Discover({ ratings, watchlist }: { ratings: Rating[]; watchlist: WatchItem[] }) {
  const { forYou, trending, error } = useForYou(ratings, watchlist)
  const [year, setYear] = useState(0)
  const [top, setTop] = useState<Title[] | null>(null)
  const [topError, setTopError] = useState(false)
  const seen = useMemo(() => new Set([...ratings, ...watchlist].map(ratingId)), [ratings, watchlist])

  useEffect(() => {
    if (!year) return
    let live = true
    setTop(null)
    setTopError(false)
    Promise.all([getTopOfYear('movie', year), getTopOfYear('tv', year)]).then(
      ([m, s]) => live && setTop(buildDeck([m, s], seen)),
      () => live && setTopError(true),
    )
    return () => { live = false }
  }, [year]) // eslint-disable-line react-hooks/exhaustive-deps

  const ofYear = <T extends { year: number | null }>(list: T[]) => (year ? list.filter((t) => t.year === year) : list)
  const missing = MIN_RATINGS - ratings.length
  const liked = pickSeeds(ratings).length
  const forYouShown = ofYear(forYou)
  const listShown = ofYear(watchlist)
  const trendShown = ofYear((trending ?? []).filter((t) => !seen.has(ratingId(t))))

  return (
    <>
      <YearPicker value={year} onChange={setYear} />
      {error && <p className="note error">Les suggestions n'ont pas pu être chargées. Vérifie ta connexion et réessaie.</p>}

      {year > 0 && (
        <>
          <h2>Les plus vus de {year}</h2>
          {topError ? (
            <p className="note error">Les titres de {year} n'ont pas pu être chargés. Vérifie ta connexion et réessaie.</p>
          ) : top === null ? (
            <p className="note" aria-busy="true">Chargement…</p>
          ) : (
            <TitleRow titles={top} />
          )}
        </>
      )}

      {(!year || forYouShown.length > 0) && <h2>Pour toi</h2>}
      {year ? (
        forYouShown.length > 0 && <TitleRow titles={forYouShown} caption={(t) => `Parce que tu as aimé ${(t as Recommendation).because}`} />
      ) : missing > 0 ? (
        <p className="note">
          Note encore {missing} titre{missing > 1 ? 's' : ''} pour recevoir des recommandations. <Link to="/">Noter un titre</Link>
        </p>
      ) : liked === 0 ? (
        <p className="note">Les recommandations partent des titres que tu notes 8 ou plus. Note un titre que tu as adoré.</p>
      ) : (
        <TitleRow titles={forYou} caption={(t) => `Parce que tu as aimé ${(t as Recommendation).because}`} />
      )}

      {(!year || listShown.length > 0) && <h2>À voir</h2>}
      {year ? (
        listShown.length > 0 && <TitleRow titles={listShown} />
      ) : watchlist.length === 0 ? (
        <p className="note">Ta liste est vide. Ouvre un titre qui te tente et touche « Ajouter à À voir ».</p>
      ) : (
        <TitleRow titles={watchlist} />
      )}

      {(!year || trendShown.length > 0) && <h2>Tendances de la semaine</h2>}
      {trending === null && !error && !year ? (
        <p className="note" aria-busy="true">Chargement…</p>
      ) : (
        trendShown.length > 0 && <TitleRow titles={trendShown} />
      )}
    </>
  )
}

export function DiscoverPage() {
  const uid = useSession().user!.uid
  const ratings = useRatings(uid)
  const watchlist = useWatchlist(uid)
  return (
    <section className="discover">
      <h1>Découvrir</h1>
      {ratings === null || watchlist === null ? <p className="note" aria-busy="true">Chargement…</p> : <Discover ratings={ratings} watchlist={watchlist} />}
    </section>
  )
}

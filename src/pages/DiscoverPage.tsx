import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useSession } from '../auth/session'
import { TitleRow } from '../components/TitleRow'
import type { Rating } from '../lib/filter'
import { ratingId, useRatings } from '../lib/ratings'
import { MIN_RATINGS, pickSeeds, type Recommendation } from '../lib/recommend'
import { useForYou } from '../lib/useForYou'
import { useWatchlist, type WatchItem } from '../lib/watchlist'

export function Discover({ ratings, watchlist }: { ratings: Rating[]; watchlist: WatchItem[] }) {
  const { forYou, trending, error } = useForYou(ratings, watchlist)
  const [year, setYear] = useState(0)
  const ofYear = <T extends { year: number | null }>(list: T[]) => (year ? list.filter((t) => t.year === year) : list)
  const years = useMemo(
    () => [...new Set([...forYou, ...watchlist, ...(trending ?? [])].map((t) => t.year).filter((y): y is number => !!y))].sort((a, b) => b - a),
    [forYou, watchlist, trending],
  )
  const none = <p className="note">Aucun titre de {year} ici.</p>
  const seen = useMemo(() => new Set([...ratings, ...watchlist].map(ratingId)), [ratings, watchlist])
  const missing = MIN_RATINGS - ratings.length
  const liked = pickSeeds(ratings).length

  return (
    <>
      {error && <p className="note error">Les suggestions n'ont pas pu être chargées. Vérifie ta connexion et réessaie.</p>}

      <div className="filters">
        <label>Année<select value={year} onChange={(e) => setYear(Number(e.target.value))}>
          <option value={0}>Toutes</option>
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select></label>
      </div>

      <h2>Pour toi</h2>
      {missing > 0 ? (
        <p className="note">
          Note encore {missing} titre{missing > 1 ? 's' : ''} pour recevoir des recommandations. <Link to="/">Noter un titre</Link>
        </p>
      ) : liked === 0 ? (
        <p className="note">Les recommandations partent des titres que tu notes 8 ou plus. Note un titre que tu as adoré.</p>
      ) : (
        ofYear(forYou).length === 0 && year ? none : <TitleRow titles={ofYear(forYou)} caption={(t) => `Parce que tu as aimé ${(t as Recommendation).because}`} />
      )}

      <h2>À voir</h2>
      {watchlist.length === 0 ? (
        <p className="note">Ta liste est vide. Ouvre un titre qui te tente et touche « Ajouter à À voir ».</p>
      ) : (
        ofYear(watchlist).length === 0 && year ? none : <TitleRow titles={ofYear(watchlist)} />
      )}

      <h2>Tendances de la semaine</h2>
      {trending === null && !error ? (
        <p className="note" aria-busy="true">Chargement…</p>
      ) : (
        <TitleRow titles={ofYear((trending ?? []).filter((t) => !seen.has(ratingId(t))))} />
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

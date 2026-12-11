import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useSession } from '../auth/session'
import { TitleRow } from '../components/TitleRow'
import type { Rating } from '../lib/filter'
import { ratingId, useRatings } from '../lib/ratings'
import { MIN_RATINGS, pickSeeds, recommend, type Recommendation } from '../lib/recommend'
import { getRecommendations, getTrending, type Title } from '../lib/tmdb'
import { useWatchlist, type WatchItem } from '../lib/watchlist'

export function Discover({ ratings, watchlist }: { ratings: Rating[]; watchlist: WatchItem[] }) {
  const [recs, setRecs] = useState<Map<string, Title[]>>(new Map())
  const [trending, setTrending] = useState<Title[] | null>(null)
  const [error, setError] = useState(false)
  const seedKeys = pickSeeds(ratings).map(ratingId).join(',')

  useEffect(() => {
    getTrending().then(setTrending, () => setError(true))
  }, [])
  useEffect(() => {
    if (ratings.length < MIN_RATINGS) return
    let live = true
    Promise.all(pickSeeds(ratings).map((s) => getRecommendations(s.type, s.tmdbId).then((r) => [ratingId(s), r] as const)))
      .then((pairs) => live && setRecs(new Map(pairs)), () => live && setError(true))
    return () => { live = false }
  }, [seedKeys]) // eslint-disable-line react-hooks/exhaustive-deps

  const seen = useMemo(() => new Set([...ratings, ...watchlist].map(ratingId)), [ratings, watchlist])
  const forYou: Recommendation[] = useMemo(
    () => recommend(ratings, recs, new Set(watchlist.map(ratingId))).slice(0, 20),
    [ratings, recs, watchlist],
  )
  const missing = MIN_RATINGS - ratings.length
  const liked = pickSeeds(ratings).length

  return (
    <>
      {error && <p className="note error">Les suggestions n'ont pas pu être chargées. Vérifie ta connexion et réessaie.</p>}

      <h2>Pour toi</h2>
      {missing > 0 ? (
        <p className="note">
          Note encore {missing} titre{missing > 1 ? 's' : ''} pour recevoir des recommandations. <Link to="/">Noter un titre</Link>
        </p>
      ) : liked === 0 ? (
        <p className="note">Les recommandations partent des titres que tu notes 8 ou plus. Note un titre que tu as adoré.</p>
      ) : (
        <TitleRow titles={forYou} caption={(t) => `Parce que tu as aimé ${(t as Recommendation).because}`} />
      )}

      <h2>À voir</h2>
      {watchlist.length === 0 ? (
        <p className="note">Ta liste est vide. Ouvre un titre qui te tente et touche « Ajouter à À voir ».</p>
      ) : (
        <TitleRow titles={watchlist} />
      )}

      <h2>Tendances de la semaine</h2>
      {trending === null && !error ? (
        <p className="note" aria-busy="true">Chargement…</p>
      ) : (
        <TitleRow titles={(trending ?? []).filter((t) => !seen.has(ratingId(t)))} />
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

import { useEffect, useMemo, useState } from 'react'
import type { Rating } from './filter'
import { ratingId } from './ratings'
import { MIN_RATINGS, pickSeeds, recommend, type Recommendation } from './recommend'
import { getRecommendations, getTrending, type Title } from './tmdb'
import type { WatchItem } from './watchlist'

/** Personal recommendations (from 5 ratings) and weekly trends, loaded from TMDB. trending is null while loading. */
export function useForYou(ratings: Rating[], watchlist: WatchItem[], skipped: Set<string>) {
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

  const forYou: Recommendation[] = useMemo(
    () => (ratings.length < MIN_RATINGS ? [] : recommend(ratings, recs, new Set([...watchlist.map(ratingId), ...skipped])).slice(0, 20)),
    [ratings, recs, watchlist, skipped],
  )
  return { forYou, trending, error }
}

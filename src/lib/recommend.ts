import type { Rating } from './filter'
import { appeal, obscure, weightedShuffle } from './quality'
import { ratingId } from './ratings'
import type { Title } from './tmdb'

export interface Recommendation extends Title {
  score: number
  because: string // title of the liked title that led here
}

export const MIN_RATINGS = 5
const MAX_SEEDS = 8 // one TMDB call per seed

/** Liked titles (8+) that seed recommendations, best rated then most recent first. */
export const pickSeeds = (ratings: Rating[]) =>
  ratings.filter((r) => r.rating >= 8).sort((a, b) => b.rating - a.rating || b.ratedAt - a.ratedAt).slice(0, MAX_SEEDS)

/** Same draw all day, a new one tomorrow: Pour toi stays put while you browse, and changes every day. */
export function dailyRandom(day = Math.floor(Date.now() / 86_400_000)): () => number {
  let a = day * 2654435761
  return () => { // mulberry32
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * A different handful of liked titles each time (8+, or 7+ when there are few), the best rated more often:
 * Noter draws new ideas from them on every visit.
 */
export function randomSeeds(ratings: Rating[], n: number, rand = Math.random): Rating[] {
  const liked = ratings.filter((r) => r.rating >= 8)
  const pool = liked.length >= n ? liked : ratings.filter((r) => r.rating >= 7)
  return weightedShuffle(pool, (r) => r.rating - 6, rand).slice(0, n)
}

function dislikedGenres(ratings: Rating[]): Set<number> {
  const sums = new Map<number, { total: number; n: number }>()
  for (const r of ratings)
    for (const g of r.genreIds) {
      const s = sums.get(g) ?? { total: 0, n: 0 }
      sums.set(g, { total: s.total + r.rating, n: s.n + 1 })
    }
  return new Set([...sums].filter(([, s]) => s.total / s.n <= 4).map(([g]) => g))
}

/** Recent titles first: the last 3 years count double, older than 10 years a fifth, older than 20 years almost nothing. */
export function recency(t: Title, thisYear = new Date().getFullYear()): number {
  if (!t.year) return 0.5
  const age = thisYear - t.year
  return age <= 3 ? 2 : age <= 6 ? 1.2 : age <= 10 ? 0.7 : age <= 20 ? 0.2 : 0.05
}

/**
 * Ranks titles recommended by TMDB for each seed. A seed weighs more the higher it is rated (8 → 1, 10 → 3),
 * titles recommended by several seeds add up, titles in genres rated 4 or less on average drop to a quarter,
 * famous, well-liked and recent titles go up, little-known ones are left out.
 * `recs` maps a seed's ratingId to TMDB's recommendations for it; `exclude` holds ratingIds to leave out.
 */
export function recommend(ratings: Rating[], recs: Map<string, Title[]>, exclude: Set<string>): Recommendation[] {
  const skip = new Set([...exclude, ...ratings.map(ratingId)])
  const disliked = dislikedGenres(ratings)
  const out = new Map<string, Recommendation & { best: number }>()
  // Every rated title whose TMDB recommendations were fetched counts, whichever way it was picked
  for (const seed of ratings.filter((r) => recs.has(ratingId(r)))) {
    const weight = Math.max(seed.rating - 7, 0.5)
    for (const t of recs.get(ratingId(seed)) ?? []) {
      const id = ratingId(t)
      if (skip.has(id) || obscure(t)) continue
      const prev = out.get(id)
      if (!prev) out.set(id, { ...t, score: weight, because: seed.title, best: weight })
      else {
        prev.score += weight
        if (weight > prev.best) Object.assign(prev, { because: seed.title, best: weight })
      }
    }
  }
  return [...out.values()]
    .map(({ best: _, ...r }) => ({ ...r, score: (r.genreIds.some((g) => disliked.has(g)) ? r.score / 4 : r.score) * (0.5 + appeal(r)) * recency(r) }))
    .sort((a, b) => b.score - a.score)
}

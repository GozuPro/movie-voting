import { ratingId } from './ratings'
import type { Title } from './tmdb'

/** Interleaves films and series, drops duplicates and titles already rated, listed or skipped. */
export function buildDeck(sources: Title[][], exclude: Set<string>): Title[] {
  const out: Title[] = []
  const seen = new Set(exclude)
  const longest = Math.max(0, ...sources.map((s) => s.length))
  for (let i = 0; i < longest; i++)
    for (const s of sources) {
      const t = s[i]
      if (!t || seen.has(ratingId(t))) continue
      seen.add(ratingId(t))
      out.push(t)
    }
  return out
}

import type { Title } from './tmdb'

/**
 * How appealing a title is to most people, from 0 to 1: well known (many TMDB votes), well liked (high average)
 * and recent. Titles without TMDB figures (old saved items) get a neutral 0.5.
 */
export function appeal(t: Title, thisYear = new Date().getFullYear()): number {
  if (t.voteCount == null) return 0.5
  const known = Math.min(1, Math.log10(t.voteCount + 1) / 4) // 10 000 votes or more: 1
  const liked = Math.min(1, Math.max(0, ((t.voteAverage ?? 0) - 5.5) / 3)) // 8.5/10 or more: 1
  const recent = !t.year ? 0 : t.year >= thisYear - 2 ? 1 : t.year >= thisYear - 6 ? 0.5 : 0
  return 0.45 * known + 0.35 * liked + 0.2 * recent
}

/** Too little known to be worth suggesting. */
export const obscure = (t: Title) => t.voteCount != null && t.voteCount < 80

/** Weighted shuffle: heavier items tend to come first, but the order changes from one call to the next. */
export function weightedShuffle<T>(items: T[], weight: (t: T) => number, rand = Math.random): T[] {
  return items
    .map((t) => ({ t, key: Math.pow(rand(), 1 / Math.max(weight(t), 1e-6)) }))
    .sort((a, b) => b.key - a.key)
    .map(({ t }) => t)
}

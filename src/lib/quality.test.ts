import { expect, test } from 'vitest'
import { appeal, obscure, weightedShuffle } from './quality'
import type { Title } from './tmdb'

const t = (voteCount?: number, voteAverage = 7, year = 2015): Title => ({ type: 'movie', tmdbId: 1, title: 'T', year, posterPath: null, genreIds: [], ...(voteCount != null && { voteCount, voteAverage }) })

test('famous, liked and recent titles appeal more', () => {
  expect(appeal(t(20000, 8.6, 2025), 2026)).toBeCloseTo(1)
  expect(appeal(t(20000, 8.6, 2025), 2026)).toBeGreaterThan(appeal(t(300, 6.2, 2025), 2026))
  expect(appeal(t(5000, 7.5, 2025), 2026)).toBeGreaterThan(appeal(t(5000, 7.5, 1990), 2026))
  expect(appeal(t())).toBe(0.5)
})
test('little-known titles are flagged', () => {
  expect(obscure(t(20))).toBe(true)
  expect(obscure(t(500))).toBe(false)
  expect(obscure(t())).toBe(false)
})
test('weighted shuffle puts heavier items first on average, with some chance', () => {
  let firstIsHeavy = 0
  for (let i = 0; i < 500; i++) if (weightedShuffle(['heavy', 'light'], (x) => (x === 'heavy' ? 4 : 1))[0] === 'heavy') firstIsHeavy++
  expect(firstIsHeavy).toBeGreaterThan(330)
  expect(firstIsHeavy).toBeLessThan(500)
})

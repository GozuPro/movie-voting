import { expect, test } from 'vitest'
import type { Rating } from './filter'
import { endTime, fitsLength, ideas, NO_WISHES } from './tonight'
import type { Title } from './tmdb'

const t = (tmdbId: number, genreIds: number[] = [], type: Title['type'] = 'movie'): Title => ({ type, tmdbId, title: `T${tmdbId}`, year: 2020, posterPath: null, genreIds })
const rated = (tmdbId: number): Rating => ({ ...t(tmdbId), genres: [], rating: 7, ratedAt: 1 })
const sources = {
  forYou: [{ ...t(1, [18]), score: 2, because: 'Past Lives' }],
  watchlist: [{ ...t(2, [35], 'tv'), addedAt: 1 }],
  trending: [t(3, [28]), t(1, [18]), t(4)],
  ratings: [rated(4)],
}

test('without wishes: recommendations, then list, then trends, no duplicates or rated titles', () => {
  const r = ideas(sources, NO_WISHES, () => 0.5)
  expect(r.map((i) => i.tmdbId)).toEqual([1, 2, 3])
  expect(r.map((i) => i.because)).toEqual(['Parce que tu as aimé Past Lives', 'Dans ta liste À voir', 'Tendance de la semaine'])
})
test('mood keeps matching genres, episode keeps series, my list keeps the list only', () => {
  expect(ideas(sources, { ...NO_WISHES, mood: 'intense' }).map((i) => i.tmdbId)).toEqual([3])
  expect(ideas(sources, { ...NO_WISHES, mood: 'drole' }).map((i) => i.tmdbId)).toEqual([2])
  expect(ideas(sources, { ...NO_WISHES, length: 'episode' }).map((i) => i.tmdbId)).toEqual([2])
  expect(ideas(sources, { ...NO_WISHES, myList: true }).map((i) => i.tmdbId)).toEqual([2])
})
test('2 h max keeps series and films of 120 min or less', () => {
  expect(fitsLength({ type: 'movie', runtime: 120 }, 'short')).toBe(true)
  expect(fitsLength({ type: 'movie', runtime: 124 }, 'short')).toBe(false)
  expect(fitsLength({ type: 'movie', runtime: null }, 'short')).toBe(false)
  expect(fitsLength({ type: 'tv', runtime: null }, 'short')).toBe(true)
  expect(fitsLength({ type: 'movie', runtime: 180 }, null)).toBe(true)
})
test('end time is rounded up to 5 minutes', () => {
  expect(endTime(new Date(2026, 11, 11, 21, 31), 124)).toBe('23 h 35')
  expect(endTime(new Date(2026, 11, 11, 23, 30), 46)).toBe('0 h 20')
})
test('little-known titles are left out, except the ones in my list', () => {
  const quiet = { ...t(7, [18]), voteCount: 12, voteAverage: 6 }
  const r = ideas({ ...sources, trending: [quiet], watchlist: [{ ...quiet, tmdbId: 8, addedAt: 1 }] }, NO_WISHES)
  expect(r.map((i) => i.tmdbId)).toEqual(expect.arrayContaining([8]))
  expect(r.map((i) => i.tmdbId)).not.toContain(7)
})

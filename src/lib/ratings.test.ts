import { expect, test } from 'vitest'
import { ratingId, toRating } from './ratings'
import type { TitleDetails } from './tmdb'

const t: TitleDetails = { type: 'tv', tmdbId: 1399, title: 'Dark', year: 2017, posterPath: null, genreIds: [18], genres: ['Drame'], overview: 'x', people: [], crew: [], cast: [], trailer: null, releaseDate: null, nextEpisode: null, runtime: null, seasons: 3 }

test('ratingId is stable per title so re-rating replaces', () => {
  expect(ratingId(t)).toBe('tv-1399')
  expect(ratingId({ type: 'tv', tmdbId: 1399 })).toBe(ratingId(t))
})
test('toRating keeps only stored fields', () => {
  expect(toRating(t, 8, 42)).toEqual({ type: 'tv', tmdbId: 1399, title: 'Dark', year: 2017, posterPath: null, genreIds: [18], genres: ['Drame'], rating: 8, ratedAt: 42 })
})
test.each([0, 11, 7.5])('rejects rating %s', (n) => expect(() => toRating(t, n)).toThrow())

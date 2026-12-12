import { expect, test } from 'vitest'
import { filterRatings, type Rating } from './filter'

const r = (title: string, extra: Partial<Rating>): Rating => ({
  type: 'movie', tmdbId: title.length, title, year: 2000, posterPath: null, genreIds: [], genres: [], rating: 5, ratedAt: 0, ...extra,
})
const list = [
  r('Amélie', { rating: 9, ratedAt: 3, year: 2001, genres: ['Comédie'] }),
  r('Inception', { rating: 8, ratedAt: 2, year: 2010, genres: ['Science-Fiction'] }),
  r('Dark', { type: 'tv', rating: 8, ratedAt: 1, year: 2017 }),
]
const titles = (l: Rating[]) => l.map((x) => x.title)

test('accent-insensitive query', () => expect(titles(filterRatings(list, { query: 'amelie' }, 'date'))).toEqual(['Amélie']))
test('type, minRating, genre, year', () => {
  expect(titles(filterRatings(list, { type: 'tv' }, 'date'))).toEqual(['Dark'])
  expect(titles(filterRatings(list, { minRating: 9 }, 'date'))).toEqual(['Amélie'])
  expect(titles(filterRatings(list, { genre: 'Science-Fiction' }, 'date'))).toEqual(['Inception'])
  expect(titles(filterRatings(list, { year: 2017 }, 'date'))).toEqual(['Dark'])
})
test('sorts', () => {
  expect(titles(filterRatings(list, {}, 'date'))).toEqual(['Amélie', 'Inception', 'Dark'])
  expect(titles(filterRatings(list, {}, 'rating'))).toEqual(['Amélie', 'Dark', 'Inception'])
  expect(titles(filterRatings(list, {}, 'title'))).toEqual(['Amélie', 'Dark', 'Inception'])
})
test('does not mutate input', () => {
  filterRatings(list, {}, 'title')
  expect(titles(list)).toEqual(['Amélie', 'Inception', 'Dark'])
})

test('against the grain: biggest gap with the audience first', () => {
  const base = { type: 'movie' as const, year: 2000, posterPath: null, genreIds: [], genres: [], ratedAt: 1 }
  const list = [
    { ...base, tmdbId: 1, title: 'A', rating: 8, voteAverage: 7.5 },
    { ...base, tmdbId: 2, title: 'B', rating: 3, voteAverage: 8.1 },
    { ...base, tmdbId: 3, title: 'C', rating: 9 },
  ]
  expect(filterRatings(list, {}, 'gap').map((r) => r.title)).toEqual(['B', 'A', 'C'])
})

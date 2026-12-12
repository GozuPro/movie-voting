import { expect, test } from 'vitest'
import { buildDeck } from './deck'
import type { Title } from './tmdb'

const t = (type: Title['type'], tmdbId: number): Title => ({ type, tmdbId, title: `${type}${tmdbId}`, year: 2000, posterPath: null, genreIds: [] })

test('interleaves sources and drops duplicates and excluded titles', () => {
  const deck = buildDeck([[t('movie', 1), t('movie', 2), t('movie', 3)], [t('tv', 1), t('movie', 2)]], new Set(['movie-3']))
  expect(deck.map((x) => `${x.type}${x.tmdbId}`)).toEqual(['movie1', 'tv1', 'movie2'])
})

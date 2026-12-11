import { expect, test } from 'vitest'
import { browseState, neighbours } from './browse'

const s = browseState([{ type: 'movie', tmdbId: 1 }, { type: 'tv', tmdbId: 2 }, { type: 'movie', tmdbId: 3 }])
test('finds previous and next titles of the list', () => {
  expect(neighbours(s, '/titre/tv/2')).toEqual({ prev: '/titre/movie/1', next: '/titre/movie/3' })
  expect(neighbours(s, '/titre/movie/1')).toEqual({ prev: null, next: '/titre/tv/2' })
  expect(neighbours(null, '/titre/tv/2')).toEqual({ prev: null, next: null })
})

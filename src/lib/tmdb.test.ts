import { afterEach, expect, test, vi } from 'vitest'
import { getRecommendations, getTitleDetails, posterUrl, searchTitles } from './tmdb'

const mockFetch = (body: unknown, ok = true) =>
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok, status: ok ? 200 : 500, json: async () => body }))

afterEach(() => vi.unstubAllGlobals())

test('search keeps films and series, drops people, maps tv fields', async () => {
  mockFetch({
    results: [
      { media_type: 'person', id: 1, name: 'Christopher Nolan' },
      { media_type: 'movie', id: 27205, title: 'Inception', release_date: '2010-07-15', poster_path: '/p.jpg', genre_ids: [878] },
      { media_type: 'tv', id: 1399, name: 'Game of Thrones', first_air_date: '', poster_path: null, genre_ids: [] },
    ],
  })
  const res = await searchTitles('inc')
  expect(res).toEqual([
    { type: 'movie', tmdbId: 27205, title: 'Inception', year: 2010, posterPath: '/p.jpg', genreIds: [878] },
    { type: 'tv', tmdbId: 1399, title: 'Game of Thrones', year: null, posterPath: null, genreIds: [] },
  ])
  expect(String(vi.mocked(fetch).mock.calls[0][0])).toContain('language=fr-FR')
})

test('movie details give directors and runtime', async () => {
  mockFetch({
    id: 27205, title: 'Inception', release_date: '2010-07-15', poster_path: null, runtime: 148, overview: 'Rêves',
    genres: [{ id: 878, name: 'Science-Fiction' }],
    credits: { crew: [{ job: 'Director', name: 'Christopher Nolan' }, { job: 'Writer', name: 'X' }] },
  })
  const d = await getTitleDetails('movie', 27205)
  expect(d).toMatchObject({ people: ['Christopher Nolan'], runtime: 148, seasons: null, genres: ['Science-Fiction'], genreIds: [878] })
})

test('tv details give creators and seasons', async () => {
  mockFetch({ id: 1, name: 'Dark', first_air_date: '2017-12-01', genres: [], created_by: [{ name: 'Baran bo Odar' }], number_of_seasons: 3, episode_run_time: [] })
  expect(await getTitleDetails('tv', 1)).toMatchObject({ people: ['Baran bo Odar'], seasons: 3, runtime: null, year: 2017 })
})

test('non-2xx throws', async () => {
  mockFetch({}, false)
  await expect(searchTitles('x')).rejects.toThrow()
})

test('posterUrl', () => {
  expect(posterUrl(null)).toBeNull()
  expect(posterUrl('/a.jpg')).toBe('https://image.tmdb.org/t/p/w342/a.jpg')
})

test('recommendations without media_type take the seed type', async () => {
  mockFetch({ results: [{ id: 2, name: 'Dark', first_air_date: '2017-12-01', poster_path: null, genre_ids: [18] }] })
  expect(await getRecommendations('tv', 1)).toEqual([{ type: 'tv', tmdbId: 2, title: 'Dark', year: 2017, posterPath: null, genreIds: [18] }])
})

test('lists are kept on the phone, search is not', async () => {
  mockFetch({ results: [] })
  await getRecommendations('movie', 1)
  await getRecommendations('movie', 1)
  expect(fetch).toHaveBeenCalledTimes(1)
  await searchTitles('dune')
  await searchTitles('dune')
  expect(fetch).toHaveBeenCalledTimes(3)
})

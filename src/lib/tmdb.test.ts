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
    credits: { crew: [{ id: 525, job: 'Director', name: 'Christopher Nolan' }, { job: 'Writer', name: 'X' }], cast: [{ id: 6193, name: 'Leonardo DiCaprio', character: 'Cobb', profile_path: '/l.jpg' }] },
    videos: { results: [{ site: 'YouTube', type: 'Teaser', iso_639_1: 'en', key: 'tease' }, { site: 'YouTube', type: 'Trailer', iso_639_1: 'fr', key: 'bafr' }] },
    release_dates: { results: [{ iso_3166_1: 'FR', release_dates: [{ type: 3, release_date: '2010-07-21T00:00:00.000Z' }] }] },
  })
  const d = await getTitleDetails('movie', 27205)
  expect(d).toMatchObject({ people: ['Christopher Nolan'], runtime: 148, seasons: null, genres: ['Science-Fiction'], genreIds: [878] })
  expect(d.crew).toEqual([{ id: 525, name: 'Christopher Nolan', role: 'Réalisation', photoPath: null }])
  expect(d.cast[0]).toEqual({ id: 6193, name: 'Leonardo DiCaprio', role: 'Cobb', photoPath: '/l.jpg' })
  expect(d.trailer).toBe('bafr')
  expect(d.releaseDate).toBe('2010-07-21')
})

test('tv details give creators and seasons', async () => {
  mockFetch({ id: 1, name: 'Dark', first_air_date: '2017-12-01', genres: [], created_by: [{ id: 9, name: 'Baran bo Odar' }], number_of_seasons: 3, episode_run_time: [], next_episode_to_air: null })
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

test('only the trimmed details are kept on the phone, not the whole TMDB answer', async () => {
  const crew = Array.from({ length: 500 }, (_, i) => ({ id: i, job: 'Grip', name: `Technicien ${i}` }))
  mockFetch({ id: 7, title: 'Long', release_date: '2020-01-01', genres: [], credits: { crew, cast: [] }, videos: { results: [] } })
  const d = await getTitleDetails('movie', 7)
  const saved = Object.entries(localStorage).find(([k]) => k.startsWith('tmdb2:/movie/7'))![1]
  expect(JSON.parse(saved).data).toEqual(d)
  expect(saved.length).toBeLessThan(1000)
  expect(await getTitleDetails('movie', 7)).toEqual(d)
  expect(fetch).toHaveBeenCalledTimes(1)
})

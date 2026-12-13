import { expect, test } from 'vitest'
import type { Rating } from './filter'
import { dailyRandom, pickSeeds, randomSeeds, recommend } from './recommend'
import type { Title } from './tmdb'

const rated = (tmdbId: number, title: string, rating: number, genreIds: number[] = [], ratedAt = tmdbId): Rating => ({
  type: 'movie', tmdbId, title, year: 2000, posterPath: null, genreIds, genres: [], rating, ratedAt,
})
const cand = (tmdbId: number, genreIds: number[] = []): Title => ({ type: 'movie', tmdbId, title: `T${tmdbId}`, year: 2000, posterPath: null, genreIds })

test('seeds are titles rated 8+, best first, at most 8', () => {
  const list = [rated(1, 'A', 7), rated(2, 'B', 9), rated(3, 'C', 8), ...Array.from({ length: 10 }, (_, i) => rated(10 + i, `X${i}`, 8))]
  const seeds = pickSeeds(list)
  expect(seeds).toHaveLength(8)
  expect(seeds[0].title).toBe('B')
  expect(seeds.every((s) => s.rating >= 8)).toBe(true)
})

test('a title recommended by several liked titles ranks first and says why', () => {
  const a = rated(1, 'Inception', 10), b = rated(2, 'Interstellar', 8)
  const recs = new Map([['movie-1', [cand(100), cand(200)]], ['movie-2', [cand(200)]]])
  const out = recommend([a, b], recs, new Set())
  expect(out.map((r) => r.tmdbId)).toEqual([200, 100])
  expect(out[1].because).toBe('Inception')
})

test('already rated or to-watch titles are removed', () => {
  const a = rated(1, 'Inception', 9)
  const recs = new Map([['movie-1', [cand(1), cand(300), cand(400)]]])
  expect(recommend([a], recs, new Set(['movie-300'])).map((r) => r.tmdbId)).toEqual([400])
})

test('genres I rate 4 or less on average are pushed down', () => {
  const liked = rated(1, 'Inception', 9, [878]), hated1 = rated(2, 'H1', 2, [27]), hated2 = rated(3, 'H2', 4, [27])
  const recs = new Map([['movie-1', [cand(500, [27]), cand(600, [878])]]])
  expect(recommend([liked, hated1, hated2], recs, new Set()).map((r) => r.tmdbId)).toEqual([600, 500])
})

test('random seeds: liked titles only, a different handful from one draw to the next', () => {
  const r = (tmdbId: number, rating: number) => ({ type: 'movie' as const, tmdbId, title: `F${tmdbId}`, year: 2000, posterPath: null, genreIds: [], genres: [], rating, ratedAt: 0 })
  const ratings = [r(1, 10), r(2, 9), r(3, 8), r(4, 8), r(5, 8), r(6, 8), r(7, 3)]
  const draws = new Set(Array.from({ length: 20 }, () => randomSeeds(ratings, 3).map((s) => s.tmdbId).sort().join(',')))
  expect(draws.size).toBeGreaterThan(1)
  for (const d of draws) expect(d).not.toContain('7')
})

test('recent titles come before old ones', () => {
  const liked = { type: 'movie' as const, tmdbId: 1, title: 'Aimé', year: 2020, posterPath: null, genreIds: [], genres: [], rating: 9, ratedAt: 0 }
  const old = { type: 'movie' as const, tmdbId: 2005, title: 'Vieux', year: 2005, posterPath: null, genreIds: [], voteCount: 9000, voteAverage: 8 }
  const fresh = { type: 'movie' as const, tmdbId: 2025, title: 'Récent', year: new Date().getFullYear() - 1, posterPath: null, genreIds: [], voteCount: 900, voteAverage: 7 }
  const out = recommend([liked], new Map([['movie-1', [old, fresh]]]), new Set())
  expect(out.map((r) => r.title)).toEqual(['Récent', 'Vieux'])
})

test('every liked title drawn counts, not only the 8 best (20 titles at 10/10 all take turns)', () => {
  const tens = Array.from({ length: 20 }, (_, i) => rated(100 + i, `Dix ${i}`, 10, [], 1000 - i)) // 100…107 are the 8 "best"
  const recs = new Map([['movie-119', [cand(900)]]]) // drawn today: the 20th title at 10/10
  expect(recommend(tens, recs, new Set()).map((r) => [r.tmdbId, r.because])).toEqual([[900, 'Dix 19']])
})

test('the daily draw stays the same all day and changes the next day', () => {
  const tens = Array.from({ length: 20 }, (_, i) => rated(100 + i, `Dix ${i}`, 10))
  const ids = (day: number) => randomSeeds(tens, 10, dailyRandom(day)).map((r) => r.tmdbId).join()
  expect(ids(20000)).toBe(ids(20000))
  expect(ids(20001)).not.toBe(ids(20000))
})

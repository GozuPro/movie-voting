import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'
vi.mock('../lib/firebase', () => ({ auth: {}, db: {} }))
import type { Rating } from '../lib/filter'
import * as tmdb from '../lib/tmdb'
import { BookDiscover, Discover } from './DiscoverPage'

const rated = (tmdbId: number, rating: number): Rating => ({ type: 'movie', tmdbId, title: `Film ${tmdbId}`, year: 2000, posterPath: null, genreIds: [], genres: [], rating, ratedAt: tmdbId })
const t = (tmdbId: number): tmdb.Title => ({ type: 'movie', tmdbId, title: `Reco ${tmdbId}`, year: 2020, posterPath: null, genreIds: [] })
afterEach(() => vi.restoreAllMocks())

test('under 5 ratings, asks for more and hides already rated trending titles', async () => {
  vi.spyOn(tmdb, 'getTrending').mockResolvedValue([t(1), t(99)])
  render(<MemoryRouter><Discover ratings={[rated(1, 9), rated(2, 5)]} watchlist={[]} skipped={new Set()} /></MemoryRouter>)
  expect(screen.getByText('Encore 3 notes pour tes idées')).toBeInTheDocument()
  expect(screen.getByRole('progressbar', { name: '2 sur 5' })).toBeInTheDocument()
  expect(await screen.findByText('Reco 99')).toBeInTheDocument()
  expect(screen.queryByText('Reco 1')).toBeNull()
})

test('with 5 ratings, shows recommendations with the reason', async () => {
  vi.spyOn(tmdb, 'getTrending').mockResolvedValue([])
  vi.spyOn(tmdb, 'getRecommendations').mockResolvedValue([t(50)])
  render(<MemoryRouter><Discover ratings={[rated(1, 9), rated(2, 5), rated(3, 6), rated(4, 7), rated(5, 6)]} watchlist={[]} skipped={new Set()} /></MemoryRouter>)
  expect(await screen.findByText('Parce que tu as aimé Film 1')).toBeInTheDocument()
})

test('choosing a year shows the most watched titles of that year', async () => {
  vi.spyOn(tmdb, 'getTrending').mockResolvedValue([])
  const top = vi.spyOn(tmdb, 'getTopOfYear').mockImplementation(async (type) => (type === 'movie' ? [{ ...t(70), year: 2025 }] : []))
  render(<MemoryRouter><Discover ratings={[]} watchlist={[]} skipped={new Set()} /></MemoryRouter>)
  const thisYear = new Date().getFullYear()
  expect(screen.getByRole('button', { name: String(thisYear) })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: String(thisYear - 9) })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: String(thisYear - 1) }))
  expect(await screen.findByRole('heading', { name: `Les plus vus de ${thisYear - 1}` })).toBeInTheDocument()
  expect(await screen.findByText('Reco 70')).toBeInTheDocument()
  expect(top).toHaveBeenCalledWith('movie', thisYear - 1)
})

test('skipped titles are never suggested again', async () => {
  vi.spyOn(tmdb, 'getTrending').mockResolvedValue([t(98), t(99)])
  vi.spyOn(tmdb, 'getRecommendations').mockResolvedValue([t(50), t(51)])
  render(<MemoryRouter><Discover ratings={[rated(1, 9), rated(2, 5), rated(3, 6), rated(4, 7), rated(5, 6)]} watchlist={[]} skipped={new Set(['movie-99', 'movie-51'])} /></MemoryRouter>)
  expect(await screen.findByText('Reco 98')).toBeInTheDocument()
  expect(await screen.findByText('Reco 50')).toBeInTheDocument()
  expect(screen.queryByText('Reco 99')).toBeNull()
  expect(screen.queryByText('Reco 51')).toBeNull()
})

test('Films / Séries keeps only that kind, with the audience average on each poster', async () => {
  vi.spyOn(tmdb, 'getTrending').mockResolvedValue([{ ...t(1), voteAverage: 7.84, voteCount: 900 }, { ...t(2), type: 'tv' }])
  render(<MemoryRouter><Discover ratings={[]} watchlist={[]} skipped={new Set()} /></MemoryRouter>)
  expect(await screen.findByText('Reco 2')).toBeInTheDocument()
  expect(screen.getByText('7,8')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Séries' }))
  expect(screen.queryByText('Reco 1')).toBeNull()
  expect(screen.getByText('Reco 2')).toBeInTheDocument()
})

test('books: shelves by genre, À lire, and ideas from liked books; no film trends', async () => {
  const books = await import('../lib/books')
  const b = (id: string, title: string): tmdb.Title => ({ type: 'book', tmdbId: id, title, year: 2020, posterPath: null, genreIds: [] })
  const trending = vi.spyOn(tmdb, 'getTrending')
  vi.spyOn(books, 'searchBooks').mockImplementation(async (q) => [b(`s-${q}`, `Livre ${q}`)])
  vi.spyOn(books, 'bookIdeas').mockResolvedValue([b('i1', 'Idée 1')])
  const liked = [9, 5, 6, 7, 6].map((n, i): Rating => ({ ...b(`r${i}`, `Lu ${i}`), genres: [], rating: n, ratedAt: i }))
  render(<MemoryRouter><BookDiscover ratings={liked} watchlist={[]} skipped={new Set()} /></MemoryRouter>)
  expect(await screen.findByText('Parce que tu as aimé Lu 0')).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'À lire' })).toBeInTheDocument()
  expect(screen.getByText('Rien à lire pour l\'instant')).toBeInTheDocument()
  expect(await screen.findByText('Livre subject:fiction')).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'BD et mangas' })).toBeInTheDocument()
  expect(trending).not.toHaveBeenCalled()
})

test('books: a new reader is asked to rate, and a shelf that fails says so', async () => {
  const books = await import('../lib/books')
  vi.spyOn(books, 'searchBooks').mockRejectedValue(new Error('Google Books 429'))
  render(<MemoryRouter><BookDiscover ratings={[]} watchlist={[]} skipped={new Set()} /></MemoryRouter>)
  expect(screen.getByText('Encore 5 livres à noter pour tes idées')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Noter des livres' })).toHaveAttribute('href', '/noter')
  expect((await screen.findAllByText(/Ces livres n'ont pas pu être chargés/)).length).toBe(4)
})

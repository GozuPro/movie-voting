import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'
vi.mock('../lib/firebase', () => ({ auth: {}, db: {} }))
import type { Rating } from '../lib/filter'
import * as tmdb from '../lib/tmdb'
import { Discover } from './DiscoverPage'

const rated = (tmdbId: number, rating: number): Rating => ({ type: 'movie', tmdbId, title: `Film ${tmdbId}`, year: 2000, posterPath: null, genreIds: [], genres: [], rating, ratedAt: tmdbId })
const t = (tmdbId: number): tmdb.Title => ({ type: 'movie', tmdbId, title: `Reco ${tmdbId}`, year: 2020, posterPath: null, genreIds: [] })
afterEach(() => vi.restoreAllMocks())

test('under 5 ratings, asks for more and hides already rated trending titles', async () => {
  vi.spyOn(tmdb, 'getTrending').mockResolvedValue([t(1), t(99)])
  render(<MemoryRouter><Discover ratings={[rated(1, 9), rated(2, 5)]} watchlist={[]} /></MemoryRouter>)
  expect(screen.getByText(/Note encore 3 titres/)).toBeInTheDocument()
  expect(await screen.findByText('Reco 99')).toBeInTheDocument()
  expect(screen.queryByText('Reco 1')).toBeNull()
})

test('with 5 ratings, shows recommendations with the reason', async () => {
  vi.spyOn(tmdb, 'getTrending').mockResolvedValue([])
  vi.spyOn(tmdb, 'getRecommendations').mockResolvedValue([t(50)])
  render(<MemoryRouter><Discover ratings={[rated(1, 9), rated(2, 5), rated(3, 6), rated(4, 7), rated(5, 6)]} watchlist={[]} /></MemoryRouter>)
  expect(await screen.findByText('Parce que tu as aimé Film 1')).toBeInTheDocument()
})

test('choosing a year shows the most watched titles of that year', async () => {
  vi.spyOn(tmdb, 'getTrending').mockResolvedValue([])
  const top = vi.spyOn(tmdb, 'getTopOfYear').mockImplementation(async (type) => (type === 'movie' ? [{ ...t(70), year: 2025 }] : []))
  render(<MemoryRouter><Discover ratings={[]} watchlist={[]} /></MemoryRouter>)
  const thisYear = new Date().getFullYear()
  expect(screen.getByRole('button', { name: String(thisYear) })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: String(thisYear - 9) })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: String(thisYear - 1) }))
  expect(await screen.findByRole('heading', { name: `Les plus vus de ${thisYear - 1}` })).toBeInTheDocument()
  expect(await screen.findByText('Reco 70')).toBeInTheDocument()
  expect(top).toHaveBeenCalledWith('movie', thisYear - 1)
})

import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'
vi.mock('../lib/firebase', () => ({ auth: {}, db: {} }))
import type { Rating } from '../lib/filter'
import * as tmdb from '../lib/tmdb'
import { Ranking } from './RankingPage'

const t = (tmdbId: number, type: tmdb.MediaType = 'movie'): tmdb.Title => ({ type, tmdbId, title: `Titre ${tmdbId}`, year: 2024, posterPath: null, genreIds: [], voteAverage: 9 - tmdbId / 10, voteCount: 12_300 })
const rated: Rating = { ...t(2), genres: [], rating: 7, ratedAt: 1 }
afterEach(() => vi.restoreAllMocks())

test('podium, numbered list, own note and À voir marked; Jamais notés keeps the real rank', async () => {
  const best = vi.spyOn(tmdb, 'getBestRated').mockImplementation(async (_k, _y, page) => (page === 1 ? [1, 2, 3, 4, 5].map((n) => t(n)) : [t(5), t(6)]))
  render(<MemoryRouter><Ranking ratings={[rated]} watchlist={[{ ...t(4), addedAt: 1 }]} skipped={new Set(['movie-5'])} /></MemoryRouter>)
  expect(await screen.findByRole('link', { name: '1er, Titre 1, public 8,9 sur 10' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: '2e, Titre 2, public 8,8 sur 10, ta note 7' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: '4e, Titre 4, public 8,6 sur 10, dans À voir' })).toBeInTheDocument()
  expect(screen.getAllByRole('link')).toHaveLength(6) // the double on page 2 is dropped
  expect(screen.getAllByText('12 k votes')).toHaveLength(3)
  await userEvent.click(screen.getByRole('button', { name: 'Jamais notés' }))
  expect(screen.queryByText('Titre 2')).toBeNull()
  expect(screen.queryByText('Titre 5')).toBeNull()
  expect(screen.getByRole('link', { name: '6e, Titre 6, public 8,4 sur 10' })).toBeInTheDocument()
  expect(best).toHaveBeenCalledWith('movie', expect.any(Number), 2)
})

test('series and all time, and a failure says so', async () => {
  const best = vi.spyOn(tmdb, 'getBestRated').mockResolvedValue([t(1, 'tv')])
  render(<MemoryRouter><Ranking ratings={[]} watchlist={[]} skipped={new Set()} /></MemoryRouter>)
  await userEvent.click(screen.getByRole('button', { name: 'Séries' }))
  await userEvent.click(screen.getByRole('button', { name: 'Toutes années' }))
  expect(best).toHaveBeenLastCalledWith('tv', 0, 2)
  expect(await screen.findByRole('link', { name: '1er, Titre 1, public 8,9 sur 10' })).toBeInTheDocument()
  best.mockRejectedValue(new Error('TMDB 500'))
  await userEvent.click(screen.getByRole('button', { name: 'Films' }))
  expect(await screen.findByText("Le classement n'a pas pu être chargé. Vérifie ta connexion et réessaie.")).toBeInTheDocument()
})

test('a year needs more votes than the current one, all time far more; series need fewer', () => {
  expect(tmdb.minVotes('movie', 2020, 2026)).toBe(300)
  expect(tmdb.minVotes('movie', 2026, 2026)).toBe(100)
  expect(tmdb.minVotes('movie', 0, 2026)).toBe(2000)
  expect(tmdb.minVotes('tv', 2020, 2026)).toBe(75)
})

test('Oscars: winners from Wikidata, most recent first, shown by year without podium', async () => {
  const awards = await import('../lib/awards')
  vi.spyOn(tmdb, 'getBestRated').mockResolvedValue([])
  const winners = vi.spyOn(awards, 'getWinners').mockResolvedValue([{ tmdbId: 11, year: 2024 }, { tmdbId: 12, year: 2023 }, { tmdbId: 13, year: 2022 }])
  vi.spyOn(tmdb, 'getMovie').mockImplementation(async (id) => (id === 13 ? Promise.reject(new Error('TMDB 404')) : { ...t(id), year: id === 11 ? 2024 : 2023 }))
  render(<MemoryRouter><Ranking ratings={[]} watchlist={[]} skipped={new Set()} /></MemoryRouter>)
  await userEvent.click(screen.getByRole('button', { name: 'Oscars' }))
  expect(winners).toHaveBeenCalledWith('Q102427')
  expect(screen.getByRole('button', { name: 'Toutes années' })).toHaveAttribute('aria-pressed', 'true')
  const links = await screen.findAllByRole('link')
  expect(links.map((l) => l.getAttribute('aria-label'))).toEqual(['2024, Titre 11, public 7,9 sur 10', '2023, Titre 12, public 7,8 sur 10'])
  expect(document.querySelector('.podium')).toBeNull()
  await userEvent.click(screen.getByRole('button', { name: '2025' }))
  expect(await screen.findByText('Aucun film de 2025 récompensé')).toBeInTheDocument()
})

test('Wikidata answer becomes TMDB ids with the film year, newest first', async () => {
  const { toWinners } = await import('../lib/awards')
  const b = (tmdb: string, y?: string) => ({ tmdb: { value: tmdb }, ...(y && { y: { value: y } }) })
  expect(toWinners({ results: { bindings: [b('10', '1999'), b('x'), b('20', '2020'), b('30')] } })).toEqual([
    { tmdbId: 20, year: 2020 }, { tmdbId: 10, year: 1999 }, { tmdbId: 30, year: null },
  ])
})

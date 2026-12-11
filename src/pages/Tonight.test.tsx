import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'
vi.mock('../lib/firebase', () => ({ auth: {}, db: {} }))
import * as tmdb from '../lib/tmdb'
import { Tonight } from './Tonight'

const t = (tmdbId: number, genreIds: number[], type: tmdb.MediaType = 'movie'): tmdb.Title => ({ type, tmdbId, title: `Titre ${tmdbId}`, year: 2023, posterPath: null, genreIds })
const runtimes: Record<number, number | null> = { 1: 124, 2: 106, 3: 30 }
afterEach(() => vi.restoreAllMocks())

function setup() {
  vi.spyOn(tmdb, 'getTrending').mockResolvedValue([t(1, [18]), t(2, [28]), t(3, [35], 'tv')])
  vi.spyOn(tmdb, 'getTitleDetails').mockImplementation(async (type, id) => ({ ...t(id, [], type), genres: [], overview: '', people: [], runtime: runtimes[id], seasons: null }))
  render(<MemoryRouter><Tonight ratings={[]} watchlist={[]} now={new Date(2026, 11, 11, 21, 30)} rand={() => 0.5} /></MemoryRouter>)
}

test('suggests a title with its end time and reason, then other ideas', async () => {
  setup()
  const pick = await screen.findByRole('link', { name: /Titre 1/ })
  expect(within(pick).getByText('Tu finis vers 23 h 35')).toBeInTheDocument()
  expect(within(pick).getByText('Tendance de la semaine')).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Autres idées' })).toBeInTheDocument()
})

test('wishes narrow the ideas', async () => {
  setup()
  await screen.findByRole('link', { name: /Titre 1/ })
  await userEvent.click(screen.getByRole('button', { name: '2 h max' }))
  expect(await screen.findByRole('link', { name: /Titre 2/ })).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: /Titre 1/ })).toBeNull()
  await userEvent.click(screen.getByRole('button', { name: 'Drôle' }))
  expect(await screen.findByRole('link', { name: /Titre 3/ })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Ma liste' }))
  expect(await screen.findByText(/Ta liste À voir est vide/)).toBeInTheDocument()
})

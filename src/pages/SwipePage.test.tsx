import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'
vi.mock('../lib/firebase', () => ({ auth: {}, db: {} }))
vi.mock('../lib/ratings', async (orig) => ({ ...(await orig<typeof import('../lib/ratings')>()), saveRating: vi.fn().mockResolvedValue(undefined), deleteRating: vi.fn().mockResolvedValue(undefined) }))
vi.mock('../lib/watchlist', () => ({ addToWatchlist: vi.fn().mockResolvedValue(undefined), removeFromWatchlist: vi.fn().mockResolvedValue(undefined) }))
import * as ratings from '../lib/ratings'
import * as tmdb from '../lib/tmdb'
import { SwipeDeck } from './SwipePage'

const t = (type: tmdb.MediaType, tmdbId: number): tmdb.Title => ({ type, tmdbId, title: `Titre ${tmdbId}`, year: 2010, posterPath: null, genreIds: [] })
afterEach(() => { vi.clearAllMocks(); localStorage.clear() })

function setup() {
  vi.spyOn(tmdb, 'getPopular').mockImplementation(async (type, page) => (page === 1 ? (type === 'movie' ? [t('movie', 1), t('movie', 2)] : [t('tv', 3)]) : []))
  vi.spyOn(tmdb, 'getTitleDetails').mockImplementation(async (type, id) => ({ ...t(type, id), genres: [], overview: '', people: [], runtime: null, seasons: null }))
  render(<MemoryRouter><SwipeDeck uid="u" ratings={[]} watchlist={[]} /></MemoryRouter>)
}

test('"Pas vu" skips to the next card', async () => {
  setup()
  expect(await screen.findByText('Titre 1')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Pas vu' }))
  expect(await screen.findByText('Titre 3')).toBeInTheDocument()
})

test('rating a card saves the note and shows the next one', async () => {
  setup()
  await screen.findByText('Titre 1')
  await userEvent.click(screen.getByRole('radio', { name: 'Note 7 sur 10' }))
  await userEvent.click(screen.getByRole('button', { name: 'Valider 7/10' }))
  expect(await screen.findByText('Titre 3')).toBeInTheDocument()
  expect(ratings.saveRating).toHaveBeenCalledWith('u', expect.objectContaining({ tmdbId: 1 }), 7)
  expect(screen.getByText('« Titre 1 » noté 7/10.')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Terminer (1 note)' }))
  expect(screen.getByText('1 note ajoutée, 0 titre mis dans À voir.')).toBeInTheDocument()
})

test('"Annuler" brings back the card skipped by mistake', async () => {
  setup()
  await screen.findByText('Titre 1')
  await userEvent.click(screen.getByRole('button', { name: 'Pas vu' }))
  await screen.findByText('Titre 3')
  await userEvent.click(screen.getByRole('button', { name: 'Annuler' }))
  expect(await screen.findByText('Titre 1')).toBeInTheDocument()
  expect(localStorage.getItem('mv-pas-vu-u')).not.toContain('movie-1')
})

test('"Annuler" after a note deletes it again', async () => {
  setup()
  await screen.findByText('Titre 1')
  await userEvent.click(screen.getByRole('radio', { name: 'Note 7 sur 10' }))
  await userEvent.click(screen.getByRole('button', { name: 'Valider 7/10' }))
  await screen.findByText('Titre 3')
  await userEvent.click(screen.getByRole('button', { name: 'Annuler' }))
  expect(await screen.findByText('Titre 1')).toBeInTheDocument()
  expect(ratings.deleteRating).toHaveBeenCalledWith('u', 'movie-1')
})

import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'
vi.mock('../lib/firebase', () => ({ auth: {}, db: {} }))
vi.mock('../lib/ratings', async (orig) => ({ ...(await orig<typeof import('../lib/ratings')>()), saveRating: vi.fn().mockResolvedValue(undefined), deleteRating: vi.fn().mockResolvedValue(undefined) }))
vi.mock('../lib/watchlist', () => ({ addToWatchlist: vi.fn().mockResolvedValue(undefined), removeFromWatchlist: vi.fn().mockResolvedValue(undefined) }))
vi.mock('../lib/skips', () => ({ skipTitle: vi.fn().mockResolvedValue(undefined), unskipTitle: vi.fn().mockResolvedValue(undefined) }))
import type { Rating } from '../lib/filter'
import * as ratings from '../lib/ratings'
import * as skips from '../lib/skips'
import * as tmdb from '../lib/tmdb'
import { SwipeDeck } from './SwipePage'

const t = (type: tmdb.MediaType, tmdbId: number): tmdb.Title => ({ type, tmdbId, title: `Titre ${tmdbId}`, year: 2010, posterPath: null, genreIds: [] })
afterEach(() => { vi.restoreAllMocks(); vi.clearAllMocks(); localStorage.clear() })

const rated = (tmdbId: number, rating: number): Rating => ({ ...t('movie', tmdbId), genres: [], rating, ratedAt: tmdbId })

function setup(liked: Rating[] = [], skipped = new Set<string>(), kind: tmdb.MediaType | '' = '', year = 0) {
  vi.spyOn(Math, 'random').mockReturnValue(0.5) // same draw every time: the deck keeps TMDB's order
  // Popular pages come in random order: every page gives the same titles here, the deck drops repeats
  vi.spyOn(tmdb, 'getPopular').mockImplementation(async (type) => (type === 'movie' ? [t('movie', 1), t('movie', 2)] : [t('tv', 3)]))
  vi.spyOn(tmdb, 'getTopOfYear').mockImplementation(async (type, y) => [{ ...t(type, 50), year: y }])
  vi.spyOn(tmdb, 'getRecommendations').mockImplementation(async (_type, id) => (id === 100 ? [t('movie', 200)] : []))
  vi.spyOn(tmdb, 'getTitleDetails').mockImplementation(async (type, id) => ({ ...t(type, id), genres: [], overview: '', people: [], crew: [], cast: [], trailer: null, releaseDate: null, nextEpisode: null, runtime: null, seasons: null }))
  render(<MemoryRouter><SwipeDeck uid="u" ratings={liked} watchlist={[]} skipped={skipped} kind={kind} year={year} /></MemoryRouter>)
}

test('"Skip" moves to the next card and keeps the title out for good', async () => {
  setup()
  expect(await screen.findByText('Titre 1')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Skip' }))
  expect(await screen.findByText('Titre 3')).toBeInTheDocument()
  expect(skips.skipTitle).toHaveBeenCalledWith('u', expect.objectContaining({ tmdbId: 1, title: 'Titre 1' }))
})

test('titles skipped before never come back', async () => {
  setup([], new Set(['movie-1']))
  expect(await screen.findByText('Titre 3')).toBeInTheDocument()
  expect(screen.queryByText('Titre 1')).toBeNull()
})

test('ideas drawn from a liked title come first', async () => {
  setup([rated(100, 9)])
  expect(await screen.findByText('Titre 200')).toBeInTheDocument()
  expect(tmdb.getRecommendations).toHaveBeenCalledWith('movie', 100)
})

test('rating a card saves the note and shows the next one', async () => {
  setup()
  await screen.findByText('Titre 1')
  await userEvent.click(screen.getByRole('radio', { name: 'Note 7 sur 10' }))
  await userEvent.click(screen.getByRole('button', { name: 'Valider 7' }))
  expect(await screen.findByText('Titre 3')).toBeInTheDocument()
  expect(ratings.saveRating).toHaveBeenCalledWith('u', expect.objectContaining({ tmdbId: 1 }), 7)
  expect(screen.getByText('« Titre 1 » noté 7/10.')).toBeInTheDocument()
})

test('"Annuler" brings back the card skipped by mistake', async () => {
  setup()
  await screen.findByText('Titre 1')
  await userEvent.click(screen.getByRole('button', { name: 'Skip' }))
  await screen.findByText('Titre 3')
  await userEvent.click(screen.getByRole('button', { name: 'Annuler' }))
  expect(await screen.findByText('Titre 1')).toBeInTheDocument()
  expect(skips.unskipTitle).toHaveBeenCalledWith('u', 'movie-1')
})

test('"Annuler" after a note deletes it again', async () => {
  setup()
  await screen.findByText('Titre 1')
  await userEvent.click(screen.getByRole('radio', { name: 'Note 7 sur 10' }))
  await userEvent.click(screen.getByRole('button', { name: 'Valider 7' }))
  await screen.findByText('Titre 3')
  await userEvent.click(screen.getByRole('button', { name: 'Annuler' }))
  expect(await screen.findByText('Titre 1')).toBeInTheDocument()
  expect(ratings.deleteRating).toHaveBeenCalledWith('u', 'movie-1')
})

test('"Séries" only deals series', async () => {
  setup([], new Set(), 'tv')
  expect(await screen.findByText('Titre 3')).toBeInTheDocument()
  expect(tmdb.getPopular).not.toHaveBeenCalledWith('movie', expect.anything(), expect.anything())
})

test('a year deals the most-voted titles of that year', async () => {
  setup([], new Set(), 'movie', 2021)
  expect(await screen.findByText('Titre 50')).toBeInTheDocument()
  expect(tmdb.getTopOfYear).toHaveBeenCalledWith('movie', 2021, 1)
})

test('books: cards come from the genre shelves, with the author, and the right button is « À lire »', async () => {
  const books = await import('../lib/books')
  const b = (id: string, title: string): tmdb.Title => ({ type: 'book', tmdbId: id, title, year: 2019, posterPath: null, genreIds: [], by: 'Une Autrice' })
  const popular = vi.spyOn(tmdb, 'getPopular')
  const shelf = vi.spyOn(books, 'searchBooks').mockResolvedValue([b('x1', 'Déjà lu'), b('x2', 'Nouveau roman'), b('x3', 'Encore un')])
  vi.spyOn(books, 'getBook').mockImplementation(async (id) => ({ ...b(id, 'Nouveau roman'), genres: [], overview: 'Résumé', people: [], crew: [], cast: [], trailer: null, releaseDate: null, nextEpisode: null, runtime: null, seasons: null }))
  const read: Rating = { ...b('other-edition', 'Déjà lu'), genres: [], rating: 7, ratedAt: 1 }
  render(<MemoryRouter><SwipeDeck uid="u" ratings={[read]} watchlist={[]} skipped={new Set()} books /></MemoryRouter>)
  // Ideas and shelf books come in a random order: whichever card is on top
  const card = (await screen.findByText('Une Autrice, 2019')).previousElementSibling!.textContent
  expect(['Nouveau roman', 'Encore un']).toContain(card)
  expect(screen.queryByText('Déjà lu')).toBeNull() // another edition of a book already rated
  expect(shelf).toHaveBeenCalledWith(books.BOOK_SHELVES[0][1], { fr: true, page: 0 })
  expect(popular).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'À lire' }))
  expect(await screen.findByText(`« ${card} » ajouté à À lire.`)).toBeInTheDocument()
})

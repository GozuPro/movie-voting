import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { bookIdeas, getBook, searchBooks } from './books'

const mockFetch = (...bodies: unknown[]) => {
  const fn = vi.fn()
  bodies.forEach((b) => fn.mockResolvedValueOnce({ ok: true, status: 200, json: async () => b }))
  vi.stubGlobal('fetch', fn)
  return fn
}
const vol = (id: string, info: object) => ({ id, volumeInfo: info })

beforeEach(() => localStorage.clear())
afterEach(() => vi.unstubAllGlobals())

test('search maps volumes to books, with a safe cover and the first author, and drops other editions', async () => {
  const fetch = mockFetch({
    items: [
      vol('a1', { title: "L'Étranger", authors: ['Albert Camus'], publishedDate: '1942-05-19', imageLinks: { thumbnail: 'http://books.google.com/books/content?id=a1&printsec=frontcover&img=1&zoom=1&edge=curl&source=gbs_api' } }),
      vol('a2', { title: "L'étranger", authors: ['Albert Camus'], publishedDate: '1972' }),
      vol('b1', { title: 'Sans auteur' }),
      vol('c1', {}),
    ],
  })
  expect(await searchBooks('camus')).toEqual([
    { type: 'book', tmdbId: 'a1', title: "L'Étranger", year: 1942, posterPath: 'https://books.google.com/books/content?id=a1&printsec=frontcover&img=1&zoom=1&source=gbs_api', genreIds: [], by: 'Albert Camus' },
    { type: 'book', tmdbId: 'b1', title: 'Sans auteur', year: null, posterPath: null, genreIds: [] },
  ])
  expect(String(fetch.mock.calls[0][0])).toContain('q=camus')
})

test('no results is an empty list, a refused call is an error', async () => {
  mockFetch({ totalItems: 0 })
  expect(await searchBooks('zzzz')).toEqual([])
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 429, json: async () => ({}) }))
  await expect(searchBooks('quota')).rejects.toThrow('Google Books 429')
})

test('details give the summary without HTML, split genres, pages and authors', async () => {
  mockFetch(vol('a1', {
    title: "L'Étranger", authors: ['Albert Camus'], publishedDate: '1942', pageCount: 186,
    description: '<p>Aujourd&#39;hui, maman est morte.<br>Roman.</p>',
    categories: ['Fiction / Literary', 'Fiction / General', 'Philosophy', 'Fiction / Science Fiction / Hard Science Fiction', 'Cats / Tabby'],
  }))
  const b = await getBook('a1')
  expect(b).toMatchObject({ type: 'book', tmdbId: 'a1', by: 'Albert Camus', pages: 186, genres: ['Littérature', 'Roman', 'Philosophie', 'Science-fiction', 'Tabby'], people: ['Albert Camus'], cast: [], trailer: null })
  expect(b.overview).toBe("Aujourd'hui, maman est morte. Roman.")
  expect(b.crew).toEqual([{ id: 0, name: 'Albert Camus', role: 'Écrit par', photoPath: null }])
})

test('ideas for a liked book: other books by the author and in its genre, not the book itself', async () => {
  const fetch = mockFetch(
    vol('a1', { title: "L'Étranger", authors: ['Albert Camus'], categories: ['Fiction / Literary'] }),
    { items: [vol('a1', { title: "L'Étranger", authors: ['Albert Camus'] }), vol('p1', { title: 'La Peste', authors: ['Albert Camus'] })] },
    { items: [vol('x1', { title: 'Autre roman', authors: ['X'] })] },
  )
  const ideas = await bookIdeas({ type: 'book', tmdbId: 'a1', title: "L'Étranger", year: 1942, posterPath: null, genreIds: [] })
  expect(ideas.map((b) => b.title)).toEqual(['La Peste', 'Autre roman'])
  expect(new URL(String(fetch.mock.calls[1][0])).searchParams.get('q')).toBe('inauthor:"Albert Camus"')
})

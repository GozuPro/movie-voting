import { fold } from './filter'
import { fetchKept, type Title, type TitleDetails } from './tmdb'

const API = 'https://www.googleapis.com/books/v1/volumes'
const PREFIX = 'gb1:'
const PER_PAGE = 20

/** Google Books categories are English (BISAC): the ones readers meet most, in French. */
const GENRES: Record<string, string> = {
  Fiction: 'Roman', Literary: 'Littérature', Classics: 'Classique', Thrillers: 'Thriller', Suspense: 'Thriller',
  'Mystery & Detective': 'Policier', Crime: 'Policier', 'Science Fiction': 'Science-fiction', Fantasy: 'Fantasy',
  Romance: 'Romance', Historical: 'Historique', Horror: 'Horreur', Dystopian: 'Dystopie', 'Short Stories (single author)': 'Nouvelles',
  'Comics & Graphic Novels': 'BD', Manga: 'Manga', 'Juvenile Fiction': 'Jeunesse', 'Young Adult Fiction': 'Young adult',
  'Biography & Autobiography': 'Biographie', History: 'Histoire', Philosophy: 'Philosophie', Psychology: 'Psychologie',
  'Self-Help': 'Développement personnel', 'Business & Economics': 'Économie', Science: 'Sciences', Poetry: 'Poésie',
  Humor: 'Humour', Cooking: 'Cuisine', Travel: 'Voyage', 'Political Science': 'Politique', 'Social Science': 'Société',
  Religion: 'Religion', Art: 'Art', Drama: 'Théâtre', 'Literary Criticism': 'Critique littéraire', 'Sports & Recreation': 'Sport',
  'Health & Fitness': 'Santé', 'Family & Relationships': 'Famille', Nature: 'Nature', Music: 'Musique', 'War & Military': 'Guerre',
}

/** Shelves of Découvrir, and the well-known books of Noter, in this order. */
export const BOOK_SHELVES: [label: string, query: string][] = [
  ['Romans', 'subject:fiction'],
  ['Polars et thrillers', 'subject:thrillers'],
  ['Science-fiction et fantasy', 'subject:"science fiction"'],
  ['BD et mangas', 'subject:comics'],
]

function get<T>(path: string, params: Record<string, string>, shape: (d: any) => T, keep = true): Promise<T> { // eslint-disable-line @typescript-eslint/no-explicit-any
  const key = import.meta.env.VITE_GOOGLE_BOOKS_API_KEY
  const qs = new URLSearchParams({ ...params, ...(key && { key }) })
  return fetchKept(`${PREFIX}${path}?${new URLSearchParams(params)}`, `${API}${path}?${qs}`, shape, keep, 'Google Books')
}

const yearOf = (date?: string) => (date && /^\d{4}/.test(date) ? Number(date.slice(0, 4)) : null)

/** Google sends http covers with a page-curl effect: https and flat. */
const cover = (links?: { thumbnail?: string; smallThumbnail?: string }) => {
  const url = links?.thumbnail ?? links?.smallThumbnail
  return url ? url.replace(/^http:/, 'https:').replace('&edge=curl', '') : null
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toBook(v: any): Title | null {
  const i = v.volumeInfo ?? {}
  if (!i.title) return null
  const by = i.authors?.[0]
  return { type: 'book', tmdbId: v.id, title: i.title, year: yearOf(i.publishedDate), posterPath: cover(i.imageLinks), genreIds: [], ...(by && { by }) }
}

/** One book per title: Google lists every edition of it. */
export function oneEdition(books: Title[], exclude = new Set<string>()): Title[] {
  const seen = new Set(exclude)
  return books.filter((b) => { const k = fold(b.title); return seen.has(k) ? false : (seen.add(k), true) })
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const toBooks = (d: any) => oneEdition((d.items ?? []).map(toBook).filter(Boolean))

/** Books matching q (a title, an author, or a Google query such as subject:fiction). `fr`: French editions only. */
export function searchBooks(q: string, { fr = false, page = 0, newest = false } = {}): Promise<Title[]> {
  return get('', {
    q, printType: 'books', maxResults: String(PER_PAGE),
    ...(page && { startIndex: String(page * PER_PAGE) }), ...(fr && { langRestrict: 'fr' }), ...(newest && { orderBy: 'newest' }),
  }, toBooks, fr) // what someone types is not kept; shelves are
}

function genres(categories: string[] = []): string[] {
  // The most precise part we can say in French: "Fiction / Science Fiction / Hard Science Fiction" → Science-fiction
  const out = categories.map((c) => {
    const parts = c.split(' / ').filter((p) => p !== 'General').reverse()
    return GENRES[parts.find((p) => GENRES[p]) ?? ''] ?? parts[0]
  }).filter(Boolean)
  return [...new Set(out)]
}

const plain = (html = '') => {
  const spaced = html.replace(/<(br|\/p|\/li)\s*\/?>/gi, ' ')
  const text = typeof DOMParser === 'undefined' ? spaced.replace(/<[^>]+>/g, '') : new DOMParser().parseFromString(spaced, 'text/html').body.textContent ?? ''
  return text.replace(/\s+/g, ' ').trim()
}

export const getBook = (id: string): Promise<TitleDetails> =>
  get(`/${id}`, {}, (v) => {
    const i = v.volumeInfo ?? {}
    const authors: string[] = i.authors ?? []
    return {
      ...toBook(v)!,
      crew: authors.map((name) => ({ id: 0, name, role: 'Écrit par', photoPath: null })),
      cast: [], trailer: null, releaseDate: i.publishedDate ?? null, nextEpisode: null,
      genres: genres(i.categories), overview: plain(i.description), people: authors,
      runtime: null, seasons: null, pages: i.pageCount || null,
      cover: cover({ thumbnail: i.imageLinks?.medium ?? i.imageLinks?.small }),
      categories: i.categories ?? [],
    }
  })

/** Ideas from a liked book: the author's other books and books of the same genre, in French. */
export async function bookIdeas(seed: Title): Promise<Title[]> {
  const b = await getBook(String(seed.tmdbId))
  const genre = b.categories?.[0]?.split(' / ').filter((p) => p !== 'General').pop()
  const lists = await Promise.all([
    b.people[0] ? searchBooks(`inauthor:"${b.people[0]}"`, { fr: true }) : [],
    genre ? searchBooks(`subject:"${genre}"`, { fr: true }) : [],
  ])
  return oneEdition(lists.flat(), new Set([fold(seed.title)]))
}

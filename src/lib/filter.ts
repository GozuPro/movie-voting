import type { MediaType, Title } from './tmdb'

export interface Rating extends Title {
  genres: string[]
  rating: number
  ratedAt: number
  comment?: string // books: the reader's own notes
}

export interface RatingFilter {
  query?: string
  type?: MediaType
  minRating?: number
  genre?: string
  year?: number
}

export type RatingSort = 'date' | 'rating' | 'title' | 'gap'

/** How far your note is from the audience's, in points; null when the audience rating is unknown. */
export const publicGap = (r: Rating) => (r.voteAverage ? r.rating - r.voteAverage : null)

export const fold = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
const byTitle = (a: Rating, b: Rating) => a.title.localeCompare(b.title, 'fr')

export function filterRatings(list: Rating[], f: RatingFilter, sort: RatingSort): Rating[] {
  const q = f.query ? fold(f.query.trim()) : ''
  const out = list.filter(
    (r) =>
      (!q || fold(r.title).includes(q)) &&
      (!f.type || r.type === f.type) &&
      (!f.minRating || r.rating >= f.minRating) &&
      (!f.genre || r.genres.includes(f.genre)) &&
      (!f.year || r.year === f.year),
  )
  if (sort === 'title') return out.sort(byTitle)
  if (sort === 'gap') return out.sort((a, b) => Math.abs(publicGap(b) ?? 0) - Math.abs(publicGap(a) ?? 0) || byTitle(a, b))
  if (sort === 'rating') return out.sort((a, b) => b.rating - a.rating || byTitle(a, b))
  return out.sort((a, b) => b.ratedAt - a.ratedAt)
}

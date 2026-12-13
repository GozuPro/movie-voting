import { bookIdeas, getBook } from './books'
import { getRecommendations, getTitleDetails, type Kind, type Title, type TitleDetails } from './tmdb'

/** Details of a film or series (TMDB) or of a book (Google Books). */
export const getDetails = (type: Kind, id: number | string): Promise<TitleDetails> =>
  type === 'book' ? getBook(String(id)) : getTitleDetails(type, Number(id))

/** Titles to suggest to someone who liked t. */
export const getIdeas = (t: Title): Promise<Title[]> =>
  t.type === 'book' ? bookIdeas(t) : getRecommendations(t.type, Number(t.tmdbId))

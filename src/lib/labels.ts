import type { Kind } from './tmdb'
export const typeLabel = (t: Kind) => (t === 'movie' ? 'Film' : t === 'tv' ? 'Série' : 'Livre')
/** The list of titles to see later: À voir, or À lire for books. */
export const watchLabel = (t: Kind | 'livres' | 'films') => (t === 'book' || t === 'livres' ? 'À lire' : 'À voir')
export const duration = (min: number) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')}`)
/** TMDB audience average, French style: 7,8 */
export const average = (n: number) => n.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

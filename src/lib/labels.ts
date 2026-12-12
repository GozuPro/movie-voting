import type { MediaType } from './tmdb'
export const typeLabel = (t: MediaType) => (t === 'movie' ? 'Film' : 'Série')
export const duration = (min: number) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')}`)
/** TMDB audience average, French style: 7,8 */
export const average = (n: number) => n.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

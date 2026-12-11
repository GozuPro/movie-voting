import type { MediaType } from './tmdb'
export const typeLabel = (t: MediaType) => (t === 'movie' ? 'Film' : 'Série')
export const duration = (min: number) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')}`)

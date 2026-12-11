import type { MediaType } from './tmdb'
export const typeLabel = (t: MediaType) => (t === 'movie' ? 'Film' : 'Série')

import type { Title } from './tmdb'

/** Router state carried to a title sheet so it can step to the previous or next title of the list it was opened from. */
export interface BrowseState { list: string[] }

export const titlePath = (t: Pick<Title, 'type' | 'tmdbId'>) => `/titre/${t.type}/${t.tmdbId}`
export const browseState = (titles: Pick<Title, 'type' | 'tmdbId'>[]): BrowseState => ({ list: titles.map(titlePath) })

export function neighbours(state: unknown, current: string): { prev: string | null; next: string | null } {
  const list = (state as BrowseState | null)?.list ?? []
  const i = list.indexOf(current)
  if (i < 0) return { prev: null, next: null }
  return { prev: list[i - 1] ?? null, next: list[i + 1] ?? null }
}

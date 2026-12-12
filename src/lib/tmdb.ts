export type MediaType = 'movie' | 'tv'

export interface Title {
  type: MediaType
  tmdbId: number
  title: string
  year: number | null
  posterPath: string | null
  genreIds: number[]
  voteCount?: number // TMDB audience: how many people rated it
  voteAverage?: number // TMDB average rating, out of 10
}

export interface TitleDetails extends Title {
  genres: string[]
  overview: string
  people: string[] // directors (films) or creators (series)
  runtime: number | null
  seasons: number | null
}

const API = 'https://api.themoviedb.org/3'

const KEEP_MS = 12 * 3600 * 1000 // TMDB lists and details change slowly: reuse them for 12 hours
const pending = new Map<string, Promise<any>>() // eslint-disable-line @typescript-eslint/no-explicit-any

async function get(path: string, params: Record<string, string> = {}) {
  const qs = new URLSearchParams({ api_key: import.meta.env.VITE_TMDB_API_KEY ?? '', language: 'fr-FR', ...params })
  const key = `tmdb:${path}?${new URLSearchParams(params)}`
  const keep = path !== '/search/multi'
  if (keep) {
    try {
      const hit = JSON.parse(localStorage.getItem(key) ?? 'null')
      if (hit && Date.now() - hit.at < KEEP_MS) return hit.data
    } catch { /* unreadable entry: fetch again */ }
    if (pending.has(key)) return pending.get(key)
  }
  const job = fetch(`${API}${path}?${qs}`).then(async (res) => {
    if (!res.ok) throw new Error(`TMDB ${res.status}`)
    const data = await res.json()
    if (keep) {
      try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), data })) } catch { forgetOld() }
    }
    return data
  }).finally(() => pending.delete(key))
  if (keep) pending.set(key, job)
  return job
}

/** Storage full: drop the saved TMDB answers, they will be fetched again. */
function forgetOld() {
  for (const k of Object.keys(localStorage)) if (k.startsWith('tmdb:')) localStorage.removeItem(k)
}

const yearOf = (date?: string) => (date ? Number(date.slice(0, 4)) : null)

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toTitle(r: any, type: MediaType): Title {
  return {
    type,
    tmdbId: r.id,
    title: type === 'movie' ? r.title : r.name,
    year: yearOf(type === 'movie' ? r.release_date : r.first_air_date),
    posterPath: r.poster_path ?? null,
    genreIds: r.genre_ids ?? (r.genres ?? []).map((g: { id: number }) => g.id),
    ...(r.vote_count != null && { voteCount: r.vote_count, voteAverage: r.vote_average ?? 0 }),
  }
}

export async function searchTitles(q: string): Promise<Title[]> {
  return onlyTitles((await get('/search/multi', { query: q, include_adult: 'false' })).results)
}

const onlyTitles = (results: any[], fallback?: MediaType): Title[] => // eslint-disable-line @typescript-eslint/no-explicit-any
  results
    .map((r) => ({ r, type: (r.media_type ?? fallback) as MediaType }))
    .filter(({ type }) => type === 'movie' || type === 'tv')
    .map(({ r, type }) => toTitle(r, type))

export const getTrending = async (): Promise<Title[]> => onlyTitles((await get('/trending/all/week')).results)

/** Most-voted films and series of a given year. */
export const getTopOfYear = async (type: MediaType, year: number): Promise<Title[]> =>
  onlyTitles(
    (await get(`/discover/${type}`, {
      sort_by: 'vote_count.desc',
      [type === 'movie' ? 'primary_release_year' : 'first_air_date_year']: String(year),
    })).results,
    type,
  )

/** Most-voted titles of all time, page by page: the ones people are most likely to have seen. */
export const getPopular = async (type: MediaType, page: number): Promise<Title[]> =>
  onlyTitles((await get(`/discover/${type}`, { sort_by: 'vote_count.desc', page: String(page) })).results, type)

export const getRecommendations = async (type: MediaType, id: number): Promise<Title[]> =>
  onlyTitles((await get(`/${type}/${id}/recommendations`)).results, type)

export async function getTitleDetails(type: MediaType, id: number): Promise<TitleDetails> {
  const r = await get(`/${type}/${id}`, type === 'movie' ? { append_to_response: 'credits' } : {})
  return {
    ...toTitle(r, type),
    genres: r.genres.map((g: { name: string }) => g.name),
    overview: r.overview ?? '',
    people:
      type === 'movie'
        ? (r.credits?.crew ?? []).filter((c: { job: string }) => c.job === 'Director').map((c: { name: string }) => c.name)
        : (r.created_by ?? []).map((c: { name: string }) => c.name),
    runtime: type === 'movie' ? r.runtime || null : r.episode_run_time?.[0] ?? null,
    seasons: type === 'tv' ? r.number_of_seasons ?? null : null,
  }
}

export const posterUrl = (path: string | null, size: 'w342' | 'w780' = 'w342') => (path ? `https://image.tmdb.org/t/p/${size}${path}` : null)

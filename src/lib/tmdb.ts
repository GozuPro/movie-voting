export type MediaType = 'movie' | 'tv'

export interface Title {
  type: MediaType
  tmdbId: number
  title: string
  year: number | null
  posterPath: string | null
  genreIds: number[]
}

export interface TitleDetails extends Title {
  genres: string[]
  overview: string
  people: string[] // directors (films) or creators (series)
  runtime: number | null
  seasons: number | null
}

const API = 'https://api.themoviedb.org/3'

async function get(path: string, params: Record<string, string> = {}) {
  const qs = new URLSearchParams({ api_key: import.meta.env.VITE_TMDB_API_KEY ?? '', language: 'fr-FR', ...params })
  const res = await fetch(`${API}${path}?${qs}`)
  if (!res.ok) throw new Error(`TMDB ${res.status}`)
  return res.json()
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
  }
}

export async function searchTitles(q: string): Promise<Title[]> {
  const data = await get('/search/multi', { query: q, include_adult: 'false' })
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return data.results.filter((r: any) => r.media_type === 'movie' || r.media_type === 'tv').map((r: any) => toTitle(r, r.media_type))
}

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

export const posterUrl = (path: string | null) => (path ? `https://image.tmdb.org/t/p/w342${path}` : null)

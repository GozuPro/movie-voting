export type MediaType = 'movie' | 'tv'
/** What a title can be: a film or a series (TMDB), or a book (Google Books). */
export type Kind = MediaType | 'book'

export interface Title {
  type: Kind
  tmdbId: number | string // TMDB id, or the Google Books volume id for a book
  title: string
  by?: string // books: first author
  year: number | null
  posterPath: string | null
  genreIds: number[]
  voteCount?: number // TMDB audience: how many people rated it
  voteAverage?: number // TMDB average rating, out of 10
}

export interface Person {
  id: number
  name: string
  role: string // character played, or job
  photoPath: string | null
}

export interface TitleDetails extends Title {
  crew: Person[] // directors (films) or creators (series), with their TMDB id
  cast: Person[] // main actors, in billing order
  trailer: string | null // YouTube video key
  releaseDate: string | null // YYYY-MM-DD: release in France when known (films), first episode (series)
  nextEpisode: string | null // YYYY-MM-DD of the next episode of a series still airing
  genres: string[]
  overview: string
  people: string[] // directors (films) or creators (series)
  runtime: number | null
  seasons: number | null
  pages?: number | null // books
  categories?: string[] // books: Google Books categories, in English
  cover?: string | null // books: a larger cover, when Google has one
}

const API = 'https://api.themoviedb.org/3'

const KEEP_MS = 12 * 3600 * 1000 // TMDB lists and details change slowly: reuse them for 12 hours
const pending = new Map<string, Promise<any>>() // eslint-disable-line @typescript-eslint/no-explicit-any

const PREFIX = 'tmdb2:' // answers are kept already trimmed; 'tmdb:' held whole TMDB answers (up to 300 kB each)
for (const k of Object.keys(globalThis.localStorage ?? {})) if (k.startsWith('tmdb:')) localStorage.removeItem(k)

/** TMDB answer passed through shape(), which keeps only what the app shows: that small result is what gets saved. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function get<T>(path: string, params: Record<string, string>, shape: (data: any) => T): Promise<T> {
  const qs = new URLSearchParams({ api_key: import.meta.env.VITE_TMDB_API_KEY ?? '', language: 'fr-FR', ...params })
  return fetchKept(`${PREFIX}${path}?${new URLSearchParams(params)}`, `${API}${path}?${qs}`, shape, path !== '/search/multi', 'TMDB')
}

/** Fetches url and keeps the shaped answer 12 hours under `key` (when `keep`); the same call in flight is shared. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function fetchKept<T>(key: string, url: string, shape: (data: any) => T, keep = true, name = 'API'): Promise<T> {
  if (keep) {
    try {
      const hit = JSON.parse(localStorage.getItem(key) ?? 'null')
      if (hit && Date.now() - hit.at < KEEP_MS) return hit.data
    } catch { /* unreadable entry: fetch again */ }
    if (pending.has(key)) return pending.get(key)
  }
  const job = fetch(url).then(async (res) => {
    if (!res.ok) throw new Error(`${name} ${res.status}`)
    const data = shape(await res.json())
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
  for (const k of Object.keys(localStorage)) if (k.startsWith(PREFIX) || k.startsWith('gb1:') || k.startsWith('wd1:')) localStorage.removeItem(k)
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
  return get('/search/multi', { query: q, include_adult: 'false' }, (d) => onlyTitles(d.results))
}

const onlyTitles = (results: any[], fallback?: MediaType): Title[] => // eslint-disable-line @typescript-eslint/no-explicit-any
  results
    .map((r) => ({ r, type: (r.media_type ?? fallback) as MediaType }))
    .filter(({ type }) => type === 'movie' || type === 'tv')
    .map(({ r, type }) => toTitle(r, type))

export const getTrending = (): Promise<Title[]> => get('/trending/all/week', {}, (d) => onlyTitles(d.results))

/** Most-voted films and series of a given year. */
export const getTopOfYear = (type: MediaType, year: number, page = 1): Promise<Title[]> =>
  get(`/discover/${type}`, {
    sort_by: 'vote_count.desc',
    page: String(page),
    [type === 'movie' ? 'primary_release_year' : 'first_air_date_year']: String(year),
  }, (d) => onlyTitles(d.results, type))

/** A film by its TMDB id, light: title, year, poster and public rating. */
export const getMovie = (id: number): Promise<Title> => get(`/movie/${id}`, {}, (r) => toTitle(r, 'movie'))

/** Votes a title needs to enter the ranking: series get far fewer votes than films, and the current year has had less time. */
export function minVotes(type: MediaType, year: number, thisYear = new Date().getFullYear()): number {
  const films = !year ? 2000 : year >= thisYear ? 100 : 300
  return type === 'movie' ? films : films / 4
}

/** Best rated by the public (TMDB average) for a year, or of all time when year is 0. Documentaries and talk, news and reality shows left out. */
export const getBestRated = (type: MediaType, year: number, page = 1): Promise<Title[]> =>
  get(`/discover/${type}`, {
    sort_by: 'vote_average.desc',
    page: String(page),
    'vote_count.gte': String(minVotes(type, year)),
    without_genres: type === 'movie' ? '99' : '99|10763|10764|10767',
    ...(year > 0 && { [type === 'movie' ? 'primary_release_year' : 'first_air_date_year']: String(year) }),
  }, (d) => onlyTitles(d.results, type))

/** Most-voted titles, page by page: the ones people are most likely to have seen. With `since`, only titles out that year or later. */
export const getPopular = (type: MediaType, page: number, since?: number): Promise<Title[]> =>
  get(`/discover/${type}`, {
    sort_by: 'vote_count.desc',
    page: String(page),
    ...(since && { [type === 'movie' ? 'primary_release_date.gte' : 'first_air_date.gte']: `${since}-01-01` }),
  }, (d) => onlyTitles(d.results, type))

export const getRecommendations = (type: MediaType, id: number): Promise<Title[]> =>
  get(`/${type}/${id}/recommendations`, {}, (d) => onlyTitles(d.results, type))

const FR_RELEASE = [3, 2, 4] // theatrical, limited, digital: the first one that exists in France

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function frenchRelease(r: any): string | null {
  const fr = (r.release_dates?.results ?? []).find((c: { iso_3166_1: string }) => c.iso_3166_1 === 'FR')?.release_dates ?? []
  for (const kind of FR_RELEASE) {
    const d = fr.find((x: { type: number }) => x.type === kind)?.release_date
    if (d) return d.slice(0, 10)
  }
  return r.release_date || null
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function pickTrailer(videos: any[] = []): string | null {
  const yt = videos.filter((v) => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser'))
  const rank = (v: { iso_639_1: string; type: string; official?: boolean }) => (v.iso_639_1 === 'fr' ? 0 : 2) + (v.type === 'Trailer' ? 0 : 1) - (v.official ? 0.5 : 0)
  return yt.sort((a, b) => rank(a) - rank(b))[0]?.key ?? null
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const toPerson = (p: any, role: string): Person => ({ id: p.id, name: p.name, role, photoPath: p.profile_path ?? null })

export const getTitleDetails = (type: MediaType, id: number): Promise<TitleDetails> =>
  get(`/${type}/${id}`, {
    append_to_response: type === 'movie' ? 'credits,videos,release_dates' : 'credits,videos',
    include_video_language: 'fr,en',
  }, (r) => toDetails(r, type))

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toDetails(r: any, type: MediaType): TitleDetails {
  const crew: Person[] =
    type === 'movie'
      ? (r.credits?.crew ?? []).filter((c: { job: string }) => c.job === 'Director').map((c: unknown) => toPerson(c, 'Réalisation'))
      : (r.created_by ?? []).map((c: unknown) => toPerson(c, 'Création'))
  return {
    ...toTitle(r, type),
    crew,
    cast: (r.credits?.cast ?? []).slice(0, 12).map((c: { character?: string }) => toPerson(c, c.character ?? '')),
    trailer: pickTrailer(r.videos?.results),
    releaseDate: type === 'movie' ? frenchRelease(r) : r.first_air_date || null,
    nextEpisode: type === 'tv' ? r.next_episode_to_air?.air_date ?? null : null,
    genres: r.genres.map((g: { name: string }) => g.name),
    overview: r.overview ?? '',
    people: crew.map((c) => c.name),
    runtime: type === 'movie' ? r.runtime || null : r.episode_run_time?.[0] ?? null,
    seasons: type === 'tv' ? r.number_of_seasons ?? null : null,
  }
}

export interface PersonDetails {
  id: number
  name: string
  photoPath: string | null
  titles: Title[] // films and series they played in or directed, most seen first
}

export const getPerson = (id: number): Promise<PersonDetails> =>
  get(`/person/${id}`, { append_to_response: 'combined_credits' }, toPersonDetails)

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toPersonDetails(r: any): PersonDetails {
  const c = r.combined_credits ?? {}
  const made = (c.crew ?? []).filter((x: { job: string }) => x.job === 'Director' || x.job === 'Creator')
  const all = onlyTitles([...(c.cast ?? []), ...made])
  const seen = new Set<string>()
  const titles = all
    .filter((t) => { const k = `${t.type}-${t.tmdbId}`; return seen.has(k) ? false : (seen.add(k), true) })
    .sort((a, b) => (b.voteCount ?? 0) - (a.voteCount ?? 0))
  return { id: r.id, name: r.name, photoPath: r.profile_path ?? null, titles }
}

export const photoUrl = (path: string | null) => (path ? `https://image.tmdb.org/t/p/w185${path}` : null)

/** Books keep their cover's full address; TMDB posters only a path. */
export const posterUrl = (path: string | null, size: 'w342' | 'w780' = 'w342') =>
  !path ? null : path.startsWith('http') ? path : `https://image.tmdb.org/t/p/${size}${path}`

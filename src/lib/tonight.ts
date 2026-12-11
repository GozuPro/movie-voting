import type { Rating } from './filter'
import { ratingId } from './ratings'
import type { Recommendation } from './recommend'
import type { MediaType, Title } from './tmdb'
import type { WatchItem } from './watchlist'

export type Length = 'short' | 'episode' // "2 h max" | "1 épisode"
export type Mood = 'doux' | 'intense' | 'drole'
export interface Wishes { length: Length | null; mood: Mood | null; myList: boolean }
export const NO_WISHES: Wishes = { length: null, mood: null, myList: false }
export interface Idea extends Title { because: string }

// TMDB genre ids, films and series
const MOODS: Record<Mood, number[]> = {
  doux: [10749, 10751, 16, 10402], // romance, familial, animation, musique
  intense: [28, 53, 80, 27, 9648, 10752, 878, 10759, 10765, 10768], // action, thriller, crime, horreur, mystère, guerre, SF
  drole: [35], // comédie
}

/** Ideas for tonight: recommendations, then the "À voir" list, then weekly trends, filtered by the wishes. */
export function ideas(
  src: { forYou: Recommendation[]; watchlist: WatchItem[]; trending: Title[]; ratings: Rating[] },
  w: Wishes,
): Idea[] {
  const list = src.watchlist.map((t) => ({ ...t, because: 'Dans ta liste À voir' }))
  const all: Idea[] = w.myList
    ? list
    : [
        ...src.forYou.map((t) => ({ ...t, because: `Parce que tu as aimé ${t.because}` })),
        ...list,
        ...src.trending.map((t) => ({ ...t, because: 'Tendance de la semaine' })),
      ]
  const seen = new Set(src.ratings.map(ratingId))
  return all.filter((t) => {
    const id = ratingId(t)
    if (seen.has(id)) return false
    seen.add(id)
    if (w.length === 'episode' && t.type !== 'tv') return false
    return !w.mood || t.genreIds.some((g) => MOODS[w.mood!].includes(g))
  })
}

/** "2 h max" fits series (one episode) and films of 120 minutes or less. */
export const fitsLength = (d: { type: MediaType; runtime: number | null }, length: Length | null) =>
  length !== 'short' || d.type === 'tv' || (d.runtime !== null && d.runtime <= 120)

/** Clock time when a title started now ends, rounded up to 5 minutes: "23 h 35". */
export function endTime(now: Date, minutes: number) {
  const end = new Date(Math.ceil((now.getTime() + minutes * 60_000) / 300_000) * 300_000)
  return `${end.getHours()} h ${String(end.getMinutes()).padStart(2, '0')}`
}

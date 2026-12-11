import type { Rating } from './filter'
import { appeal, obscure, weightedShuffle } from './quality'
import { ratingId } from './ratings'
import type { Recommendation } from './recommend'
import type { MediaType, Title } from './tmdb'
import type { WatchItem } from './watchlist'

export type Length = 'short' | 'episode' // "2 h max" | "1 épisode"
export type Mood = 'doux' | 'intense' | 'drole'
export interface Wishes { length: Length | null; mood: Mood | null; myList: boolean }
export const NO_WISHES: Wishes = { length: null, mood: null, myList: false }
export interface Idea extends Title { because: string; source: 'forYou' | 'list' | 'trending' }

// TMDB genre ids, films and series
const MOODS: Record<Mood, number[]> = {
  doux: [10749, 10751, 16, 10402], // romance, familial, animation, musique
  intense: [28, 53, 80, 27, 9648, 10752, 878, 10759, 10765, 10768], // action, thriller, crime, horreur, mystère, guerre, SF
  drole: [35], // comédie
}

const SOURCE_WEIGHT: Record<Idea['source'], number> = { forYou: 1.5, list: 1.3, trending: 1 }

/**
 * Ideas for tonight from recommendations, the "À voir" list and weekly trends, filtered by the wishes, then drawn
 * at random with famous, well-liked and recent titles (and personal recommendations) more likely to come first.
 */
export function ideas(
  src: { forYou: Recommendation[]; watchlist: WatchItem[]; trending: Title[]; ratings: Rating[] },
  w: Wishes,
  rand = Math.random,
): Idea[] {
  const list: Idea[] = src.watchlist.map((t) => ({ ...t, because: 'Dans ta liste À voir', source: 'list' }))
  const all: Idea[] = w.myList
    ? list
    : [
        ...src.forYou.map((t): Idea => ({ ...t, because: `Parce que tu as aimé ${t.because}`, source: 'forYou' })),
        ...list,
        ...src.trending.map((t): Idea => ({ ...t, because: 'Tendance de la semaine', source: 'trending' })),
      ]
  const seen = new Set(src.ratings.map(ratingId))
  const kept = all.filter((t) => {
    const id = ratingId(t)
    if (seen.has(id)) return false
    seen.add(id)
    if (w.length === 'episode' && t.type !== 'tv') return false
    if (t.source !== 'list' && obscure(t)) return false
    return !w.mood || t.genreIds.some((g) => MOODS[w.mood!].includes(g))
  })
  return weightedShuffle(kept, (t) => SOURCE_WEIGHT[t.source] * (0.3 + appeal(t)), rand)
}

/** "2 h max" fits series (one episode) and films of 120 minutes or less. */
export const fitsLength = (d: { type: MediaType; runtime: number | null }, length: Length | null) =>
  length !== 'short' || d.type === 'tv' || (d.runtime !== null && d.runtime <= 120)

/** Clock time when a title started now ends, rounded up to 5 minutes: "23 h 35". */
export function endTime(now: Date, minutes: number) {
  const end = new Date(Math.ceil((now.getTime() + minutes * 60_000) / 300_000) * 300_000)
  return `${end.getHours()} h ${String(end.getMinutes()).padStart(2, '0')}`
}

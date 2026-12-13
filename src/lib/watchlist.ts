import { collection, deleteDoc, doc, setDoc } from 'firebase/firestore'
import { db } from './firebase'
import { useLive } from './live'
import { ratingId } from './ratings'
import type { Title } from './tmdb'

export interface WatchItem extends Title { addedAt: number }

const col = (uid: string) => collection(db, 'users', uid, 'watchlist')

export const addToWatchlist = (uid: string, t: Title) => {
  const { type, tmdbId, title, year, posterPath, genreIds, by } = t
  return setDoc(doc(col(uid), ratingId(t)), { type, tmdbId, title, year, posterPath, genreIds, ...(by && { by }), addedAt: Date.now() })
}
export const removeFromWatchlist = (uid: string, id: string) => deleteDoc(doc(col(uid), id))

/** Live "À voir" list, most recently added first; null while loading. */
export function useWatchlist(uid: string): WatchItem[] | null {
  return useLive(`watchlist/${uid}`, () => col(uid), (docs) => docs.map((d) => d.data() as WatchItem).sort((a, b) => b.addedAt - a.addedAt))
}

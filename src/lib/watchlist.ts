import { collection, deleteDoc, doc, onSnapshot, setDoc } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { db } from './firebase'
import { ratingId } from './ratings'
import type { Title } from './tmdb'

export interface WatchItem extends Title { addedAt: number }

const col = (uid: string) => collection(db, 'users', uid, 'watchlist')

export const addToWatchlist = (uid: string, t: Title) => {
  const { type, tmdbId, title, year, posterPath, genreIds } = t
  return setDoc(doc(col(uid), ratingId(t)), { type, tmdbId, title, year, posterPath, genreIds, addedAt: Date.now() })
}
export const removeFromWatchlist = (uid: string, id: string) => deleteDoc(doc(col(uid), id))

/** Live "À voir" list, most recently added first; null while loading. */
export function useWatchlist(uid: string): WatchItem[] | null {
  const [list, setList] = useState<WatchItem[] | null>(null)
  useEffect(
    () => onSnapshot(col(uid), (s) => setList(s.docs.map((d) => d.data() as WatchItem).sort((a, b) => b.addedAt - a.addedAt))),
    [uid],
  )
  return list
}

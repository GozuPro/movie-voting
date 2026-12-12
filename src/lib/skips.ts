import { collection, deleteDoc, doc, setDoc } from 'firebase/firestore'
import { db } from './firebase'
import { useLive } from './live'
import { ratingId } from './ratings'
import type { Title } from './tmdb'

/** Titles the member skipped: never suggested again, on any of their devices. Doc id = ratingId. */
const col = (uid: string) => collection(db, 'users', uid, 'skipped')

/** The title is kept with the skip so the AI export can name it. */
export const skipTitle = (uid: string, t: Title | string) =>
  typeof t === 'string'
    ? setDoc(doc(col(uid), t), { at: Date.now() })
    : setDoc(doc(col(uid), ratingId(t)), { type: t.type, tmdbId: t.tmdbId, title: t.title, year: t.year, at: Date.now() })
export const unskipTitle = (uid: string, id: string) => deleteDoc(doc(col(uid), id))

/** Skips used to be kept on the phone only: move them to the account once. */
function moveLocalSkips(uid: string) {
  const key = `mv-pas-vu-${uid}`
  let ids: string[] = []
  try { ids = JSON.parse(localStorage.getItem(key) ?? '[]') } catch { /* unreadable: nothing to move */ }
  if (ids.length) Promise.all(ids.map((id) => skipTitle(uid, id))).then(() => localStorage.removeItem(key), () => {})
}

export interface Skips { ids: Set<string>; titles: Pick<Title, 'type' | 'title' | 'year'>[] } // titles: skips that kept their name

function useSkips(uid: string): Skips | null {
  return useLive(`skipped/${uid}`, () => { moveLocalSkips(uid); return col(uid) }, (docs) => ({
    ids: new Set(docs.map((d) => d.id)),
    titles: docs.map((d) => d.data()).filter((d) => d.title) as Skips['titles'],
  }))
}
export const useSkipped = (uid: string): Set<string> | null => useSkips(uid)?.ids ?? null
export const useSkippedTitles = (uid: string) => useSkips(uid)?.titles ?? null

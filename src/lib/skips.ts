import { collection, deleteDoc, doc, setDoc } from 'firebase/firestore'
import { db } from './firebase'
import { useLive } from './live'

/** Titles the member skipped: never suggested again, on any of their devices. Doc id = ratingId. */
const col = (uid: string) => collection(db, 'users', uid, 'skipped')

export const skipTitle = (uid: string, id: string) => setDoc(doc(col(uid), id), { at: Date.now() })
export const unskipTitle = (uid: string, id: string) => deleteDoc(doc(col(uid), id))

/** Skips used to be kept on the phone only: move them to the account once. */
function moveLocalSkips(uid: string) {
  const key = `mv-pas-vu-${uid}`
  let ids: string[] = []
  try { ids = JSON.parse(localStorage.getItem(key) ?? '[]') } catch { /* unreadable: nothing to move */ }
  if (ids.length) Promise.all(ids.map((id) => skipTitle(uid, id))).then(() => localStorage.removeItem(key), () => {})
}

export function useSkipped(uid: string): Set<string> | null {
  return useLive(`skipped/${uid}`, () => { moveLocalSkips(uid); return col(uid) }, (docs) => new Set(docs.map((d) => d.id)))
}

import { onSnapshot, type DocumentData, type Query, type QueryDocumentSnapshot } from 'firebase/firestore'
import { useSyncExternalStore } from 'react'

interface Store { value: unknown; subs: Set<() => void> }
const stores = new Map<string, Store>()

/**
 * Live Firestore list shared by every page: one listener per collection, opened once and kept,
 * so changing page shows the list at once instead of loading it again. null until the first answer.
 */
export function useLive<T>(key: string, query: () => Query, read: (docs: QueryDocumentSnapshot<DocumentData>[]) => T): T | null {
  let store = stores.get(key)
  if (!store) {
    const s: Store = { value: null, subs: new Set() }
    stores.set(key, s)
    onSnapshot(query(), (snap) => { s.value = read(snap.docs); s.subs.forEach((f) => f()) }, () => stores.delete(key)) // refused or failed: try again on the next page
    store = s
  }
  const s = store
  return useSyncExternalStore(
    (f) => { s.subs.add(f); return () => { s.subs.delete(f) } },
    () => s.value as T | null,
  )
}

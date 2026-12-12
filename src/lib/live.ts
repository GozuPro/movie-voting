import { onSnapshot, type DocumentData, type Query, type QueryDocumentSnapshot } from 'firebase/firestore'
import { useSyncExternalStore } from 'react'

interface Store { value: unknown; subs: Set<() => void> }
const stores = new Map<string, Store>()

const RETRIES = [2000, 5000, 10000] // ms before listening again after a failure
const TOO_LONG = 15000 // no answer by then: say so instead of showing grey boxes forever

/** Why the account's data does not come: a Firebase error code, or 'timeout'. Shared by every page. */
const problem = { code: null as string | null, subs: new Set<() => void>() }
const setProblem = (code: string | null) => { if (problem.code !== code) { problem.code = code; problem.subs.forEach((f) => f()) } }
export const useLiveProblem = () =>
  useSyncExternalStore((f) => { problem.subs.add(f); return () => { problem.subs.delete(f) } }, () => problem.code)

/**
 * Live Firestore list shared by every page: one listener per collection, opened once and kept,
 * so changing page shows the list at once instead of loading it again. null until the first answer.
 * A refused or failed listener is opened again a few times, then the problem is shown (useLiveProblem).
 */
export function useLive<T>(key: string, query: () => Query, read: (docs: QueryDocumentSnapshot<DocumentData>[]) => T): T | null {
  let store = stores.get(key)
  if (!store) {
    const s: Store = { value: null, subs: new Set() }
    stores.set(key, s)
    const listen = (attempt: number) =>
      onSnapshot(
        query(),
        (snap) => { s.value = read(snap.docs); s.subs.forEach((f) => f()); setProblem(null) },
        (e) => {
          console.error(`Movie Voting: ${key} n'a pas pu être chargé`, e)
          if (attempt < RETRIES.length) setTimeout(() => listen(attempt + 1), RETRIES[attempt])
          else { stores.delete(key); setProblem((e as { code?: string }).code ?? 'inconnu') } // next page tries again
        },
      )
    listen(0)
    setTimeout(() => { if (s.value === null && stores.get(key) === s) setProblem(problem.code ?? 'timeout') }, TOO_LONG)
    store = s
  }
  const s = store
  return useSyncExternalStore(
    (f) => { s.subs.add(f); return () => { s.subs.delete(f) } },
    () => s.value as T | null,
  )
}

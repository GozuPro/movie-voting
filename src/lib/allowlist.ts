import { collection, deleteDoc, doc, setDoc } from 'firebase/firestore'
import { db } from './firebase'
import { useLive } from './live'

const col = () => collection(db, 'allowlist')

/** Emails allowed into the app (doc id = lowercased email). Only the admin may read the whole list. */
export const useAllowlist = (): string[] | null => useLive('allowlist', col, (docs) => docs.map((d) => d.id).sort())

export const normalEmail = (s: string) => s.trim().toLowerCase()
export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)

export const allow = (email: string) => setDoc(doc(col(), normalEmail(email)), { ajoute: true, at: Date.now() })
export const disallow = (email: string) => deleteDoc(doc(col(), email))

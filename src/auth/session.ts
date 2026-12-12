import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { createContext, useContext, useEffect, useState } from 'react'
import { auth, db } from '../lib/firebase'

export type SessionStatus = 'loading' | 'signedOut' | 'denied' | 'allowed'
export interface Session { status: SessionStatus; user: User | null; isAdmin: boolean }

export const signIn = () => signInWithPopup(auth, new GoogleAuthProvider())
export const logOut = () => signOut(auth)

export function useFirebaseSession(): Session {
  const [s, setS] = useState<Session>({ status: 'loading', user: null, isAdmin: false })
  useEffect(
    () =>
      onAuthStateChanged(auth, async (user) => {
        if (!user?.email) return setS({ status: 'signedOut', user: null, isAdmin: false })
        // Known account: open the app at once and check the allowlist in the background
        const known = `mv-autorise-${user.uid}`
        if (localStorage.getItem(known)) setS({ status: 'allowed', user, isAdmin: false })
        // The rules only let a user read their own allowlist entry; a refusal means "not allowed".
        const allowed = await getDoc(doc(db, 'allowlist', user.email.toLowerCase())).then((d) => d.exists(), () => null)
        if (allowed === null && localStorage.getItem(known)) return // offline: keep the known account open

        const isAdmin = !!allowed && (await getDoc(doc(db, 'admins', user.uid)).then((d) => d.exists(), () => false))
        if (allowed) localStorage.setItem(known, '1')
        else localStorage.removeItem(known)
        setS({ status: allowed ? 'allowed' : 'denied', user, isAdmin })
      }),
    [],
  )
  return s
}

export const SessionContext = createContext<Session>({ status: 'loading', user: null, isAdmin: false })
export const useSession = () => useContext(SessionContext)

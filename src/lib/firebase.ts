import { initializeApp } from 'firebase/app'
import { browserLocalPersistence, browserSessionPersistence, indexedDBLocalPersistence, initializeAuth } from 'firebase/auth'
import { initializeFirestore, memoryLocalCache, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore'

const env = import.meta.env
export const isConfigured = Boolean(env.VITE_FIREBASE_API_KEY && env.VITE_FIREBASE_PROJECT_ID)

const app = initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY || 'missing',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID || 'missing',
  appId: env.VITE_FIREBASE_APP_ID,
})
// Same storage as getAuth, but without the Google sign-in window helper: on phones getAuth loads it
// at every start before saying who is signed in. signIn() brings it only when needed.
export const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence] })
// Notes are kept on the phone: pages show them at once, then Firestore sends only what changed.
// Not on iPhone/iPad: there (Safari, and links opened from WhatsApp and other apps) the kept copy
// can leave Firestore silent, so a new account only saw grey boxes. Notes then come from the network.
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const db = initializeFirestore(app, { localCache: ios ? memoryLocalCache() : persistentLocalCache({ tabManager: persistentMultipleTabManager() }) })

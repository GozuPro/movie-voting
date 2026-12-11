import { useState, type ReactNode } from 'react'
import { logOut, signIn, useSession } from './session'

const MESSAGES: Record<string, string> = {
  'auth/popup-blocked': 'La fenêtre Google a été bloquée. Autorise les fenêtres pop-up pour ce site, puis réessaie.',
  'auth/unauthorized-domain': "Ce site n'est pas autorisé dans Firebase. Ajoute gozupro.github.io dans Authentication > Paramètres > Domaines autorisés.",
  'auth/operation-not-allowed': "La connexion Google n'est pas activée dans Firebase (Authentication > Sign-in method).",
  'auth/network-request-failed': 'Pas de connexion internet. Vérifie ton réseau et réessaie.',
}
const IGNORED = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request']

/** French message for a failed sign-in, or null when the user simply closed the window. */
export function signInError(code: string): string | null {
  if (IGNORED.includes(code)) return null
  return MESSAGES[code] ?? `La connexion a échoué (${code || 'erreur inconnue'}). Réessaie.`
}

export function AuthGate({ children }: { children: ReactNode }) {
  const { status, user } = useSession()
  const [error, setError] = useState<string | null>(null)
  if (status === 'loading')
    return (
      <main className="center gate" aria-busy="true">
        <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" width="56" height="56" />
        <p>Chargement de ton carnet…</p>
      </main>
    )
  if (status === 'allowed') return <>{children}</>
  return (
    <main className="center gate">
      <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" width="56" height="56" />
      <h1>Movie Voting</h1>
      {status === 'signedOut' ? (
        <>
          <p>Ton carnet personnel de films et de séries.</p>
          <button className="primary" onClick={() => { setError(null); signIn().catch((e) => setError(signInError(e?.code ?? ''))) }}>
            Continuer avec Google
          </button>
          {error && <p className="note error" role="alert">{error}</p>}
        </>
      ) : (
        <>
          <p>
            Accès réservé. L'adresse {user?.email} n'est pas autorisée. Demande à l'administrateur de l'ajouter, puis
            reconnecte-toi.
          </p>
          <button onClick={logOut}>Se déconnecter</button>
        </>
      )}
    </main>
  )
}

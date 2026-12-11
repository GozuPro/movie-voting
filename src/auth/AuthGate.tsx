import type { ReactNode } from 'react'
import { logOut, signIn, useSession } from './session'

export function AuthGate({ children }: { children: ReactNode }) {
  const { status, user } = useSession()
  if (status === 'loading') return <main className="center" aria-busy="true" />
  if (status === 'allowed') return <>{children}</>
  return (
    <main className="center gate">
      <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" width="56" height="56" />
      <h1>Movie Voting</h1>
      {status === 'signedOut' ? (
        <>
          <p>Ton carnet personnel de films et de séries.</p>
          <button className="primary" onClick={() => signIn().catch(() => {})}>Continuer avec Google</button>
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

import { HashRouter, NavLink, Route, Routes, useParams } from 'react-router'
import { AuthGate } from './auth/AuthGate'
import { SessionContext, useFirebaseSession } from './auth/session'
import { isConfigured } from './lib/firebase'
import { AccountPage } from './pages/AccountPage'
import { DiscoverPage } from './pages/DiscoverPage'
import { MyTitlesPage } from './pages/MyTitlesPage'
import { RatePage } from './pages/RatePage'
import { SwipePage } from './pages/SwipePage'
import { TitlePage } from './pages/TitlePage'

/** A fresh sheet per title, so stepping to the next title resets the note being edited. */
function TitleRoute() {
  const { type, id } = useParams()
  return <TitlePage key={`${type}-${id}`} />
}

export function Shell() {
  return (
    <>
      <a className="skip" href="#contenu" onClick={(e) => { e.preventDefault(); document.getElementById('contenu')?.focus() }}>Aller au contenu</a>
      <nav className="tabs" aria-label="Navigation">
        <NavLink to="/" end>Noter</NavLink>
        <NavLink to="/mes-titres">Mes titres</NavLink>
        <NavLink to="/decouvrir">Découvrir</NavLink>
        <NavLink to="/compte">Compte</NavLink>
      </nav>
      <main className="page" id="contenu" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<RatePage />} />
          <Route path="/mes-titres" element={<MyTitlesPage />} />
          <Route path="/decouvrir" element={<DiscoverPage />} />
          <Route path="/titre/:type/:id" element={<TitleRoute />} />
          <Route path="/compte" element={<AccountPage />} />
          <Route path="/rafale" element={<SwipePage />} />
          <Route path="*" element={<RatePage />} />
        </Routes>
      </main>
    </>
  )
}

export default function App() {
  const session = useFirebaseSession()
  if (!isConfigured) return <main className="center gate"><h1>Movie Voting</h1><p>L'application n'est pas encore configurée (Firebase).</p></main>
  return (
    <SessionContext.Provider value={session}>
      <HashRouter>
        <AuthGate><Shell /></AuthGate>
      </HashRouter>
    </SessionContext.Provider>
  )
}

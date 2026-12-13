import { lazy, Suspense, useState } from 'react'
import { HashRouter, NavLink, Route, Routes, useLocation, useParams } from 'react-router'
import { AuthGate } from './auth/AuthGate'
import { Icon } from './components/Icon'
import { SessionContext, useFirebaseSession } from './auth/session'
import { isConfigured } from './lib/firebase'
import { ModeContext, type Mode } from './lib/mode'
import { DiscoverPage } from './pages/DiscoverPage'

// Pages other than the home page load on first visit, so the app opens faster
const AccountPage = lazy(() => import('./pages/AccountPage').then((m) => ({ default: m.AccountPage })))
const MyTitlesPage = lazy(() => import('./pages/MyTitlesPage').then((m) => ({ default: m.MyTitlesPage })))
const SwipePage = lazy(() => import('./pages/SwipePage').then((m) => ({ default: m.SwipePage })))
const AdminPage = lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })))
const ExportPage = lazy(() => import('./pages/ExportPage').then((m) => ({ default: m.ExportPage })))
const RankingPage = lazy(() => import('./pages/RankingPage').then((m) => ({ default: m.RankingPage })))
const PersonPage = lazy(() => import('./pages/PersonPage').then((m) => ({ default: m.PersonPage })))
const AuthorPage = lazy(() => import('./pages/PersonPage').then((m) => ({ default: m.AuthorPage })))
const TitlePage = lazy(() => import('./pages/TitlePage').then((m) => ({ default: m.TitlePage })))

/** A fresh sheet per title, so stepping to the next title resets the note being edited. */
function TitleRoute() {
  const { type, id } = useParams()
  return <TitlePage key={`${type}-${id}`} />
}

/** Pages that show the account button; title sheets keep the top for their own controls. */
const TOP_PAGES = ['/', '/noter', '/rafale', '/mes-titres', '/decouvrir', '/compte', '/classement']

export function Shell() {
  const [mode, setMode] = useState<Mode>('films') // films at every opening
  const top = TOP_PAGES.includes(useLocation().pathname)
  return (
    <ModeContext.Provider value={{ mode, setMode }}>
      <a className="skip" href="#contenu" onClick={(e) => { e.preventDefault(); document.getElementById('contenu')?.focus() }}>Aller au contenu</a>
      <nav className="tabs" aria-label="Navigation">
        <NavLink to="/" end>Découvrir</NavLink>
        {mode === 'films' && <NavLink to="/classement">Classement</NavLink>}
        <NavLink to="/noter">Noter</NavLink>
        <NavLink to="/mes-titres">{mode === 'livres' ? 'Mes livres' : 'Mes titres'}</NavLink>
      </nav>
      {top && (
        <div className="mode-switch" role="group" aria-label="Films ou livres">
          {([['films', 'Films', 'film'], ['livres', 'Livres', 'book']] as const).map(([m, label, icon]) => (
            <button key={m} type="button" aria-label={label} title={label} aria-pressed={mode === m} onClick={() => setMode(m)}><Icon name={icon} size={22} /></button>
          ))}
        </div>
      )}
      {top && <NavLink className="account-link" to="/compte" aria-label="Compte">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
        </svg>
      </NavLink>}
      {/* A new mode starts its pages afresh */}
      <main className="page" id="contenu" tabIndex={-1} key={mode}>
        <Suspense fallback={<p className="sr-only" aria-busy="true">Chargement…</p>}>
        <Routes>
          <Route path="/" element={<DiscoverPage />} />
          <Route path="/classement" element={<RankingPage />} />
          <Route path="/noter" element={<SwipePage />} />
          <Route path="/mes-titres" element={<MyTitlesPage />} />
          <Route path="/decouvrir" element={<DiscoverPage />} />
          <Route path="/titre/:type/:id" element={<TitleRoute />} />
          <Route path="/compte" element={<AccountPage />} />
          <Route path="/personne/:id" element={<PersonPage />} />
          <Route path="/auteur/:name" element={<AuthorPage />} />
          <Route path="/exporter" element={<ExportPage />} />
          <Route path="/administration" element={<AdminPage />} />
          <Route path="/rafale" element={<SwipePage />} />
          <Route path="*" element={<DiscoverPage />} />
        </Routes>
        </Suspense>
      </main>
    </ModeContext.Provider>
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

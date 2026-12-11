import { useRef, type TouchEvent } from 'react'
import { HashRouter, NavLink, Route, Routes, useLocation, useNavigate, useParams } from 'react-router'
import { AuthGate } from './auth/AuthGate'
import { SessionContext, useFirebaseSession } from './auth/session'
import { isConfigured } from './lib/firebase'
import { swipeTab } from './lib/tabs'
import { AccountPage } from './pages/AccountPage'
import { DiscoverPage } from './pages/DiscoverPage'
import { MyTitlesPage } from './pages/MyTitlesPage'
import { RatePage } from './pages/RatePage'
import { SwipePage } from './pages/SwipePage'
import { TitlePage } from './pages/TitlePage'
import { TonightPage } from './pages/Tonight'

/** A fresh sheet per title, so stepping to the next title resets the note being edited. */
function TitleRoute() {
  const { type, id } = useParams()
  return <TitlePage key={`${type}-${id}`} />
}

/** Pages that show the account button; title sheets and Noter en rafale keep the top for their own controls. */
const TOP_PAGES = ['/', '/noter', '/mes-titres', '/decouvrir', '/compte']

/** Swipe left or right on a main tab to reach its neighbour; horizontal scrollers and the rating keep their own gestures. */
function useTabSwipe() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const from = useRef<{ x: number; y: number } | null>(null)
  const onTouchStart = (e: TouchEvent) => {
    const p = e.touches[0]
    from.current = e.touches.length === 1 && !(e.target as Element).closest('.row, .years, .rating-track, dialog') ? { x: p.clientX, y: p.clientY } : null
  }
  const onTouchEnd = (e: TouchEvent) => {
    const s = from.current
    from.current = null
    const p = e.changedTouches[0]
    if (!s || !p) return
    const dx = p.clientX - s.x
    if (Math.abs(dx) < 70 || Math.abs(dx) < 1.5 * Math.abs(p.clientY - s.y)) return
    const to = swipeTab(pathname, dx < 0 ? -1 : 1)
    if (to) navigate(to)
  }
  return { onTouchStart, onTouchEnd }
}

export function Shell() {
  const swipe = useTabSwipe()
  return (
    <>
      <a className="skip" href="#contenu" onClick={(e) => { e.preventDefault(); document.getElementById('contenu')?.focus() }}>Aller au contenu</a>
      <nav className="tabs" aria-label="Navigation">
        <NavLink to="/" end>Ce soir</NavLink>
        <NavLink to="/noter">Noter</NavLink>
        <NavLink to="/mes-titres">Mes titres</NavLink>
        <NavLink to="/decouvrir">Découvrir</NavLink>
      </nav>
      {TOP_PAGES.includes(useLocation().pathname) && <NavLink className="account-link" to="/compte" aria-label="Compte">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
        </svg>
      </NavLink>}
      <main className="page" id="contenu" tabIndex={-1} {...swipe}>
        <Routes>
          <Route path="/" element={<TonightPage />} />
          <Route path="/noter" element={<RatePage />} />
          <Route path="/mes-titres" element={<MyTitlesPage />} />
          <Route path="/decouvrir" element={<DiscoverPage />} />
          <Route path="/titre/:type/:id" element={<TitleRoute />} />
          <Route path="/compte" element={<AccountPage />} />
          <Route path="/rafale" element={<SwipePage />} />
          <Route path="*" element={<TonightPage />} />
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

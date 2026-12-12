import { useEffect, useRef, useState, type TouchEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { useSession } from '../auth/session'
import { Poster } from '../components/Poster'
import { RatingBar } from '../components/RatingBar'
import { Loading, SheetSkeleton } from '../components/Skeletons'
import { neighbours, titlePath } from '../lib/browse'
import { loadSkipped, saveSkipped } from '../lib/deck'
import { duration, typeLabel } from '../lib/labels'
import { addPublicRating, deleteRating, ratingId, saveRating, useRatings } from '../lib/ratings'
import { addToWatchlist, removeFromWatchlist, useWatchlist } from '../lib/watchlist'
import { getTitleDetails, photoUrl, posterUrl, type MediaType, type Person, type TitleDetails } from '../lib/tmdb'

export function TitlePage() {
  const { type, id } = useParams() as { type: MediaType; id: string }
  const uid = useSession().user!.uid
  const ratings = useRatings(uid)
  const watchlist = useWatchlist(uid)
  const navigate = useNavigate()
  const location = useLocation()
  const { prev, next } = neighbours(location.state, titlePath({ type, tmdbId: Number(id) }))
  const go = (path: string | null) => path && navigate(path, { replace: true, state: location.state })
  const swipeFrom = useRef<{ x: number; y: number } | null>(null)
  const lightbox = useRef<HTMLDialogElement>(null)
  const trailer = useRef<HTMLDialogElement>(null)
  const [playing, setPlaying] = useState(false)
  const [t, setT] = useState<TitleDetails | null>(null)
  const [error, setError] = useState(false)
  const [note, setNote] = useState<number | null>(null)
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'skipped' | 'failed'>('idle')
  const [removed, setRemoved] = useState<number | null>(null)


  const key = ratingId({ type, tmdbId: Number(id) })
  const existing = ratings?.find((r) => ratingId(r) === key)
  const toWatch = watchlist?.some((w) => ratingId(w) === key) ?? false

  useEffect(() => {
    getTitleDetails(type, Number(id)).then(setT, () => setError(true))
  }, [type, id])
  useEffect(() => { if (existing) setNote((n) => n ?? existing.rating) }, [existing])
  // Notes saved before the audience rating was kept get it the first time their sheet opens
  useEffect(() => { if (t && existing && existing.voteAverage == null && t.voteAverage) addPublicRating(uid, t).catch(() => {}) }, [t, existing, uid])

  if (error) return <p className="note error">Impossible de charger ce titre. Vérifie ta connexion et réessaie.</p>
  if (!t) return <Loading><SheetSkeleton /></Loading>

  // Same three buttons as Noter: Pas vu / Valider / À voir
  const save = () => {
    setStatus('saving')
    saveRating(uid, t, note!).then(() => {
      setStatus('saved')
      if (toWatch) removeFromWatchlist(uid, key).catch(() => {}) // seen now, so no longer "to watch"
    }, () => setStatus('failed'))
  }
  const toggleWatch = () => (toWatch ? removeFromWatchlist(uid, key) : addToWatchlist(uid, t)).then(() => setStatus('idle'), () => setStatus('failed'))
  // Not seen: drop the note if there is one, and keep the title out of Noter
  const notSeen = () => {
    const skipped = loadSkipped(uid)
    saveSkipped(uid, skipped.add(key))
    if (!existing) return setStatus('skipped')
    const old = existing.rating
    deleteRating(uid, key).then(() => { setRemoved(old); setNote(null); setStatus('skipped') }, () => setStatus('failed'))
  }
  const undoNotSeen = () => {
    const skipped = loadSkipped(uid)
    skipped.delete(key)
    saveSkipped(uid, skipped)
    if (removed === null) return setStatus('idle')
    saveRating(uid, t, removed).then(() => { setNote(removed); setRemoved(null); setStatus('idle') }, () => setStatus('failed'))
  }
  const facts = [
    typeLabel(t.type),
    t.year,
    t.genres.join(', '),
    t.seasons ? `${t.seasons} saison${t.seasons > 1 ? 's' : ''}` : t.runtime ? duration(t.runtime) : null,
  ].filter(Boolean)

  // Swipe left or right on the sheet (not on the rating track) to step through the list
  const onTouchStart = (e: TouchEvent) => {
    const p = e.touches[0]
    swipeFrom.current = e.touches.length === 1 && !(e.target as Element).closest('.rating-track, dialog') ? { x: p.clientX, y: p.clientY } : null
  }
  const onTouchEnd = (e: TouchEvent) => {
    const s = swipeFrom.current
    swipeFrom.current = null
    const p = e.changedTouches[0]
    if (!s || !p) return
    const dx = p.clientX - s.x
    if (Math.abs(dx) > 50 && Math.abs(dx) > 1.2 * Math.abs(p.clientY - s.y)) go(dx < 0 ? next : prev)
  }

  return (
    <article className="sheet" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      {(prev || next) && (
        <nav className="stepper" aria-label="Parcourir la liste">
          <button type="button" disabled={!prev} onClick={() => go(prev)}><Chevron dir="left" /> Précédent</button>
          <button type="button" disabled={!next} onClick={() => go(next)}>Suivant <Chevron dir="right" /></button>
        </nav>
      )}

      {posterUrl(t.posterPath) && <div className="sheet-glow" style={{ backgroundImage: `url(${posterUrl(t.posterPath)})` }} />}
      <div className="sheet-head">
        {t.posterPath ? (
          <button type="button" className="poster-zoom" aria-label="Agrandir l'affiche" onClick={() => lightbox.current?.showModal?.()}>
            <Poster path={t.posterPath} title={t.title} size="lg" />
          </button>
        ) : (
          <Poster path={t.posterPath} title={t.title} size="lg" />
        )}
        <div>
          <h1>{t.title}</h1>
          <p className="facts">{facts.join(' / ')}</p>
          {t.crew.length > 0 && (
            <p className="facts">
              {t.type === 'movie' ? 'Réalisation' : 'Création'} :{' '}
              {t.crew.map((p, i) => <span key={p.id}>{i > 0 && ', '}<Link to={`/personne/${p.id}`}>{p.name}</Link></span>)}
            </p>
          )}
          {t.trailer && (
            <button type="button" className="play" onClick={() => { setPlaying(true); openFull(trailer.current) }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z" /></svg>
              Bande-annonce
            </button>
          )}
        </div>
      </div>
      <div className="panel">
        <RatingBar label="Ta note" value={note} onChange={(n) => { setNote(n); setStatus('idle') }} />
        {t.voteAverage ? <PublicRating average={t.voteAverage} mine={existing?.rating ?? null} /> : null}
        <div className="actions deck-actions">
          <button type="button" onClick={notSeen} disabled={status === 'saving'}>Pas vu</button>
          <button type="button" className="primary" onClick={save} disabled={note === null || note === existing?.rating || status === 'saving'}>
            {status === 'saving' ? '…' : note ? `Valider ${note}` : 'Valider'}
          </button>
          <button type="button" className="watch" aria-pressed={toWatch} onClick={toggleWatch} disabled={status === 'saving'}>
            {toWatch && <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>}
            À voir
          </button>
        </div>
        {status === 'failed' && <p className="note error" role="alert">Ce n'est pas enregistré. Vérifie ta connexion et réessaie.</p>}
      </div>
      <div className="toast" role="status">
        {status === 'saved' && <p className="undo">Noté {existing?.rating ?? note}/10.</p>}
        {status === 'skipped' && <p className="undo">« {t.title} » : pas vu.<button type="button" onClick={undoNotSeen}>Annuler</button></p>}
      </div>
      {t.overview && <p className="overview">{t.overview}</p>}
      {t.cast.length > 0 && (
        <>
          <h2>Casting</h2>
          <ul className="row cast">{t.cast.map((p) => <CastItem key={p.id} p={p} />)}</ul>
        </>
      )}
      {t.trailer && (
        <dialog ref={trailer} className="lightbox player" aria-label={`Bande-annonce de ${t.title}`} onClose={() => { setPlaying(false); leaveFull() }} onClick={() => trailer.current?.close()}>
          {playing && (
            <iframe
              className="trailer"
              src={`https://www.youtube-nocookie.com/embed/${t.trailer}?autoplay=1&playsinline=1&rel=0`}
              title={`Bande-annonce de ${t.title}`}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
            />
          )}
          <button type="button" className="lightbox-close">Fermer</button>
        </dialog>
      )}
      {t.posterPath && (
        <dialog ref={lightbox} className="lightbox" aria-label={`Affiche de ${t.title}`} onClick={() => lightbox.current?.close()}>
          <img src={posterUrl(t.posterPath, 'w780')!} alt={`Affiche de ${t.title}`} />
          <button type="button" className="lightbox-close">Fermer</button>
        </dialog>
      )}
    </article>
  )
}

/** Trailer on the whole screen, turned to landscape where the phone allows it (Android). Elsewhere (iPhone) CSS turns the video. */
function openFull(d: HTMLDialogElement | null) {
  if (!d) return
  d.showModal?.()
  const sideways = () => (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> })?.lock?.('landscape').catch(() => {})
  // Leaving full screen with the phone's back gesture closes the trailer too
  const onExit = () => { if (!document.fullscreenElement) { d.close(); document.removeEventListener('fullscreenchange', onExit) } }
  d.requestFullscreen?.()?.then(() => { sideways(); document.addEventListener('fullscreenchange', onExit) }, () => {})
}
function leaveFull() {
  screen.orientation?.unlock?.()
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {})
}

/** Audience rating next to yours, and how far apart you are. */
function PublicRating({ average, mine }: { average: number; mine: number | null }) {
  const avg = average.toLocaleString('fr-FR', { maximumFractionDigits: 1, minimumFractionDigits: 1 })
  const gap = mine === null ? 0 : Math.round(mine - average)
  return (
    <p className="public">
      Public <strong>{avg}</strong>
      {gap >= 2 && <span> : tu es plus généreux de {gap} points</span>}
      {gap <= -2 && <span> : tu es plus sévère de {-gap} points</span>}
    </p>
  )
}

function CastItem({ p }: { p: Person }) {
  const photo = photoUrl(p.photoPath)
  return (
    <li>
      <Link to={`/personne/${p.id}`}>
        {photo ? <img className="face" src={photo} alt="" loading="lazy" /> : <span className="face empty" aria-hidden="true">{p.name.slice(0, 1)}</span>}
        <span className="grid-title">{p.name}</span>
        {p.role && <small className="row-caption">{p.role}</small>}
      </Link>
    </li>
  )
}

function Chevron({ dir }: { dir: 'left' | 'right' }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={dir === 'left' ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} />
    </svg>
  )
}

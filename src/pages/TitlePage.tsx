import { useEffect, useRef, useState, type TouchEvent } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { useSession } from '../auth/session'
import { BookNotes } from '../components/BookNotes'
import { Poster } from '../components/Poster'
import { RatingBar } from '../components/RatingBar'
import { TitleAbout } from '../components/TitleAbout'
import { Trailer } from '../components/Trailer'
import { Loading, SheetSkeleton } from '../components/Skeletons'
import { neighbours, titlePath } from '../lib/browse'
import { skipTitle, unskipTitle } from '../lib/skips'
import { average, duration, typeLabel, watchLabel } from '../lib/labels'
import { getDetails } from '../lib/catalog'
import { addPublicRating, deleteRating, ratingId, saveRating, useRatings } from '../lib/ratings'
import { addToWatchlist, removeFromWatchlist, useWatchlist } from '../lib/watchlist'
import { photoUrl, posterUrl, type Kind, type Person, type TitleDetails } from '../lib/tmdb'

export function TitlePage() {
  const { type, id: rawId } = useParams() as { type: Kind; id: string }
  const id = type === 'book' ? rawId : Number(rawId) // Google Books ids are words
  const uid = useSession().user!.uid
  const ratings = useRatings(uid)
  const watchlist = useWatchlist(uid)
  const navigate = useNavigate()
  const location = useLocation()
  const { prev, next } = neighbours(location.state, titlePath({ type, tmdbId: id }))
  const go = (path: string | null) => path && navigate(path, { replace: true, state: location.state })
  const swipeFrom = useRef<{ x: number; y: number } | null>(null)
  const lightbox = useRef<HTMLDialogElement>(null)
  const [t, setT] = useState<TitleDetails | null>(null)
  const [error, setError] = useState(false)
  const [note, setNote] = useState<number | null>(null)
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'skipped' | 'failed'>('idle')
  const [removed, setRemoved] = useState<number | null>(null)


  const key = ratingId({ type, tmdbId: id })
  const existing = ratings?.find((r) => ratingId(r) === key)
  const toWatch = watchlist?.some((w) => ratingId(w) === key) ?? false

  useEffect(() => {
    getDetails(type, id).then(setT, () => setError(true))
  }, [type, id])
  useEffect(() => { if (existing) setNote((n) => n ?? existing.rating) }, [existing])
  // Notes saved before the audience rating was kept get it the first time their sheet opens
  useEffect(() => { if (t && existing && existing.voteAverage == null && t.voteAverage) addPublicRating(uid, t).catch(() => {}) }, [t, existing, uid])

  if (error) return <p className="note error">Impossible de charger ce titre. Vérifie ta connexion et réessaie.</p>
  if (!t) return <Loading><SheetSkeleton /></Loading>

  // Same three buttons as Noter: Skip / Valider / À voir
  const save = () => {
    setStatus('saving')
    saveRating(uid, t, note!).then(() => {
      setStatus('saved')
      if (toWatch) removeFromWatchlist(uid, key).catch(() => {}) // seen now, so no longer "to watch"
    }, () => setStatus('failed'))
  }
  const toggleWatch = () => (toWatch ? removeFromWatchlist(uid, key) : addToWatchlist(uid, t)).then(() => setStatus('idle'), () => setStatus('failed'))
  // Skip: never suggested again; a note there was goes away (Annuler brings it back)
  const notSeen = () => {
    const old = existing?.rating ?? null
    skipTitle(uid, t)
      .then(() => (old !== null ? deleteRating(uid, key) : undefined))
      .then(() => { setRemoved(old); setNote(null); setStatus('skipped') }, () => setStatus('failed'))
  }
  const undoNotSeen = () =>
    unskipTitle(uid, key)
      .then(() => (removed !== null ? saveRating(uid, t, removed) : undefined))
      .then(() => { setNote(removed); setRemoved(null); setStatus('idle') }, () => setStatus('failed'))
  const facts = [
    t.by ?? typeLabel(t.type),
    t.year,
    t.genres.join(', '),
    t.pages ? `${t.pages} pages` : t.seasons ? `${t.seasons} saison${t.seasons > 1 ? 's' : ''}` : t.runtime ? duration(t.runtime) : null,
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
        <div className="sheet-poster">
          {t.posterPath ? (
            <button type="button" className="poster-zoom" aria-label="Agrandir l'affiche" onClick={() => lightbox.current?.showModal?.()}>
              <Poster path={t.posterPath} title={t.title} size="lg" />
            </button>
          ) : (
            <Poster path={t.posterPath} title={t.title} size="lg" />
          )}
          {t.voteAverage ? <span className="badge public" aria-label={`Public ${average(t.voteAverage)} sur 10`}>{average(t.voteAverage)}</span> : null}
        </div>
        <div>
          <h1>{t.title}</h1>
          <p className="facts">{facts.join(' / ')}</p>
          {t.trailer && <Trailer youtubeKey={t.trailer} title={t.title} />}
        </div>
      </div>
      <div className="panel">
        <RatingBar label="Ta note" value={note} onChange={(n) => { setNote(n); setStatus('idle') }} />
        <div className="actions deck-actions">
          <button type="button" onClick={notSeen} disabled={status === 'saving'}>Skip</button>
          <button type="button" className="primary" onClick={save} disabled={note === null || note === existing?.rating || status === 'saving'}>
            {status === 'saving' ? '…' : note && note === existing?.rating ? `Noté ${note}` : note ? `Valider ${note}` : 'Valider'}
          </button>
          <button type="button" className="watch" aria-pressed={toWatch} onClick={toggleWatch} disabled={status === 'saving'}>
            {toWatch && <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>}
            {watchLabel(t.type)}
          </button>
        </div>
        {status === 'failed' && <p className="note error" role="alert">Ce n'est pas enregistré. Vérifie ta connexion et réessaie.</p>}
      </div>
      <div className="toast" role="status">
        {status === 'saved' && <p className="undo">Noté {existing?.rating ?? note}/10.</p>}
        {status === 'skipped' && <p className="undo">« {t.title} » passé.<button type="button" onClick={undoNotSeen}>Annuler</button></p>}
      </div>
      {t.type === 'book' && existing && <BookNotes key={existing.ratedAt} uid={uid} id={key} saved={existing.comment ?? ''} />}
      <TitleAbout t={t} />
      {t.posterPath && (
        <dialog ref={lightbox} className="lightbox" aria-label={`Affiche de ${t.title}`} onClick={() => lightbox.current?.close()}>
          <img src={t.cover ?? posterUrl(t.posterPath, 'w780')!} alt={`Affiche de ${t.title}`} />
          <button type="button" className="lightbox-close">Fermer</button>
        </dialog>
      )}
    </article>
  )
}

function Chevron({ dir }: { dir: 'left' | 'right' }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={dir === 'left' ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} />
    </svg>
  )
}

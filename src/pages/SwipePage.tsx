import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { Link } from 'react-router'
import { useSession } from '../auth/session'
import { Poster } from '../components/Poster'
import { RatingBar } from '../components/RatingBar'
import { buildDeck, loadSkipped, saveSkipped } from '../lib/deck'
import type { Rating } from '../lib/filter'
import { typeLabel } from '../lib/labels'
import { ratingId, saveRating, useRatings } from '../lib/ratings'
import { getPopular, getTitleDetails, posterUrl, type Title } from '../lib/tmdb'
import { addToWatchlist, useWatchlist, type WatchItem } from '../lib/watchlist'

const MAX_PAGES = 25
const THROW = 100 // px of horizontal drag that sends the card away

export function SwipeDeck({ uid, ratings, watchlist }: { uid: string; ratings: Rating[]; watchlist: WatchItem[] }) {
  const [movies, setMovies] = useState<Title[]>([])
  const [series, setSeries] = useState<Title[]>([])
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [skipped, setSkipped] = useState(() => loadSkipped(uid))
  const [done, setDone] = useState<string[]>([])
  const [rated, setRated] = useState(0)
  const [note, setNote] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [dx, setDx] = useState(0)
  const drag = useRef<number | null>(null)

  useEffect(() => {
    let live = true
    setLoading(true)
    Promise.all([getPopular('movie', page), getPopular('tv', page)]).then(
      ([m, s]) => { if (live) { setMovies((p) => [...p, ...m]); setSeries((p) => [...p, ...s]); setLoading(false) } },
      () => { if (live) { setError(true); setLoading(false) } },
    )
    return () => { live = false }
  }, [page])

  const deck = useMemo(
    () => buildDeck([movies, series], new Set([...ratings.map(ratingId), ...watchlist.map(ratingId), ...skipped, ...done])),
    [movies, series, ratings, watchlist, skipped, done],
  )
  useEffect(() => {
    if (!loading && !error && deck.length < 4 && page < MAX_PAGES) setPage((p) => p + 1)
  }, [loading, error, deck.length, page])

  const card = deck[0]
  const next = (id: string) => { setDone((d) => [...d, id]); setNote(null); setDx(0); setFailed(false) }
  const run = (job: Promise<unknown>, id: string) => {
    setBusy(true)
    job.then(() => next(id), () => { setFailed(true); setDx(0) }).finally(() => setBusy(false))
  }
  const notSeen = () => {
    if (!card) return
    const ids = new Set(skipped).add(ratingId(card))
    setSkipped(ids)
    saveSkipped(uid, ids)
    next(ratingId(card))
  }
  const toWatch = () => card && run(addToWatchlist(uid, card), ratingId(card))
  const rate = () =>
    card && note && run(getTitleDetails(card.type, card.tmdbId).then((d) => saveRating(uid, d, note)).then(() => setRated((n) => n + 1)), ratingId(card))

  const onDown = (e: PointerEvent) => {
    if (busy) return
    drag.current = e.clientX
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const onMove = (e: PointerEvent) => { if (drag.current !== null) setDx(e.clientX - drag.current) }
  const onUp = () => {
    if (drag.current === null) return
    drag.current = null
    if (dx < -THROW) notSeen()
    else if (dx > THROW) toWatch()
    else setDx(0)
  }

  if (error && !card) return <p className="note error">Les titres n'ont pas pu être chargés. Vérifie ta connexion et réessaie.</p>
  if (!card) return loading ? <p className="note" aria-busy="true">Je prépare les cartes…</p> : <p className="note">Plus de titres à proposer pour l'instant. Reviens plus tard !</p>

  return (
    <div className="deck">
      <p className="deck-count" role="status">{rated > 0 ? `${rated} note${rated > 1 ? 's' : ''} ajoutée${rated > 1 ? 's' : ''} pendant cette session` : 'Glisse à gauche si tu ne l’as pas vu, à droite pour l’ajouter à À voir.'}</p>
      <div
        className="swipe-card"
        style={{ transform: `translateX(${dx}px) rotate(${dx / 24}deg)`, transition: drag.current === null ? undefined : 'none' }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        {posterUrl(card.posterPath, 'w780') ? (
          <img className="swipe-poster" src={posterUrl(card.posterPath, 'w780')!} alt="" draggable={false} />
        ) : (
          <Poster path={null} title={card.title} />
        )}
        <span className="swipe-hint left" style={{ opacity: Math.min(1, -dx / THROW) }}>Pas vu</span>
        <span className="swipe-hint right" style={{ opacity: Math.min(1, dx / THROW) }}>À voir</span>
        <div className="swipe-caption">
          <strong>{card.title}</strong>
          <small>{[typeLabel(card.type), card.year].filter(Boolean).join(', ')}</small>
        </div>
      </div>
      <div className="panel deck-panel">
        <RatingBar label="Tu l'as vu ? Note-le" value={note} onChange={(n) => { setNote(n); setFailed(false) }} />
        <div className="actions deck-actions">
          <button type="button" onClick={notSeen} disabled={busy}>Pas vu</button>
          <button type="button" onClick={toWatch} disabled={busy}>À voir</button>
          <button type="button" className="primary" onClick={rate} disabled={!note || busy}>
            {busy ? 'Enregistrement…' : note ? `Valider ${note}/10` : 'Valider'}
          </button>
        </div>
        {failed && <p className="note error" role="alert">Ce n'est pas enregistré. Vérifie ta connexion et réessaie.</p>}
      </div>
    </div>
  )
}

export function SwipePage() {
  const uid = useSession().user!.uid
  const ratings = useRatings(uid)
  const watchlist = useWatchlist(uid)
  return (
    <section className="swipe">
      <div className="swipe-head">
        <h1>Noter en rafale</h1>
        <Link to="/">Terminer</Link>
      </div>
      {ratings === null || watchlist === null ? <p className="note" aria-busy="true">Chargement…</p> : <SwipeDeck uid={uid} ratings={ratings} watchlist={watchlist} />}
    </section>
  )
}

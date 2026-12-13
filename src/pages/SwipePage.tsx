import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { Link } from 'react-router'
import { useSession } from '../auth/session'
import { KindPicker } from '../components/KindPicker'
import { Poster } from '../components/Poster'
import { RatingBar } from '../components/RatingBar'
import { Empty } from '../components/Empty'
import { SearchTitles } from '../components/SearchTitles'
import { TitleAbout } from '../components/TitleAbout'
import { Trailer } from '../components/Trailer'
import { YearPicker } from '../components/YearPicker'
import { CardSkeleton, Loading } from '../components/Skeletons'
import { buildDeck } from '../lib/deck'
import { fold, type Rating } from '../lib/filter'
import { average, typeLabel, watchLabel } from '../lib/labels'
import { BOOK_SHELVES, searchBooks } from '../lib/books'
import { getDetails, getIdeas } from '../lib/catalog'
import { inMode, useMode } from '../lib/mode'
import { deleteRating, ratingId, saveRating, useRatings } from '../lib/ratings'
import { appeal, weightedShuffle } from '../lib/quality'
import { randomSeeds, recommend } from '../lib/recommend'
import { skipTitle, unskipTitle, useSkipped } from '../lib/skips'
import { getPopular, getTopOfYear, posterUrl, type MediaType, type Title, type TitleDetails } from '../lib/tmdb'
import { addToWatchlist, removeFromWatchlist, useWatchlist, type WatchItem } from '../lib/watchlist'

const MAX_ROUNDS = 15
const SEEDS_PER_ROUND = 4 // liked titles asked for recommendations each round
const RECENT_SINCE = new Date().getFullYear() - 10 // well-known titles of the last ten years only
const POPULAR_PAGES = 20 // well-known titles are drawn from TMDB's 20 most-voted pages, in random order
const THROW = 100 // px of horizontal drag that sends the card away

export function SwipeDeck({ uid, ratings, watchlist, skipped, kind = '', year = 0, books = false }: { uid: string; ratings: Rating[]; watchlist: WatchItem[]; skipped: Set<string>; kind?: MediaType | ''; year?: number; books?: boolean }) {
  // Two piles that grow round by round: ideas drawn from titles you liked, and well-known titles
  const [forYou, setForYou] = useState<Title[]>([])
  const [known, setKnown] = useState<Title[]>([])
  const [round, setRound] = useState(0)
  const pages = useMemo(() => weightedShuffle(Array.from({ length: POPULAR_PAGES }, (_, i) => i + 1), () => 1), [])
  const usedSeeds = useRef(new Set<string>())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [done, setDone] = useState<string[]>([])
  const [rated, setRated] = useState(0)
  const [added, setAdded] = useState(0)
  const [last, setLast] = useState<{ kind: 'skip' | 'watch' | 'rate'; card: Title; note?: number } | null>(null)
  const [note, setNote] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [dx, setDx] = useState(0)
  const drag = useRef<number | null>(null)

  useEffect(() => {
    let live = true
    setLoading(true)
    const seeds = randomSeeds(ratings.filter((r) => !usedSeeds.current.has(ratingId(r))), SEEDS_PER_ROUND)
    seeds.forEach((s) => usedSeeds.current.add(ratingId(s)))
    const page = pages[round % pages.length]
    // Well-known titles: of the chosen year, most-voted first, or of the last ten years from a random page
    const types = kind ? [kind] : (['movie', 'tv'] as const)
    const popular = (t: MediaType) => (year ? getTopOfYear(t, year, round + 1) : getPopular(t, page, RECENT_SINCE))
    const fits = (t: Title) => (!kind || t.type === kind) && (!year || t.year === year)
    // Books: well-known ones come from the shelves of Découvrir, one shelf and page after another
    const shelf = BOOK_SHELVES[round % BOOK_SHELVES.length][1]
    Promise.all([
      Promise.all(seeds.map((s) => getIdeas(s).then((r) => [ratingId(s), r] as const, () => [ratingId(s), [] as Title[]] as const))),
      books ? searchBooks(shelf, { fr: true, page: Math.floor(round / BOOK_SHELVES.length) }).then((l) => [l]) : Promise.all(types.map(popular)),
    ]).then(
      ([pairs, lists]) => {
        if (!live) return
        const ideas = recommend(ratings, new Map(pairs), new Set()).filter(fits)
        setForYou((p) => [...p, ...weightedShuffle(ideas, (t) => t.score)])
        setKnown((p) => [...p, ...buildDeck(lists.map((l) => weightedShuffle(l, appeal)), new Set())]) // films and series in turn
        setLoading(false)
      },
      () => { if (live) { setError(true); setLoading(false) } },
    )
    return () => { live = false }
  }, [round]) // eslint-disable-line react-hooks/exhaustive-deps

  const deck = useMemo(() => {
    const out = buildDeck([forYou, known], new Set([...ratings.map(ratingId), ...watchlist.map(ratingId), ...skipped, ...done]))
    if (!books) return out
    // Another edition of a book already rated or listed is the same book
    const had = new Set([...ratings, ...watchlist].map((t) => fold(t.title)))
    return out.filter((t) => !had.has(fold(t.title)))
  }, [forYou, known, ratings, watchlist, skipped, done, books])
  useEffect(() => {
    if (!loading && !error && deck.length < 4 && round < MAX_ROUNDS - 1) setRound((r) => r + 1)
  }, [loading, error, deck.length, round])

  const card = deck[0]
  // Summary and trailer of the card on top (details are kept 12 h); the next card is fetched ahead
  const [info, setInfo] = useState<TitleDetails | null>(null)
  const cardId = card ? ratingId(card) : ''
  useEffect(() => {
    if (!card) return
    let live = true
    setInfo(null)
    getDetails(card.type, card.tmdbId).then((d) => live && setInfo(d), () => {})
    if (deck[1]) getDetails(deck[1].type, deck[1].tmdbId).catch(() => {})
    return () => { live = false }
  }, [cardId]) // eslint-disable-line react-hooks/exhaustive-deps
  const next = (id: string) => { setDone((d) => [...d, id]); setNote(null); setDx(0); setFailed(false) }
  const run = (job: Promise<unknown>, id: string) => {
    setBusy(true)
    job.then(() => next(id), () => { setFailed(true); setDx(0) }).finally(() => setBusy(false))
  }
  const notSeen = () => {
    if (!card) return
    skipTitle(uid, card).catch(() => setFailed(true))
    setLast({ kind: 'skip', card })
    next(ratingId(card))
  }
  const toWatch = () => card && run(addToWatchlist(uid, card).then(() => { setAdded((n) => n + 1); setLast({ kind: 'watch', card }) }), ratingId(card))
  const rate = () =>
    card && note && run(getDetails(card.type, card.tmdbId).then((d) => saveRating(uid, d, note)).then(() => { setRated((n) => n + 1); setLast({ kind: 'rate', card, note }) }), ratingId(card))
  // Put the last card back on top of the deck
  const undo = () => {
    if (!last) return
    const id = ratingId(last.card)
    const job =
      last.kind === 'skip' ? unskipTitle(uid, id)
      : last.kind === 'watch' ? removeFromWatchlist(uid, id).then(() => setAdded((n) => n - 1))
      : deleteRating(uid, id).then(() => setRated((n) => n - 1))
    setBusy(true)
    job.then(() => { setDone((d) => d.filter((x) => x !== id)); setLast(null); setNote(last.note ?? null) }, () => setFailed(true)).finally(() => setBusy(false))
  }
  const watch = watchLabel(books ? 'livres' : 'films')
  const lastText = last && (last.kind === 'skip' ? `« ${last.card.title} » passé.` : last.kind === 'watch' ? `« ${last.card.title} » ajouté à ${watch}.` : `« ${last.card.title} » noté ${last.note}/10.`)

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
  if (!card) return loading ? <Loading><CardSkeleton /></Loading> : (
    <Empty icon="sparkle" title={books ? 'Plus de livres à proposer' : 'Plus de titres à proposer'} action={{ to: '/', label: 'Aller à Découvrir' }}>
      Reviens plus tard, ou cherche un titre précis juste au-dessus.
    </Empty>
  )

  return (
    <div className="deck">
      <div
        className="swipe-card"
        style={{ transform: `translateX(${dx}px) rotate(${dx / 24}deg)`, transition: drag.current === null ? undefined : 'none' }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        {card.type === 'book' && card.posterPath ? (
          // A book cover is narrower than the card: whole, over a blurred copy of itself
          <div className="swipe-book" style={{ backgroundImage: `url(${card.posterPath})` }}>
            <img className="swipe-poster" src={info?.cover ?? card.posterPath} alt="" draggable={false} />
          </div>
        ) : posterUrl(card.posterPath, 'w780') ? (
          <img className="swipe-poster" src={posterUrl(card.posterPath, 'w780')!} alt="" draggable={false} />
        ) : (
          <Poster path={null} title={card.title} />
        )}
        {card.voteAverage ? <span className="badge public" aria-label={`Public ${average(card.voteAverage)} sur 10`}>{average(card.voteAverage)}</span> : null}
        <span className="swipe-hint left" style={{ opacity: Math.min(1, -dx / THROW) }}>Skip</span>
        <span className="swipe-hint right" style={{ opacity: Math.min(1, dx / THROW) }}>{watch}</span>
        <div className="swipe-caption">
          <div>
            <strong>{card.title}</strong>
            <small>{[card.by ?? typeLabel(card.type), card.year].filter(Boolean).join(', ')}</small>
          </div>
          {info?.trailer && <Trailer youtubeKey={info.trailer} title={card.title} className="card-btn icon" iconOnly />}
        </div>

      </div>
      <div className="panel deck-panel">
        <RatingBar label="Ta note" value={note} onChange={(n) => { setNote(n); setFailed(false) }} />
        <div className="actions deck-actions">
          <button type="button" onClick={notSeen} disabled={busy}>Skip</button>
          <button type="button" className="primary" onClick={rate} disabled={!note || busy}>
            {busy ? '…' : note ? `Valider ${note}` : 'Valider'}
          </button>
          <button type="button" onClick={toWatch} disabled={busy}>{watch}</button>
        </div>
        {failed && <p className="note error" role="alert">Ce n'est pas enregistré. Vérifie ta connexion et réessaie.</p>}
      </div>
      {info && <div className="deck-about"><TitleAbout t={info} /></div>}
      <div className="toast" role="status">
        {last && <p className="undo">{lastText}<button type="button" onClick={undo} disabled={busy}>Annuler</button></p>}
      </div>
    </div>
  )
}

export function SwipePage() {
  const uid = useSession().user!.uid
  const mode = useMode()
  const allRatings = useRatings(uid)
  const allWatchlist = useWatchlist(uid)
  const ratings = useMemo(() => allRatings && allRatings.filter((r) => inMode(mode, r)), [allRatings, mode])
  const watchlist = useMemo(() => allWatchlist && allWatchlist.filter((w) => inMode(mode, w)), [allWatchlist, mode])
  const skipped = useSkipped(uid)
  const [kind, setKind] = useState<MediaType | ''>('')
  const [year, setYear] = useState(0)
  const books = mode === 'livres'
  return (
    <section className="swipe">
      <h1>Noter</h1>
      <SearchTitles>
        {!books && <KindPicker value={kind} onChange={setKind} />}
        {!books && <YearPicker value={year} onChange={setYear} />}
        {ratings === null || watchlist === null || skipped === null ? (
          <Loading><CardSkeleton /></Loading>
        ) : (
          // A new filter starts a fresh deck
          <SwipeDeck key={`${kind}-${year}`} uid={uid} ratings={ratings} watchlist={watchlist} skipped={skipped} kind={kind} year={year} books={books} />
        )}
      </SearchTitles>
    </section>
  )
}

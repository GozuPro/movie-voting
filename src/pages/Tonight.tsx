import { MIN_RATINGS } from '../lib/recommend'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useSession } from '../auth/session'
import { Poster } from '../components/Poster'
import { browseState, titlePath } from '../lib/browse'
import type { Rating } from '../lib/filter'
import { duration, typeLabel } from '../lib/labels'
import { ratingId, useRatings } from '../lib/ratings'
import { endTime, fitsLength, ideas, NO_WISHES, type Idea, type Length, type Mood, type Wishes } from '../lib/tonight'
import { getTitleDetails } from '../lib/tmdb'
import { useForYou } from '../lib/useForYou'
import { useWatchlist, type WatchItem } from '../lib/watchlist'

const LENGTHS: [Length, string][] = [['short', '2 h max'], ['episode', '1 épisode']]
const MOODS: [Mood, string][] = [['doux', 'Doux'], ['intense', 'Intense'], ['drole', 'Drôle']]
const SHOWN = 3
const MAX_LOOKUPS = 15 // TMDB detail calls per change of wishes

type Shown = Idea & { runtime: number | null }
const runtimes = new Map<string, Promise<number | null>>()
const runtimeOf = (t: Idea) => {
  const key = ratingId(t)
  if (!runtimes.has(key)) runtimes.set(key, getTitleDetails(t.type, t.tmdbId).then((d) => d.runtime, () => null))
  return runtimes.get(key)!
}

function Chip({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return <button type="button" className="chip" aria-pressed={on} onClick={onClick}>{label}</button>
}

export function Tonight({ ratings, watchlist, now = new Date(), rand = Math.random }: { ratings: Rating[]; watchlist: WatchItem[]; now?: Date; rand?: () => number }) {
  const { forYou, trending, error } = useForYou(ratings, watchlist)
  const [w, setW] = useState<Wishes>(NO_WISHES)
  const [shown, setShown] = useState<Shown[] | null>(null)
  const [draw, setDraw] = useState(0) // bumped by « D'autres idées » to shuffle again
  const candidates = useMemo(
    () => ideas({ forYou, watchlist, trending: trending ?? [], ratings }, w, rand).slice(0, MAX_LOOKUPS),
    [forYou, watchlist, trending, ratings, w, draw], // eslint-disable-line react-hooks/exhaustive-deps
  )
  const key = candidates.map(ratingId).join(',') + w.length

  useEffect(() => {
    if (trending === null && !error) return
    let live = true
    setShown(null)
    ;(async () => {
      const out: Shown[] = []
      for (const c of candidates) {
        if (out.length === SHOWN) break
        const runtime = await runtimeOf(c)
        if (fitsLength({ type: c.type, runtime }, w.length)) out.push({ ...c, runtime })
      }
      if (live) setShown(out)
    })()
    return () => { live = false }
  }, [key, trending === null, error]) // eslint-disable-line react-hooks/exhaustive-deps

  const set = (patch: Partial<Wishes>) => setW((prev) => ({ ...prev, ...patch }))
  const [pick, ...others] = shown ?? []

  return (
    <section className="tonight" aria-labelledby="tonight-title">
      <h2 id="tonight-title">Envie de quoi ce soir ?</h2>
      {ratings.length < MIN_RATINGS && (
        <p className="tip">
          {ratings.length === 0 ? 'Bienvenue ! ' : ''}Pour l'instant, ces idées sont les titres du moment. Note encore {MIN_RATINGS - ratings.length} titre{MIN_RATINGS - ratings.length > 1 ? 's' : ''} pour des idées choisies d'après tes goûts. Le plus rapide : <Link to="/rafale">Noter en rafale</Link>.
        </p>
      )}
      <div className="chips">
        <div role="group" aria-label="Durée">
          {LENGTHS.map(([v, label]) => <Chip key={v} label={label} on={w.length === v} onClick={() => set({ length: w.length === v ? null : v })} />)}
        </div>
        <div role="group" aria-label="Ambiance">
          {MOODS.map(([v, label]) => <Chip key={v} label={label} on={w.mood === v} onClick={() => set({ mood: w.mood === v ? null : v })} />)}
        </div>
        <Chip label="Ma liste" on={w.myList} onClick={() => set({ myList: !w.myList })} />
      </div>

      {error && <p className="note error">Les idées n'ont pas pu être chargées. Vérifie ta connexion et réessaie.</p>}
      {shown === null && !error && (
        <div className="pick skeleton" aria-busy="true">
          <span /><span /><p className="sr-only">Je cherche des idées…</p>
        </div>
      )}
      {shown?.length === 0 && (
        <p className="note">
          {w.myList && watchlist.length === 0
            ? 'Ta liste À voir est vide. Ouvre un titre qui te tente et touche « Ajouter à À voir ».'
            : 'Aucune idée pour ces envies. Enlève une envie pour en voir plus.'}
        </p>
      )}
      {pick && (
        <Link className="pick" to={titlePath(pick)} state={browseState(shown!)}>
          <Poster path={pick.posterPath} title={pick.title} />
          <span className="pick-text">
            <strong>{pick.title}</strong>
            <small>
              {[typeLabel(pick.type), pick.year, pick.runtime && duration(pick.runtime)].filter(Boolean).join(', ')}
            </small>
            {pick.runtime && <small>Tu finis {pick.type === 'tv' ? "l'épisode " : ''}vers {endTime(now, pick.runtime)}</small>}
            <span className="why">{pick.because}</span>
          </span>
        </Link>
      )}
      {others.length > 0 && (
        <>
          <div className="others-head">
            <h3 className="others-title">Autres idées</h3>
            <button type="button" className="chip" onClick={() => setDraw((d) => d + 1)}>Mélanger</button>
          </div>
          <ul className="results others">
            {others.map((t) => (
              <li key={ratingId(t)}>
                <Link to={titlePath(t)} state={browseState(shown!)}>
                  <Poster path={t.posterPath} title={t.title} size="sm" />
                  <span><strong>{t.title}</strong><small>{t.because}</small></span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

export function TonightSection() {
  const uid = useSession().user!.uid
  const ratings = useRatings(uid)
  const watchlist = useWatchlist(uid)
  if (ratings === null || watchlist === null) return <p className="note" aria-busy="true">Chargement…</p>
  return <Tonight ratings={ratings} watchlist={watchlist} />
}

export function TonightPage() {
  return (
    <section>
      <h1 className="brand"><img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" width="36" height="36" />Movie Voting<span className="sr-only">, ce soir</span></h1>
      <TonightSection />
    </section>
  )
}

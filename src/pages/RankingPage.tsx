import { useContext, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useSession } from '../auth/session'
import { Empty } from '../components/Empty'
import { Icon } from '../components/Icon'
import { Poster } from '../components/Poster'
import { Loading } from '../components/Skeletons'
import { YearPicker } from '../components/YearPicker'
import { browseState, titlePath } from '../lib/browse'
import { buildDeck } from '../lib/deck'
import type { Rating } from '../lib/filter'
import { average } from '../lib/labels'
import { ModeContext, inMode, useMode } from '../lib/mode'
import { ratingId, useRatings } from '../lib/ratings'
import { useSkipped } from '../lib/skips'
import { getBestRated, getMovie, type MediaType, type Title } from '../lib/tmdb'
import { getWinners, PRIZES, type Prize } from '../lib/awards'
import { useWatchlist, type WatchItem } from '../lib/watchlist'

const votes = new Intl.NumberFormat('fr-FR', { notation: 'compact' })
// Filters kept while you open titles and come back (until the app is closed)
const thisYear = new Date().getFullYear()
const kept = { kind: 'movie' as MediaType | Prize, year: new Date().getMonth() < 3 ? thisYear - 1 : thisYear, fresh: false }

const PAGE = 30
const PRIZE_CHIP: Record<string, string> = { Q102427: 'Oscars', Q645595: 'Césars' }
const isPrize = (k: MediaType | Prize): k is Prize => k !== 'movie' && k !== 'tv'

interface Ranked { t: Title; rank: number }

/** Award winners of a year (all years: 0), most recent first, PAGE at a time; films TMDB does not know are left out. */
async function winnersOf(prize: Prize, year: number, limit: number): Promise<{ titles: Title[]; more: boolean }> {
  const all = (await getWinners(prize)).filter((w) => !year || w.year === year)
  const got = await Promise.allSettled(all.slice(0, limit).map((w) => getMovie(w.tmdbId)))
  if (got.length && got.every((g) => g.status === 'rejected')) throw new Error('TMDB')
  return { titles: got.flatMap((g) => (g.status === 'fulfilled' ? [g.value] : [])), more: all.length > limit }
}

export function Ranking({ ratings, watchlist, skipped }: { ratings: Rating[]; watchlist: WatchItem[]; skipped: Set<string> }) {
  const [kind, setKindState] = useState(kept.kind)
  const [year, setYearState] = useState(kept.year)
  const [fresh, setFreshState] = useState(kept.fresh)
  const setKind = (k: MediaType | Prize) => {
    setKindState((kept.kind = k))
    if (isPrize(k)) setYear(0) // a prize list reads best over all years
  }
  const setYear = (y: number) => setYearState((kept.year = y))
  const setFresh = (f: boolean) => setFreshState((kept.fresh = f))
  const [list, setList] = useState<Title[] | 'error' | null>(null)
  const [limit, setLimit] = useState(PAGE)
  const [more, setMore] = useState(false)
  const prize = isPrize(kind) ? kind : null
  useEffect(() => setLimit(PAGE), [kind, year])

  useEffect(() => {
    let live = true
    if (limit === PAGE) setList(null) // « Afficher plus » keeps the list on screen
    const job = isPrize(kind)
      ? winnersOf(kind, year, limit)
      : Promise.all([getBestRated(kind, year, 1), getBestRated(kind, year, 2)]).then((pages) => ({ titles: buildDeck([pages.flat()], new Set()), more: false }))
    job.then(
      (r) => { if (live) { setList(r.titles); setMore(r.more) } },
      () => live && setList('error'),
    )
    return () => { live = false }
  }, [kind, year, limit])

  const mine = useMemo(() => new Map(ratings.map((r) => [ratingId(r), r.rating])), [ratings])
  const listed = useMemo(() => new Set(watchlist.map(ratingId)), [watchlist])
  const ranked: Ranked[] = Array.isArray(list) ? list.map((t, i) => ({ t, rank: i + 1 })) : []
  const shown = fresh ? ranked.filter(({ t }) => !mine.has(ratingId(t)) && !skipped.has(ratingId(t))) : ranked
  const browse = browseState(shown.map(({ t }) => t))
  const when = year ? `de ${year}` : 'de tous les temps'
  const prizeName = PRIZES.find(([id]) => id === prize)?.[1]

  const facts = ({ t }: Ranked) => [!year && !prize && t.year, t.voteCount && `${votes.format(t.voteCount)} votes`].filter(Boolean).join(' · ')
  const yours = ({ t }: Ranked) => {
    const note = mine.get(ratingId(t))
    if (note != null) return <span className="rank-mine" aria-hidden="true">{note}</span>
    if (listed.has(ratingId(t))) return <span className="rank-listed" aria-hidden="true"><Icon name="bookmark" size={20} /></span>
    return null
  }
  const label = ({ t, rank }: Ranked) => `${prize ? `${t.year ?? ''}` : rank === 1 ? '1er' : `${rank}e`}, ${t.title}, public ${average(t.voteAverage ?? 0)} sur 10${mine.has(ratingId(t)) ? `, ta note ${mine.get(ratingId(t))}` : listed.has(ratingId(t)) ? ', dans À voir' : ''}`

  return (
    <>
      <div className="years" role="group" aria-label="Classement">
        <button type="button" className="chip" aria-pressed={fresh} onClick={() => setFresh(!fresh)}>Jamais notés</button>
        <span className="chip-sep" />
        {([['movie', 'Films'], ['tv', 'Séries'], ...PRIZES.map(([id, name]) => [id, PRIZE_CHIP[id] ?? name])] as [MediaType | Prize, string][]).map(([v, l]) => (
          <button key={v} type="button" className="chip" aria-pressed={kind === v} onClick={() => setKind(v)}>{l}</button>
        ))}
      </div>
      <YearPicker value={year} onChange={setYear} />

      {list === 'error' ? (
        <p className="note error">Le classement n'a pas pu être chargé. Vérifie ta connexion et réessaie.</p>
      ) : list === null ? (
        <Loading><RankingSkeleton /></Loading>
      ) : shown.length === 0 ? (
        <Empty icon="star" title={fresh && ranked.length ? 'Tu as déjà tout noté' : prize ? `Aucun film de ${year} récompensé` : 'Pas encore de classement'}>
          {fresh && ranked.length ? `Tu connais déjà tous ces titres. Essaie une autre année.` : prize ? 'Choisis « Toutes années » pour voir le palmarès.' : `Pas assez de votes ${when} pour l'instant.`}
        </Empty>
      ) : (
        <>
          <h2 className="sr-only">{prizeName ? `${prizeName}, du plus récent au plus ancien` : `Les ${kind === 'movie' ? 'films' : 'séries'} les mieux notés ${when}`}</h2>
          {!prize && <ol className="podium">
            {shown.slice(0, 3).map((r) => (
              <li key={ratingId(r.t)}>
                <Link to={titlePath(r.t)} state={browse} aria-label={label(r)}>
                  <span className="podium-poster">
                    <Poster path={r.t.posterPath} title={r.t.title} />
                    {yours(r)}
                    <span className="podium-rank" aria-hidden="true">{r.rank}</span>
                  </span>
                  <span className="podium-title">{r.t.title}</span>
                  <span className="rank-score" aria-hidden="true"><Icon name="star" size={14} />{average(r.t.voteAverage ?? 0)}</span>
                </Link>
              </li>
            ))}
          </ol>}
          {(prize || shown.length > 3) && (
            <ol className="ranking">
              {shown.slice(prize ? 0 : 3).map((r) => (
                <li key={ratingId(r.t)}>
                  <Link to={titlePath(r.t)} state={browse} aria-label={label(r)}>
                    <span className={prize ? 'rank-num year' : 'rank-num'} aria-hidden="true">{prize ? r.t.year : r.rank}</span>
                    <Poster path={r.t.posterPath} title={r.t.title} size="sm" />
                    <span className="rank-text" aria-hidden="true">
                      <strong>{r.t.title}</strong>
                      <small>{facts(r)}</small>
                    </span>
                    <span className="rank-score" aria-hidden="true"><Icon name="star" size={14} />{average(r.t.voteAverage ?? 0)}</span>
                    {yours(r)}
                  </Link>
                </li>
              ))}
            </ol>
          )}
          {more && <button type="button" className="more" onClick={() => setLimit(limit + PAGE)}>Afficher plus</button>}
          <p className="facts rank-source">{prize ? `${prizeName} : lauréats d'après Wikidata, par année de sortie du film. Il peut en manquer.` : 'Les mieux notés par le public (moyennes TMDB), parmi les titres qui ont assez de votes.'}</p>
        </>
      )}
    </>
  )
}

function RankingSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="podium">{[1, 2, 3].map((i) => <span key={i}><span className="skel poster" /></span>)}</div>
      <div className="ranking">{Array.from({ length: 5 }, (_, i) => <span key={i} className="skel rank-skel" />)}</div>
    </div>
  )
}

export function RankingPage() {
  const uid = useSession().user!.uid
  const mode = useMode()
  const { setMode } = useContext(ModeContext)
  const allRatings = useRatings(uid)
  const allWatchlist = useWatchlist(uid)
  const skipped = useSkipped(uid)
  const ratings = useMemo(() => allRatings && allRatings.filter((r) => inMode('films', r)), [allRatings])
  const watchlist = useMemo(() => allWatchlist && allWatchlist.filter((w) => inMode('films', w)), [allWatchlist])
  return (
    <section className="ranking-page">
      <h1>Classement</h1>
      {mode === 'livres' ? (
        <Empty icon="book" title="Le classement existe pour les films et séries" action={{ onClick: () => setMode('films'), label: 'Voir les films' }}>
          Les notes de lecteurs sont trop rares pour classer les livres.
        </Empty>
      ) : ratings === null || watchlist === null || skipped === null ? (
        <Loading><RankingSkeleton /></Loading>
      ) : (
        <Ranking ratings={ratings} watchlist={watchlist} skipped={skipped} />
      )}
    </section>
  )
}

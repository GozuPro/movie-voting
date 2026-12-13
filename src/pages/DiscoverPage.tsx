import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useSession } from '../auth/session'
import { Empty } from '../components/Empty'
import { SearchTitles } from '../components/SearchTitles'
import { Loading, RowSkeleton } from '../components/Skeletons'
import { TitleRow } from '../components/TitleRow'
import { KindPicker } from '../components/KindPicker'
import { YearPicker } from '../components/YearPicker'
import { BOOK_SHELVES, oneEdition, searchBooks } from '../lib/books'
import { fold, type Rating } from '../lib/filter'
import { inMode, useMode } from '../lib/mode'
import { buildDeck } from '../lib/deck'
import { ratingId, useRatings } from '../lib/ratings'
import { MIN_RATINGS, pickSeeds, type Recommendation } from '../lib/recommend'
import { getTopOfYear, type MediaType, type Title } from '../lib/tmdb'
import { useForYou } from '../lib/useForYou'
import { useReleases } from '../lib/useReleases'
import { useSkipped } from '../lib/skips'
import { useWatchlist, type WatchItem } from '../lib/watchlist'

export function Discover({ ratings, watchlist, skipped }: { ratings: Rating[]; watchlist: WatchItem[]; skipped: Set<string> }) {
  const { forYou, trending, error } = useForYou(ratings, watchlist, skipped)
  const releases = useReleases(watchlist)
  // Titles just out come first in À voir
  const list = useMemo(() => watchlist.map((w) => ({ ...w, voteAverage: releases.get(ratingId(w))?.voteAverage ?? w.voteAverage })).sort((a, b) => Number(!!releases.get(ratingId(b))?.isNew) - Number(!!releases.get(ratingId(a))?.isNew)), [watchlist, releases])
  const releaseCaption = (t: Title) => releases.get(ratingId(t))?.label ?? ''
  const [year, setYear] = useState(0)
  const [kind, setKind] = useState<MediaType | ''>('')
  const [top, setTop] = useState<Title[] | null>(null)
  const [topError, setTopError] = useState(false)
  const seen = useMemo(() => new Set([...[...ratings, ...watchlist].map(ratingId), ...skipped]), [ratings, watchlist, skipped])

  useEffect(() => {
    if (!year) return
    let live = true
    setTop(null)
    setTopError(false)
    Promise.all([getTopOfYear('movie', year), getTopOfYear('tv', year)]).then(
      ([m, s]) => live && setTop(buildDeck([m, s], seen)),
      () => live && setTopError(true),
    )
    return () => { live = false }
  }, [year]) // eslint-disable-line react-hooks/exhaustive-deps

  const filtering = year > 0 || kind !== ''
  const ofYear = <T extends Title>(list: T[]) => list.filter((t) => (!year || t.year === year) && (!kind || t.type === kind))
  const missing = MIN_RATINGS - ratings.length
  const liked = pickSeeds(ratings).length
  const forYouShown = ofYear(forYou)
  const listShown = ofYear(list)
  const trendShown = ofYear((trending ?? []).filter((t) => !seen.has(ratingId(t))))

  return (
    <>
      <KindPicker value={kind} onChange={setKind} />
      <YearPicker value={year} onChange={setYear} />
      {error && <p className="note error">Les suggestions n'ont pas pu être chargées. Vérifie ta connexion et réessaie.</p>}

      {year > 0 && (
        <>
          <h2>Les plus vus de {year}</h2>
          {topError ? (
            <p className="note error">Les titres de {year} n'ont pas pu être chargés. Vérifie ta connexion et réessaie.</p>
          ) : top === null ? (
            <Loading><RowSkeleton /></Loading>
          ) : (
            <TitleRow titles={ofYear(top)} remember={`top-${year}-${kind}`} />
          )}
        </>
      )}

      {(!filtering || forYouShown.length > 0) && <h2>Pour toi</h2>}
      {filtering ? (
        forYouShown.length > 0 && <TitleRow titles={forYouShown} remember={`pour-toi-${year}-${kind}`} caption={(t) => `Parce que tu as aimé ${(t as Recommendation).because}`} />
      ) : missing > 0 ? (
        <Empty compact icon="star" title={`Encore ${missing} note${missing > 1 ? 's' : ''} pour tes idées`} progress={[ratings.length, MIN_RATINGS]} action={{ to: '/noter', label: 'Noter des titres' }}>
          Tes recommandations partent des films et séries que tu as notés.
        </Empty>
      ) : liked === 0 ? (
        <Empty compact icon="star" title="Note un titre que tu as adoré" action={{ to: '/noter', label: 'Noter des titres' }}>
          Les idées partent de tes notes de 8 ou plus.
        </Empty>
      ) : forYou.length === 0 && trending === null && !error ? (
        <Loading><RowSkeleton /></Loading>
      ) : (
        <TitleRow titles={forYou} remember="pour-toi" caption={(t) => `Parce que tu as aimé ${(t as Recommendation).because}`} />
      )}

      {(!filtering || listShown.length > 0) && <h2>À voir</h2>}
      {filtering ? (
        listShown.length > 0 && <TitleRow titles={listShown} remember={`a-voir-${year}-${kind}`} caption={releaseCaption} />
      ) : watchlist.length === 0 ? (
        <Empty compact icon="bookmark" title="Rien à voir pour l'instant">Touche « À voir » sur un titre qui te tente : il t'attendra ici.</Empty>
      ) : (
        // A new order gets a fresh row, so it does not open half-scrolled
        <TitleRow key={list.map(ratingId).join()} titles={list} remember={`a-voir-${list.map(ratingId).join()}`} caption={releaseCaption} />
      )}

      {(!filtering || trendShown.length > 0) && <h2>Tendances de la semaine</h2>}
      {trending === null && !error && !filtering ? (
        <Loading><RowSkeleton /></Loading>
      ) : (
        trendShown.length > 0 && <TitleRow titles={trendShown} remember={`tendances-${year}-${kind}`} />
      )}
    </>
  )
}

/** Découvrir in Livres mode: Pour toi, À lire, then a few shelves by genre. */
export function BookDiscover({ ratings, watchlist, skipped }: { ratings: Rating[]; watchlist: WatchItem[]; skipped: Set<string> }) {
  const { forYou, error, ready } = useForYou(ratings, watchlist, skipped, true)
  const [shelves, setShelves] = useState<(Title[] | 'error' | null)[]>(BOOK_SHELVES.map(() => null))
  useEffect(() => {
    BOOK_SHELVES.forEach(([, q], i) =>
      searchBooks(q, { fr: true }).then(
        (l) => setShelves((s) => s.map((x, j) => (j === i ? l : x))),
        () => setShelves((s) => s.map((x, j) => (j === i ? 'error' : x))),
      ))
  }, [])
  // Leave out what you rated, listed or skipped, in any edition
  const had = useMemo(() => new Set([...ratings, ...watchlist].map((t) => fold(t.title))), [ratings, watchlist])
  const fresh = (l: Title[]) => oneEdition(l.filter((t) => !skipped.has(ratingId(t))), had)
  const missing = MIN_RATINGS - ratings.length
  const because = (t: Title) => `Parce que tu as aimé ${(t as Recommendation).because}`
  return (
    <>
      {error && <p className="note error">Les suggestions n'ont pas pu être chargées. Vérifie ta connexion et réessaie.</p>}
      <h2>Pour toi</h2>
      {missing > 0 ? (
        <Empty compact icon="star" title={`Encore ${missing} livre${missing > 1 ? 's' : ''} à noter pour tes idées`} progress={[ratings.length, MIN_RATINGS]} action={{ to: '/noter', label: 'Noter des livres' }}>
          Tes idées de lecture partent des livres que tu as notés.
        </Empty>
      ) : pickSeeds(ratings).length === 0 ? (
        <Empty compact icon="star" title="Note un livre que tu as adoré" action={{ to: '/noter', label: 'Noter des livres' }}>
          Les idées partent de tes notes de 8 ou plus.
        </Empty>
      ) : !ready ? (
        !error && <Loading><RowSkeleton /></Loading>
      ) : oneEdition(forYou, had).length === 0 ? (
        <Empty compact icon="sparkle" title="Pas encore d'idée" action={{ to: '/noter', label: 'Noter des livres' }}>Note quelques livres de plus pour en recevoir.</Empty>
      ) : (
        <TitleRow titles={oneEdition(forYou, had)} remember="livres-pour-toi" caption={because} />
      )}
      <h2>À lire</h2>
      {watchlist.length === 0 ? (
        <Empty compact icon="bookmark" title="Rien à lire pour l'instant">Touche « À lire » sur un livre qui te tente : il t'attendra ici.</Empty>
      ) : (
        <TitleRow titles={watchlist} remember="a-lire" />
      )}
      {BOOK_SHELVES.map(([label], i) => {
        const s = shelves[i]
        return (
          <div key={label}>
            <h2>{label}</h2>
            {s === 'error' ? <p className="note error">Ces livres n'ont pas pu être chargés. Vérifie ta connexion et réessaie.</p>
              : s === null ? <Loading><RowSkeleton /></Loading>
              : <TitleRow titles={fresh(s)} remember={`livres-${label}`} />}
          </div>
        )
      })}
    </>
  )
}

export function DiscoverPage() {
  const uid = useSession().user!.uid
  const mode = useMode()
  const allRatings = useRatings(uid)
  const allWatchlist = useWatchlist(uid)
  const ratings = useMemo(() => allRatings && allRatings.filter((r) => inMode(mode, r)), [allRatings, mode])
  const watchlist = useMemo(() => allWatchlist && allWatchlist.filter((w) => inMode(mode, w)), [allWatchlist, mode])
  const skipped = useSkipped(uid)
  const View = mode === 'livres' ? BookDiscover : Discover
  return (
    <section className="discover">
      <h1>Découvrir</h1>
      <SearchTitles>
        {ratings === null || watchlist === null || skipped === null ? (
          <Loading>{(mode === 'livres' ? ['Pour toi', 'À lire', BOOK_SHELVES[0][0]] : ['Pour toi', 'À voir', 'Tendances de la semaine']).map((h) => <div key={h}><h2>{h}</h2><RowSkeleton /></div>)}</Loading>
        ) : (
          <View ratings={ratings} watchlist={watchlist} skipped={skipped} />
        )}
      </SearchTitles>
    </section>
  )
}

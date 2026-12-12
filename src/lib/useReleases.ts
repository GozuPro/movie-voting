import { useEffect, useState } from 'react'
import { ratingId } from './ratings'
import { releaseNote, type ReleaseNote } from './release'
import { getTitleDetails } from './tmdb'
import type { WatchItem } from './watchlist'

/** Release notes for the titles of À voir (details are kept 12 h, so this costs little). */
export function useReleases(watchlist: WatchItem[]): Map<string, ReleaseNote> {
  const [notes, setNotes] = useState<Map<string, ReleaseNote>>(new Map())
  const key = watchlist.map(ratingId).join(',')
  useEffect(() => {
    let live = true
    Promise.all(
      watchlist.map((w) => getTitleDetails(w.type, w.tmdbId).then((d) => [ratingId(w), releaseNote(d, w.addedAt)] as const, () => null)),
    ).then((pairs) => {
      if (!live) return
      setNotes(new Map(pairs.filter((p): p is readonly [string, ReleaseNote] => !!p?.[1])))
    })
    return () => { live = false }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  return notes
}

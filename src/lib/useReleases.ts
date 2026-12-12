import { useEffect, useState } from 'react'
import { ratingId } from './ratings'
import { releaseNote, type ReleaseNote } from './release'
import { getTitleDetails } from './tmdb'
import type { WatchItem } from './watchlist'

export type WatchInfo = Partial<ReleaseNote> & { voteAverage?: number }

/** Release note and public average for the titles of À voir (details are kept 12 h, so this costs little). */
export function useReleases(watchlist: WatchItem[]): Map<string, WatchInfo> {
  const [notes, setNotes] = useState<Map<string, WatchInfo>>(new Map())
  const key = watchlist.map(ratingId).join(',')
  useEffect(() => {
    let live = true
    Promise.all(
      watchlist.map((w) => getTitleDetails(w.type, w.tmdbId).then((d): [string, WatchInfo] => [ratingId(w), { ...releaseNote(d, w.addedAt), voteAverage: d.voteAverage }], () => null)),
    ).then((pairs) => {
      if (!live) return
      setNotes(new Map(pairs.filter((p) => p !== null)))
    })
    return () => { live = false }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  return notes
}

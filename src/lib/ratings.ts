import { collection, deleteDoc, doc, setDoc } from 'firebase/firestore'
import { db } from './firebase'
import { useLive } from './live'
import type { Rating } from './filter'
import type { Title, TitleDetails } from './tmdb'

export const ratingId = (t: Pick<Title, 'type' | 'tmdbId'>) => `${t.type}-${t.tmdbId}`

export function toRating(t: TitleDetails, rating: number, now = Date.now()): Rating {
  if (!Number.isInteger(rating) || rating < 1 || rating > 10) throw new Error('La note doit être un entier de 1 à 10')
  const { type, tmdbId, title, year, posterPath, genreIds, genres, voteAverage, voteCount, by } = t
  return { type, tmdbId, title, year, posterPath, genreIds, genres, rating, ratedAt: now, ...(voteAverage != null && { voteAverage, voteCount }), ...(by && { by }) }
}

const ratingsCol = (uid: string) => collection(db, 'users', uid, 'ratings')

// merge: a new note keeps the reader's notes on the book
export const saveRating = (uid: string, t: TitleDetails, rating: number) =>
  setDoc(doc(ratingsCol(uid), ratingId(t)), toRating(t, rating), { merge: true })

export const COMMENT_MAX = 2000
/** The reader's own notes on a book they rated. */
export const saveComment = (uid: string, id: string, comment: string) =>
  setDoc(doc(ratingsCol(uid), id), { comment: comment.trim().slice(0, COMMENT_MAX) }, { merge: true })

/** Adds the audience rating to a note saved before it was kept. */
export const addPublicRating = (uid: string, t: TitleDetails) =>
  setDoc(doc(ratingsCol(uid), ratingId(t)), { voteAverage: t.voteAverage, voteCount: t.voteCount }, { merge: true })

export const deleteRating = (uid: string, id: string) => deleteDoc(doc(ratingsCol(uid), id))

/** Live list of the user's ratings; null while loading. */
export function useRatings(uid: string): Rating[] | null {
  return useLive(`ratings/${uid}`, () => ratingsCol(uid), (docs) => docs.map((d) => d.data() as Rating))
}

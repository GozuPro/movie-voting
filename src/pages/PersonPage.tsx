import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router'
import { useSession } from '../auth/session'
import { Loading, RowSkeleton, SheetSkeleton } from '../components/Skeletons'
import { TitleRow } from '../components/TitleRow'
import { ratingId, useRatings } from '../lib/ratings'
import { getPerson, photoUrl, type PersonDetails, type Title } from '../lib/tmdb'

const SHOWN = 30

export function PersonPage() {
  const id = Number(useParams().id)
  const ratings = useRatings(useSession().user!.uid)
  const [p, setP] = useState<PersonDetails | null>(null)
  const [error, setError] = useState(false)
  useEffect(() => { getPerson(id).then(setP, () => setError(true)) }, [id])

  const mine = useMemo(() => new Map((ratings ?? []).map((r) => [ratingId(r), r.rating])), [ratings])
  if (error) return <p className="note error">Impossible de charger cette personne. Vérifie ta connexion et réessaie.</p>
  if (!p) return <Loading><SheetSkeleton /><RowSkeleton /></Loading>

  const rated = p.titles.filter((t) => mine.has(ratingId(t)))
  const others = p.titles.filter((t) => !mine.has(ratingId(t))).slice(0, SHOWN)
  const photo = photoUrl(p.photoPath)
  return (
    <section>
      <div className="person-head">
        {photo ? <img className="face lg" src={photo} alt="" /> : <span className="face lg empty" aria-hidden="true">{p.name.slice(0, 1)}</span>}
        <h1>{p.name}</h1>
      </div>
      {rated.length > 0 && (
        <>
          <h2>Tu as noté</h2>
          <TitleRow titles={rated} caption={(t: Title) => `Ta note : ${mine.get(ratingId(t))}`} />
        </>
      )}
      {others.length > 0 && (
        <>
          <h2>À découvrir</h2>
          <TitleRow titles={others} />
        </>
      )}
    </section>
  )
}

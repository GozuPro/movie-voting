import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useSession } from '../auth/session'
import { Poster } from '../components/Poster'
import { RatingBar } from '../components/RatingBar'
import { duration, typeLabel } from '../lib/labels'
import { deleteRating, ratingId, saveRating, useRatings } from '../lib/ratings'
import { addToWatchlist, removeFromWatchlist, useWatchlist } from '../lib/watchlist'
import { getTitleDetails, posterUrl, type MediaType, type TitleDetails } from '../lib/tmdb'

export function TitlePage() {
  const { type, id } = useParams() as { type: MediaType; id: string }
  const uid = useSession().user!.uid
  const ratings = useRatings(uid)
  const watchlist = useWatchlist(uid)
  const navigate = useNavigate()
  const [t, setT] = useState<TitleDetails | null>(null)
  const [error, setError] = useState(false)
  const [note, setNote] = useState<number | null>(null)
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle')

  const key = ratingId({ type, tmdbId: Number(id) })
  const existing = ratings?.find((r) => ratingId(r) === key)
  const toWatch = watchlist?.some((w) => ratingId(w) === key) ?? false

  useEffect(() => {
    getTitleDetails(type, Number(id)).then(setT, () => setError(true))
  }, [type, id])
  useEffect(() => { if (existing) setNote((n) => n ?? existing.rating) }, [existing])

  if (error) return <p className="note error">Impossible de charger ce titre. Vérifie ta connexion et réessaie.</p>
  if (!t) return <p className="note" aria-busy="true">Chargement…</p>

  const save = () => {
    setStatus('saving')
    return saveRating(uid, t, note!)
      .then(() => (toWatch ? removeFromWatchlist(uid, key) : undefined)) // seen now, so no longer "to watch"
      .then(() => setStatus('saved'), () => setStatus('failed'))
  }
  const toggleWatch = () => (toWatch ? removeFromWatchlist(uid, key) : addToWatchlist(uid, t)).catch(() => setStatus('failed'))
  const remove = () => deleteRating(uid, key).then(() => navigate('/mes-titres'), () => setStatus('failed'))
  const facts = [
    typeLabel(t.type),
    t.year,
    t.genres.join(', '),
    t.seasons ? `${t.seasons} saison${t.seasons > 1 ? 's' : ''}` : t.runtime ? duration(t.runtime) : null,
  ].filter(Boolean)

  return (
    <article className="sheet">
      {posterUrl(t.posterPath) && <div className="sheet-glow" style={{ backgroundImage: `url(${posterUrl(t.posterPath)})` }} />}
      <div className="sheet-head">
        <Poster path={t.posterPath} title={t.title} size="lg" />
        <div>
          <h1>{t.title}</h1>
          <p className="facts">{facts.join(' / ')}</p>
          {t.people.length > 0 && (
            <p className="facts">{t.type === 'movie' ? 'Réalisation' : 'Création'} : {t.people.join(', ')}</p>
          )}
        </div>
      </div>
      <div className="panel">
        <RatingBar label={existing ? 'Ta note' : 'Donne ta note'} value={note} onChange={(n) => { setNote(n); setStatus('idle') }} />
        <div className="actions">
          <button className="primary" disabled={note === null || note === existing?.rating || status === 'saving'} onClick={save}>
            {status === 'saving' ? 'Enregistrement…' : existing ? 'Modifier la note' : 'Enregistrer la note'}
          </button>
          {existing && <button onClick={remove}>Retirer la note</button>}
          {!existing && <button aria-pressed={toWatch} onClick={toggleWatch}>{toWatch ? 'Retirer de À voir' : 'Ajouter à À voir'}</button>}
        </div>
        {status === 'saved' && <p className="note ok" role="status">Note enregistrée.</p>}
        {status === 'failed' && <p className="note error" role="alert">La modification n'a pas été enregistrée. Vérifie ta connexion et réessaie.</p>}
      </div>
      {t.overview && <p className="overview">{t.overview}</p>}
    </article>
  )
}

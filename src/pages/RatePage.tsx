import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Poster } from '../components/Poster'
import { typeLabel } from '../lib/labels'
import { searchTitles, type Title } from '../lib/tmdb'
import { TonightSection } from './Tonight'

export function RatePage() {
  const [q, setQ] = useState('')
  const [results, setResults] = useState<Title[] | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (q.trim().length < 2) return setResults(null)
    let live = true
    const t = setTimeout(() => {
      searchTitles(q.trim()).then(
        (r) => live && (setResults(r), setError(false)),
        () => live && (setResults(null), setError(true)),
      )
    }, 300)
    return () => { live = false; clearTimeout(t) }
  }, [q])

  return (
    <section>
      <h1 className="sr-only">Noter</h1>
      <input
        className="search"
        type="search"
        placeholder="Cherche un film, une série…"
        aria-label="Chercher un film ou une série"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {error && <p className="note error">La recherche n'a pas abouti. Vérifie ta connexion et réessaie.</p>}
      {results?.length === 0 && <p className="note">Aucun titre trouvé pour « {q.trim()} ». Essaie un autre mot du titre.</p>}
      {q.trim().length < 2 && <TonightSection />}
      <ul className="results">
        {results?.map((t) => (
          <li key={`${t.type}-${t.tmdbId}`}>
            <Link to={`/titre/${t.type}/${t.tmdbId}`}>
              <Poster path={t.posterPath} title={t.title} size="sm" />
              <span>
                <strong>{t.title}</strong>
                <small>{[typeLabel(t.type), t.year].filter(Boolean).join(', ')}</small>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

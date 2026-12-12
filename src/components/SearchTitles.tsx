import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { browseState, titlePath } from '../lib/browse'
import { typeLabel } from '../lib/labels'
import { searchTitles, type Title } from '../lib/tmdb'
import { Poster } from './Poster'

/** Search box for films and series; shows its results, or the page content while the query is shorter than 2 letters. */
export function SearchTitles({ children }: { children: ReactNode }) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState<Title[] | null>(null)
  const [error, setError] = useState(false)
  const searching = q.trim().length >= 2

  useEffect(() => {
    if (!searching) return setResults(null)
    let live = true
    const t = setTimeout(() => {
      searchTitles(q.trim()).then(
        (r) => live && (setResults(r), setError(false)),
        () => live && (setResults(null), setError(true)),
      )
    }, 300)
    return () => { live = false; clearTimeout(t) }
  }, [q, searching])

  return (
    <>
      <input
        className="search"
        type="search"
        placeholder="Cherche un film, une série…"
        aria-label="Chercher un film ou une série"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {!searching && children}
      {searching && error && <p className="note error">La recherche n'a pas abouti. Vérifie ta connexion et réessaie.</p>}
      {searching && results?.length === 0 && <p className="note">Aucun titre trouvé pour « {q.trim()} ». Essaie un autre mot du titre.</p>}
      {searching && (
        <ul className="results">
          {results?.map((t) => (
            <li key={`${t.type}-${t.tmdbId}`}>
              <Link to={titlePath(t)} state={browseState(results!)}>
                <Poster path={t.posterPath} title={t.title} size="sm" />
                <span>
                  <strong>{t.title}</strong>
                  <small>{[typeLabel(t.type), t.year].filter(Boolean).join(', ')}</small>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

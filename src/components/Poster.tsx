import { posterUrl } from '../lib/tmdb'

export function Poster({ path, title, size = 'md' }: { path: string | null; title: string; size?: 'sm' | 'md' | 'lg' }) {
  const url = posterUrl(path)
  return url ? (
    <img className={`poster ${size}`} src={url} alt="" loading="lazy" />
  ) : (
    <div className={`poster ${size} empty`} aria-hidden="true">{title.slice(0, 1)}</div>
  )
}

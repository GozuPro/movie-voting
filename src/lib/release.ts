import type { TitleDetails } from './tmdb'

const day = (iso: string) => new Date(`${iso}T12:00:00`)
const short = (iso: string, now: Date) =>
  day(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', ...(day(iso).getFullYear() !== now.getFullYear() && { year: 'numeric' }) })

export interface ReleaseNote {
  label: string
  isNew: boolean // came out since it was added to À voir: worth a look
}

/** What to say about a title of À voir: coming soon, just out, or nothing. */
export function releaseNote(t: Pick<TitleDetails, 'type' | 'releaseDate' | 'nextEpisode'>, addedAt: number, now = new Date()): ReleaseNote | null {
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}` // local day, as release dates are
  if (t.releaseDate && t.releaseDate > today) return { label: `Sort le ${short(t.releaseDate, now)}`, isNew: false }
  if (t.type === 'tv' && t.nextEpisode && t.nextEpisode >= today) return { label: `Épisode le ${short(t.nextEpisode, now)}`, isNew: false }
  if (t.releaseDate && day(t.releaseDate).getTime() >= addedAt) return { label: 'Sorti', isNew: true }
  return null
}

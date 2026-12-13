import type { Rating } from './filter'
import { average, typeLabel } from './labels'
import type { Title } from './tmdb'

type Named = Pick<Title, 'type' | 'title' | 'year' | 'by'>
const name = (t: Named) => `${t.title} (${t.by ? `${t.by}` : typeLabel(t.type).toLowerCase()}${t.year ? `, ${t.year}` : ''})`
const lines = (list: string[]) => (list.length ? list.map((l) => `- ${l}`).join('\n') : '- (aucun)')

/** Genres seen at least twice, with the average note given to them. */
function genres(ratings: Rating[]) {
  const sums = new Map<string, { total: number; n: number }>()
  for (const r of ratings) for (const g of r.genres) {
    const s = sums.get(g) ?? { total: 0, n: 0 }
    sums.set(g, { total: s.total + r.rating, n: s.n + 1 })
  }
  return [...sums].filter(([, s]) => s.n >= 2).map(([g, s]) => ({ g, avg: s.total / s.n })).sort((a, b) => b.avg - a.avg)
}

/** Text to paste into Claude, ChatGPT or Gemini: tastes, what to leave out, and the request. `books`: about books read. */
export function buildExport(ratings: Rating[], watchlist: Named[], skipped: Named[], thisYear = new Date().getFullYear(), books = false): string {
  const byNote = [...ratings].sort((a, b) => b.rating - a.rating || b.ratedAt - a.ratedAt)
  const band = (min: number, max: number) => byNote.filter((r) => r.rating >= min && r.rating <= max).map((r) => `${name(r)} : ${r.rating}/10${r.comment ? `. Mes notes : ${r.comment.replace(/\s+/g, ' ')}` : ''}`)
  const g = genres(ratings)
  const genreLine = (list: typeof g) => list.map(({ g, avg }) => `${g} (${average(avg)}/10)`).join(', ') || '(pas assez de notes)'
  return `Je tiens un carnet de ${books ? "livres que j'ai lus" : "films et de séries que j'ai vus"}, notés sur 10. Voici mes goûts.

J'ai adoré (8 à 10) :
${lines(band(8, 10))}

J'ai trouvé correct (5 à 7) :
${lines(band(5, 7))}

Je n'ai pas aimé (1 à 4) :
${lines(band(1, 4))}

Genres que je préfère : ${genreLine(g.filter((x) => x.avg >= 7))}
Genres que j'aime moins : ${genreLine(g.filter((x) => x.avg < 6))}

Déjà dans ma liste « ${books ? 'à lire' : 'à voir'} » (ne pas me les proposer) :
${lines(watchlist.map(name))}

Titres écartés, qui ne m'intéressent pas (ne pas me les proposer) :
${lines(skipped.map(name))}

${books ? 'Propose-moi 10 livres que je n\'ai pas encore lus, disponibles en français' : `Propose-moi 10 films et 5 séries que je n'ai pas encore vus, de préférence sortis depuis ${thisYear - 5}`}, en t'appuyant sur ce que j'aime et ce que je n'aime pas. Pour chacun, donne l'année et une phrase qui explique pourquoi il devrait me plaire. N'inclus aucun titre cité ci-dessus.`
}

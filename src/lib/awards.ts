import { fetchKept } from './tmdb'

/** Prizes shown on Classement, by their Wikidata id (each film there carries its TMDB id). */
export const PRIZES = [
  ['Q102427', 'Oscar du meilleur film'],
  ['Q645595', 'César du meilleur film'],
  ['Q179808', "Palme d'or"],
] as const
export type Prize = (typeof PRIZES)[number][0]

export interface Winner { tmdbId: number; year: number | null }

const SPARQL = 'https://query.wikidata.org/sparql'

/** Films that won a prize, most recent first; year = the film's release year, as elsewhere in the app. */
export function getWinners(prize: Prize): Promise<Winner[]> {
  const q = `SELECT ?tmdb (MIN(YEAR(?d)) AS ?y) WHERE { ?f wdt:P166 wd:${prize}; wdt:P4947 ?tmdb. OPTIONAL { ?f wdt:P577 ?d } } GROUP BY ?tmdb`
  return fetchKept(`wd1:${prize}`, `${SPARQL}?format=json&query=${encodeURIComponent(q)}`, toWinners, true, 'Wikidata')
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const toWinners = (d: any): Winner[] =>
  d.results.bindings
    .map((b: { tmdb: { value: string }; y?: { value: string } }) => ({ tmdbId: Number(b.tmdb.value), year: b.y ? Number(b.y.value) : null }))
    .filter((w: Winner) => Number.isInteger(w.tmdbId) && w.tmdbId > 0)
    .sort((a: Winner, b: Winner) => (b.year ?? 0) - (a.year ?? 0))

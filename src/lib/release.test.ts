import { expect, test } from 'vitest'
import { releaseNote } from './release'

const now = new Date('2026-12-12T09:00:00Z')
const added = new Date('2026-10-01').getTime()

test('future release shows its date', () => {
  expect(releaseNote({ type: 'movie', releaseDate: '2027-03-04', nextEpisode: null }, added, now)).toEqual({ label: 'Sort le 4 mars 2027', isNew: false })
})
test('released after being added to the list is flagged', () => {
  expect(releaseNote({ type: 'movie', releaseDate: '2026-11-20', nextEpisode: null }, added, now)).toEqual({ label: 'Sorti', isNew: true })
})
test('old titles say nothing, airing series give the next episode', () => {
  expect(releaseNote({ type: 'movie', releaseDate: '2010-07-15', nextEpisode: null }, added, now)).toBeNull()
  expect(releaseNote({ type: 'tv', releaseDate: '2017-12-01', nextEpisode: '2026-12-19' }, added, now)?.label).toBe('Épisode le 19 déc.')
})

import { expect, test } from 'vitest'
import { buildExport } from './export'
import type { Rating } from './filter'

const r = (title: string, rating: number, genres: string[]): Rating => ({ type: 'movie', tmdbId: rating, title, year: 2023, posterPath: null, genreIds: [], genres, rating, ratedAt: 0 })

test('the export lists loved and disliked titles, genres, what to leave out, and asks for unseen recent titles', () => {
  const text = buildExport(
    [r('Past Lives', 9, ['Drame']), r('Aftersun', 8, ['Drame']), r('Babylon', 3, ['Comédie']), r('Barbie', 4, ['Comédie'])],
    [{ type: 'tv', title: 'The Bear', year: 2022 }],
    [{ type: 'movie', title: 'Titanic', year: 1997 }],
    2026,
  )
  expect(text).toContain('J\'ai adoré (8 à 10) :\n- Past Lives (film, 2023) : 9/10\n- Aftersun (film, 2023) : 8/10')
  expect(text).toContain('Je n\'ai pas aimé (1 à 4) :\n- Barbie (film, 2023) : 4/10\n- Babylon (film, 2023) : 3/10')
  expect(text).toContain('Genres que je préfère : Drame (8,5/10)')
  expect(text).toContain('Genres que j\'aime moins : Comédie (3,5/10)')
  expect(text).toContain('- The Bear (série, 2022)')
  expect(text).toContain('- Titanic (film, 1997)')
  expect(text).toContain('sortis depuis 2021')
  expect(text).toContain('N\'inclus aucun titre cité ci-dessus.')
})

test('in Livres mode the export talks about books read, with their author', () => {
  const text = buildExport([{ ...r('Dune', 9, ['Science-fiction']), type: 'book', by: 'Frank Herbert', year: 1965 }], [], [], 2026, true)
  expect(text).toContain("Je tiens un carnet de livres que j'ai lus")
  expect(text).toContain('- Dune (Frank Herbert, 1965) : 9/10')
  expect(text).toContain('Propose-moi 10 livres')
  expect(text).toContain('« à lire »')
})

test('a book with notes carries them into the export', () => {
  const text = buildExport([{ ...r('Dune', 9, []), type: 'book', by: 'Frank Herbert', year: 1965, comment: 'Lent au début,\nmagistral ensuite' }], [], [], 2026, true)
  expect(text).toContain('- Dune (Frank Herbert, 1965) : 9/10. Mes notes : Lent au début, magistral ensuite')
})

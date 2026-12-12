import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import type { Title } from '../lib/tmdb'
import { TitleRow } from './TitleRow'

const titles: Title[] = [1, 2, 3].map((id) => ({ type: 'movie', tmdbId: id, title: `Titre ${id}`, year: 2024, posterPath: null, genreIds: [] }))

test('a row found again on coming back to the page is where it was left', () => {
  const show = () => render(<MemoryRouter><TitleRow titles={titles} remember="tendances" /></MemoryRouter>)
  const first = show()
  fireEvent.scroll(screen.getByRole('list'), { target: { scrollLeft: 240 } })
  first.unmount() // another tab
  show()
  expect(screen.getByRole('list').scrollLeft).toBe(240)
})

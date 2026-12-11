import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import type { Title } from '../lib/tmdb'
import { TitleRow } from './TitleRow'

const t = (tmdbId: number): Title => ({ type: 'movie', tmdbId, title: `Titre ${tmdbId}`, year: 2020, posterPath: null, genreIds: [] })

test('scrolling to the end starts the row again', () => {
  const { container } = render(<MemoryRouter><TitleRow titles={[1, 2, 3, 4].map(t)} /></MemoryRouter>)
  expect(screen.getAllByRole('link')).toHaveLength(4)
  fireEvent.scroll(container.querySelector('.row')!)
  expect(container.querySelectorAll('li')).toHaveLength(8)
  expect(screen.getAllByRole('link')).toHaveLength(4) // the copy is hidden from screen readers
})
test('short rows do not loop', () => {
  const { container } = render(<MemoryRouter><TitleRow titles={[1, 2].map(t)} /></MemoryRouter>)
  fireEvent.scroll(container.querySelector('.row')!)
  expect(container.querySelectorAll('li')).toHaveLength(2)
})

import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { expect, test, vi } from 'vitest'
import * as tmdb from '../lib/tmdb'
import { SearchTitles } from './SearchTitles'

const setup = () => render(<MemoryRouter><SearchTitles><p>Contenu</p></SearchTitles></MemoryRouter>)

test('search failure shows a clear message', async () => {
  vi.spyOn(tmdb, 'searchTitles').mockRejectedValue(new Error('offline'))
  setup()
  await userEvent.type(screen.getByRole('searchbox'), 'dune')
  expect(await screen.findByText(/La recherche n'a pas abouti/)).toBeInTheDocument()
})
test('results link to the title sheet', async () => {
  vi.spyOn(tmdb, 'searchTitles').mockResolvedValue([{ type: 'tv', tmdbId: 70523, title: 'Dark', year: 2017, posterPath: null, genreIds: [] }])
  setup()
  await userEvent.type(screen.getByRole('searchbox'), 'dark')
  expect(await screen.findByRole('link', { name: /Dark/ })).toHaveAttribute('href', '/titre/tv/70523')
  expect(screen.getByText('Série, 2017')).toBeInTheDocument()
})
test('page content shows until a search starts', async () => {
  vi.spyOn(tmdb, 'searchTitles').mockResolvedValue([])
  setup()
  expect(screen.getByText('Contenu')).toBeInTheDocument()
  await userEvent.type(screen.getByRole('searchbox'), 'du')
  expect(screen.queryByText('Contenu')).toBeNull()
})

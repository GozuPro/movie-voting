import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, test, vi } from 'vitest'
vi.mock('../lib/firebase', () => ({ auth: {}, db: {} }))
import type { Rating } from '../lib/filter'
import { MyTitles } from './MyTitlesPage'

const r = (title: string, type: 'movie' | 'tv', rating: number): Rating => ({ type, tmdbId: title.length, title, year: 2000, posterPath: null, genreIds: [], genres: [], rating, ratedAt: rating })

test('empty notebook invites to rate', () => {
  render(<MemoryRouter><MyTitles ratings={[]} /></MemoryRouter>)
  expect(screen.getByText(/Aucun titre noté pour l'instant/)).toBeInTheDocument()
  expect(screen.getByRole('link')).toHaveAttribute('href', '/')
})
test('films / séries switch filters the grid', () => {
  render(<MemoryRouter><MyTitles ratings={[r('Inception', 'movie', 8), r('Dark', 'tv', 9)]} /></MemoryRouter>)
  expect(screen.getByText('2 titres')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Séries' }))
  expect(screen.getByText('1 titre')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Dark, noté 9 sur 10' })).toBeInTheDocument()
})

import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, test, vi } from 'vitest'
vi.mock('../lib/firebase', () => ({ auth: {}, db: {} }))
import type { Rating } from '../lib/filter'
import { MyTitles } from './MyTitlesPage'

const r = (title: string, type: 'movie' | 'tv', rating: number): Rating => ({ type, tmdbId: title.length, title, year: 2000, posterPath: null, genreIds: [], genres: [], rating, ratedAt: rating })

test('empty notebook invites to rate', () => {
  render(<MemoryRouter><MyTitles ratings={[]} /></MemoryRouter>)
  expect(screen.getByText('Ton carnet est vide')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Noter mes premiers titres' })).toHaveAttribute('href', '/noter')
})
test('films / séries switch filters the grid', () => {
  render(<MemoryRouter><MyTitles ratings={[r('Inception', 'movie', 8), r('Dark', 'tv', 9)]} /></MemoryRouter>)
  expect(screen.getByText('2 titres')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Séries' }))
  expect(screen.getByText('1 titre')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Dark, noté 9 sur 10' })).toBeInTheDocument()
})
test('year chips filter my titles', () => {
  const a = { ...r('Inception', 'movie', 8), year: 2010 }
  render(<MemoryRouter><MyTitles ratings={[a, r('Dark', 'tv', 9)]} /></MemoryRouter>)
  fireEvent.click(screen.getByRole('button', { name: '2010' }))
  expect(screen.getByText('1 titre')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: '2010' }))
  expect(screen.getByText('2 titres')).toBeInTheDocument()
})
test('long lists load 30 titles at a time', () => {
  const many = Array.from({ length: 45 }, (_, i) => ({ ...r(`Film ${i}`, 'movie', 7), tmdbId: i }))
  render(<MemoryRouter><MyTitles ratings={many} /></MemoryRouter>)
  expect(screen.getAllByRole('link')).toHaveLength(30)
  fireEvent.click(screen.getByRole('button', { name: 'Afficher plus' }))
  expect(screen.getAllByRole('link')).toHaveLength(45)
  expect(screen.queryByRole('button', { name: 'Afficher plus' })).toBeNull()
})

test('books: no Films / Séries chips, counted as livres', () => {
  render(<MemoryRouter><MyTitles books ratings={[{ ...r('Dune', 'movie', 9), type: 'book', tmdbId: 'd1' }]} /></MemoryRouter>)
  expect(screen.getByText('1 livre')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Séries' })).toBeNull()
  expect(screen.queryByRole('button', { name: 'À contre-courant' })).toBeNull()
})

test('when filters hide everything, « Tout afficher » brings the titles back', () => {
  render(<MemoryRouter><MyTitles ratings={[r('Inception', 'movie', 8)]} /></MemoryRouter>)
  fireEvent.click(screen.getByRole('button', { name: 'Séries' }))
  expect(screen.getByText('Rien ne correspond')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Tout afficher' }))
  expect(screen.getByText('1 titre')).toBeInTheDocument()
})

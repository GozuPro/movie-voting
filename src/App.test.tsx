import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, test, vi } from 'vitest'
vi.mock('./lib/firebase', () => ({ auth: {}, db: {}, isConfigured: true }))
vi.mock('./pages/AccountPage', () => ({ AccountPage: () => null }))
import { Shell } from './App'

test('tab bar links', () => {
  render(<MemoryRouter initialEntries={['/compte']}><Shell /></MemoryRouter>)
  expect(screen.getByRole('link', { name: 'Découvrir' })).toHaveAttribute('href', '/')
  expect(screen.queryByRole('link', { name: 'Ce soir' })).toBeNull()
  expect(screen.getByRole('link', { name: 'Noter' })).toHaveAttribute('href', '/noter')
  expect(screen.getByRole('link', { name: 'Compte' })).toHaveAttribute('href', '/compte')
  expect(screen.getByRole('link', { name: 'Mes titres' })).toHaveAttribute('href', '/mes-titres')
  expect(screen.getByRole('link', { name: 'Classement' })).toHaveAttribute('href', '/classement')
})

test('Films / Livres switch: films first, Livres renames Mes titres', async () => {
  const { default: userEvent } = await import('@testing-library/user-event')
  render(<MemoryRouter initialEntries={['/compte']}><Shell /></MemoryRouter>)
  expect(screen.getByRole('button', { name: 'Films' })).toHaveAttribute('aria-pressed', 'true')
  await userEvent.click(screen.getByRole('button', { name: 'Livres' }))
  expect(screen.getByRole('button', { name: 'Livres' })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByRole('link', { name: 'Mes livres' })).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Classement' })).toBeNull() // films and series only
})

import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, test, vi } from 'vitest'
vi.mock('./lib/firebase', () => ({ auth: {}, db: {}, isConfigured: true }))
import { Shell } from './App'

test('tab bar links', () => {
  render(<MemoryRouter initialEntries={['/compte']}><Shell /></MemoryRouter>)
  expect(screen.getByRole('link', { name: 'Découvrir' })).toHaveAttribute('href', '/')
  expect(screen.queryByRole('link', { name: 'Ce soir' })).toBeNull()
  expect(screen.getByRole('link', { name: 'Noter' })).toHaveAttribute('href', '/noter')
  expect(screen.getByRole('link', { name: 'Compte' })).toHaveAttribute('href', '/compte')
  expect(screen.getByRole('link', { name: 'Mes titres' })).toHaveAttribute('href', '/mes-titres')
})

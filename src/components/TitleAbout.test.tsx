import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { TitleAbout } from './TitleAbout'
import type { TitleDetails } from '../lib/tmdb'

const t = {
  type: 'movie',
  overview: 'Deux amis d’enfance se retrouvent.',
  crew: [{ id: 77, name: 'Celine Song', role: 'Réalisation', photoPath: null }],
  cast: [{ id: 71, name: 'Greta Lee', role: 'Nora', photoPath: null }],
} as unknown as TitleDetails

describe('TitleAbout', () => {
  it('shows the summary, then the director and cast linking to their pages', () => {
    render(<MemoryRouter><TitleAbout t={t} /></MemoryRouter>)
    expect(screen.getByText(/amis d’enfance/)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Réalisation' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Celine Song/ })).toHaveAttribute('href', '/personne/77')
    expect(screen.getByRole('link', { name: /Greta Lee/ })).toHaveAttribute('href', '/personne/71')
  })
})

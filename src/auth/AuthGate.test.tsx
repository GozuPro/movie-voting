import { render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
vi.mock('../lib/firebase', () => ({ auth: {}, db: {} }))
import { AuthGate, signInError } from './AuthGate'
import { SessionContext, type Session } from './session'

const renderAs = (s: Partial<Session>) =>
  render(
    <SessionContext.Provider value={{ status: 'loading', user: null, isAdmin: false, ...s }}>
      <AuthGate><p>secret</p></AuthGate>
    </SessionContext.Provider>,
  )

test('signed out shows Google button', () => {
  renderAs({ status: 'signedOut' })
  expect(screen.getByRole('button', { name: 'Continuer avec Google' })).toBeInTheDocument()
  expect(screen.queryByText('secret')).toBeNull()
})
test('not allowlisted shows access denied and sign out', () => {
  renderAs({ status: 'denied', user: { email: 'x@gmail.com' } as Session['user'] })
  expect(screen.getByText(/Accès réservé/)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Se déconnecter' })).toBeInTheDocument()
  expect(screen.queryByText('secret')).toBeNull()
})
test('allowed shows the app', () => {
  renderAs({ status: 'allowed' })
  expect(screen.getByText('secret')).toBeInTheDocument()
})

test('sign-in errors are explained in French, a closed window is not an error', () => {
  expect(signInError('auth/popup-blocked')).toMatch(/bloquée/)
  expect(signInError('auth/unauthorized-domain')).toMatch(/gozupro.github.io/)
  expect(signInError('auth/popup-closed-by-user')).toBeNull()
  expect(signInError('auth/other')).toContain('auth/other')
})

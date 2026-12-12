import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
vi.mock('../lib/firebase', () => ({ auth: {}, db: {} }))
vi.mock('../lib/allowlist', async (orig) => ({ ...(await orig<typeof import('../lib/allowlist')>()), useAllowlist: () => ['ami@gmail.com', 'moi@gmail.com'], allow: vi.fn().mockResolvedValue(undefined), disallow: vi.fn().mockResolvedValue(undefined) }))
import type { User } from 'firebase/auth'
import { SessionContext } from '../auth/session'
import * as allowlist from '../lib/allowlist'
import { AdminPage } from './AdminPage'

afterEach(() => vi.clearAllMocks())
const show = (isAdmin: boolean) =>
  render(<SessionContext.Provider value={{ status: 'allowed', user: { uid: 'u', email: 'Moi@gmail.com' } as User, isAdmin }}><AdminPage /></SessionContext.Provider>)

test('someone who is not the admin sees nothing of the list', () => {
  show(false)
  expect(screen.getByText(/réservée à l'administrateur/)).toBeInTheDocument()
  expect(screen.queryByText('ami@gmail.com')).toBeNull()
})

test('the admin adds an email, in lower case', async () => {
  show(true)
  await userEvent.type(screen.getByLabelText('Adresse Gmail à autoriser'), ' Nouveau@Gmail.com ')
  await userEvent.click(screen.getByRole('button', { name: 'Autoriser' }))
  expect(allowlist.allow).toHaveBeenCalledWith('nouveau@gmail.com')
})

test('a wrong address is refused before saving', async () => {
  show(true)
  await userEvent.type(screen.getByLabelText('Adresse Gmail à autoriser'), 'pas-un-email')
  await userEvent.click(screen.getByRole('button', { name: 'Autoriser' }))
  expect(allowlist.allow).not.toHaveBeenCalled()
  expect(screen.getByRole('alert')).toHaveTextContent('pas l\'air valide')
})

test('the admin can remove others but not themself', async () => {
  show(true)
  await userEvent.click(screen.getByRole('button', { name: 'Retirer ami@gmail.com' }))
  expect(allowlist.disallow).toHaveBeenCalledWith('ami@gmail.com')
  expect(screen.queryByRole('button', { name: 'Retirer moi@gmail.com' })).toBeNull()
})

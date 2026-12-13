import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
vi.mock('../lib/firebase', () => ({ auth: {}, db: {} }))
vi.mock('../lib/ratings', () => ({ COMMENT_MAX: 2000, saveComment: vi.fn() }))
import * as ratings from '../lib/ratings'
import { BookNotes } from './BookNotes'

test('notes on a book: saved only when changed, and a failure says so', async () => {
  const save = vi.mocked(ratings.saveComment).mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined)
  render(<BookNotes uid="u" id="book-a1" saved="Bien" />)
  const box = screen.getByRole('textbox', { name: 'Mes notes' })
  expect(box).toHaveValue('Bien')
  expect(screen.getByRole('button', { name: 'Enregistrer' })).toBeDisabled()
  await userEvent.type(box, ', à relire')
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('pas enregistrées')
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
  expect(save).toHaveBeenLastCalledWith('u', 'book-a1', 'Bien, à relire')
  expect(screen.queryByRole('alert')).toBeNull()
})

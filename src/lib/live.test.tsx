import { act, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'

const listeners: ((snap: unknown) => void)[] = []
vi.mock('firebase/firestore', () => ({ onSnapshot: vi.fn((_q, cb) => { listeners.push(cb); return () => {} }) }))
import { onSnapshot } from 'firebase/firestore'
import { useLive } from './live'

function Count() {
  const list = useLive('ratings/u1', () => ({}) as never, (docs) => docs.length)
  return <p>{list === null ? 'chargement' : `${list} notes`}</p>
}

test('pages share one live list: a page opened again shows it at once, with no new listener', () => {
  const first = render(<Count />)
  expect(screen.getByText('chargement')).toBeInTheDocument()
  act(() => listeners[0]({ docs: [{}, {}] }))
  expect(screen.getByText('2 notes')).toBeInTheDocument()
  first.unmount()
  render(<><Count /><Count /></>)
  expect(screen.getAllByText('2 notes')).toHaveLength(2)
  expect(onSnapshot).toHaveBeenCalledTimes(1)
})

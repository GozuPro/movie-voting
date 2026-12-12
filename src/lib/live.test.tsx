import { act, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'

const listeners: ((snap: unknown) => void)[] = []
const failures: ((e: unknown) => void)[] = []
vi.mock('firebase/firestore', () => ({ onSnapshot: vi.fn((_q, cb, fail) => { listeners.push(cb); failures.push(fail); return () => {} }) }))
import { onSnapshot } from 'firebase/firestore'
import { Loading } from '../components/Skeletons'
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

function Notes({ k }: { k: string }) {
  const list = useLive(k, () => ({}) as never, (docs) => docs.length)
  return list === null ? <Loading><p>gris</p></Loading> : <p>{list} notes</p>
}

test('a brand-new account with nothing saved yet shows an empty list, not grey boxes', () => {
  render(<Notes k="ratings/neuf" />)
  act(() => listeners.at(-1)!({ docs: [] }))
  expect(screen.getByText('0 notes')).toBeInTheDocument()
})

test('a refused list is asked again, then explained instead of grey boxes forever', () => {
  vi.useFakeTimers()
  render(<Notes k="ratings/refuse" />)
  act(() => failures.at(-1)!({ code: 'permission-denied' }))
  expect(screen.getByText('gris')).toBeInTheDocument() // first refusal: asked again quietly
  act(() => vi.advanceTimersByTime(2000))
  for (let i = 0; i < 2; i++) { act(() => failures.at(-1)!({ code: 'permission-denied' })); act(() => vi.advanceTimersByTime(10000)) }
  act(() => failures.at(-1)!({ code: 'permission-denied' }))
  expect(screen.getByRole('alert')).toHaveTextContent('permission-denied')
  expect(screen.getByRole('button', { name: 'Réessayer' })).toBeInTheDocument()
  vi.useRealTimers()
})

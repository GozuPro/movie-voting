import { expect, test } from 'vitest'
import { swipeTab } from './tabs'

test('swiping left goes to the next tab, right to the previous one', () => {
  expect(swipeTab('/', -1)).toBe('/noter')
  expect(swipeTab('/noter', 1)).toBe('/')
  expect(swipeTab('/mes-titres', -1)).toBeNull()
  expect(swipeTab('/', 1)).toBeNull()
  expect(swipeTab('/titre/movie/1', -1)).toBeNull()
})

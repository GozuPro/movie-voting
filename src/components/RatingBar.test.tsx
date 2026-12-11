import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { RatingBar } from './RatingBar'

test('click sets the note', () => {
  const onChange = vi.fn()
  render(<RatingBar label="Ta note" value={null} onChange={onChange} />)
  fireEvent.click(screen.getByRole('radio', { name: 'Note 8 sur 10' }))
  expect(onChange).toHaveBeenCalledWith(8)
})
test('arrow keys move within 1..10', () => {
  const onChange = vi.fn()
  render(<RatingBar label="Ta note" value={10} onChange={onChange} />)
  const group = screen.getByRole('radiogroup')
  fireEvent.keyDown(group, { key: 'ArrowRight' })
  expect(onChange).toHaveBeenLastCalledWith(10)
  fireEvent.keyDown(group, { key: 'ArrowLeft' })
  expect(onChange).toHaveBeenLastCalledWith(9)
  expect(screen.getByRole('radio', { name: 'Note 9 sur 10' })).toHaveFocus()
})
test('dragging along the track sets the note under the finger', () => {
  const onChange = vi.fn()
  render(<RatingBar label="Ta note" value={null} onChange={onChange} />)
  const track = screen.getByRole('radiogroup')
  track.getBoundingClientRect = () => ({ left: 0, width: 300 }) as DOMRect
  fireEvent.pointerDown(track, { clientX: 15, pointerId: 1 })
  expect(onChange).toHaveBeenLastCalledWith(1)
  fireEvent.pointerMove(track, { clientX: 220, pointerId: 1 })
  expect(onChange).toHaveBeenLastCalledWith(8)
})

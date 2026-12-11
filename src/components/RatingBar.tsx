import type { KeyboardEvent } from 'react'

const STEPS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

/** Ten rising segments; the chosen note fills up to its step. */
export function RatingBar({ value, onChange }: { value: number | null; onChange: (n: number) => void }) {
  const onKey = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0
    if (!step) return
    e.preventDefault()
    onChange(Math.min(10, Math.max(1, (value ?? 0) + step)))
  }
  return (
    <div className="rating">
      <output className="rating-digit" aria-live="polite">
        {value ?? '–'}
        <span>/10</span>
      </output>
      <div className="rating-steps" role="radiogroup" aria-label="Ta note" onKeyDown={onKey}>
        {STEPS.map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`Note ${n} sur 10`}
            tabIndex={value === n || (value === null && n === 1) ? 0 : -1}
            className={value !== null && n <= value ? 'on' : ''}
            style={{ height: `${28 + n * 4}px` }}
            onClick={() => onChange(n)}
          >
            <span>{n}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

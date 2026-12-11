import { useRef, type CSSProperties, type KeyboardEvent } from 'react'

const STEPS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

/** A track with ten notches; the chosen note carries the thumb. Arrow keys move the note and the focus. */
export function RatingBar({ label, value, onChange }: { label: string; value: number | null; onChange: (n: number) => void }) {
  const buttons = useRef<(HTMLButtonElement | null)[]>([])
  const onKey = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const next = Math.min(10, Math.max(1, (value ?? 0) + step))
    onChange(next)
    buttons.current[next - 1]?.focus()
  }
  return (
    <div className="rating">
      <div className="rating-head">
        <h2 id="rating-label">{label}</h2>
        <output className="rating-digit" aria-live="polite">
          {value ?? '–'}
          <span>/10</span>
        </output>
      </div>
      <div
        className="rating-track"
        role="radiogroup"
        aria-labelledby="rating-label"
        onKeyDown={onKey}
        style={{ '--fill': value ? value - 1 : 0 } as CSSProperties}
      >
        {STEPS.map((n) => (
          <button
            key={n}
            ref={(b) => { buttons.current[n - 1] = b }}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`Note ${n} sur 10`}
            tabIndex={value === n || (value === null && n === 1) ? 0 : -1}
            className={value !== null && n <= value ? 'on' : ''}
            onClick={() => onChange(n)}
          >
            <span className="notch" aria-hidden="true" />
            <span className="num" aria-hidden="true">{n}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

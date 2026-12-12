import type { MediaType } from '../lib/tmdb'

/** Tout / Films / Séries chips, as on Découvrir and Noter. */
export function KindPicker({ value, onChange }: { value: MediaType | ''; onChange: (k: MediaType | '') => void }) {
  return (
    <div className="years" role="group" aria-label="Films ou séries">
      {([['', 'Tout'], ['movie', 'Films'], ['tv', 'Séries']] as const).map(([v, label]) => (
        <button key={v} type="button" className="chip" aria-pressed={value === v} onClick={() => onChange(v)}>{label}</button>
      ))}
    </div>
  )
}

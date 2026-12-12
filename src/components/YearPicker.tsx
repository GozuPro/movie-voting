const LAST_YEARS = 10

/** Scrollable row of years (default: the last ten); touching the chosen year again shows all years. */
export function YearPicker({ value, onChange, years, thisYear = new Date().getFullYear() }: { value: number; onChange: (y: number) => void; years?: number[]; thisYear?: number }) {
  const list = years ?? Array.from({ length: LAST_YEARS }, (_, i) => thisYear - i)
  return (
    <div className="years" role="group" aria-label="Année">
      <button type="button" className="chip" aria-pressed={value === 0} onClick={() => onChange(0)}>Toutes années</button>
      {list.map((y) => (
        <button key={y} type="button" className="chip" aria-pressed={value === y} onClick={() => onChange(value === y ? 0 : y)}>{y}</button>
      ))}
    </div>
  )
}

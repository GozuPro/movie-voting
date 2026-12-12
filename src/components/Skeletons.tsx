import { useLiveProblem } from '../lib/live'

/** Grey placeholders with the size of the real content, so pages do not jump while loading. */
export function RowSkeleton() {
  return (
    <ul className="row skel-row" aria-hidden="true">
      {Array.from({ length: 5 }, (_, i) => <li key={i}><span className="skel poster" /><span className="skel line" /></li>)}
    </ul>
  )
}

export function GridSkeleton() {
  return (
    <ul className="grid" aria-hidden="true">
      {Array.from({ length: 9 }, (_, i) => <li key={i}><span className="skel poster" /><span className="skel line" /></li>)}
    </ul>
  )
}

export function SheetSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="sheet-head"><span className="skel poster lg" /><div className="skel-lines"><span className="skel title" /><span className="skel line" /></div></div>
      <div className="skel panel-skel" />
    </div>
  )
}

export function CardSkeleton() {
  return (
    <div className="deck" aria-hidden="true">
      <span className="skel deck-line" />
      <span className="skel swipe-skel" />
      <span className="skel panel-skel" />
    </div>
  )
}

/** Grey boxes while loading; if the account's data does not come, says so with a way out. */
export function Loading({ children }: { children: React.ReactNode }) {
  const problem = useLiveProblem()
  if (problem)
    return (
      <div className="panel" role="alert">
        <p>{problem === 'timeout' ? 'Tes données mettent trop de temps à arriver.' : "Tes données n'ont pas pu être chargées."} Vérifie ta connexion, puis réessaie.</p>
        <button type="button" className="primary" onClick={() => location.reload()}>Réessayer</button>
        <p className="facts">Code : {problem}</p>
      </div>
    )
  return <div aria-busy="true"><p className="sr-only">Chargement…</p>{children}</div>
}

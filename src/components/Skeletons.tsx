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

export const Loading = ({ children }: { children: React.ReactNode }) => (
  <div aria-busy="true"><p className="sr-only">Chargement…</p>{children}</div>
)

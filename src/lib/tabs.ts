/** Main tabs, in tab-bar order; swiping on one of them moves to its neighbour. */
export const TABS = ['/', '/noter', '/mes-titres', '/decouvrir']

/** Tab reached by a swipe: dir -1 = finger moved left (next tab), +1 = right (previous tab). */
export function swipeTab(path: string, dir: -1 | 1): string | null {
  const i = TABS.indexOf(path)
  if (i < 0) return null
  return TABS[i - dir] ?? null
}

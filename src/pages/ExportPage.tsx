import { useState } from 'react'
import { useSession } from '../auth/session'
import { Loading } from '../components/Skeletons'
import { buildExport } from '../lib/export'
import { inMode, useMode } from '../lib/mode'
import { useRatings } from '../lib/ratings'
import { useSkippedTitles } from '../lib/skips'
import { useWatchlist } from '../lib/watchlist'

/** Your tastes as a text to paste into Claude, ChatGPT or Gemini, to ask them for ideas. */
export function ExportPage() {
  const uid = useSession().user!.uid
  const ratings = useRatings(uid)
  const watchlist = useWatchlist(uid)
  const skipped = useSkippedTitles(uid)
  const mode = useMode()
  const [copied, setCopied] = useState<'idle' | 'ok' | 'failed'>('idle')
  if (ratings === null || watchlist === null || skipped === null) return <section><h1>Exporter pour une IA</h1><Loading><div className="skel export-skel" /></Loading></section>
  const mine = <T extends { type: Parameters<typeof inMode>[1]['type'] }>(l: T[]) => l.filter((t) => inMode(mode, t))
  const text = buildExport(mine(ratings), mine(watchlist), mine(skipped), undefined, mode === 'livres')
  const copy = () => navigator.clipboard.writeText(text).then(() => setCopied('ok'), () => setCopied('failed'))
  return (
    <section>
      <h1>Exporter pour une IA</h1>
      <p className="note">Copie ce texte, puis colle-le dans Claude, ChatGPT ou Gemini pour recevoir des idées.</p>
      <button type="button" className="primary" onClick={copy}>{copied === 'ok' ? 'Copié' : 'Copier le texte'}</button>
      {copied === 'failed' && <p className="note error" role="alert">La copie n'a pas marché. Sélectionne le texte ci-dessous et copie-le.</p>}
      <textarea className="export" readOnly value={text} aria-label="Texte à coller dans une IA" rows={14} onFocus={(e) => e.currentTarget.select()} />
    </section>
  )
}

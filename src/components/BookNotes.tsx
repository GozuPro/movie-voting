import { useState } from 'react'
import { COMMENT_MAX, saveComment } from '../lib/ratings'

/** Free notes on a book you rated: kept with your note, seen only by you. */
export function BookNotes({ uid, id, saved }: { uid: string; id: string; saved: string }) {
  const [text, setText] = useState(saved)
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle')
  const changed = text.trim() !== saved
  const save = () => {
    setStatus('saving')
    saveComment(uid, id, text).then(() => setStatus('saved'), () => setStatus('failed'))
  }
  return (
    <div className="book-notes">
      <label htmlFor="mes-notes"><h2>Mes notes</h2></label>
      <textarea
        id="mes-notes" rows={4} maxLength={COMMENT_MAX} value={text}
        placeholder="Ce que tu en as pensé, une citation, à qui le conseiller…"
        onChange={(e) => { setText(e.target.value); setStatus('idle') }}
      />
      <div className="book-notes-foot">
        <small className="facts">Visible uniquement par toi.</small>
        <button type="button" className="primary" onClick={save} disabled={!changed || status === 'saving'}>
          {status === 'saving' ? '…' : status === 'saved' && !changed ? 'Enregistré' : 'Enregistrer'}
        </button>
      </div>
      {status === 'failed' && <p className="note error" role="alert">Tes notes ne sont pas enregistrées. Vérifie ta connexion et réessaie.</p>}
    </div>
  )
}

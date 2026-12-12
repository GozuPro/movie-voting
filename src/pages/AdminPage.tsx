import { useState, type FormEvent } from 'react'
import { useSession } from '../auth/session'
import { Loading } from '../components/Skeletons'
import { allow, disallow, isEmail, normalEmail, useAllowlist } from '../lib/allowlist'

/** Who may open the app. Only the admin sees this page; Firestore rules refuse everyone else. */
export function AdminPage() {
  const { isAdmin } = useSession()
  return (
    <section>
      <h1>Administration</h1>
      {isAdmin ? <Allowlist /> : <p className="note">Cette page est réservée à l'administrateur.</p>}
    </section>
  )
}

function Allowlist() {
  const me = normalEmail(useSession().user?.email ?? '')
  const list = useAllowlist()
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'busy' | 'invalid' | 'failed'>('idle')

  const add = (e: FormEvent) => {
    e.preventDefault()
    if (!isEmail(normalEmail(email))) return setStatus('invalid')
    setStatus('busy')
    allow(normalEmail(email)).then(() => { setEmail(''); setStatus('idle') }, () => setStatus('failed'))
  }
  const remove = (x: string) => { setStatus('busy'); disallow(x).then(() => setStatus('idle'), () => setStatus('failed')) }

  return (
    <>
      <p className="note">Les personnes de cette liste peuvent se connecter avec leur compte Google. Chacune a son propre carnet, invisible des autres.</p>
      <form className="admin-add" onSubmit={add} noValidate>
        <label htmlFor="admin-email">Adresse Gmail à autoriser</label>
        <div>
          <input id="admin-email" type="email" inputMode="email" autoComplete="off" value={email} onChange={(e) => { setEmail(e.target.value); setStatus('idle') }} placeholder="prenom.nom@gmail.com" aria-invalid={status === 'invalid'} />
          <button type="submit" className="primary" disabled={!email.trim() || status === 'busy'}>Autoriser</button>
        </div>
        {status === 'invalid' && <p className="note error" role="alert">Cette adresse n'a pas l'air valide.</p>}
      </form>
      {status === 'failed' && <p className="note error" role="alert">Ce n'est pas enregistré. Vérifie ta connexion et réessaie.</p>}
      <h2>Accès autorisés{list ? ` (${list.length})` : ''}</h2>
      {list === null ? (
        <Loading><div className="skel export-skel" /></Loading>
      ) : (
        <ul className="admin-list">
          {list.map((x) => (
            <li key={x}>
              <span>{x}</span>
              {x === me ? <small className="facts">Toi</small> : <button type="button" onClick={() => remove(x)} disabled={status === 'busy'} aria-label={`Retirer ${x}`}>Retirer</button>}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

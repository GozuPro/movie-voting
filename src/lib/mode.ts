import { createContext, useContext } from 'react'
import type { Title } from './tmdb'

/** Films (films and series) or Livres. The app always opens on films: the choice is never saved. */
export type Mode = 'films' | 'livres'

export const ModeContext = createContext<{ mode: Mode; setMode: (m: Mode) => void }>({ mode: 'films', setMode: () => {} })
export const useMode = () => useContext(ModeContext).mode

/** Whether a title belongs to the mode shown. */
export const inMode = (mode: Mode, t: Pick<Title, 'type'>) => (t.type === 'book') === (mode === 'livres')

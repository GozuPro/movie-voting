import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Icon, type IconName } from './Icon'

/**
 * What to do when there is nothing to show yet: an icon, a short title, one line of help and, when it helps, one action.
 * `progress`: [done, needed], shown as a bar (e.g. 2 of 5 notes before recommendations).
 */
export function Empty({ icon, title, children, action, progress, compact }: {
  icon: IconName; title: string; children?: ReactNode; action?: { to: string; label: string } | { onClick: () => void; label: string }
  progress?: [number, number]; compact?: boolean
}) {
  return (
    <div className={compact ? 'empty-state compact' : 'empty-state'}>
      <span className="empty-icon"><Icon name={icon} size={compact ? 22 : 28} /></span>
      <div className="empty-body">
        <p className="empty-title">{title}</p>
        {children && <p className="empty-text">{children}</p>}
        {progress && (
          <div className="empty-progress" role="progressbar" aria-valuemin={0} aria-valuemax={progress[1]} aria-valuenow={progress[0]} aria-label={`${progress[0]} sur ${progress[1]}`}>
            {Array.from({ length: progress[1] }, (_, i) => <span key={i} className={i < progress[0] ? 'on' : ''} />)}
          </div>
        )}
        {action && ('to' in action
          ? <Link className="button-link primary" to={action.to}>{action.label}</Link>
          : <button type="button" className="button-link primary" onClick={action.onClick}>{action.label}</button>)}
      </div>
    </div>
  )
}

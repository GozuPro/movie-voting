import { useRef, useState } from 'react'

/** Trailer on the whole screen, turned to landscape where the phone allows it (Android). Elsewhere (iPhone) CSS turns the video. */
function openFull(d: HTMLDialogElement | null) {
  if (!d) return
  d.showModal?.()
  const sideways = () => (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> })?.lock?.('landscape').catch(() => {})
  // Leaving full screen with the phone's back gesture closes the trailer too
  const onExit = () => { if (!document.fullscreenElement) { d.close(); document.removeEventListener('fullscreenchange', onExit) } }
  d.requestFullscreen?.()?.then(() => { sideways(); document.addEventListener('fullscreenchange', onExit) }, () => {})
}
function leaveFull() {
  screen.orientation?.unlock?.()
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {})
}

/** « Bande-annonce » button and its player: the whole screen, in landscape. */
export function Trailer({ youtubeKey, title, className = 'play', iconOnly = false }: { youtubeKey: string; title: string; className?: string; iconOnly?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [playing, setPlaying] = useState(false)
  return (
    <>
      <button
        type="button"
        className={className}
        aria-label={iconOnly ? `Bande-annonce de ${title}` : undefined}
        onPointerDown={(e) => e.stopPropagation()} // on a Noter card: a tap, not a swipe
        onClick={() => { setPlaying(true); openFull(dialog.current) }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z" /></svg>
        {!iconOnly && 'Bande-annonce'}
      </button>
      <dialog ref={dialog} className="lightbox player" aria-label={`Bande-annonce de ${title}`} onClose={() => { setPlaying(false); leaveFull() }} onClick={() => dialog.current?.close()}>
        {playing && (
          <iframe
            className="trailer"
            src={`https://www.youtube-nocookie.com/embed/${youtubeKey}?autoplay=1&playsinline=1&rel=0`}
            title={`Bande-annonce de ${title}`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        )}
        <button type="button" className="lightbox-close">Fermer</button>
      </dialog>
    </>
  )
}

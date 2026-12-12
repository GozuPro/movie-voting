/**
 * GitHub Pages lets a phone keep the previous version of the page for up to 10 minutes.
 * When the app opens or comes back on screen, ask for the latest page: if it loads newer code, reload once.
 */
export function watchForUpdates() {
  const current = document.querySelector<HTMLScriptElement>('script[type="module"][src]')?.src
  if (!current || import.meta.env.DEV) return
  const check = () =>
    fetch(location.pathname, { cache: 'reload' }) // also refreshes the copy the browser keeps
      .then((r) => r.text())
      .then((html) => {
        const src = html.match(/<script[^>]*type="module"[^>]*src="([^"]+)"/)?.[1]
        const latest = src && new URL(src, location.href).href
        if (!latest || latest === current || sessionStorage.getItem('mv-maj') === latest) return
        sessionStorage.setItem('mv-maj', latest) // reload only once per new version
        location.reload()
      })
      .catch(() => {})
  check()
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check() })
}

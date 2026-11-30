// ── Appearance: 'system' (default, like the iPadOS app) or a forced
// light/dark. Applied as <html data-theme> before first paint (inline
// script in index.html) and kept in sync with the OS when on 'system'.
export type ThemePref = 'system' | 'light' | 'dark'
const KEY = 'markup-theme'

export function getThemePref(): ThemePref {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'light' || v === 'dark' || v === 'system' ? v : 'system'
  } catch {
    return 'system'
  }
}

export function effectiveTheme(pref: ThemePref = getThemePref()): 'light' | 'dark' {
  if (pref !== 'system') return pref
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

export function applyTheme(): void {
  const t = effectiveTheme()
  if (typeof document !== 'undefined') document.documentElement.dataset.theme = t
}

export function setThemePref(pref: ThemePref): void {
  try { localStorage.setItem(KEY, pref) } catch { /* private mode */ }
  applyTheme()
}

/** Cycle system → dark → light → system (single button in the top bar). */
export function cycleThemePref(): ThemePref {
  const cur = getThemePref()
  const next: ThemePref = cur === 'system' ? 'dark' : cur === 'dark' ? 'light' : 'system'
  setThemePref(next)
  return next
}

export function initTheme(): () => void {
  applyTheme()
  let mq: MediaQueryList | null = null
  try {
    mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => { if (getThemePref() === 'system') applyTheme() }
    mq.addEventListener('change', onChange)
    return () => mq?.removeEventListener('change', onChange)
  } catch {
    return () => {}
  }
}

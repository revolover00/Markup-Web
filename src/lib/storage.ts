// Local persistence: signatures and palette preferences. The document
// itself lives in IndexedDB (see lib/idb.ts) — localStorage's ~5MB quota
// cannot hold imported PDF/photo backgrounds.

const SIG_KEY = 'markup-web-signatures-v1'
const PREFS_KEY = 'markup-web-prefs-v1'

export function saveSignatures(sigs: string[]) {
  try { localStorage.setItem(SIG_KEY, JSON.stringify(sigs)) } catch { /* ignore */ }
}

export function loadSignatures(): string[] {
  try {
    const raw = localStorage.getItem(SIG_KEY)
    return raw ? (JSON.parse(raw) as string[]) : []
  } catch { return [] }
}

export interface Prefs {
  autoMinimize: boolean
  palettePos: { edge: 'top' | 'bottom' | 'left' | 'right'; offset: number }
  minimized: boolean
}

export function savePrefs(p: Prefs) {
  try { localStorage.setItem(PREFS_KEY, JSON.stringify(p)) } catch { /* ignore */ }
}

export function loadPrefs(): Prefs | null {
  try {
    const raw = localStorage.getItem(PREFS_KEY)
    return raw ? (JSON.parse(raw) as Prefs) : null
  } catch { return null }
}

const LAST_DOC_KEY = 'markup-web-last-doc-v1'

export function saveLastDocId(id: string) {
  try { localStorage.setItem(LAST_DOC_KEY, id) } catch { /* ignore */ }
}

export function loadLastDocId(): string | null {
  try { return localStorage.getItem(LAST_DOC_KEY) } catch { return null }
}

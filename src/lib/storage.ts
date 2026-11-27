// Local persistence: document, signatures and palette preferences.

import type { Doc } from '../types'

const DOC_KEY = 'markup-web-doc-v1'
const SIG_KEY = 'markup-web-signatures-v1'
const PREFS_KEY = 'markup-web-prefs-v1'

const LS_LIMIT = 4_600_000 // stay well under the ~5MB per-origin quota

export function saveDoc(doc: Doc) {
  try {
    const raw = JSON.stringify(doc)
    if (raw.length > LS_LIMIT) {
      // Too big to persist (imported PDF/photo pages) — keep annotations and
      // page structure, drop the heavy background bitmaps, session keeps them.
      const light: Doc = { ...doc, pages: doc.pages.map(p => ({ ...p, bg: undefined })) }
      try {
        localStorage.setItem(DOC_KEY, JSON.stringify(light))
        return
      } catch { /* structure itself is too large — skip autosave */ }
      return
    }
    localStorage.setItem(DOC_KEY, raw)
  } catch { /* give up silently */ }
}

export function loadDoc(): Doc | null {
  try {
    const raw = localStorage.getItem(DOC_KEY)
    if (!raw) return null
    const doc = JSON.parse(raw) as Doc
    if (!doc.pages?.length) return null
    return doc
  } catch {
    return null
  }
}

export function clearDoc() {
  localStorage.removeItem(DOC_KEY)
}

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

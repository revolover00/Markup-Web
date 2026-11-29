// Document persistence via IndexedDB — localStorage's ~5MB quota forced us to
// drop PDF/photo backgrounds on big documents (white pages after reload).
//
// Storage layout (one object store, several keys):
//   doc-v1   → document metadata: name, elems, pages (WITHOUT backgrounds)
//   pdf-v1   → the source PDF file as a Blob (lazy-rendered documents)
//   bg:<id>  → each page background (Blob for rendered/imported pages)
//
// Splitting backgrounds out means autosave after every stroke writes a small
// metadata record plus only the pages that actually changed — a 300-page
// document no longer re-serializes hundreds of megabytes on every edit, and
// Blobs themselves are disk-backed so they never sit in the JS heap.

const DB_NAME = 'markup-web'
const STORE = 'kv'
const DOC_KEY = 'doc-v1'
const PDF_KEY = 'pdf-v1'
const BG_PREFIX = 'bg:'

// One persistent connection for the whole session. The pagehide flush has
// to start its transaction within the unload handler's own task — reopening
// the database through async events there gets frozen mid-navigation and
// the save silently dies.
let dbPromise: Promise<IDBDatabase> | null = null

function openDB(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE)
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  }
  return dbPromise
}

function reqAs<T>(req: IDBRequest): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result as T)
    req.onerror = () => reject(req.error)
  })
}

export interface SavedDocMeta {
  name?: string
  pages?: Array<{ id: string; w: number; h: number; pdfPage?: number }>
  elems?: unknown[]
  pdfSrc?: unknown
}

export async function idbSaveDoc(
  doc: {
    name: string
    pages: Array<{ id: string; w: number; h: number; bg?: unknown; pdfPage?: number; bgFull?: boolean }>
    elems: unknown[]
    pdfSrc?: Blob
  },
  changedBgIds: Set<string>,
  pdfChanged: boolean,
): Promise<void> {
  try {
    const db = await openDB()
    const meta = {
      name: doc.name,
      elems: doc.elems,
      pages: doc.pages.map(p => ({ id: p.id, w: p.w, h: p.h, pdfPage: p.pdfPage, bgFull: p.bgFull })),
      pdfSrc: doc.pdfSrc ? { present: true } : undefined,
    }
    // pass 1: metadata + pdf + changed backgrounds
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite')
      const store = tx.objectStore(STORE)
      store.put(meta, DOC_KEY)
      if (pdfChanged && doc.pdfSrc) store.put(doc.pdfSrc, PDF_KEY)
      for (const id of changedBgIds) {
        const page = doc.pages.find(p => p.id === id)
        if (page?.bg) store.put(page.bg, BG_PREFIX + id)
      }
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
    // pass 2: drop backgrounds of pages that no longer exist
    const keys = (await reqAs<IDBValidKey[]>(db.transaction(STORE, 'readonly').objectStore(STORE).getAllKeys())) as string[]
    const live = new Set(doc.pages.map(p => BG_PREFIX + p.id))
    const stale = keys.filter(k => k.startsWith(BG_PREFIX) && !live.has(k))
    if (stale.length) {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite')
        const store = tx.objectStore(STORE)
        for (const k of stale) store.delete(k)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    }
  } catch (err) {
    // storage unavailable (private mode etc.) — session-only, keep working,
    // but a silent catch here once hid real quota failures for minutes
    console.error('idb: save failed', err)
  }
}

export async function idbLoadDoc(): Promise<SavedDocMeta | null> {
  try {
    const db = await openDB()
    const store = db.transaction(STORE, 'readonly').objectStore(STORE)
    const meta = await reqAs<SavedDocMeta | undefined>(store.get(DOC_KEY))
    if (!meta) return null
    const pdfBlob = await reqAs<Blob | undefined>(store.get(PDF_KEY))
    const keys = (await reqAs<IDBValidKey[]>(store.getAllKeys())) as string[]
    const bgs = new Map<string, unknown>()
    for (const k of keys) {
      if (typeof k === 'string' && k.startsWith(BG_PREFIX)) {
        const v = await reqAs<unknown>(store.get(k))
        bgs.set(k.slice(BG_PREFIX.length), v)
      }
    }
    return {
      ...meta,
      pdfSrc: pdfBlob ?? undefined,
      pages: (meta.pages ?? []).map(p => ({ ...p, bg: bgs.get(p.id) })),
    } as SavedDocMeta
  } catch {
    return null
  }
}

export async function idbClearDoc(): Promise<void> {
  try {
    const db = await openDB()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite')
      tx.objectStore(STORE).clear()
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } catch { /* ignore */ }
}

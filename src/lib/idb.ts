// Document library persistence via IndexedDB.
//
// Storage layout (single object store, namespaced keys):
//   docs-index           → [{ id, name, pageCount, updatedAt }] sorted by updatedAt desc
//   doc:<id>             → document metadata: name, elems, pages (WITHOUT backgrounds)
//   pdf:<id>             → the source PDF file as a Blob (lazy-rendered documents)
//   bg:<docId>:<pageId>  → each page background (Blob for rendered/imported pages)
//
// Backgrounds live under their own namespaced keys so autosave after every
// stroke rewrites a few KB of metadata plus only the pages that actually
// changed. Splitting blob by document id keeps a multi-document library
// cheap to manage (delete = targeted prefix walk).
//
// Legacy single-document keys (doc-v1 / pdf-v1 / bg:<pageId>) are migrated
// into the library layout on first run.

import { LOW_MEM } from './lowmem'

const DB_NAME = 'markup-web'
const STORE = 'kv'
const INDEX_KEY = 'docs-index'
const DOC_PREFIX = 'doc:'
const PDF_PREFIX = 'pdf:'
const BG_PREFIX = 'bg:'
const LEGACY_DOC = 'doc-v1'
const LEGACY_PDF = 'pdf-v1'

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

function bgKey(docId: string, pageId: string): string {
  return `${BG_PREFIX}${docId}:${pageId}`
}

/** Split 'bg:<docId>:<pageId>' → { docId, pageId }. Returns null for foreign keys. */
function parseBgKey(key: string): { docId: string; pageId: string } | null {
  if (!key.startsWith(BG_PREFIX)) return null
  const rest = key.slice(BG_PREFIX.length)
  const i = rest.indexOf(':')
  if (i <= 0) return null
  const docId = rest.slice(0, i)
  const pageId = rest.slice(i + 1)
  if (!pageId) return null
  // legacy keys look like 'bg:p-xxxx' — treat them as legacy, not library
  if (!docId.startsWith('d')) return null
  return { docId, pageId }
}

export function newDocId(): string {
  return `d${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
}

export interface DocListEntry {
  id: string
  name: string
  pageCount: number
  updatedAt: number
}

export interface SavedDocMeta {
  id?: string
  name?: string
  pages?: Array<{ id: string; w: number; h: number; pdfPage?: number; bgFull?: boolean; bg?: unknown }>
  elems?: unknown[]
  pdfSrc?: unknown
  updatedAt?: number
}

// ── legacy migration ─────────────────────────────────────────────────────────
let migratePromise: Promise<void> | null = null

export function migrateLegacy(): Promise<void> {
  if (!migratePromise) migratePromise = runMigration().catch(err => { console.error('idb: migration failed', err) })
  return migratePromise
}

async function runMigration(): Promise<void> {
  const db = await openDB()
  const keys = (await reqAs<IDBValidKey[]>(db.transaction(STORE, 'readonly').objectStore(STORE).getAllKeys())) as string[]
  if (!keys.includes(LEGACY_DOC)) return
  const meta = await reqAs<SavedDocMeta | undefined>(db.transaction(STORE, 'readonly').objectStore(STORE).get(LEGACY_DOC))
  if (!meta) return
  const id = newDocId()
  const pdf = await reqAs<Blob | undefined>(db.transaction(STORE, 'readonly').objectStore(STORE).get(LEGACY_PDF))
  const legacyBgs = keys.filter(k => k.startsWith(BG_PREFIX) && parseBgKey(k) === null && k.split(':').length === 2)
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    const store = tx.objectStore(STORE)
    const updatedAt = Date.now()
    store.put({ ...meta, id, updatedAt }, DOC_PREFIX + id)
    if (pdf) store.put(pdf, PDF_PREFIX + id)
    for (const k of legacyBgs) {
      // move lazily: read happens after the tx writes, so re-put synchronously
      store.get(k).onsuccess = (e: Event) => {
        const v = (e.target as IDBRequest).result
        const pageId = k.slice(BG_PREFIX.length)
        if (v !== undefined) store.put(v, bgKey(id, pageId))
        store.delete(k)
      }
    }
    store.delete(LEGACY_DOC)
    store.delete(LEGACY_PDF)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
  // upsert index entry
  const index = await readIndex(db)
  index.push({ id, name: meta.name || 'Untitled', pageCount: meta.pages?.length ?? 1, updatedAt: Date.now() })
  await writeIndex(db, index)
}

// ── index helpers ────────────────────────────────────────────────────────────
async function readIndex(db: IDBDatabase): Promise<DocListEntry[]> {
  const v = await reqAs<DocListEntry[] | undefined>(db.transaction(STORE, 'readonly').objectStore(STORE).get(INDEX_KEY))
  return Array.isArray(v) ? v : []
}

async function writeIndex(db: IDBDatabase, entries: DocListEntry[]): Promise<void> {
  const sorted = [...entries].sort((a, b) => b.updatedAt - a.updatedAt)
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).put(sorted, INDEX_KEY)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export async function idbListDocs(): Promise<DocListEntry[]> {
  try {
    await migrateLegacy()
    const db = await openDB()
    const index = await readIndex(db)
    // prune entries whose document body vanished (defensive — keeps UI honest)
    const keys = (await reqAs<IDBValidKey[]>(db.transaction(STORE, 'readonly').objectStore(STORE).getAllKeys())) as string[]
    const live = new Set(keys)
    let ok = index.filter(e => live.has(DOC_PREFIX + e.id))
    // heal the reverse: document bodies with no index entry (e.g. a crash
    // between the migration's two passes) would be invisible — re-add them
    const indexed = new Set(ok.map(e => e.id))
    const orphans = keys.filter(k => k.startsWith(DOC_PREFIX) && !indexed.has(k.slice(DOC_PREFIX.length)))
    if (orphans.length) {
      const store = db.transaction(STORE, 'readonly').objectStore(STORE)
      for (const k of orphans) {
        const meta = await reqAs<SavedDocMeta | undefined>(store.get(k))
        if (meta) {
          ok.push({
            id: k.slice(DOC_PREFIX.length),
            name: meta.name || 'Untitled',
            pageCount: meta.pages?.length ?? 1,
            updatedAt: meta.updatedAt ?? 0,
          })
        }
      }
    }
    if (ok.length !== index.length || orphans.length) await writeIndex(db, ok)
    return [...ok].sort((a, b) => b.updatedAt - a.updatedAt)
  } catch {
    return []
  }
}

export async function idbLoadDoc(id: string): Promise<SavedDocMeta | null> {
  try {
    const db = await openDB()
    const store = db.transaction(STORE, 'readonly').objectStore(STORE)
    const meta = await reqAs<SavedDocMeta | undefined>(store.get(DOC_PREFIX + id))
    if (!meta) return null
    const pdfBlob = await reqAs<Blob | undefined>(store.get(PDF_PREFIX + id))
    const prefix = BG_PREFIX + id + ':'
    const keys = (await reqAs<IDBValidKey[]>(store.getAllKeys())) as string[]
    const bgs = new Map<string, unknown>()
    for (const k of keys) {
      if (k.startsWith(prefix)) {
        const v = await reqAs<unknown>(store.get(k))
        bgs.set(k.slice(prefix.length), v)
      }
    }
    return {
      ...meta,
      id,
      pdfSrc: pdfBlob ?? undefined,
      pages: (meta.pages ?? []).map(p => ({ ...p, bg: bgs.get(p.id) })),
    } as SavedDocMeta
  } catch {
    return null
  }
}

export async function idbSaveDoc(
  id: string,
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
    const updatedAt = Date.now()
    const meta = {
      id,
      name: doc.name,
      elems: doc.elems,
      pages: doc.pages.map(p => ({ id: p.id, w: p.w, h: p.h, pdfPage: p.pdfPage, bgFull: p.bgFull })),
      pdfSrc: doc.pdfSrc ? { present: true } : undefined,
      updatedAt,
    }
    // pass 1: metadata + pdf + changed backgrounds
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite')
      const store = tx.objectStore(STORE)
      store.put(meta, DOC_PREFIX + id)
      if (pdfChanged && doc.pdfSrc) store.put(doc.pdfSrc, PDF_PREFIX + id)
      for (const pid of changedBgIds) {
        const page = doc.pages.find(p => p.id === pid)
        if (!page?.bg) continue
        // LOW_MEM: previews of lazy PDF pages are cheap to re-rasterize and
        // must not fill IndexedDB (and memory) with hundreds of thumbnails —
        // persist only sharp full renders and real imported page images
        if (LOW_MEM && page.pdfPage != null && page.bgFull !== true) continue
        store.put(page.bg, bgKey(id, pid))
      }
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
    // index upsert (small record — always rewritten)
    const index = await readIndex(db)
    const entry = { id, name: doc.name, pageCount: doc.pages.length, updatedAt }
    const at = index.findIndex(e => e.id === id)
    if (at >= 0) index[at] = entry
    else index.push(entry)
    await writeIndex(db, index)
    // pass 2: drop backgrounds of pages that no longer exist
    const prefix = BG_PREFIX + id + ':'
    const keys = (await reqAs<IDBValidKey[]>(db.transaction(STORE, 'readonly').objectStore(STORE).getAllKeys())) as string[]
    const live = new Set(doc.pages.map(p => bgKey(id, p.id)))
    const stale = keys.filter(k => k.startsWith(prefix) && !live.has(k))
    if (LOW_MEM) {
      // purge preview backgrounds of lazy pages — they re-render on demand
      // and only hog quota on small devices
      for (const p of doc.pages) {
        if (p.pdfPage != null && p.bgFull !== true) stale.push(bgKey(id, p.id))
      }
    }
    if (stale.length) {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite')
        const store = tx.objectStore(STORE)
        for (const k of new Set(stale)) store.delete(k)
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

/** Rename without touching the rest of the document (used by the library). */
export async function idbRenameDoc(id: string, name: string): Promise<void> {
  try {
    const db = await openDB()
    const meta = await reqAs<SavedDocMeta | undefined>(db.transaction(STORE, 'readonly').objectStore(STORE).get(DOC_PREFIX + id))
    if (!meta) return
    const updatedAt = Date.now()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite')
      tx.objectStore(STORE).put({ ...meta, name, updatedAt }, DOC_PREFIX + id)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
    const index = await readIndex(db)
    const at = index.findIndex(e => e.id === id)
    if (at >= 0) {
      index[at] = { ...index[at], name, updatedAt }
      await writeIndex(db, index)
    }
  } catch (err) {
    console.error('idb: rename failed', err)
  }
}

export async function idbDeleteDoc(id: string): Promise<void> {
  try {
    const db = await openDB()
    const prefix = BG_PREFIX + id + ':'
    const keys = (await reqAs<IDBValidKey[]>(db.transaction(STORE, 'readonly').objectStore(STORE).getAllKeys())) as string[]
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite')
      const store = tx.objectStore(STORE)
      store.delete(DOC_PREFIX + id)
      store.delete(PDF_PREFIX + id)
      for (const k of keys) if (k.startsWith(prefix)) store.delete(k)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
    const index = await readIndex(db)
    await writeIndex(db, index.filter(e => e.id !== id))
  } catch (err) {
    console.error('idb: delete failed', err)
  }
}

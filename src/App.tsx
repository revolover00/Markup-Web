import { useEffect, useMemo, useRef, useState } from 'react'
import { StoreProvider, useStore, newPage, freshDoc } from './state/store'
import type { Doc, Page } from './types'
import { A4 } from './types'
import { TopBar, PagesRail } from './components/TopBar'
import { PageView } from './components/PageView'
import { Palette } from './components/Palette'
import { StickerSheet, SignatureSheet } from './components/AddMenu'
import { savePrefs, loadLastDocId, saveLastDocId } from './lib/storage'
import { idbSaveDoc, idbLoadDoc, idbListDocs, migrateLegacy, newDocId } from './lib/idb'
import { setPdfSource, adoptDoc, ensureBgNow, ensurePreview, setImportActive, setScrollBusy } from './lib/pdfback'
import { packMarkup, unpackMarkup } from './lib/markupfile'
import { bgSrc, loadImage, releaseBgUrl } from './lib/assets'
import { Library } from './components/Library'
import { MarkupGlyphIcon } from './components/icons'
import { buildPdf, downloadBlob, downloadDataUrl, exportPageDataURL, clearStrokeCache, LOW_MEM } from './lib/render'

export default function App() {
  return (
    <StoreProvider>
      <AppInner />
    </StoreProvider>
  )
}

// ── Hash routing: the Files library lives at #/files, each document at
// #/doc/<id> — real URLs, so every document (and the library itself) is a
// linkable tab. First launch (no hash) opens the last-used document.
const HASH_FILES = '#/files'
const docHash = (id: string) => `#/doc/${encodeURIComponent(id)}`
function parseHash(): { screen: 'library' | 'editor' | 'auto'; docId?: string } {
  const h = typeof window !== 'undefined' ? window.location.hash : ''
  const m = h.match(/^#\/(files|doc\/([^/?#]+))/)
  if (!m) return { screen: 'auto' }
  if (m[1] === 'files') return { screen: 'library' }
  try {
    return { screen: 'editor', docId: decodeURIComponent(m[2]) }
  } catch {
    return { screen: 'auto' }
  }
}

function AppInner() {
  const { state, dispatch } = useStore()
  const [pagesOpen, setPagesOpen] = useState(() => typeof window !== 'undefined' && window.innerWidth > 900)
  const [nearIds, setNearIds] = useState<Set<string>>(new Set(state.doc.pages.slice(0, 2).map(p => p.id)))
  const [importProgress, setImportProgress] = useState<{ done: number; total: number; label: string } | null>(null)
  const [ready, setReady] = useState(false)
  const cancelImportRef = useRef(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const screenRef = useRef(state.screen)
  screenRef.current = state.screen
  const docIdRef = useRef(state.currentDocId)
  docIdRef.current = state.currentDocId

  // ── restore from the URL: #/files lands on the library, #/doc/<id> opens
  // that exact document (deep-link / new tab), no hash opens the last used ──
  useEffect(() => {
    let alive = true
    ;(async () => {
      // capture the URL BEFORE any await: the URL-sync effect may rewrite
      // location.hash to #/files while migrateLegacy() is still pending
      const h = parseHash()
      await migrateLegacy()
      const list = await idbListDocs()
      if (h.screen === 'library') {
        if (alive) setReady(true)
        return
      }
      const last = loadLastDocId()
      const wanted = h.screen === 'editor' && h.docId && list.some(e => e.id === h.docId) ? h.docId : null
      const fallback = last && list.some(e => e.id === last) ? last : list[0]?.id
      const target = wanted ?? fallback
      if (target) {
        const saved = await idbLoadDoc(target)
        if (alive && saved?.pages?.length) {
          dispatch({ type: 'LOAD_DOC', doc: saved as Doc, docId: target })
          saveLastDocId(target)
        } else if (alive && h.docId && !wanted) {
          // stale deep link — land on Files instead of a blank editor
          window.location.hash = HASH_FILES
        }
      }
      if (alive) setReady(true)
    })()
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── hand the source PDF to the lazy renderer whenever the document owns one ──
  useEffect(() => {
    setPdfSource(state.doc.pdfSrc ?? null, a => dispatch(a))
  }, [state.doc.pdfSrc, dispatch])

  // ── background preview generation: every lazy page gets a fast low-res
  // background so nothing is ever white, walking pages in order ──
  const docRef = useRef(state.doc)
  docRef.current = state.doc
  const previewTokenRef = useRef(0)
  useEffect(() => {
    if (!state.doc.pdfSrc) return
    // On 4GB devices the background pre-render loop is a memory amplifier: it
    // walks ALL pages and queues 120 bitmaps the user may never look at.
    // Pages render on-demand (ensureBg on mount) instead.
    if (LOW_MEM) return
    const lazy = state.doc.pages.filter(p => p.pdfPage != null && !p.bg)
    if (!lazy.length) return
    const token = ++previewTokenRef.current
    ;(async () => {
      for (let i = 0; i < lazy.length; i++) {
        if (previewTokenRef.current !== token) return
        const cur = docRef.current.pages.find(x => x.id === lazy[i].id)
        if (!cur || cur.bg) continue
        await Promise.race([
          ensurePreview(cur, a => dispatch(a), 4),
          new Promise(r => setTimeout(r, 10000)),
        ])
        if (i % 25 === 24) await new Promise(r => setTimeout(r, 120)) // breathe
      }
    })()
  }, [state.doc.pdfSrc, state.doc.pages.length, dispatch])

  // ── autosave (IndexedDB, split-key) + prefs ──
  // Backgrounds and the source PDF live under their own keys, so a stroke
  // edit rewrites a few KB of metadata instead of hundreds of MB. Changed
  // backgrounds are detected by object identity against the last saved doc.
  //
  // Two independent timers: element changes (the work you can lose) save in
  // 120ms with their own timer, so the background-preview stream — which
  // changes the document every few hundred ms — can never starve them
  // (reset-on-every-change starved saves completely until a max-wait was
  // introduced; splitting the effects removes the coupling entirely).
  const savedDocRef = useRef<Doc | null>(null)
  const lastSaveAtRef = useRef(0)
  const doSave = (doc: Doc) => {
    // the library screen is read-only over IndexedDB — never let the
    // editor's timers re-create (or overwrite) a document from there
    if (screenRef.current !== 'editor') return
    const docId = docIdRef.current
    if (!docId) return
    const prev = savedDocRef.current
    const changedBgs = new Set<string>()
    if (prev) {
      const prevBg = new Map(prev.pages.map(p => [p.id, p.bg]))
      for (const p of doc.pages) if (p.bg !== prevBg.get(p.id)) changedBgs.add(p.id)
      // revoke object URLs of superseded backgrounds (preview → full upgrades,
      // page deletion) — stale URLs pin their multi-MB blobs forever
      const nextBg = new Set(doc.pages.map(p => p.bg))
      for (const bg of prevBg.values()) {
        if (bg && !nextBg.has(bg)) releaseBgUrl(bg)
      }
    } else {
      for (const p of doc.pages) if (p.bg) changedBgs.add(p.id)
    }
    const pdfChanged = (doc.pdfSrc ?? null) !== (prev?.pdfSrc ?? null)
    void idbSaveDoc(docId, doc, changedBgs, pdfChanged)
    savedDocRef.current = doc
    lastSaveAtRef.current = Date.now()
  }
  // elements: fast lane
  useEffect(() => {
    const t = setTimeout(() => doSave(state.doc), 120)
    return () => clearTimeout(t)
  }, [state.doc.elems, state.doc.name])
  // backgrounds / source pdf: relaxed lane with a max-wait guarantee
  useEffect(() => {
    const since = Date.now() - lastSaveAtRef.current
    const t = setTimeout(() => doSave(state.doc), since >= 1500 ? 0 : 700)
    return () => clearTimeout(t)
  }, [state.doc])

  // flush a save when the tab is being closed/reloaded — a pending debounced
  // write would otherwise be killed mid-transaction
  useEffect(() => {
    const flush = () => {
      if (screenRef.current !== 'editor') return
      const docId = docIdRef.current
      if (!docId) return
      const doc = docRef.current
      const prev = savedDocRef.current
      if (!doc || prev === doc) return
      const changedBgs = new Set<string>()
      const prevBg = new Map((prev?.pages ?? []).map(p => [p.id, p.bg]))
      for (const p of doc.pages) if (p.bg !== prevBg.get(p.id)) changedBgs.add(p.id)
      const pdfChanged = (doc.pdfSrc ?? null) !== (prev?.pdfSrc ?? null)
      void idbSaveDoc(docId, doc, changedBgs, pdfChanged)
      savedDocRef.current = doc
      lastSaveAtRef.current = Date.now()
    }
    window.addEventListener('pagehide', flush)
    return () => window.removeEventListener('pagehide', flush)
  }, [])

  useEffect(() => {
    savePrefs({
      autoMinimize: state.autoMinimize,
      palettePos: state.palettePos,
      minimized: state.minimized,
    })
  }, [state.autoMinimize, state.palettePos, state.minimized])

  useEffect(() => {
    if (state.screen === 'editor' && state.currentDocId) {
      saveLastDocId(state.currentDocId)
      const want = docHash(state.currentDocId)
      if (window.location.hash !== want) window.history.replaceState(null, '', want)
      document.title = `${state.doc.name || 'Untitled'} — Markup`
    } else if (state.screen === 'library') {
      if (window.location.hash !== HASH_FILES) window.history.replaceState(null, '', HASH_FILES)
      document.title = 'Files — Markup'
    }
  }, [state.screen, state.currentDocId, state.doc.name])

  // ── library navigation: the Files screen is a real tab (#/files) ──
  useEffect(() => {
    const onHash = () => {
      const h = parseHash()
      const current = screenRef.current
      if (h.screen === 'library') {
        const doc = docRef.current
        if (doc && current === 'editor') doSave(doc)
        dispatch({ type: 'SHOW_LIBRARY' })
        return
      }
      if (h.screen === 'editor' && h.docId) {
        if (h.docId === docIdRef.current && current === 'editor') return
        const doc = docRef.current
        if (doc && current === 'editor') doSave(doc)
        void openDoc(h.docId)
      }
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready])

  const openDoc = async (id: string) => {
    const doc = docRef.current
    if (doc && screenRef.current === 'editor') doSave(doc)
    const saved = await idbLoadDoc(id)
    if (saved?.pages?.length) {
      dispatch({ type: 'LOAD_DOC', doc: saved as Doc, docId: id })
    } else {
      // stale deep link — files list it; bounce to Files
      window.location.hash = HASH_FILES
    }
  }

  const newDoc = () => {
    const doc = docRef.current
    if (doc && screenRef.current === 'editor') doSave(doc)
    // the sync effect rewrites the URL to #/doc/<newid>
    dispatch({ type: 'LOAD_DOC', doc: freshDoc(), docId: newDocId() })
  }

  // initial current page
  useEffect(() => {
    if (!state.currentPageId && state.doc.pages.length) {
      dispatch({ type: 'SET_CURRENT_PAGE', id: state.doc.pages[0].id })
    }
  }, [state.doc.pages, state.currentPageId, dispatch])

  // ── scroll spy → current page + virtualization (only render nearby pages) ──
  useEffect(() => {
    const wraps = Array.from(document.querySelectorAll('.page-wrap')) as HTMLElement[]
    if (!wraps.length) return
    const io = new IntersectionObserver(
      entries => {
        // ids come ONLY from this entries batch — an accumulating closure Set
        // here re-added every page that had ever intersected, so the mounted
        // set (and its canvases) grew without bound and crashed 4GB devices
        setNearIds(prev => {
          let changed = false
          const next = new Set(prev)
          for (const en of entries) {
            const id = (en.target as HTMLElement).dataset.page
            if (!id) continue
            if (en.isIntersecting) {
              if (!next.has(id)) { next.add(id); changed = true }
            } else if (next.has(id)) {
              const r = (en.target as HTMLElement).getBoundingClientRect()
              const vh = window.innerHeight
              if (r.bottom < -vh * (LOW_MEM ? 0.45 : 0.75) || r.top > vh * (LOW_MEM ? 1.45 : 1.75)) { next.delete(id); changed = true }
            }
          }
          return changed ? next : prev
        })
      },
      { root: document.querySelector('.viewport'), rootMargin: LOW_MEM ? '35% 0px 35% 0px' : '75% 0px 75% 0px', threshold: [0, 0.2, 0.4, 0.6, 0.8] },
    )
    wraps.forEach(w => io.observe(w))
    return () => io.disconnect()
  }, [state.doc.pages, state.zoom, dispatch])

  // ── current page = the page with the largest overlap with the viewport ──
  // IntersectionObserver callbacks only deliver CHANGED entries, so picking
  // the best ratio among them races with scrolling and desyncs the current
  // page from what is actually on screen (touch then landed on a page that
  // was not "current" and was silently ignored). A rAF-throttled scroll
  // handler measuring real geometry keeps them glued together.
  useEffect(() => {
    const vp = document.querySelector('.viewport') as HTMLElement | null
    if (!vp || !state.doc.pages.length) return
    let raf = 0
    const update = () => {
      raf = 0
      const vpr = vp.getBoundingClientRect()
      let bestId = ''
      let bestOverlap = vpr.height * 0.3
      for (const w of Array.from(vp.querySelectorAll('.page-wrap')) as HTMLElement[]) {
        const id = w.dataset.page
        if (!id) continue
        const r = w.getBoundingClientRect()
        const overlap = Math.min(r.bottom, vpr.bottom) - Math.max(r.top, vpr.top)
        if (overlap > bestOverlap) { bestOverlap = overlap; bestId = id }
      }
      if (bestId && bestId !== state.currentPageId) dispatch({ type: 'SET_CURRENT_PAGE', id: bestId })
    }
    let idleTimer: ReturnType<typeof setTimeout> | null = null
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
      setScrollBusy(true)
      if (idleTimer) clearTimeout(idleTimer)
      idleTimer = setTimeout(() => setScrollBusy(false), 400)
    }
    vp.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    update()
    return () => {
      if (raf) cancelAnimationFrame(raf)
      if (idleTimer) clearTimeout(idleTimer)
      setScrollBusy(false)
      vp.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [state.doc.pages, state.zoom, dispatch, state.currentPageId])

  // ── helpers ──
  async function ensureImages(pages: Page[]) {
    const map = new Map<string, HTMLImageElement>()
    const srcs = new Set<string>()
    for (const p of pages) { const src = bgSrc(p.bg); if (src) srcs.add(src) }
    for (const e of state.doc.elems) {
      if (e.kind === 'image' || e.kind === 'signature') srcs.add(e.src)
    }
    await Promise.all([...srcs].map(async s => {
      const img = await loadImage(s)
      if (img) map.set(s, img)
    }))
    return map
  }

  async function importImage(file: File) {
    setImportProgress({ done: 0, total: 1, label: file.name })
    try {
      const url = bgSrc(file)
      const img = url ? await loadImage(url) : null
      let bgBlob: Blob = file
      // downscale very large photos — browsers cap canvas at ~16k and huge
      // bitmaps are what crash tabs; 2800px is beyond print quality here
      if (img) {
        const maxDim = Math.max(img.naturalWidth, img.naturalHeight)
        if (maxDim > 2800) {
          const s = 2800 / maxDim
          const c = document.createElement('canvas')
          c.width = Math.round(img.naturalWidth * s)
          c.height = Math.round(img.naturalHeight * s)
          c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
          bgBlob = (await new Promise<Blob | null>(res =>
            c.toBlob(res, file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.9),
          )) ?? file
          c.width = c.height = 0
        }
      }
      const probe = img
      const w = A4.w
      const h = Math.round(w * (probe ? probe.naturalHeight / probe.naturalWidth : A4.h / A4.w))
      const page = newPage(w, Math.min(Math.max(h, 400), A4.h * 3))
      page.bg = bgBlob
      if (state.doc.pages.length <= 1 && state.doc.elems.length === 0) {
        dispatch({ type: 'LOAD_DOC', doc: { ...state.doc, name: file.name.replace(/\.[a-z]+$/i, ''), pages: [page], elems: [] } })
      } else {
        dispatch({ type: 'IMPORT_PAGES', pages: [page] })
      }
      setTimeout(() => document.querySelector(`[data-page="${page.id}"]`)?.scrollIntoView({ behavior: 'smooth' }), 80)
    } finally {
      setImportProgress(null)
    }
  }

  async function importPdf(file: File) {
    // Very large scans can still exhaust a phone's tab memory even with the
    // lazy pipeline — ask before starting instead of dying mid-import.
    const LARGE_PDF_BYTES = 45 * 1024 * 1024
    if (file.size > LARGE_PDF_BYTES) {
      const mb = Math.round(file.size / (1024 * 1024))
      const ok = window.confirm(
        `This PDF is very large (${mb} MB) and may close the tab on phones and tablets. Continue anyway?`,
      )
      if (!ok) return
    }
    // Lazy import: read page dimensions only (metadata pass — seconds, not
    // minutes), keep the original file once as a disk-backed Blob, and let
    // pdfback.ts rasterize pages on visibility. A 300MB scan contributes
    // zero page bitmaps to the JS heap at import time.
    cancelImportRef.current = false
    setImportProgress({ done: 0, total: 0, label: file.name })
    setImportActive(true) // lazy rendering waits; the import worker owns the file
    let loadingTask: { promise: Promise<any>; destroy: () => Promise<void> } | null = null
    try {
      const CHUNK = 262144
      const pdfjsLib = await import('pdfjs-dist')
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
      pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl
      // range transport — the file is read in slices, never whole
      const transport = new pdfjsLib.PDFDataRangeTransport(
        file.size,
        new Uint8Array(await file.slice(0, CHUNK).arrayBuffer()),
        false,
      )
      transport.requestDataRange = async (begin: number, end: number) => {
        transport.onDataRange(begin, new Uint8Array(await file.slice(begin, end).arrayBuffer()))
      }
      loadingTask = pdfjsLib.getDocument({
        range: transport,
        rangeChunkSize: CHUNK,
        disableAutoFetch: true,
        disableStream: true,
      })
      const pdf = await loadingTask.promise
      const total = pdf.numPages
      setImportProgress({ done: 0, total, label: file.name })
      const startFresh = state.doc.pages.length <= 1 && state.doc.elems.length === 0
      // appending into a document that already owns a source PDF: adopting a
      // second one would collide page indices, so those pages render eagerly
      const eager = !startFresh && !!state.doc.pdfSrc
      let freshDoc: Doc | null = startFresh
        ? { ...state.doc, name: file.name.replace(/\.pdf$/i, ''), pages: [], elems: [], pdfSrc: file }
        : null
      if (!startFresh && !eager) dispatch({ type: 'SET_PDF_SRC', src: file })
      let batch: Page[] = []
      let firstId = ''
      for (let i = 1; i <= total; i++) {
        if (cancelImportRef.current) break
        const pg = await pdf.getPage(i)
        const base = pg.getViewport({ scale: 1 })
        const fit = A4.w / base.width
        const page = newPage(Math.round(base.width * fit), Math.round(base.height * fit))
        if (!eager) page.pdfPage = i - 1
        let bg: Blob | undefined
        if (eager) {
          // eager render for appended pages — bounded per page, no pdfPage ref
          let vp = pg.getViewport({ scale: fit * 1.5 })
          const px = vp.width * vp.height
          if (px > 5_500_000) vp = pg.getViewport({ scale: fit * 1.5 * Math.sqrt(5_500_000 / px) })
          const c = document.createElement('canvas')
          c.width = Math.round(vp.width)
          c.height = Math.round(vp.height)
          const ctx = c.getContext('2d')!
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, c.width, c.height)
          await pg.render({ canvasContext: ctx, canvas: c, viewport: vp }).promise
          const q = c.width * c.height > 4_000_000 ? 0.8 : 0.86
          bg = (await new Promise<Blob | null>(res => c.toBlob(res, 'image/jpeg', q))) ?? undefined
          c.width = c.height = 0
          await new Promise(r => setTimeout(r, 0)) // yield between eager pages
        }
        // a pdfback render may already be rendering this page (adopted doc
        // or preemption) — cleanup refuses mid-render and the throw used to
        // escape as an unhandled rejection
        try { pg.cleanup() } catch { /* page busy */ }
        if (bg) page.bg = bg
        if (!firstId) firstId = page.id
        batch.push(page)
        if (batch.length >= 24) {
          if (freshDoc) { freshDoc = { ...freshDoc, pages: [...freshDoc.pages, ...batch] }; dispatch({ type: 'LOAD_DOC', doc: { ...freshDoc } }) }
          else dispatch({ type: 'IMPORT_PAGES', pages: batch })
          batch = []
        }
        setImportProgress({ done: i, total, label: file.name })
        if (!eager) await new Promise(r => setTimeout(r, 0)) // yield to the UI
      }
      if (batch.length) {
        if (freshDoc) { freshDoc = { ...freshDoc, pages: [...freshDoc.pages, ...batch] }; dispatch({ type: 'LOAD_DOC', doc: { ...freshDoc } }) }
        else dispatch({ type: 'IMPORT_PAGES', pages: batch })
      }
      // a pdfback render may already be running on the adopted doc — cleanup
      // refuses mid-render; swallow instead of leaking an unhandled rejection
      try { await pdf.cleanup?.() } catch { /* busy */ }
      // lazily-adopted document: hand the warmed worker to pdfback so page
      // rendering starts instantly (no second cold open of the same file)
      if (!eager && !cancelImportRef.current) {
        adoptDoc(pdf, file, a => dispatch(a))
        loadingTask = null // ownership transferred — do not destroy it
      }
      const target = firstId
      if (target && !cancelImportRef.current) {
        setTimeout(() => document.querySelector(`[data-page="${target}"]`)?.scrollIntoView({ behavior: 'smooth' }), 150)
      }
    } catch (err) {
      console.error('PDF import failed', err)
    } finally {
      // destroy the metadata worker — a leaked worker per import was a real
      // memory crash vector on 4GB devices
      setImportActive(false)
      setImportProgress(null)
      cancelImportRef.current = false
      if (loadingTask) { try { await loadingTask.destroy() } catch { /* already gone */ } }
    }
  }
  // ── import/export events ──
  useEffect(() => {
    const onImage = (ev: Event) => {
      const f = (ev as CustomEvent<{ file: File }>).detail.file
      void importImage(f)
    }
    const onPdf = (ev: Event) => {
      const f = (ev as CustomEvent<{ file: File }>).detail.file
      void importPdf(f)
    }
    const onExport = async (ev: Event) => {
      const kind = (ev as CustomEvent<{ kind: string }>).detail.kind
      // lazily-rendered PDF pages: materialize backgrounds before export
      // (kept in a local map — state updates from dispatch land on the next tick)
      const lazy = state.doc.pages.filter(p => !p.bg && p.pdfPage != null)
      const materialized = new Map<string, Blob>()
      for (let idx = 0; idx < lazy.length; idx++) {
        const p = lazy[idx]
        const blob = await ensureBgNow(p)
        if (blob) materialized.set(p.id, blob)
        // NOTE: deliberately do NOT dispatch SET_PAGE_BG here — 120 state
        // writes mid-export made the autosave lane rewrite the whole doc to
        // IndexedDB (and React re-render) while the export was already under
        // memory pressure. The export uses `materialized` directly.
        setImportProgress({ done: idx + 1, total: lazy.length, label: 'Rendering pages' })
        await new Promise(r => setTimeout(r, 0))
      }
      const docForExport = materialized.size
        ? { ...state.doc, pages: state.doc.pages.map(p => (materialized.has(p.id) ? { ...p, bg: materialized.get(p.id) } : p)) }
        : state.doc
      if (kind === 'png') {
        const page = docForExport.pages.find(p => p.id === state.currentPageId) ?? docForExport.pages[0]
        const images = await ensureImages([page])
        downloadDataUrl(exportPageDataURL(page, state.doc.elems, images, 2), `${state.doc.name || 'markup'}-${page.id}.png`)
      } else if (kind === 'pdf') {
        setImportProgress({ done: 0, total: docForExport.pages.length, label: 'Building PDF' })
        try {
          // buildPdf resolves each page's images one page at a time — holding
          // every background decoded at once crashed Android Chrome tabs
          const blob = await buildPdf(docForExport, (done, total) => setImportProgress({ done, total, label: 'Building PDF' }))
          downloadBlob(blob, `${state.doc.name || 'markup'}.pdf`)
          // export-only materializations — release their object URLs
          for (const b of materialized.values()) releaseBgUrl(b)
        } catch (err) {
          console.error('PDF export failed', err)
          window.alert(err instanceof Error ? err.message : 'Export failed — not enough memory. Close other apps and try again.')
        } finally {
          setImportProgress(null)
        }
      } else if (kind === 'markup') {
        setImportProgress({ done: 0, total: state.doc.pages.length + 1, label: 'Packing document' })
        const blob = await packMarkup(state.doc, (done, total) => setImportProgress({ done, total, label: 'Packing document' }))
        downloadBlob(blob, `${state.doc.name || 'markup'}.markup.json`)
        setImportProgress(null)
      }
    }
    const onImportFile = () => fileRef.current?.click()
    // the removal below must target the SAME reference that was added —
    // mismatched references accumulated export listeners with every
    // document change, and exports ran against stale (empty) closures
    const onExportWrap = (e: Event) => { void onExport(e) }
    window.addEventListener('markup-import-image', onImage)
    window.addEventListener('markup-import-pdf', onPdf)
    window.addEventListener('markup-export', onExportWrap)
    window.addEventListener('markup-import-file', onImportFile)
    return () => {
      window.removeEventListener('markup-import-image', onImage)
      window.removeEventListener('markup-import-pdf', onPdf)
      window.removeEventListener('markup-export', onExportWrap)
      window.removeEventListener('markup-import-file', onImportFile)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.doc, state.currentPageId, state.doc.name])

  // ── drag & drop import ──
  useEffect(() => {
    const over = (e: DragEvent) => e.preventDefault()
    const drop = (e: DragEvent) => {
      e.preventDefault()
      for (const f of Array.from(e.dataTransfer?.files ?? [])) {
        if (f.type.startsWith('image/')) window.dispatchEvent(new CustomEvent('markup-import-image', { detail: { file: f } }))
        else if (f.type === 'application/pdf') window.dispatchEvent(new CustomEvent('markup-import-pdf', { detail: { file: f } }))
        else if (f.name.endsWith('.json') || f.name.endsWith('.markup.json')) {
          f.text().then(async txt => {
            const doc = await unpackMarkup(txt)
            if (doc) {
              clearStrokeCache()
              dispatch({ type: 'LOAD_DOC', doc, docId: newDocId() })
            }
          })
        }
      }
    }
    window.addEventListener('dragover', over)
    window.addEventListener('drop', drop)
    return () => {
      window.removeEventListener('dragover', over)
      window.removeEventListener('drop', drop)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── keyboard shortcuts ──
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const editing = state.editingTextId || (e.target as HTMLElement)?.closest?.('input, textarea, select, .obj-editor')
      if (e.key === 'Escape') {
        dispatch({ type: 'SET_SELECTION', selection: { type: 'none' } })
        dispatch({ type: 'SET_EDITING_TEXT', id: null })
        dispatch({ type: 'SET_MODAL', modal: null })
        ;(document.activeElement as HTMLElement | null)?.blur?.()
        return
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        dispatch({ type: e.shiftKey ? 'REDO' : 'UNDO' })
        return
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault()
        dispatch({ type: 'REDO' })
        return
      }
      if (editing) return
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'c' && state.selection.type !== 'none') {
        const sel = state.selection
        const strokes = sel.type === 'strokes'
          ? state.doc.elems.filter(el => sel.ids.includes(el.id))
          : []
        const objs = sel.type === 'obj'
          ? state.doc.elems.filter(el => el.id === sel.id)
          : []
        window.__markupClipboard = { strokes: strokes as never, objs: objs as never }
        return
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'x' && state.selection.type !== 'none') {
        const sel = state.selection
        const ids = sel.type === 'strokes' ? sel.ids : [sel.id]
        const picked = state.doc.elems.filter(el => ids.includes(el.id))
        window.__markupClipboard = { strokes: picked.filter(el => el.kind === 'stroke') as never, objs: picked.filter(el => el.kind !== 'stroke') as never }
        dispatch({ type: 'DELETE_ELEMS', ids })
        dispatch({ type: 'SET_SELECTION', selection: { type: 'none' } })
        return
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'v' && window.__markupClipboard) {
        dispatch({ type: 'SET_EDITING_TEXT', id: null })
        window.dispatchEvent(new CustomEvent('markup-paste', { detail: { page: state.currentPageId } }))
        return
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && state.selection.type !== 'none') {
        e.preventDefault()
        const ids = state.selection.type === 'strokes' ? state.selection.ids : [state.selection.id]
        dispatch({ type: 'DELETE_ELEMS', ids })
        dispatch({ type: 'SET_SELECTION', selection: { type: 'none' } })
        return
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [state.selection, state.editingTextId, state.currentPageId, dispatch])

  // ctrl+wheel zoom — coalesced to one store update per frame so the wheel
  // can't fire off a re-render storm (this was a main source of zoom jank)
  const zoomRef = useRef(state.zoom)
  useEffect(() => { zoomRef.current = state.zoom }, [state.zoom])
  useEffect(() => {
    let raf = 0
    let pending: number | null = null
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return
      e.preventDefault()
      const factor = e.deltaY < 0 ? 1.08 : 0.93
      pending = Math.max(0.1, Math.min(8, (pending ?? zoomRef.current) * factor))
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        if (pending != null) {
          zoomRef.current = pending
          dispatch({ type: 'SET_ZOOM', zoom: pending })
          pending = null
        }
      })
    }
    window.addEventListener('wheel', onWheel, { passive: false })
    return () => { window.removeEventListener('wheel', onWheel); if (raf) cancelAnimationFrame(raf) }
  }, [dispatch])

  const pages = useMemo(() => state.doc.pages, [state.doc.pages])

  if (!ready) {
    return (
      <div className="app-boot" aria-label="Opening your documents">
        <div className="app-boot-mark"><MarkupGlyphIcon size={52} /></div>
      </div>
    )
  }
  if (state.screen === 'library') {
    return <Library onOpen={id => { window.location.hash = docHash(id) }} onNew={newDoc} />
  }

  return (
    <div className="app">
      <TopBar pagesOpen={pagesOpen} onTogglePages={() => setPagesOpen(v => !v)} />
      <PagesRail open={pagesOpen} />
      <div className="viewport">
        <div className="pages-flow">
          {pages.map(p => (
            <PageView key={p.id} page={p} active={p.id === state.currentPageId} near={nearIds.has(p.id)} />
          ))}
        </div>
      </div>
      <Palette />
      {state.modal === 'stickers' && <StickerSheet />}
      {state.modal === 'signatures' && <SignatureSheet />}
      {importProgress && (
        <div className="import-hud">
          <span className="import-label">{importProgress.label}</span>
          <div className="import-track">
            <div
              className="import-fill"
              style={{ width: importProgress.total ? `${(importProgress.done / importProgress.total) * 100}%` : '8%' }}
            />
          </div>
          <span className="import-count">
            {importProgress.total ? `${importProgress.done} / ${importProgress.total}` : '…'}
          </span>
          <button className="import-cancel" onClick={() => { cancelImportRef.current = true }}>Cancel</button>
        </div>
      )}
      <input
        ref={fileRef} type="file" accept=".json,application/json" hidden
        onChange={e => {
          const f = e.target.files?.[0]
          if (f) {
            f.text().then(async txt => {
              const doc = await unpackMarkup(txt)
              if (doc) {
                clearStrokeCache()
                dispatch({ type: 'LOAD_DOC', doc, docId: newDocId() })
              }
            })
          }
          e.target.value = ''
        }}
      />
    </div>
  )
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise(resolve => {
    const r = new FileReader()
    r.onload = () => resolve(r.result as string)
    r.readAsDataURL(file)
  })
}

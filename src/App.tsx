import { useEffect, useMemo, useRef, useState } from 'react'
import { StoreProvider, useStore, newPage } from './state/store'
import type { Page } from './types'
import { A4 } from './types'
import { TopBar, PagesRail } from './components/TopBar'
import { PageView } from './components/PageView'
import { Palette } from './components/Palette'
import { FontBar } from './components/TextEditor'
import { StickerSheet, SignatureSheet } from './components/AddMenu'
import { saveDoc, loadDoc, savePrefs, clearDoc } from './lib/storage'
import { loadImage } from './lib/assets'
import { buildPdf, downloadBlob, downloadDataUrl, exportPageDataURL, clearStrokeCache } from './lib/render'

export default function App() {
  return (
    <StoreProvider>
      <AppInner />
    </StoreProvider>
  )
}

function AppInner() {
  const { state, dispatch } = useStore()
  const [pagesOpen, setPagesOpen] = useState(true)
  const fileRef = useRef<HTMLInputElement>(null)

  // ── restore saved document ──
  useEffect(() => {
    const doc = loadDoc()
    if (doc) dispatch({ type: 'LOAD_DOC', doc })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── autosave + prefs ──
  useEffect(() => {
    const t = setTimeout(() => saveDoc(state.doc), 700)
    return () => clearTimeout(t)
  }, [state.doc])

  useEffect(() => {
    savePrefs({
      autoMinimize: state.autoMinimize,
      palettePos: state.palettePos,
      minimized: state.minimized,
    })
  }, [state.autoMinimize, state.palettePos, state.minimized])

  // initial current page
  useEffect(() => {
    if (!state.currentPageId && state.doc.pages.length) {
      dispatch({ type: 'SET_CURRENT_PAGE', id: state.doc.pages[0].id })
    }
  }, [state.doc.pages, state.currentPageId, dispatch])

  // ── scroll spy → current page ──
  useEffect(() => {
    const wraps = Array.from(document.querySelectorAll('.page-wrap')) as HTMLElement[]
    if (!wraps.length) return
    const io = new IntersectionObserver(
      entries => {
        let best: { el: HTMLElement; ratio: number } | null = null
        for (const en of entries) {
          if (!best || en.intersectionRatio > best.ratio) {
            best = { el: en.target as HTMLElement, ratio: en.intersectionRatio }
          }
        }
        if (best && best.ratio > 0.35) {
          const id = best.el.dataset.page
          if (id && id !== state.currentPageId) dispatch({ type: 'SET_CURRENT_PAGE', id })
        }
      },
      { threshold: [0.2, 0.4, 0.6, 0.8] },
    )
    wraps.forEach(w => io.observe(w))
    return () => io.disconnect()
  }, [state.doc.pages, state.zoom, dispatch, state.currentPageId])

  // ── helpers ──
  async function ensureImages(pages: Page[]) {
    const map = new Map<string, HTMLImageElement>()
    const srcs = new Set<string>()
    for (const p of pages) if (p.bg) srcs.add(p.bg)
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
    const dataUrl = await readAsDataUrl(file)
    const img = await loadImage(dataUrl)
    const w = A4.w
    const h = Math.round(w * (img ? img.naturalHeight / img.naturalWidth : A4.h / A4.w))
    const page = newPage(w, Math.min(Math.max(h, 400), A4.h * 3))
    page.bg = dataUrl
    dispatch({ type: 'IMPORT_PAGES', pages: [page] })
    setTimeout(() => document.querySelector(`[data-page="${page.id}"]`)?.scrollIntoView({ behavior: 'smooth' }), 80)
  }

  async function importPdf(file: File) {
    const pdfjsLib = await import('pdfjs-dist')
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
    pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl
    const buf = await file.arrayBuffer()
    const pdf = await pdfjsLib.getDocument({ data: buf }).promise
    const pages: Page[] = []
    for (let i = 1; i <= pdf.numPages; i++) {
      const pg = await pdf.getPage(i)
      const base = pg.getViewport({ scale: 1 })
      const scale = A4.w / base.width
      const vp = pg.getViewport({ scale: scale * 1.6 })
      const c = document.createElement('canvas')
      c.width = Math.round(vp.width)
      c.height = Math.round(vp.height)
      const ctx = c.getContext('2d')!
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, c.width, c.height)
      await pg.render({ canvasContext: ctx, canvas: c, viewport: vp }).promise
      const page = newPage(Math.round(base.width * scale), Math.round(base.height * scale))
      page.bg = c.toDataURL('image/jpeg', 0.88)
      pages.push(page)
      if (i % 5 === 0) await new Promise(r => setTimeout(r, 30)) // yield
    }
    dispatch({ type: 'IMPORT_PAGES', pages })
    setTimeout(() => {
      const first = pages[0]
      if (first) document.querySelector(`[data-page="${first.id}"]`)?.scrollIntoView({ behavior: 'smooth' })
    }, 120)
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
      const images = await ensureImages(state.doc.pages)
      if (kind === 'png') {
        const page = state.doc.pages.find(p => p.id === state.currentPageId) ?? state.doc.pages[0]
        downloadDataUrl(exportPageDataURL(page, state.doc.elems, images, 2), `${state.doc.name || 'markup'}-${page.id}.png`)
      } else if (kind === 'pdf') {
        downloadBlob(await buildPdf(state.doc, images), `${state.doc.name || 'markup'}.pdf`)
      } else if (kind === 'markup') {
        const blob = new Blob([JSON.stringify({ app: 'markup-web', version: 1, doc: state.doc })], { type: 'application/json' })
        downloadBlob(blob, `${state.doc.name || 'markup'}.markup.json`)
      }
    }
    const onImportFile = () => fileRef.current?.click()
    window.addEventListener('markup-import-image', onImage)
    window.addEventListener('markup-import-pdf', onPdf)
    window.addEventListener('markup-export', e => { void onExport(e) })
    window.addEventListener('markup-import-file', onImportFile)
    return () => {
      window.removeEventListener('markup-import-image', onImage)
      window.removeEventListener('markup-import-pdf', onPdf)
      window.removeEventListener('markup-export', onExport as EventListener)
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
          f.text().then(txt => {
            try {
              const parsed = JSON.parse(txt)
              const doc = parsed.doc ?? parsed
              if (doc?.pages?.length) {
                clearDoc()
                dispatch({ type: 'LOAD_DOC', doc })
              }
            } catch { /* invalid file */ }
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

  // ctrl+wheel zoom
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) {
        e.preventDefault()
        dispatch({ type: 'SET_ZOOM', zoom: state.zoom * (e.deltaY < 0 ? 1.08 : 0.93) })
      }
    }
    window.addEventListener('wheel', onWheel, { passive: false })
    return () => window.removeEventListener('wheel', onWheel)
  }, [state.zoom, dispatch])

  const pages = useMemo(() => state.doc.pages, [state.doc.pages])

  return (
    <div className="app">
      <TopBar pagesOpen={pagesOpen} onTogglePages={() => setPagesOpen(v => !v)} />
      <PagesRail open={pagesOpen} />
      <div className="viewport">
        <div className="pages-flow">
          {pages.map(p => (
            <PageView key={p.id} page={p} active={p.id === state.currentPageId} />
          ))}
        </div>
      </div>
      <FontBar />
      <Palette />
      {state.modal === 'stickers' && <StickerSheet />}
      {state.modal === 'signatures' && <SignatureSheet />}
      <input
        ref={fileRef} type="file" accept=".json,application/json" hidden
        onChange={e => {
          const f = e.target.files?.[0]
          if (f) {
            f.text().then(txt => {
              try {
                const parsed = JSON.parse(txt)
                const doc = parsed.doc ?? parsed
                if (doc?.pages?.length) {
                  clearStrokeCache()
                  dispatch({ type: 'LOAD_DOC', doc })
                }
              } catch { /* invalid */ }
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

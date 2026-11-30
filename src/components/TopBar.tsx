import { useEffect, useRef, useState } from 'react'
import { useStore } from '../state/store'
import { ChevronRightIcon, DocIcon, PagesIcon, PhotoIcon, RedoIcon, ShareIcon, UndoIcon, FolderIcon, TouchIcon, PenTipIcon, SunIcon, MoonIcon, AutoThemeIcon } from './icons'
import { getThemePref, cycleThemePref, type ThemePref } from '../lib/theme'

export function TopBar({ pagesOpen, onTogglePages }: { pagesOpen: boolean; onTogglePages: () => void }) {
  const { state, dispatch } = useStore()
  const [exportOpen, setExportOpen] = useState(false)
  const [themePref, setThemePref] = useState<ThemePref>(() => getThemePref())
  const [pillVisible, setPillVisible] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const pdfRef = useRef<HTMLInputElement>(null)

  // show the touch/pencil badge briefly whenever the input type changes
  useEffect(() => {
    if (!state.lastInput) return
    setPillVisible(true)
    const t = setTimeout(() => setPillVisible(false), 2300)
    return () => clearTimeout(t)
  }, [state.lastInput, state.lastInputAt])

  return (
    <>
    <div className="topbar">
      <button className="topbar-btn" title="Documents (Files)" onClick={() => { window.location.hash = '#/files' }} aria-label="Back to documents">
        <FolderIcon size={17} />
      </button>
      <button className={'topbar-btn' + (pagesOpen ? ' on' : '')} title="Pages" onClick={onTogglePages}>
        <PagesIcon size={17} />
      </button>
      <button
        className="topbar-btn"
        title={themePref === 'system' ? 'Appearance: System (tap for Dark)' : themePref === 'dark' ? 'Appearance: Dark (tap for Light)' : 'Appearance: Light (tap for System)'}
        aria-label="Cycle appearance: system, dark, light"
        onClick={() => setThemePref(cycleThemePref())}
      >
        {themePref === 'system' ? <AutoThemeIcon size={17} /> : themePref === 'dark' ? <MoonIcon size={17} /> : <SunIcon size={17} />}
      </button>
      <button className="topbar-btn" title="Import image (photo markup)" onClick={() => fileRef.current?.click()}>
        <PhotoIcon size={17} />
      </button>
      <button className="topbar-btn" title="Import PDF (annotate pages)" onClick={() => pdfRef.current?.click()}>
        <DocIcon size={17} />
      </button>

      <span className="topbar-sep" />

      <input
        className="doc-title"
        value={state.doc.name}
        onChange={e => dispatch({ type: 'SET_NAME', name: e.target.value })}
        spellCheck={false}
        aria-label="Document name"
      />

      <span className="topbar-sep" />

      <button className="topbar-btn" disabled={!state.past.length} onClick={() => dispatch({ type: 'UNDO' })} title="Undo">
        <UndoIcon size={17} />
      </button>
      <button className="topbar-btn" disabled={!state.future.length} onClick={() => dispatch({ type: 'REDO' })} title="Redo">
        <RedoIcon size={17} />
      </button>

      <div className="topbar-export">
        <button
          className={'topbar-btn' + (exportOpen ? ' on' : '')}
          onClick={() => setExportOpen(v => !v)}
          title="Share / Export"
        >
          <ShareIcon size={17} />
        </button>
        {exportOpen && (
          <div className="menu export-menu">
            <button className="menu-row" onClick={() => { window.dispatchEvent(new CustomEvent('markup-export', { detail: { kind: 'png' } })); setExportOpen(false) }}>
              <span>Export PNG — This Page</span>
            </button>
            <button className="menu-row" onClick={() => { window.dispatchEvent(new CustomEvent('markup-export', { detail: { kind: 'pdf' } })); setExportOpen(false) }}>
              <span>Export PDF — All Pages</span>
            </button>
            <button className="menu-row" onClick={() => { window.dispatchEvent(new CustomEvent('markup-export', { detail: { kind: 'markup' } })); setExportOpen(false) }}>
              <span>Export .markup File</span>
            </button>
            <button className="menu-row" onClick={() => { window.dispatchEvent(new CustomEvent('markup-import-file')); setExportOpen(false) }}>
              <span>Import .markup File</span>
            </button>
          </div>
        )}
      </div>

      <input
        ref={fileRef} type="file" accept="image/*" multiple hidden
        onChange={e => {
          const files = Array.from(e.target.files ?? [])
          files.forEach(f => window.dispatchEvent(new CustomEvent('markup-import-image', { detail: { file: f } })))
          e.target.value = ''
        }}
      />
      <input
        ref={pdfRef} type="file" accept="application/pdf" hidden
        onChange={e => {
          const f = e.target.files?.[0]
          if (f) window.dispatchEvent(new CustomEvent('markup-import-pdf', { detail: { file: f } }))
          e.target.value = ''
        }}
      />
    </div>
    {pillVisible && state.lastInput && (
      <div className={'input-pill ' + state.lastInput} role="status" aria-live="polite">
        {state.lastInput === 'touch' && <TouchIcon size={14} />}
        {state.lastInput === 'pen' && <PenTipIcon size={14} />}
        {state.lastInput === 'mouse' && <TouchIcon size={14} />}
        <span>
          {state.lastInput === 'touch' ? 'Touch drawing' : state.lastInput === 'pen' ? 'Pencil' : 'Mouse'}
        </span>
        <span className="input-pill-dot" />
      </div>
    )}
    </>
  )
}

// ── Pages rail (thumbnails) ──────────────────────────────────────────────────

export function PagesRail({ open }: { open: boolean }) {
  const { state, dispatch } = useStore()
  if (!open) return null
  return (
    <div className="pages-rail">
      {state.doc.pages.map((p, i) => {
        const isCurrent = p.id === state.currentPageId
        return (
          <div key={p.id} className={'page-thumb' + (isCurrent ? ' on' : '')}>
            <button
              className="thumb-btn"
              title={`Page ${i + 1}`}
              onClick={() => {
                dispatch({ type: 'SET_CURRENT_PAGE', id: p.id })
                document.querySelector(`[data-page="${p.id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
              }}
            >
              <ThumbCanvas page={p} />
              <span className="thumb-num">{i + 1}</span>
            </button>
            {state.doc.pages.length > 1 && (
              <button className="thumb-del" title="Delete page" onClick={() => dispatch({ type: 'DELETE_PAGE', id: p.id })}>✕</button>
            )}
          </div>
        )
      })}
      <button className="page-add" title="Add page" onClick={() => dispatch({ type: 'ADD_PAGE' })}>
        <ChevronRightIcon size={0} />
        <span>＋</span>
      </button>
    </div>
  )
}

import { useMemo } from 'react'
import { composePage } from '../lib/render'
import { bgSrc, loadImage } from '../lib/assets'
import { renderThumb } from '../lib/pdfback'
import type { Elem, Page } from '../types'

// Thumbnails compose one per frame through this queue: opening the rail on a
// 60-page PDF must not fire 60 full-resolution image decodes at once (that
// alone can OOM a memory-constrained tab). Composing progressively also keeps
// scrolling smooth while the rail fills.
const thumbQueue: Array<() => void> = []
let thumbPumping = false
function scheduleThumb(fn: () => void) {
  thumbQueue.push(fn)
  if (thumbPumping) return
  thumbPumping = true
  const step = () => {
    const job = thumbQueue.shift()
    if (!job) { thumbPumping = false; return }
    job()
    requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}

function ThumbCanvas({ page }: { page: Page }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const { state } = useStore()
  const elems = useMemo(() => state.doc.elems.filter(e => e.page === page.id), [state.doc.elems, page.id]) as Elem[]
  const srcs = useMemo(() => [bgSrc(page.bg), ...elems.filter(e => e.kind === 'image' || e.kind === 'signature').map(e => (e as { src: string }).src)].filter(Boolean) as string[], [page.bg, elems])

  useEffect(() => {
    let alive = false
    scheduleThumb(() => { alive = true })
    return () => { alive = false }
  }, [])

  useEffect(() => {
    let alive = true
    scheduleThumb(async () => {
      const c = ref.current
      if (!alive || !c) return
      // lazily-backed PDF page: render the thumbnail straight from the source
      if (!page.bg && page.pdfPage != null && (await renderThumb(page.pdfPage, c, 150))) return
      const pairs = await Promise.all(srcs.map(async s => [s, await loadImage(s)] as const))
      if (!alive || !ref.current) return
      const images = new Map<string, HTMLImageElement>()
      for (const [s, img] of pairs) if (img) images.set(s, img)
      const scale = 150 / page.w
      composePage(c, page, elems, { scale, images })
    })
    return () => { alive = false }
  }, [page, elems, srcs])

  return <canvas ref={ref} className="thumb-canvas" style={{ width: 84, height: (84 * page.h) / page.w }} />
}

import { useRef, useState } from 'react'
import { useStore } from '../state/store'
import { ChevronRightIcon, DocIcon, PagesIcon, PhotoIcon, RedoIcon, ShareIcon, UndoIcon } from './icons'

export function TopBar({ pagesOpen, onTogglePages }: { pagesOpen: boolean; onTogglePages: () => void }) {
  const { state, dispatch } = useStore()
  const [exportOpen, setExportOpen] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const pdfRef = useRef<HTMLInputElement>(null)

  return (
    <div className="topbar">
      <button className={'topbar-btn' + (pagesOpen ? ' on' : '')} title="Pages" onClick={onTogglePages}>
        <PagesIcon size={17} />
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

import { useEffect, useMemo } from 'react'
import { composePage } from '../lib/render'
import { useImages } from '../lib/assets'
import type { Elem, Page } from '../types'

function ThumbCanvas({ page }: { page: Page }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const { state } = useStore()
  const elems = useMemo(() => state.doc.elems.filter(e => e.page === page.id), [state.doc.elems, page.id]) as Elem[]
  const srcs = useMemo(() => [page.bg, ...elems.filter(e => e.kind === 'image' || e.kind === 'signature').map(e => (e as { src: string }).src)].filter(Boolean) as string[], [page.bg, elems])
  const images = useImages(srcs)

  useEffect(() => {
    const c = ref.current
    if (!c) return
    const scale = 150 / page.w
    composePage(c, page, elems, { scale, images })
  }, [page, elems, images])

  return <canvas ref={ref} className="thumb-canvas" style={{ width: 84, height: (84 * page.h) / page.w }} />
}

import { useEffect, useRef, useState } from 'react'
import { useStore } from '../state/store'
import type { Elem, LoupeObj, ShapeKind, ShapeObj, StickerObj, TextObj } from '../types'
import { uid } from '../lib/geometry'
import { saveSignatures } from '../lib/storage'
import {
  ChevronRightIcon, LoupeIcon, ShapeIcon, SignatureIcon, StickerIcon, TextIcon, TrashIcon, XIcon,
} from './icons'
import { ShapeGlyph } from './icons'

const SHAPE_KINDS: ShapeKind[] = [
  'line', 'arrow', 'arc', 'polyline90', 'rect', 'ellipse',
  'triangle', 'pentagon', 'star', 'heart', 'cloud', 'bubble',
]

const STICKER_SETS: Array<{ name: string; items: string[] }> = [
  { name: 'Shapes', items: ['⭐️', '❤️', '🔥', '✨', '💫', '☑️', '✔️', '❌', '❗️', '❓', '💤', '🔊', '❝', '❞', '🅧', '⭕️', '🅰️', '🆗'] },
  { name: 'Faces', items: ['😀', '😂', '😍', '🤩', '😎', '🤔', '😅', '🥳', '😴', '🤯', '😇', '🙃', '😜', '😭', '😡', '🫡', '🤫', '👀'] },
  { name: 'Work', items: ['📌', '📎', '✏️', '📝', '📊', '📈', '📅', '🗂', '💡', '🔍', '🔐', '⏰', '📞', '✉️', '🏷', '🧷', '📐', '🗑'] },
  { name: 'Life', items: ['🌿', '🌸', '🍀', '🍎', '☕️', '🍕', '🎈', '🎁', '🚀', '🌈', '☀️', '🌙', '⚽️', '🎧', '🎸', '🐶', '🐱', '🦋'] },
]

interface Props {
  onClose: () => void
}

export function AddMenu({ onClose }: Props) {
  const { state, dispatch } = useStore()
  const [shapesOpen, setShapesOpen] = useState(false)

  const page = state.doc.pages.find(p => p.id === state.currentPageId) ?? state.doc.pages[0]

  const addObj = (obj: Elem) => {
    dispatch({ type: 'ADD_OBJ', obj })
    dispatch({ type: 'SET_SELECTION', selection: { type: 'obj', id: obj.id } })
    onClose()
  }

  const addText = () => {
    const now = Date.now()
    const obj: TextObj = {
      id: uid(), kind: 'text', page: page.id,
      x: page.w / 2 - 120, y: page.h / 2 - 40, w: 240, h: 58, rot: 0, createdAt: now,
      text: '', font: 'system-ui, -apple-system, "Segoe UI", sans-serif',
      fontSize: 36, color: state.color, bold: false, italic: false, underline: false, align: 'left',
    }
    dispatch({ type: 'ADD_OBJ', obj })
    dispatch({ type: 'SET_EDITING_TEXT', id: obj.id })
    onClose()
  }

  const addShape = (shape: ShapeKind) => {
    const now = Date.now()
    const obj: ShapeObj = {
      id: uid(), kind: 'shape', page: page.id,
      x: page.w / 2 - 150, y: page.h / 2 - 110, w: 300, h: 220, rot: 0, createdAt: now,
      shape, stroke: state.color, strokeWidth: 4, fill: null, opacity: 1,
    }
    addObj(obj)
  }

  const addLoupe = () => {
    const now = Date.now()
    const obj: LoupeObj = {
      id: uid(), kind: 'loupe', page: page.id,
      x: page.w / 2 - 90, y: page.h / 2 - 90, w: 180, h: 180, rot: 0, createdAt: now,
      zoom: 2,
    }
    addObj(obj)
  }

  return (
    <div className="menu add-menu">
      <button className="menu-row" onClick={() => { dispatch({ type: 'SET_MODAL', modal: 'stickers' }); onClose() }}>
        <StickerIcon size={18} />
        <span>Add Sticker</span>
      </button>
      <button className="menu-row" onClick={addText}>
        <TextIcon size={18} />
        <span>Add Text</span>
      </button>
      <button className="menu-row" onClick={() => { dispatch({ type: 'SET_MODAL', modal: 'signatures' }); onClose() }}>
        <SignatureIcon size={18} />
        <span>Add Signature</span>
      </button>
      <button className="menu-row" onClick={() => setShapesOpen(v => !v)}>
        <ShapeIcon size={18} />
        <span>Add Shape</span>
        <ChevronRightIcon size={14} className={'chev' + (shapesOpen ? ' open' : '')} />
      </button>
      {shapesOpen && (
        <div className="shape-grid">
          {SHAPE_KINDS.map(k => (
            <button key={k} className="shape-cell" title={k} onClick={() => addShape(k)}>
              <ShapeGlyph kind={k} size={22} />
            </button>
          ))}
        </div>
      )}
      <button className="menu-row" onClick={addLoupe}>
        <LoupeIcon size={18} />
        <span>Add Loupe</span>
      </button>
    </div>
  )
}

// ── Sticker sheet ────────────────────────────────────────────────────────────

export function StickerSheet() {
  const { state, dispatch } = useStore()
  const [set, setSet] = useState(0)
  const page = state.doc.pages.find(p => p.id === state.currentPageId) ?? state.doc.pages[0]

  const insert = (glyph: string) => {
    const obj: StickerObj = {
      id: uid(), kind: 'sticker', page: page.id,
      x: page.w / 2 - 70, y: page.h / 2 - 70, w: 140, h: 140, rot: 0, createdAt: Date.now(),
      glyph,
    }
    dispatch({ type: 'ADD_OBJ', obj })
    dispatch({ type: 'SET_SELECTION', selection: { type: 'obj', id: obj.id } })
    dispatch({ type: 'SET_MODAL', modal: null })
  }

  return (
    <div className="modal-backdrop" onPointerDown={() => dispatch({ type: 'SET_MODAL', modal: null })}>
      <div className="sheet" onPointerDown={e => e.stopPropagation()}>
        <div className="sheet-head">
          <span className="sheet-title">Stickers</span>
          <button className="sheet-close" onClick={() => dispatch({ type: 'SET_MODAL', modal: null })}><XIcon size={16} /></button>
        </div>
        <div className="sheet-tabs">
          {STICKER_SETS.map((s, i) => (
            <button key={s.name} className={i === set ? 'on' : ''} onClick={() => setSet(i)}>{s.name}</button>
          ))}
        </div>
        <div className="sticker-grid">
          {STICKER_SETS[set].items.map(g => (
            <button key={g} className="sticker-cell" onClick={() => insert(g)}>{g}</button>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Signature sheet + drawing pad ────────────────────────────────────────────

export function SignatureSheet() {
  const { state, dispatch } = useStore()
  const [drawing, setDrawing] = useState(false)
  const page = state.doc.pages.find(p => p.id === state.currentPageId) ?? state.doc.pages[0]

  const insert = (src: string) => {
    const img = new Image()
    img.onload = () => {
      const w = Math.min(320, img.naturalWidth)
      const h = (img.naturalHeight / img.naturalWidth) * w
      const obj = {
        id: uid(), kind: 'signature', page: page.id,
        x: page.w / 2 - w / 2, y: page.h / 2 - h / 2, w, h, rot: 0, createdAt: Date.now(),
        src,
      }
      dispatch({ type: 'ADD_OBJ', obj: obj as never })
      dispatch({ type: 'SET_SELECTION', selection: { type: 'obj', id: obj.id } })
      dispatch({ type: 'SET_MODAL', modal: null })
    }
    img.src = src
  }

  const remove = (i: number) => {
    const next = state.signatures.filter((_, idx) => idx !== i)
    saveSignatures(next)
    dispatch({ type: 'SET_SIGNATURES', signatures: next })
  }

  return (
    <div className="modal-backdrop" onPointerDown={() => dispatch({ type: 'SET_MODAL', modal: null })}>
      <div className="sheet" onPointerDown={e => e.stopPropagation()}>
        <div className="sheet-head">
          <span className="sheet-title">{drawing ? 'New Signature' : 'Signatures'}</span>
          <button className="sheet-close" onClick={() => dispatch({ type: 'SET_MODAL', modal: null })}><XIcon size={16} /></button>
        </div>
        {!drawing ? (
          <>
            <div className="sig-list">
              {state.signatures.map((src, i) => (
                <div className="sig-item" key={i}>
                  <button className="sig-img" onClick={() => insert(src)}>
                    <img src={src} alt="signature" />
                  </button>
                  <button className="sig-del" onClick={() => remove(i)}><TrashIcon size={13} /></button>
                </div>
              ))}
              {!state.signatures.length && <div className="sig-empty">No saved signatures yet</div>}
            </div>
            <button className="sheet-primary" onClick={() => setDrawing(true)}>Create New Signature</button>
          </>
        ) : (
          <SigPad
            onCancel={() => setDrawing(false)}
            onSave={dataUrl => {
              const next = [...state.signatures, dataUrl].slice(-3)
              saveSignatures(next)
              dispatch({ type: 'SET_SIGNATURES', signatures: next })
              insert(dataUrl)
            }}
          />
        )}
      </div>
    </div>
  )
}

function SigPad({ onSave, onCancel }: { onSave: (dataUrl: string) => void; onCancel: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const ptsRef = useRef<Array<{ x: number; y: number }>[]>([])
  const curRef = useRef<Array<{ x: number; y: number }> | null>(null)
  const [empty, setEmpty] = useState(true)

  const repaint = () => {
    const c = ref.current!
    const ctx = c.getContext('2d')!
    ctx.setTransform(2, 0, 0, 2, 0, 0)
    ctx.clearRect(0, 0, c.width / 2, c.height / 2)
    ctx.strokeStyle = '#1d1d1f'
    ctx.lineWidth = 4.5
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (const line of ptsRef.current) {
      ctx.beginPath()
      line.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)))
      ctx.stroke()
    }
  }

  const pos = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect()
    return { x: (e.clientX - r.left) * 2, y: (e.clientY - r.top) * 2 }
  }

  return (
    <>
      <div className="sig-pad-wrap">
        <canvas
          ref={ref} width={960} height={440}
          className="sig-pad"
          onPointerDown={e => {
            try { (e.target as HTMLElement).setPointerCapture(e.pointerId) } catch { /* noop */ }
            curRef.current = [pos(e)]
            ptsRef.current.push(curRef.current)
            setEmpty(false)
            repaint()
          }}
          onPointerMove={e => {
            if (!curRef.current) return
            curRef.current.push(pos(e))
            repaint()
          }}
          onPointerUp={() => { curRef.current = null }}
        />
        <span className="sig-hint">Sign above the line</span>
      </div>
      <div className="sheet-actions">
        <button className="sheet-btn" onClick={() => { ptsRef.current = []; setEmpty(true); repaint() }}>Clear</button>
        <button className="sheet-btn" onClick={onCancel}>Cancel</button>
        <button className="sheet-primary" disabled={empty} onClick={() => {
          const c = ref.current!
          const ctx = c.getContext('2d')!
          const data = ctx.getImageData(0, 0, c.width, c.height)
          // trim to ink bounds
          let minX = c.width, minY = c.height, maxX = 0, maxY = 0
          for (let y = 0; y < c.height; y++) {
            for (let x = 0; x < c.width; x++) {
              if (data.data[(y * c.width + x) * 4 + 3] > 10) {
                if (x < minX) minX = x
                if (x > maxX) maxX = x
                if (y < minY) minY = y
                if (y > maxY) maxY = y
              }
            }
          }
          const pad = 14
          const w = maxX - minX + pad * 2, h = maxY - minY + pad * 2
          const out = document.createElement('canvas')
          out.width = w
          out.height = h
          out.getContext('2d')!.drawImage(c, minX - pad, minY - pad, w, h, 0, 0, w, h)
          onSave(out.toDataURL('image/png'))
        }}>Done</button>
      </div>
    </>
  )
}

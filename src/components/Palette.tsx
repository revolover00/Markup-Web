import { useRef, useState } from 'react'
import { useStore, INITIAL_TOOL_SETTINGS } from '../state/store'
import type { ActiveTool, Edge } from '../state/store'
import type { DrawToolId, ToolId } from '../types'
import { FAVORITES } from '../lib/colors'
import { ToolArt, DotsIcon, PlusIcon, UndoIcon, RedoIcon, MarkupGlyphIcon, CheckIcon, TrashIcon } from './icons'
import { ColorPopover } from './ColorPopover'
import { AddMenu } from './AddMenu'
import { FONTS } from './TextEditor'

// Official iPadOS 26 Markup order: Pen, Mono line, Marker, Reed pen,
// Eraser, Lasso, Ruler, Pencil — then colours, Add, More.
const PALETTE_ORDER: ToolId[] = [
  'pen', 'monoline', 'marker', 'reed',
  'eraser', 'lasso', 'ruler', 'pencil',
]

const WEIGHTS = [0.55, 1, 1.7]
const DOT_PX = [5, 8, 13]

export function Palette() {
  const { state, dispatch } = useStore()
  const [popover, setPopover] = useState<'none' | 'add' | 'more' | 'colors'>('none')
  const [expanded, setExpanded] = useState(false)
  const dragRef = useRef<{ x: number; y: number; moved: boolean } | null>(null)
  const rafRef = useRef(false)

  const edge = state.palettePos.edge
  const offset = state.palettePos.offset
  const vertical = edge === 'left' || edge === 'right'
  const editingText = !!state.editingTextId

  const closeAll = () => setPopover('none')

  // ── drag to move between edges (like Markup on iPad) ──
  // The drag starts anywhere on the capsule — even over a tool button. A
  // press that never moves still fires the button's click; movement beyond
  // the threshold is treated as a palette drag instead.
  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('.pal-pop')) return
    dragRef.current = { x: e.clientX, y: e.clientY, moved: false }
  }
  const onPointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current
    if (!d || rafRef.current) return
    const dx = e.clientX - d.x, dy = e.clientY - d.y
    if (!d.moved && Math.hypot(dx, dy) < 10) return
    if (!d.moved) {
      // drag intent confirmed — capture the pointer so moves keep arriving
      // even when the cursor leaves the capsule (clicks stay unaffected)
      try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId) } catch { /* noop */ }
    }
    d.moved = true
    rafRef.current = true
    requestAnimationFrame(() => {
      rafRef.current = false
      const vw = window.innerWidth, vh = window.innerHeight
      const dl = e.clientX, dr = vw - e.clientX, dt = e.clientY, db = vh - e.clientY
      const min = Math.min(dl, dr, dt, db)
      let nextEdge: Edge
      if (min === db) nextEdge = 'bottom'
      else if (min === dt) nextEdge = 'top'
      else if (min === dl) nextEdge = 'left'
      else nextEdge = 'right'
      const margin = 190
      const offsetNext = (nextEdge === 'bottom' || nextEdge === 'top')
        ? Math.max(-(vw / 2 - margin), Math.min(vw / 2 - margin, e.clientX - vw / 2))
        : Math.max(-(vh / 2 - margin), Math.min(vh / 2 - margin, e.clientY - vh / 2))
      dispatch({ type: 'SET_PALETTE_POS', pos: { edge: nextEdge, offset: offsetNext } })
    })
  }
  const onPointerUp = () => {
    const d = dragRef.current
    dragRef.current = null
    if (d && !d.moved && state.minimized) dispatch({ type: 'SET_MINIMIZED', value: false })
  }

  if (state.minimized) {
    return (
      <div
        className={`pal-min pal-min-${edge}`}
        style={edge === 'bottom' || edge === 'top'
          ? { left: `calc(50% + ${offset}px)`, transform: 'translateX(-50%)' }
          : { top: `calc(50% + ${offset}px)`, transform: 'translateY(-50%)' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        title="Markup — tap to open, drag to move"
      >
        <MarkupGlyphIcon size={26} />
      </div>
    )
  }

  const toolClick = (tool: ToolId) => {
    setPopover('none')
    if (tool === 'ruler') {
      dispatch({ type: 'TOGGLE_RULER' })
      setExpanded(false)
      return
    }
    if (state.activeTool === (tool as ActiveTool)) {
      if (tool !== 'lasso') setExpanded(x => !x)
      return
    }
    dispatch({ type: 'SET_TOOL', tool: tool as ActiveTool })
    setExpanded(false)
  }

  const at = state.activeTool
  const isDraw = !['eraser', 'lasso'].includes(at)
  const settings = state.toolSettings[at as DrawToolId]
  const base = INITIAL_TOOL_SETTINGS[at as DrawToolId]?.size ?? 5
  const showSub = (expanded && (isDraw || at === 'eraser')) || !!shapeSelection(state)

  // colour dot selection ring colour = the dot's own colour (iPad behaviour)
  const colorIsFavorite = [...FAVORITES, ...state.favorites].some(
    c => c.toLowerCase() === state.color.toLowerCase(),
  )
  const currentFav = colorIsFavorite
    ? [...FAVORITES, ...state.favorites].find(c => c.toLowerCase() === state.color.toLowerCase())!
    : null

  return (
    <div
      className={`pal pal-${edge}`}
      style={edge === 'bottom' || edge === 'top'
        ? { [edge]: 18, left: `calc(50% + ${offset}px)`, transform: 'translateX(-50%)' }
        : { [edge]: 18, top: `calc(50% + ${offset}px)`, transform: 'translateY(-50%)' }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
    >
      {showSub && (
        <SubCapsule
          onClose={() => setExpanded(false)}
          onColorClick={() => setPopover(p => (p === 'colors' ? 'none' : 'colors'))}
        />
      )}

      <div className="pal-row">
        <button
          className="pal-circle" disabled={!state.past.length} title="Undo"
          onClick={() => dispatch({ type: 'UNDO' })}
        >
          <UndoIcon size={17} />
        </button>
        <button
          className="pal-circle" disabled={!state.future.length} title="Redo"
          onClick={() => dispatch({ type: 'REDO' })}
        >
          <RedoIcon size={17} />
        </button>

        {editingText ? (
          <>
            <span className="pal-sep" />
            <FontControls />
          </>
        ) : (
          <>
            <span className="pal-sep" />
            {PALETTE_ORDER.map(tool => {
              const active = tool === 'ruler' ? state.rulerOn : state.activeTool === tool
              // opacity badge only on the selected tool (like the system palette)
              const tSettings = active ? state.toolSettings[tool as DrawToolId] : undefined
              const opBadge = tSettings ? (tSettings.opacity >= 0.995 ? 'A' : String(Math.round(tSettings.opacity * 100))) : null
              return (
                <button
                  key={tool}
                  className={
                    'pal-tool' +
                    (active ? ' on' : '') +
                    (tool === 'lasso' && state.selection.type !== 'none' ? ' sel' : '')
                  }
                  title={TOOL_LABELS[tool]}
                  onClick={() => toolClick(tool)}
                >
                  <ToolArt tool={tool} />
                  {opBadge && <span className="pal-tool-badge">{opBadge}</span>}
                </button>
              )
            })}
            <span className="pal-sep" />
            <span className="pal-anchor pal-anchor-wide">
              <div className="pal-colors">
              {[...FAVORITES, ...state.favorites].slice(0, 5).map(c => (
                <button
                  key={c}
                  className={'pal-color' + (state.color.toLowerCase() === c.toLowerCase() ? ' on' : '')}
                  style={{
                    background: c,
                    boxShadow: state.color.toLowerCase() === c.toLowerCase()
                      ? `0 0 0 2px #ffffff, 0 0 0 4px ${c}`
                      : 'inset 0 0 0 1px rgba(0,0,0,0.12), 0 1px 2px rgba(0,0,0,0.14)',
                  }}
                  title={c}
                  onClick={() => {
                    setPopover('none')
                    setExpanded(false)
                    dispatch({ type: 'SET_COLOR', color: c })
                  }}
                />
              ))}
              <button
                className="pal-color rainbow"
                title="Colours"
                onClick={() => setPopover(p => (p === 'colors' ? 'none' : 'colors'))}
              />
              </div>
              {popover === 'colors' && (
                <div className="pal-pop">
                  <ColorPopover target={shapeSelection(state) ? 'shapeStroke' : 'tool'} onClose={closeAll} />
                </div>
              )}
            </span>
            <span className="pal-sep" />
            <span className="pal-anchor">
              <button
                className={'pal-circle' + (popover === 'add' ? ' on' : '')}
                title="Add"
                onClick={() => setPopover(p => (p === 'add' ? 'none' : 'add'))}
              >
                <PlusIcon size={18} />
              </button>
              {popover === 'add' && (
                <div className="pal-pop">
                  <AddMenu onClose={closeAll} />
                </div>
              )}
            </span>
            <span className="pal-anchor">
              <button
                className={'pal-circle' + (popover === 'more' ? ' on' : '')}
                title="More"
                onClick={() => setPopover(p => (p === 'more' ? 'none' : 'more'))}
              >
                <DotsIcon size={18} />
              </button>
              {popover === 'more' && (
                <div className="pal-pop">
                  <MoreMenu onClose={closeAll} />
                </div>
              )}
            </span>
          </>
        )}
      </div>

    </div>
  )
}

function shapeSelection(state: { selection: ReturnType<typeof useStore>['state']['selection']; doc: { elems: Array<{ id: string; kind: string }> } }) {
  if (state.selection.type !== 'obj') return null
  const selId: string = state.selection.id
  const o = state.doc.elems.find(e2 => e2.id === selId)
  return o && o.kind === 'shape' ? o : null
}

// ── Secondary capsule: weights / opacity / eraser modes / shape options ─────

function SubCapsule({ onClose, onColorClick }: { onClose: () => void; onColorClick: () => void }) {
  const { state, dispatch } = useStore()
  const at = state.activeTool
  const isDraw = !['eraser', 'lasso'].includes(at)
  const shape = shapeSelection(state) as { id: string; stroke: string; strokeWidth: number; fill: string | null; opacity: number } | null
  const settings = state.toolSettings[at as DrawToolId]
  const base = INITIAL_TOOL_SETTINGS[at as DrawToolId]?.size ?? 5

  return (
    <div className="pal-sub">
      {shape ? (
        <>
          <button className="pal-color on" style={{ background: shape.stroke }} onClick={onColorClick} title="Border colour" />
          {[2, 4, 8].map(w => (
            <button
              key={w}
              className={'pal-weight' + (Math.abs(shape.strokeWidth - w) < 0.4 ? ' on' : '')}
              onClick={() => dispatch({ type: 'UPDATE_OBJ', id: shape.id, patch: { strokeWidth: w } })}
            >
              <span className="pal-weightdot" style={{ width: DOT_PX[[2, 4, 8].indexOf(w)], height: DOT_PX[[2, 4, 8].indexOf(w)] }} />
            </button>
          ))}
          <span className="pal-sep" />
          <button
            className={'pal-seg' + (shape.fill ? ' on' : '')}
            onClick={() => dispatch({ type: 'UPDATE_OBJ', id: shape.id, patch: { fill: shape.fill ? null : shape.stroke } })}
            title="Fill with border colour"
          >
            {shape.fill ? 'Filled' : 'No Fill'}
          </button>
          <OpacitySlider
            value={shape.opacity}
            color={shape.stroke}
            onChange={v => dispatch({ type: 'UPDATE_OBJ', id: shape.id, patch: { opacity: v } })}
          />
        </>
      ) : isDraw ? (
        <>
          {WEIGHTS.map((w, i) => (
            <button
              key={w}
              className={'pal-weight' + (Math.abs(settings.size - w * base) < 0.4 ? ' on' : '')}
              onClick={() => dispatch({ type: 'SET_TOOL_SETTINGS', tool: at as DrawToolId, patch: { size: Math.round(w * base * 10) / 10 } })}
            >
              <span className="pal-weightdot" style={{ width: DOT_PX[i], height: DOT_PX[i] }} />
            </button>
          ))}
          <span className="pal-sep" />
          <OpacitySlider
            value={settings.opacity}
            color={state.color}
            onChange={v => dispatch({ type: 'SET_TOOL_SETTINGS', tool: at as DrawToolId, patch: { opacity: v } })}
          />
        </>
      ) : (
        <>
          <button
            className={'pal-seg' + (state.eraser.mode === 'pixel' ? ' on' : '')}
            onClick={() => dispatch({ type: 'SET_ERASER', patch: { mode: 'pixel' } })}
          >
            Pixel Eraser
          </button>
          <button
            className={'pal-seg' + (state.eraser.mode === 'object' ? ' on' : '')}
            onClick={() => dispatch({ type: 'SET_ERASER', patch: { mode: 'object' } })}
          >
            Object Eraser
          </button>
          <span className="pal-sep" />
          <input
            className="pal-slider"
            type="range" min={8} max={80}
            value={state.eraser.size}
            onChange={e => dispatch({ type: 'SET_ERASER', patch: { size: Number(e.target.value) } })}
          />
        </>
      )}
      <span className="pal-sep" />
      <button className="pal-circle sm" onClick={onClose} title="Close">
        <CheckIcon size={15} />
      </button>
    </div>
  )
}

function OpacitySlider({ value, color, onChange }: { value: number; color: string; onChange: (v: number) => void }) {
  const pct = Math.round(value * 100)
  return (
    <>
      <span className="pal-slider-label">{pct}%</span>
      <input
        className="pal-slider"
        type="range" min={5} max={100} value={pct}
        style={{ background: `linear-gradient(to right, ${color} ${pct}%, rgba(120,120,128,0.22) ${pct}%)` }}
        onChange={e => onChange(Number(e.target.value) / 100)}
      />
    </>
  )
}

// ── Font controls (replace the tools while a text box is being edited) ──────

function FontControls() {
  const { state, dispatch } = useStore()
  const obj = state.doc.elems.find(e => e.id === state.editingTextId) as
    | { id: string; font: string; fontSize: number; color: string; bold: boolean; italic: boolean; underline: boolean; align: 'left' | 'center' | 'right' }
    | undefined
  const [colorOpen, setColorOpen] = useState(false)
  if (!obj) return null
  const patch = (p: Record<string, unknown>) => dispatch({ type: 'UPDATE_OBJ', id: obj.id, hist: false, patch: p as never })

  return (
    <>
      <select className="fontbar-font" value={obj.font} onChange={e => patch({ font: e.target.value })} title="Font">
        {FONTS.map(f => (
          <option key={f.label} value={f.value}>{f.label}</option>
        ))}
      </select>
      <button className="pal-circle sm" onClick={() => patch({ fontSize: Math.max(8, obj.fontSize - 6) })} title="Smaller">−</button>
      <span className="pal-size">{Math.round(obj.fontSize)}</span>
      <button className="pal-circle sm" onClick={() => patch({ fontSize: Math.min(300, obj.fontSize + 6) })} title="Larger">+</button>
      <span className="pal-sep" />
      <button className={'pal-circle sm' + (obj.bold ? ' on' : '')} onClick={() => patch({ bold: !obj.bold })} title="Bold"><b>B</b></button>
      <button className={'pal-circle sm' + (obj.italic ? ' on' : '')} onClick={() => patch({ italic: !obj.italic })} title="Italic"><i>I</i></button>
      <button className={'pal-circle sm' + (obj.underline ? ' on' : '')} onClick={() => patch({ underline: !obj.underline })} title="Underline"><u>U</u></button>
      <button
        className="pal-circle sm"
        title="Alignment"
        onClick={() => patch({ align: obj.align === 'left' ? 'center' : obj.align === 'center' ? 'right' : 'left' })}
      >
        {obj.align === 'left' ? '⇤' : obj.align === 'center' ? '↔' : '⇥'}
      </button>
      <span style={{ position: 'relative', display: 'inline-flex' }}>
        <button className="pal-color on" style={{ background: obj.color }} onClick={() => setColorOpen(v => !v)} title="Text colour" />
        {colorOpen && <ColorPopover target="text" onClose={() => setColorOpen(false)} />}
      </span>
      <span className="pal-sep" />
      <button
        className="pal-circle sm danger"
        title="Delete text box"
        onClick={() => {
          dispatch({ type: 'DELETE_ELEMS', ids: [obj.id] })
          dispatch({ type: 'SET_EDITING_TEXT', id: null })
        }}
      >
        <TrashIcon size={13} />
      </button>
      <button className="pal-circle sm done" title="Done" onClick={() => dispatch({ type: 'SET_EDITING_TEXT', id: null })}>
        <CheckIcon size={14} />
      </button>
    </>
  )
}

const TOOL_LABELS: Record<ToolId, string> = {
  pen: 'Pen',
  monoline: 'Mono line',
  marker: 'Marker',
  crayon: 'Crayon',
  watercolor: 'Watercolour',
  calligraphy: 'Calligraphy',
  reed: 'Reed pen',
  pencil: 'Pencil',
  eraser: 'Eraser',
  lasso: 'Lasso',
  ruler: 'Ruler',
}

// ── More (⋯) menu ────────────────────────────────────────────────────────────

function MoreMenu({ onClose }: { onClose: () => void }) {
  const { state, dispatch } = useStore()
  return (
    <div className="menu">
      <button className="menu-row" onClick={onClose}>
        <span>Auto-minimize</span>
        <span
          className={'switch' + (state.autoMinimize ? ' on' : '')}
          onClick={e => {
            e.stopPropagation()
            dispatch({ type: 'SET_AUTO_MINIMIZE', value: !state.autoMinimize })
          }}
        >
          <span className="knob" />
        </span>
      </button>
      <button
        className="menu-row"
        onClick={() => {
          dispatch({ type: 'CLEAR_PAGE' })
          onClose()
        }}
      >
        <span>Reset This Page</span>
      </button>
      <span className="menu-sep" />
      <button
        className="menu-row"
        onClick={() => {
          window.dispatchEvent(new CustomEvent('markup-export', { detail: { kind: 'png' } }))
          onClose()
        }}
      >
        <span>Export PNG — This Page</span>
      </button>
      <button
        className="menu-row"
        onClick={() => {
          window.dispatchEvent(new CustomEvent('markup-export', { detail: { kind: 'pdf' } }))
          onClose()
        }}
      >
        <span>Export PDF — All Pages</span>
      </button>
      <button
        className="menu-row"
        onClick={() => {
          window.dispatchEvent(new CustomEvent('markup-export', { detail: { kind: 'markup' } }))
          onClose()
        }}
      >
        <span>Export .markup File</span>
      </button>
      <button
        className="menu-row"
        onClick={() => {
          window.dispatchEvent(new CustomEvent('markup-import-file'))
          onClose()
        }}
      >
        <span>Import .markup File</span>
      </button>
    </div>
  )
}

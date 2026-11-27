import { useRef, useState } from 'react'
import { useStore, INITIAL_TOOL_SETTINGS } from '../state/store'
import type { ActiveTool, Edge } from '../state/store'
import type { DrawToolId, ToolId } from '../types'
import { FAVORITES } from '../lib/colors'
import { ToolArt, DotsIcon, PlusIcon, UndoIcon, RedoIcon, MarkupGlyphIcon } from './icons'
import { ColorPopover } from './ColorPopover'
import { AddMenu } from './AddMenu'

const PALETTE_ORDER: ToolId[] = [
  'pen', 'monoline', 'marker', 'crayon', 'watercolor', 'calligraphy', 'reed', 'pencil',
  'eraser', 'lasso', 'ruler',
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

  const closeAll = () => setPopover('none')

  // ── drag to move between edges (like Markup on iPad) ──
  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button, input, .pal-pop')) return
    dragRef.current = { x: e.clientX, y: e.clientY, moved: false }
  }
  const onPointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current
    if (!d || rafRef.current) return
    const dx = e.clientX - d.x, dy = e.clientY - d.y
    if (!d.moved && Math.hypot(dx, dy) < 8) return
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
      const margin = 200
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

  const colorIsFavorite = [...FAVORITES, ...state.favorites].some(
    c => c.toLowerCase() === state.color.toLowerCase(),
  )

  const selObjId = state.selection.type === 'obj' ? state.selection.id : null

  const selectedObj = selObjId
    ? state.doc.elems.find(e2 => e2.id === selObjId && e2.kind === 'shape') ?? null
    : null

  const shapeObj = selectedObj as Extract<typeof selectedObj, { kind: 'shape' }> | null

  return (
    <div
      className={`pal pal-${edge}`}
      style={edge === 'bottom' || edge === 'top'
        ? { [edge]: 16, left: `calc(50% + ${offset}px)`, transform: 'translateX(-50%)' }
        : { [edge]: 16, top: `calc(50% + ${offset}px)`, transform: 'translateY(-50%)' }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
    >
      <div className="pal-row">
        <button
          className="pal-btn" disabled={!state.past.length} title="Undo"
          onClick={() => dispatch({ type: 'UNDO' })}
        >
          <UndoIcon size={19} />
        </button>
        <button
          className="pal-btn" disabled={!state.future.length} title="Redo"
          onClick={() => dispatch({ type: 'REDO' })}
        >
          <RedoIcon size={19} />
        </button>
        <span className="pal-sep" />

        {PALETTE_ORDER.map(tool => (
          <button
            key={tool}
            className={
              'pal-tool' +
              ((tool === 'ruler' ? state.rulerOn : state.activeTool === tool) ? ' on' : '') +
              (tool === 'lasso' && state.selection.type !== 'none' ? ' sel' : '')
            }
            title={TOOL_LABELS[tool]}
            onClick={() => toolClick(tool)}
          >
            <ToolArt tool={tool} />
          </button>
        ))}

        <span className="pal-sep" />
        {[...FAVORITES, ...state.favorites].map(c => (
          <button
            key={c}
            className={'pal-color' + (state.color.toLowerCase() === c.toLowerCase() ? ' on' : '')}
            style={{ background: c }}
            title={c}
            onClick={() => {
              setPopover('none')
              dispatch({ type: 'SET_COLOR', color: c })
            }}
          />
        ))}
        <button
          className={'pal-color rainbow' + (!colorIsFavorite ? ' on' : '')}
          title="Colour picker"
          onClick={() => setPopover(p => (p === 'colors' ? 'none' : 'colors'))}
        >
          {state.customColor && <span className="rainbow-inner" style={{ background: state.customColor }} />}
        </button>

        <span className="pal-sep" />
        <button
          className={'pal-btn' + (popover === 'add' ? ' on' : '')}
          title="Add text, shapes, stickers…"
          onClick={() => setPopover(p => (p === 'add' ? 'none' : 'add'))}
        >
          <PlusIcon size={20} />
        </button>
        <button
          className={'pal-btn' + (popover === 'more' ? ' on' : '')}
          title="More"
          onClick={() => setPopover(p => (p === 'more' ? 'none' : 'more'))}
        >
          <DotsIcon size={20} />
        </button>
      </div>

      {expanded && (isDraw || at === 'eraser') && (
        <div className="pal-row pal-expand">
          {isDraw && (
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
              <span className="pal-slider-label">{Math.round(settings.opacity * 100)}%</span>
              <input
                className="pal-slider"
                type="range" min={5} max={100}
                value={Math.round(settings.opacity * 100)}
                style={{
                  background: `linear-gradient(to right, ${state.color} ${Math.round(settings.opacity * 100)}%, rgba(120,120,128,0.22) ${Math.round(settings.opacity * 100)}%)`,
                }}
                onChange={e => dispatch({ type: 'SET_TOOL_SETTINGS', tool: at as DrawToolId, patch: { opacity: Number(e.target.value) / 100 } })}
              />
            </>
          )}
          {at === 'eraser' && (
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
        </div>
      )}

      {shapeObj && (
        <div className="pal-row pal-expand">
          <button
            className="pal-color on"
            style={{ background: shapeObj.stroke }}
            onClick={() => setPopover(p => (p === 'colors' ? 'none' : 'colors'))}
          />
          {[2, 4, 8].map(w => (
            <button
              key={w}
              className={'pal-weight' + (Math.abs(shapeObj.strokeWidth - w) < 0.4 ? ' on' : '')}
              onClick={() => dispatch({ type: 'UPDATE_OBJ', id: shapeObj.id, patch: { strokeWidth: w } })}
            >
              <span className="pal-weightdot" style={{ width: DOT_PX[[2, 4, 8].indexOf(w)], height: DOT_PX[[2, 4, 8].indexOf(w)] }} />
            </button>
          ))}
          <span className="pal-sep" />
          <button
            className={'pal-seg' + (shapeObj.fill ? ' on' : '')}
            onClick={() =>
              dispatch({ type: 'UPDATE_OBJ', id: shapeObj.id, patch: { fill: shapeObj.fill ? null : shapeObj.stroke } })
            }
            title="Fill with border colour"
          >
            {shapeObj.fill ? 'Filled' : 'No Fill'}
          </button>
          <span className="pal-sep" />
          <input
            className="pal-slider"
            type="range" min={10} max={100}
            value={Math.round(shapeObj.opacity * 100)}
            style={{
              background: `linear-gradient(to right, ${shapeObj.stroke} ${Math.round(shapeObj.opacity * 100)}%, rgba(120,120,128,0.22) ${Math.round(shapeObj.opacity * 100)}%)`,
            }}
            onChange={e => dispatch({ type: 'UPDATE_OBJ', id: shapeObj.id, patch: { opacity: Number(e.target.value) / 100 } })}
          />
        </div>
      )}

      {/* popovers anchored to the palette */}
      {popover === 'colors' && (
        <div className="pal-pop">
          <ColorPopover target={shapeObj ? 'shapeStroke' : 'tool'} onClose={closeAll} />
        </div>
      )}
      {popover === 'add' && (
        <div className="pal-pop">
          <AddMenu onClose={closeAll} />
        </div>
      )}
      {popover === 'more' && (
        <div className="pal-pop">
          <MoreMenu onClose={closeAll} />
        </div>
      )}
    </div>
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

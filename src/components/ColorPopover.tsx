import { useEffect, useRef, useState } from 'react'
import { useStore } from '../state/store'
import type { DrawToolId } from '../types'
import { FAVORITES, CHECKER_CSS, gridColors, hexToHsv, hsvToHex, hexToRgb, rgbToHex } from '../lib/colors'
import { EyedropperIcon, PlusIcon, XIcon } from './icons'

export type ColorTarget = 'tool' | 'selection' | 'text' | 'shapeStroke' | 'shapeFill'

interface Props {
  target: ColorTarget
  onClose: () => void
}

type Tab = 'grid' | 'spectrum' | 'sliders'

export function applyColorToTarget(target: ColorTarget, color: string, ids: string[], dispatch: ReturnType<typeof useStore>['dispatch']) {
  switch (target) {
    case 'tool':
      dispatch({ type: 'SET_COLOR', color })
      break
    case 'selection': {
      const isStrokeTarget = ids.length > 0
      if (isStrokeTarget) dispatch({ type: 'RECOLOR_STROKES', ids, color })
      break
    }
    case 'text':
      if (ids[0]) dispatch({ type: 'UPDATE_OBJ', id: ids[0], patch: { color } })
      break
    case 'shapeStroke':
      if (ids[0]) dispatch({ type: 'UPDATE_OBJ', id: ids[0], patch: { stroke: color } })
      break
    case 'shapeFill':
      if (ids[0]) dispatch({ type: 'UPDATE_OBJ', id: ids[0], patch: { fill: color } })
      break
  }
}

export function ColorPopover({ target, onClose }: Props) {
  const { state, dispatch } = useStore()
  const [tab, setTab] = useState<Tab>('grid')
  const grid = gridColors()
  const rootRef = useRef<HTMLDivElement>(null)

  const selectionIds =
    state.selection.type === 'strokes' ? state.selection.ids
    : state.selection.type === 'obj' ? [state.selection.id]
    : state.editingTextId ? [state.editingTextId]
    : []

  const opacityToolId: DrawToolId = ['eraser', 'lasso'].includes(state.activeTool) ? state.lastDrawTool : (state.activeTool as DrawToolId)
  const opacity = state.toolSettings[opacityToolId].opacity

  const pick = (color: string, custom = false) => {
    if (custom) dispatch({ type: 'SET_CUSTOM_COLOR', color })
    else dispatch({ type: 'SET_COLOR', color })
    applyColorToTarget(target, color, selectionIds, dispatch)
  }

  const setOpacity = (v: number) => {
    dispatch({ type: 'SET_TOOL_SETTINGS', tool: opacityToolId, patch: { opacity: v } })
  }

  const eyedropperSupported = typeof window !== 'undefined' && 'EyeDropper' in window
  const openEyedropper = async () => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const ED = (window as any).EyeDropper
      const res = await new ED().open()
      pick(res.sRGBHex, true)
    } catch { /* cancelled */ }
  }

  // close on outside pointer
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) onClose()
    }
    setTimeout(() => document.addEventListener('pointerdown', onDown), 0)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [onClose])

  const opacityPct = Math.round(opacity * 100)

  return (
    <div className="cpop" ref={rootRef} onPointerDown={e => e.stopPropagation()}>
      <div className="cpop-head">
        {eyedropperSupported ? (
          <button className="cpop-eyebtn" onClick={openEyedropper} title="Eyedropper"><EyedropperIcon /></button>
        ) : <span />}
        <div className="cpop-tabs">
          {(['grid', 'spectrum', 'sliders'] as Tab[]).map(t => (
            <button key={t} className={t === tab ? 'on' : ''} onClick={() => setTab(t)}>
              {t === 'grid' ? 'Grid' : t === 'spectrum' ? 'Spectrum' : 'Sliders'}
            </button>
          ))}
        </div>
        <button className="cpop-close" onClick={onClose}><XIcon size={16} /></button>
      </div>

      <div className="cpop-body">
        {tab === 'grid' && (
          <div className="cpop-grid">
            {grid.map((row, ri) => (
              <div className="cpop-gridrow" key={ri}>
                {row.map(c => (
                  <button
                    key={c}
                    className={'swatch' + (c.toLowerCase() === state.color.toLowerCase() ? ' on' : '')}
                    style={{ background: c }}
                    onClick={() => pick(c, !FAVORITES.includes(c))}
                  />
                ))}
              </div>
            ))}
          </div>
        )}
        {tab === 'spectrum' && <Spectrum color={state.color} onPick={c => pick(c, true)} />}
        {tab === 'sliders' && <Sliders color={state.color} onPick={c => pick(c, true)} />}
      </div>

      {!(target === 'tool' && state.activeTool === 'eraser') && (
        <div className="cpop-opacity">
          <span className="cpop-label">OPACITY</span>
          <input
            className="cpop-slider"
            type="range" min={5} max={100} value={opacityPct}
            style={{
              // iOS picker style: current colour fading over a checkerboard
              background: `linear-gradient(to right, ${state.color}00, ${state.color}), repeating-conic-gradient(#c9c9cf 0% 25%, #ececf0 0% 50%) 0 0 / 10px 10px`,
            }}
            onChange={e => setOpacity(Number(e.target.value) / 100)}
          />
          <span className="cpop-pct">{opacityPct}%</span>
        </div>
      )}

      <div className="cpop-favs">
        <button className="cpop-current" style={{ background: state.color }} title="Current colour" />
        {[...FAVORITES, ...state.favorites].map(c => (
          <button key={c} className={'favdot' + (c.toLowerCase() === state.color.toLowerCase() ? ' on' : '')}
            style={{ background: c }} onClick={() => pick(c)} />
        ))}
        <button className="favdot add" onClick={() => dispatch({ type: 'ADD_FAVORITE', color: state.color })} title="Save colour">
          <PlusIcon size={14} />
        </button>
      </div>
    </div>
  )
}

// ── Spectrum (SV square + hue bar) ───────────────────────────────────────────

function Spectrum({ color, onPick }: { color: string; onPick: (c: string) => void }) {
  const hsv0 = hexToHsv(color)
  const [hsv, setHsv] = useState(hsv0)
  const sqRef = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)

  useEffect(() => {
    const cur = hexToHsv(color)
    if (Math.abs(cur.h - hsv.h) > 1) setHsv(h => ({ ...h, h: cur.h }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [color])

  const fromEvent = (e: PointerEvent | React.PointerEvent) => {
    const el = sqRef.current!
    const r = el.getBoundingClientRect()
    const x = Math.max(0, Math.min(1, ((e as PointerEvent).clientX - r.left) / r.width))
    const y = Math.max(0, Math.min(1, ((e as PointerEvent).clientY - r.top) / r.height))
    const next = { ...hsv, s: x, v: 1 - y }
    setHsv(next)
    onPick(hsvToHex(next.h, next.s, next.v))
  }

  useEffect(() => {
    const move = (e: PointerEvent) => { if (dragging.current) fromEvent(e) }
    const up = () => { dragging.current = false }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hsv])

  return (
    <div className="cpop-spectrum">
      <div
        ref={sqRef}
        className="sv-square"
        style={{
          background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent), ${hsvToHex(hsv.h, 1, 1)}`,
        }}
        onPointerDown={e => { dragging.current = true; fromEvent(e) }}
      >
        <div className="sv-dot" style={{
          left: `${hsv.s * 100}%`,
          top: `${(1 - hsv.v) * 100}%`,
          background: hsvToHex(hsv.h, hsv.s, hsv.v),
        }} />
      </div>
      <input
        className="hue-bar"
        type="range" min={0} max={359} value={Math.round(hsv.h)}
        onChange={e => {
          const next = { ...hsv, h: Number(e.target.value) }
          setHsv(next)
          onPick(hsvToHex(next.h, next.s, next.v))
        }}
      />
    </div>
  )
}

// ── Sliders (RGB / HSB) ──────────────────────────────────────────────────────

function Sliders({ color, onPick }: { color: string; onPick: (c: string) => void }) {
  const [mode, setMode] = useState<'rgb' | 'hsb'>('rgb')
  const rgb = hexToRgb(color)
  const hsv = hexToHsv(color)
  const [hexText, setHexText] = useState(color)

  useEffect(() => setHexText(color), [color])

  const setRGB = (i: number, v: number) => {
    const next = [...rgb] as [number, number, number]
    next[i] = v
    onPick(rgbToHex(next[0], next[1], next[2]))
  }
  const setHSB = (i: number, v: number) => {
    const next = { ...hsv }
    if (i === 0) next.h = v
    if (i === 1) next.s = v / 100
    if (i === 2) next.v = v / 100
    onPick(hsvToHex(next.h, next.s, next.v))
  }

  const rows = mode === 'rgb'
    ? [
        { label: 'R', value: rgb[0], max: 255, track: `linear-gradient(to right,#000,rgb(255,${rgb[1]},${rgb[2]}))`, set: (v: number) => setRGB(0, v) },
        { label: 'G', value: rgb[1], max: 255, track: `linear-gradient(to right,#000,rgb(${rgb[0]},255,${rgb[2]}))`, set: (v: number) => setRGB(1, v) },
        { label: 'B', value: rgb[2], max: 255, track: `linear-gradient(to right,#000,rgb(${rgb[0]},${rgb[1]},255))`, set: (v: number) => setRGB(2, v) },
      ]
    : [
        { label: 'H', value: Math.round(hsv.h), max: 359, track: 'linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)', set: (v: number) => setHSB(0, v) },
        { label: 'S', value: Math.round(hsv.s * 100), max: 100, track: `linear-gradient(to right,#ccc,${hsvToHex(hsv.h, 1, hsv.v)})`, set: (v: number) => setHSB(1, v) },
        { label: 'B', value: Math.round(hsv.v * 100), max: 100, track: `linear-gradient(to right,#000,${hsvToHex(hsv.h, hsv.s, 1)})`, set: (v: number) => setHSB(2, v) },
      ]

  return (
    <div className="cpop-sliders">
      <div className="cpop-subtabs">
        <button className={mode === 'rgb' ? 'on' : ''} onClick={() => setMode('rgb')}>RGB</button>
        <button className={mode === 'hsb' ? 'on' : ''} onClick={() => setMode('hsb')}>HSB</button>
      </div>
      {rows.map((r, i) => (
        <div className="srow" key={i}>
          <span className="srow-label">{r.label}</span>
          <input
            className="srow-slider" type="range" min={0} max={r.max} value={r.value}
            style={{ background: r.track }}
            onChange={e => r.set(Number(e.target.value))}
          />
          <span className="srow-val">{r.value}</span>
        </div>
      ))}
      <div className="srow hexrow">
        <span className="srow-label">HEX</span>
        <input
          className="hex-input" value={hexText} spellCheck={false}
          onChange={e => setHexText(e.target.value)}
          onBlur={() => {
            const v = hexText.trim().startsWith('#') ? hexText.trim() : `#${hexText.trim()}`
            if (/^#[0-9a-fA-F]{6}$/.test(v)) onPick(v)
            else setHexText(color)
          }}
        />
        <span className="srow-val swatchmini" style={{ background: color }} />
      </div>
    </div>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore, setClipboard } from '../state/store'
import type {
  BaseObj, DrawToolId, Elem, ObjKind, Page, Pt, ShapeKind, ShapeObj, SignatureObj,
  StickerObj, Stroke, TextObj,
} from '../types'
import { bbox, dist, pointInPoly, rectsOverlap, strokeHitByLasso, uid } from '../lib/geometry'
import { recognizeShape } from '../lib/shapes'
import { canvasBudgetPx, composePage, composeRegion, drawLiveStroke, drawObj, LOW_MEM } from '../lib/render'
import { bgSrc, useImages } from '../lib/assets'
import { ensureBg, ensureFull, cancelFull } from '../lib/pdfback'
import { DotsIcon } from './icons'
import { ColorPopover } from './ColorPopover'
import type { ColorTarget } from './ColorPopover'
import { TextEditor } from './TextEditor'

const DPR = () => Math.min(2.5, window.devicePixelRatio || 1)
const MAX_OVERLAY_PIXELS = LOW_MEM ? 4_500_000 : canvasBudgetPx()
// iOS Safari silently blanks canvases above ~16.7M px² and kills the tab
// past ~224MB total; the ink overlay keeps its own sharper budget, but the
// page compose (background + objects) stays at 5M px² — the background JPEG
// itself is capped at 5.5M, so nothing visible is lost.
const COMPOSE_MAX_PIXELS = LOW_MEM ? 3_500_000 : 5_000_000

function capScaleCompose(page: { w: number; h: number }, scale: number): number {
  const raw = page.w * scale * (page.h * scale)
  if (raw > COMPOSE_MAX_PIXELS) return scale * Math.sqrt(COMPOSE_MAX_PIXELS / raw)
  return scale
}

function capScaleClient(page: { w: number; h: number }, scale: number): number {
  const raw = page.w * scale * (page.h * scale)
  if (raw > MAX_OVERLAY_PIXELS) return scale * Math.sqrt(MAX_OVERLAY_PIXELS / raw)
  return scale
}

interface Props {
  page: Page
  active: boolean
  near: boolean
}

type TransformMode =
  | { type: 'move'; id: string; start: BaseObj; px: number; py: number }
  | { type: 'resize'; id: string; start: BaseObj; corner: string; px: number; py: number }
  | { type: 'rotate'; id: string; start: BaseObj; center: { x: number; y: number }; a0: number }
  | null

interface RulerState { cx: number; cy: number; angle: number; len: number }

export function PageView({ page, active, near }: Props) {
  const { state, dispatch } = useStore()
  const composeRef = useRef<HTMLCanvasElement>(null)
  const detailRef = useRef<HTMLCanvasElement>(null)
  const overlayRef = useRef<HTMLCanvasElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const detailFnRef = useRef<(() => void) | null>(null)

  const [ruler, setRuler] = useState<RulerState>({
    cx: page.w / 2,
    cy: page.h * 0.72,
    angle: -0.1,
    len: Math.min(620, page.w * 0.55),
  })
  const rulerRef = useRef(ruler)
  rulerRef.current = ruler

  // live input refs
  const strokeRef = useRef<Stroke | null>(null)
  const lassoRef = useRef<Pt[] | null>(null)
  const transformRef = useRef<TransformMode>(null)
  const draftObjRef = useRef<BaseObj | null>(null)
  const hideIdsRef = useRef<Set<string>>(new Set())
  const objHitIdsRef = useRef<string[]>([])
  const lastMoveAtRef = useRef(0)
  const startAtRef = useRef(0)
  const startPointRef = useRef<Pt | null>(null)
  const dirtyRef = useRef(false)
  const antsRef = useRef(0)
  const rafRef = useRef(0)
  const [hideVersion, setHideVersion] = useState(0)
  const [cpOpen, setCpOpen] = useState(false)
  const [selMenu, setSelMenu] = useState(false)
  const rulerDrag = useRef<
    | { type: 'move'; sx: number; sy: number; cx: number; cy: number }
    | { type: 'rotate'; cx: number; cy: number; a0: number; angle0: number }
    | null
  >(null)
  // multi-touch: one finger draws, two fingers pan/zoom the canvas (iPad feel)
  const touchPts = useRef<Map<number, { x: number; y: number; cx: number; cy: number }>>(new Map())
  const gesturingRef = useRef(false)
  const [recomposeTick, setRecomposeTick] = useState(0)
  const gesture = useRef<{
    dist: number
    zoom: number
    scroll: { top: number; left: number }
    cx: number
    cy: number
    liveZoom?: number
    wraps?: Array<{ el: HTMLElement; pw: number; ph: number; full: HTMLCanvasElement[]; detail: HTMLCanvasElement | null }>
  } | null>(null)

  // resize every mounted page + its canvases imperatively — the whole point of
  // the two-finger path is that React hears about the zoom exactly once (at
  // gesture end); per-move style writes here never touch the vdom
  const applyGestureZoom = (z: number) => {
    const g = gesture.current
    if (!g?.wraps) return
    for (const { el, pw, ph, full, detail } of g.wraps) {
      el.style.setProperty('width', `${pw * z}px`, 'important')
      el.style.setProperty('height', `${ph * z}px`, 'important')
      for (const cv of full) {
        cv.style.setProperty('width', `${pw * z}px`, 'important')
        cv.style.setProperty('height', `${ph * z}px`, 'important')
      }
      if (detail) {
        detail.style.display = 'none' // stale region — React/compose restores it after the gesture
        if (detail.width !== 0) detail.width = 0
      }
    }
  }
  const clearGestureZoomStyles = () => {
    const g = gesture.current
    if (!g?.wraps) return
    for (const { el, full } of g.wraps) {
      el.style.removeProperty('width'); el.style.removeProperty('height')
      for (const cv of full) { cv.style.removeProperty('width'); cv.style.removeProperty('height') }
    }
  }

  const elems = useMemo(
    () => state.doc.elems.filter(e => e.page === page.id),
    [state.doc.elems, page.id],
  )

  const srcs = useMemo(() => {
    const s: string[] = []
    const bgKey = bgSrc(page.bg)
    if (bgKey) s.push(bgKey)
    for (const e of elems) {
      if (e.kind === 'image' || e.kind === 'signature') s.push((e as SignatureObj).src)
    }
    return s
  }, [page.bg, elems])
  const images = useImages(srcs)

  // ── detail pass: crisp bitmap of just the visible region (see render.ts) ──
  const renderDetailCanvas = () => {
    const canvas = detailRef.current
    if (!canvas) return
    const hide = () => {
      if (canvas.width !== 0) canvas.width = 0
      canvas.style.display = 'none'
    }
    if (gesturingRef.current) { hide(); return }
    const raw = page.w * zoom * dpr * (page.h * zoom * dpr)
    if (raw <= COMPOSE_MAX_PIXELS) { hide(); return } // base compose already crisp
    const wrap = wrapRef.current
    const vp = document.querySelector('.viewport') as HTMLElement | null
    if (!wrap || !vp) { hide(); return }
    const wr = wrap.getBoundingClientRect()
    const vpr = vp.getBoundingClientRect()
    let x0 = Math.max(0, vpr.left - wr.left)
    let y0 = Math.max(0, vpr.top - wr.top)
    let x1 = Math.min(wr.width, vpr.right - wr.left)
    let y1 = Math.min(wr.height, vpr.bottom - wr.top)
    if (x1 - x0 < 8 || y1 - y0 < 8) { hide(); return }
    // inflate so short scrolls stay covered until the debounced re-render
    const padX = (x1 - x0) * 0.18
    const padY = (y1 - y0) * 0.18
    x0 = Math.max(0, x0 - padX)
    y0 = Math.max(0, y0 - padY)
    x1 = Math.min(wr.width, x1 + padX)
    y1 = Math.min(wr.height, y1 + padY)
    const region = { x: x0 / zoom, y: y0 / zoom, w: (x1 - x0) / zoom, h: (y1 - y0) / zoom }
    composeRegion(canvas, page, elems, { scale: zoom * dpr, images, hideIds: hideIdsRef.current, region })
    canvas.style.display = 'block'
    canvas.style.left = `${region.x * zoom}px`
    canvas.style.top = `${region.y * zoom}px`
    canvas.style.width = `${region.w * zoom}px`
    canvas.style.height = `${region.h * zoom}px`
  }
  detailFnRef.current = renderDetailCanvas

  // re-render the crisp region once scrolling settles (it moves with the page,
  // so short pans need nothing — this covers real viewport movement)
  useEffect(() => {
    const vp = document.querySelector('.viewport') as HTMLElement | null
    if (!vp) return
    let t: ReturnType<typeof setTimeout> | null = null
    const onScroll = () => {
      if (t) clearTimeout(t)
      t = setTimeout(() => detailFnRef.current?.(), 130)
    }
    vp.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      if (t) clearTimeout(t)
      vp.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  const zoom = state.zoom
  const dpr = DPR()
  // live overlay bitmap scale (capped — huge zooms must not OOM the tab)
  const overlayScaleRef = useRef(zoom * dpr)

  // ── lazy pages: instant low-res preview, then a sharp render once the page
  // proves it is actually being looked at (380ms mounted). Only near pages
  // participate — every PageView stays mounted (virtualization is internal),
  // so unguarded effects here would queue renders for the whole document.
  useEffect(() => {
    if (!near || page.pdfPage == null || page.bg) return
    ensureBg(page, dispatch, active)
  }, [near, active, page.id, page.pdfPage, page.bg, dispatch])
  useEffect(() => {
    if (!near || page.pdfPage == null || (page.bg && page.bgFull)) return
    const t = setTimeout(() => ensureFull(page, dispatch, active), LOW_MEM ? 550 : 380)
    return () => clearTimeout(t)
  }, [near, active, page.id, page.pdfPage, page.bg, page.bgFull, dispatch])
  useEffect(() => {
    if (!near) cancelFull(page.id)
    return () => cancelFull(page.id)
  }, [near, page.id])

  // ── compose page bitmap + size canvases ──
  useEffect(() => {
    const canvas = composeRef.current
    if (!canvas) return
    if (gesturingRef.current) {
      // mid-pinch: stretch the existing bitmap (cheap), real recompose on end.
      // liveZoom tracks the gesture without re-rendering, so a stray reconcile
      // can't snap the canvas back to the pre-gesture size
      const liveZoom = gesture.current?.liveZoom ?? zoom
      canvas.style.setProperty('width', `${page.w * liveZoom}px`, 'important')
      canvas.style.setProperty('height', `${page.h * liveZoom}px`, 'important')
      const overlay = overlayRef.current
      if (overlay) {
        overlay.style.setProperty('width', `${page.w * liveZoom}px`, 'important')
        overlay.style.setProperty('height', `${page.h * liveZoom}px`, 'important')
      }
      const det = detailRef.current
      if (det && det.width !== 0) det.width = 0 // stale crisp region would double-draw
      return
    }
    composePage(canvas, page, elems, {
      // compose must respect a hard pixel budget — iOS Safari silently blanks
      // any canvas above ~16.7M px², so zoom × dpr unbounded meant zooming in
      // on an iPad (dpr 2) past ~2.6× rendered the whole page blank white
      scale: capScaleCompose(page, zoom * dpr),
      images,
      hideIds: hideIdsRef.current,
    })
    canvas.style.width = `${page.w * zoom}px`
    canvas.style.height = `${page.h * zoom}px`
    const overlay = overlayRef.current
    if (overlay) {
      const oScale = capScaleClient(page, zoom * dpr)
      overlayScaleRef.current = oScale
      const w = Math.round(page.w * oScale)
      const h = Math.round(page.h * oScale)
      if (overlay.width !== w) overlay.width = w
      if (overlay.height !== h) overlay.height = h
      overlay.style.width = `${page.w * zoom}px`
      overlay.style.height = `${page.h * zoom}px`
    }
    renderDetailCanvas()
    markDirty()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, elems, images, zoom, dpr, hideVersion, recomposeTick, near])

  // redraw overlay when selection / menus change
  useEffect(() => {
    markDirty()
  }, [state.selection, cpOpen, selMenu])

  // marching ants animation while lasso/selection visible
  useEffect(() => {
    const t = setInterval(() => {
      if (lassoRef.current || state.selection.type !== 'none') {
        antsRef.current += 0.9
        markDirty()
      }
    }, 50)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── overlay rendering ──
  function markDirty() {
    dirtyRef.current = true
    if (!rafRef.current) rafRef.current = requestAnimationFrame(renderOverlay)
  }

  function renderOverlay() {
    rafRef.current = 0
    const canvas = overlayRef.current
    if (!canvas) return
    dirtyRef.current = false
    const ctx = canvas.getContext('2d')!
    const os = overlayScaleRef.current
    ctx.setTransform(os, 0, 0, os, 0, 0)
    ctx.clearRect(0, 0, page.w, page.h)

    if (draftObjRef.current) {
      drawObj(ctx, draftObjRef.current as Elem, images)
    }

    const s = strokeRef.current
    if (s) {
      if (state.rulerOn) applyRulerLive(s)
      ctx.save()
      if (state.rulerOn) {
        const { A, B } = rulerEdge()
        halfPlaneClip(ctx, A, B)
      }
      drawLiveStroke(ctx, s)
      ctx.restore()
    }

    const lp = lassoRef.current
    if (lp && lp.length > 1) {
      ctx.save()
      ctx.lineWidth = 1.6 / zoom
      ctx.strokeStyle = '#0a84ff'
      ctx.setLineDash([6 / zoom, 5 / zoom])
      ctx.lineDashOffset = -antsRef.current / zoom
      ctx.beginPath()
      ctx.moveTo(lp[0].x, lp[0].y)
      for (const p of lp.slice(1)) ctx.lineTo(p.x, p.y)
      ctx.stroke()
      ctx.restore()
    }

    drawSelection(ctx)

    if (dirtyRef.current) markDirty()
  }

  function drawSelection(ctx: CanvasRenderingContext2D) {
    const sel = state.selection
    if (sel.type === 'none' || !active) return
    let box: { x: number; y: number; w: number; h: number; rot: number } | null = null
    if (sel.type === 'strokes') {
      const strokes = elems.filter(e => sel.ids.includes(e.id)) as Stroke[]
      if (!strokes.length) return
      let bb = bbox(strokes[0].pts)
      for (const st of strokes.slice(1)) bb = bbUnion(bb, bbox(st.pts))
      box = { ...bb, rot: 0 }
    } else {
      const o = (draftObjRef.current ?? state.doc.elems.find(e => e.id === sel.id)) as BaseObj | undefined
      if (!o) return
      box = { x: o.x, y: o.y, w: o.w, h: o.h, rot: o.rot }
    }
    if (!box) return
    ctx.save()
    const cx = box.x + box.w / 2, cy = box.y + box.h / 2
    ctx.translate(cx, cy)
    ctx.rotate(box.rot)
    ctx.translate(-cx, -cy)
    ctx.strokeStyle = '#0a84ff'
    ctx.lineWidth = 1.4 / zoom
    ctx.setLineDash([7 / zoom, 5 / zoom])
    ctx.lineDashOffset = -antsRef.current / zoom
    ctx.strokeRect(box.x, box.y, box.w, box.h)
    ctx.setLineDash([])
    const hs = 5.5 / zoom
    ctx.fillStyle = '#ffffff'
    ctx.strokeStyle = '#0a84ff'
    ctx.lineWidth = 1.6 / zoom
    for (const [hx, hy] of [
      [box.x, box.y], [box.x + box.w, box.y],
      [box.x, box.y + box.h], [box.x + box.w, box.y + box.h],
    ]) {
      ctx.beginPath()
      ctx.arc(hx, hy, hs, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.moveTo(cx, box.y)
    ctx.lineTo(cx, box.y - 22 / zoom)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(cx, box.y - 26 / zoom, hs, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }

  function bbUnion(
    a: { x: number; y: number; w: number; h: number },
    b: { x: number; y: number; w: number; h: number },
  ) {
    const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y)
    const x2 = Math.max(a.x + a.w, b.x + b.w), y2 = Math.max(a.y + a.h, b.y + b.h)
    return { x, y, w: x2 - x, h: y2 - y }
  }

  // ── ruler helpers ──
  function rulerEdge(): { A: Pt; B: Pt } {
    const r = rulerRef.current
    const dx = Math.cos(r.angle), dy = Math.sin(r.angle)
    const half = r.len / 2
    const edgeOffset = 23 / zoom
    return {
      A: { x: r.cx + dx * half - dy * edgeOffset, y: r.cy + dy * half + dx * edgeOffset, p: 1 },
      B: { x: r.cx - dx * half - dy * edgeOffset, y: r.cy - dy * half + dx * edgeOffset, p: 1 },
    }
  }

  function halfPlaneClip(ctx: CanvasRenderingContext2D, A: Pt, B: Pt) {
    const w = page.w + page.h
    const nx = -(B.y - A.y), ny = B.x - A.x
    ctx.beginPath()
    ctx.moveTo(A.x, A.y)
    ctx.lineTo(B.x, B.y)
    ctx.lineTo(B.x + nx * w, B.y + ny * w)
    ctx.lineTo(A.x + nx * w, A.y + ny * w)
    ctx.closePath()
    ctx.clip()
  }

  function rulerSigned(p: Pt): number {
    const { A, B } = rulerEdge()
    const len = Math.hypot(B.x - A.x, B.y - A.y) || 1
    return ((p.x - A.x) * (B.y - A.y) - (p.y - A.y) * (B.x - A.x)) / len
  }

  function applyRulerLive(s: Stroke) {
    let near = 0
    for (const p of s.pts) if (Math.abs(rulerSigned(p)) < 22) near++
    if (near / s.pts.length > 0.7) s.pts = projectRuler(s.pts)
  }

  function projectRuler(pts: Pt[]): Pt[] {
    const { A, B } = rulerEdge()
    const len2 = (B.x - A.x) ** 2 + (B.y - A.y) ** 2 || 1
    return pts.map(p => {
      const d = ((p.x - A.x) * (B.y - A.y) - (p.y - A.y) * (B.x - A.x)) / len2
      return { x: p.x - (B.x - A.x) * d, y: p.y - (B.y - A.y) * d, p: p.p }
    })
  }

  function clipToRuler(pts: Pt[]): Pt[] {
    const { A, B } = rulerEdge()
    const len2 = (B.x - A.x) ** 2 + (B.y - A.y) ** 2 || 1
    const sd = (p: Pt) => ((p.x - A.x) * (B.y - A.y) - (p.y - A.y) * (B.x - A.x)) / len2
    let near = 0
    for (const p of pts) if (Math.abs(sd(p)) < 22) near++
    if (near / pts.length > 0.7) return projectRuler(pts)
    const out: Pt[] = []
    let prev: Pt | null = null
    let prevIn: boolean | null = null
    for (const p of pts) {
      const inside = sd(p) > 0 // keep side = away from ruler body
      if (inside) {
        if (prev && prevIn === false) out.push(edgePoint(prev, p, sd))
        out.push(p)
      } else if (prev && prevIn === true) {
        out.push(edgePoint(prev, p, sd))
      }
      prev = p
      prevIn = inside
    }
    return out
  }

  function edgePoint(a: Pt, b: Pt, sd: (p: Pt) => number): Pt {
    const t = Math.abs(sd(a)) / (Math.abs(sd(a)) + Math.abs(sd(b)) || 1e-9)
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, p: b.p }
  }

  // ── coordinate helpers ──
  function toPage(e: React.PointerEvent): Pt {
    const rect = overlayRef.current!.getBoundingClientRect()
    const s = rect.width / page.w
    return { x: (e.clientX - rect.left) / s, y: (e.clientY - rect.top) / s, p: e.pressure || 0.5 }
  }

  function objAt(pt: Pt): Elem | null {
    const objs = elems.filter(e => e.kind !== 'stroke').sort((a, b) => b.createdAt - a.createdAt)
    for (const o of objs) {
      const base = o as BaseObj
      const cx = base.x + base.w / 2, cy = base.y + base.h / 2
      const dx = pt.x - cx, dy = pt.y - cy
      const cosr = Math.cos(-base.rot), sinr = Math.sin(-base.rot)
      const lx = dx * cosr - dy * sinr + cx
      const ly = dx * sinr + dy * cosr + cy
      const pad = base.kind === 'loupe' ? 10 / zoom : 5
      if (lx >= base.x - pad && lx <= base.x + base.w + pad && ly >= base.y - pad && ly <= base.y + base.h + pad) return o
    }
    return null
  }

  function strokeAt(pt: Pt): Stroke | null {
    const tol = 14 / zoom
    const strokes = elems.filter(e => e.kind === 'stroke' && (e as Stroke).tool !== 'eraser') as Stroke[]
    for (const s of strokes.slice().reverse()) {
      const bb = bbox(s.pts)
      if (pt.x < bb.x - tol - s.size || pt.x > bb.x + bb.w + tol + s.size) continue
      if (pt.y < bb.y - tol - s.size || pt.y > bb.y + bb.h + tol + s.size) continue
      for (let i = 1; i < s.pts.length; i++) {
        if (distToSeg(pt, s.pts[i - 1], s.pts[i]) < tol + s.size / 2) return s
      }
    }
    return null
  }

  function distToSeg(p: Pt, a: Pt, b: Pt): number {
    const dx = b.x - a.x, dy = b.y - a.y
    const l2 = dx * dx + dy * dy
    if (l2 === 0) return dist(p, a)
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2))
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
  }

  // ── pointer routing ──
  // Real fingers can land on a page a beat before the scroll-spy promotes it
  // to "current" — any on-screen page stays interactive (draw on what you
  // touch, like Markup on iPad).
  const visibleNow = () => {
    const el = composeRef.current
    const vp = document.querySelector('.viewport')
    if (!el || !vp) return false
    const r = el.getBoundingClientRect()
    const v = vp.getBoundingClientRect()
    return r.bottom > v.top + 4 && r.top < v.bottom - 4
  }
  const onPointerDown = (e: React.PointerEvent) => {
    if (!active && !visibleNow()) return
    const target = e.target as HTMLElement
    if (target.closest('.obj-editor, .ruler, .sel-bar, .menu')) return
    try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId) } catch { /* synthetic or released pointer */ }
    const pt = toPage(e)

    // track every active pointer; a second finger switches to pan/zoom
    touchPts.current.set(e.pointerId, { x: pt.x, y: pt.y, cx: e.clientX, cy: e.clientY })
    if (touchPts.current.size === 2) {
      strokeRef.current = null
      lassoRef.current = null
      transformRef.current = null
      draftObjRef.current = null
      hideIdsRef.current.clear()
      setHideVersion(v => v + 1)
      markDirty()
      gesturingRef.current = true
      const vp = document.querySelector('.viewport') as HTMLElement | null
      const wraps = Array.from(document.querySelectorAll<HTMLElement>('.pages-flow .page-wrap')).map(el => ({
        el,
        pw: Number(el.dataset.pw ?? Math.round(el.getBoundingClientRect().width / Math.max(0.1, zoom))) || 1,
        ph: Number(el.dataset.ph ?? Math.round(el.getBoundingClientRect().height / Math.max(0.1, zoom))) || 1,
        full: Array.from(el.querySelectorAll<HTMLCanvasElement>('canvas.page-canvas, canvas.page-overlay')),
        detail: el.querySelector<HTMLCanvasElement>('canvas.page-detail'),
      }))
      for (const { detail } of wraps) if (detail) { detail.style.display = 'none'; if (detail.width !== 0) detail.width = 0 }
      const pts = [...touchPts.current.values()]
      gesture.current = {
        // screen-space start distance — page coords rescale with zoom, which
        // would compound the ratio frame over frame and run away to the clamp
        dist: Math.hypot(pts[0].cx - pts[1].cx, pts[0].cy - pts[1].cy) || 1,
        zoom,
        scroll: { top: vp?.scrollTop ?? 0, left: vp?.scrollLeft ?? 0 },
        // gesture midpoint (pinch scales about it, pan tracks it)
        cx: (pts[0].cx + pts[1].cx) / 2, cy: (pts[0].cy + pts[1].cy) / 2,
        liveZoom: zoom,
        wraps,
      }
      return
    }
    if (touchPts.current.size > 2) return

    startAtRef.current = Date.now()
    startPointRef.current = pt
    lastMoveAtRef.current = Date.now()
    setSelMenu(false)
    setCpOpen(false)
    dispatch({
      type: 'SET_LAST_INPUT',
      input: e.pointerType === 'pen' ? 'pen' : e.pointerType === 'touch' ? 'touch' : 'mouse',
    })

    // object handles first
    if (state.selection.type === 'obj') {
      const selObjId = state.selection.id
      const o = state.doc.elems.find(el => el.id === selObjId) as BaseObj | undefined
      if (o && o.page === page.id) {
        const h = hitHandle(pt, o)
        if (h === 'rotate') {
          transformRef.current = {
            type: 'rotate', id: o.id, start: { ...o },
            center: { x: o.x + o.w / 2, y: o.y + o.h / 2 },
            a0: Math.atan2(pt.y - (o.y + o.h / 2), pt.x - (o.x + o.w / 2)) - o.rot,
          }
          return
        }
        if (h) {
          transformRef.current = { type: 'resize', id: o.id, start: { ...o }, corner: h, px: pt.x, py: pt.y }
          return
        }
        if (pt.x > o.x && pt.x < o.x + o.w && pt.y > o.y && pt.y < o.y + o.h) {
          transformRef.current = { type: 'move', id: o.id, start: { ...o }, px: pt.x, py: pt.y }
          hideIdsRef.current.add(o.id)
          setHideVersion(v => v + 1)
          return
        }
      }
    }

    const tool = state.activeTool

    if (tool === 'eraser') {
      if (state.eraser.mode === 'pixel') {
        strokeRef.current = {
          id: uid(), kind: 'stroke', page: page.id, tool: 'eraser',
          color: '#000000', size: state.eraser.size / zoom, opacity: 1,
          pts: [pt], createdAt: Date.now(), eraserMode: 'pixel',
        }
        erasePixelLive()
      } else {
        objHitIdsRef.current = []
        eraseObjectAt(pt)
      }
      return
    }

    if (tool === 'lasso') {
      lassoRef.current = [pt]
      markDirty()
      return
    }

    // draw tools
    if (state.autoMinimize && !state.minimized) dispatch({ type: 'SET_MINIMIZED', value: true })
    const settings = state.toolSettings[tool as DrawToolId]
    strokeRef.current = {
      id: uid(), kind: 'stroke', page: page.id, tool: tool as DrawToolId,
      color: state.color, size: settings.size, opacity: settings.opacity,
      pts: [pt], createdAt: Date.now(),
      sim: e.pointerType !== 'pen',
    }
    markDirty()
  }

  function hitHandle(pt: Pt, o: BaseObj): 'nw' | 'ne' | 'sw' | 'se' | 'rotate' | null {
    const tol = 12 / zoom
    const cx = o.x + o.w / 2
    const dx = pt.x - cx, dy = pt.y - (o.y + o.h / 2)
    const cosr = Math.cos(-o.rot), sinr = Math.sin(-o.rot)
    const lx = dx * cosr - dy * sinr + cx
    const ly = dx * sinr + dy * cosr + o.y + o.h / 2
    if (Math.hypot(lx - cx, ly - (o.y - 26 / zoom)) < tol * 1.5) return 'rotate'
    const corners: Array<['nw' | 'ne' | 'sw' | 'se', number, number]> = [
      ['nw', o.x, o.y], ['ne', o.x + o.w, o.y],
      ['sw', o.x, o.y + o.h], ['se', o.x + o.w, o.y + o.h],
    ]
    for (const [name, hx, hy] of corners) {
      if (Math.hypot(lx - hx, ly - hy) < tol) return name
    }
    return null
  }

  function erasePixelLive() {
    const canvas = composeRef.current
    const s = strokeRef.current
    if (!canvas || !s) return
    const ctx = canvas.getContext('2d')!
    ctx.save()
    const os = overlayScaleRef.current
    ctx.setTransform(os, 0, 0, os, 0, 0)
    drawLiveStroke(ctx, s)
    ctx.restore()
  }

  function eraseObjectAt(pt: Pt) {
    const s = strokeAt(pt)
    if (s && !hideIdsRef.current.has(s.id)) {
      hideIdsRef.current.add(s.id)
      objHitIdsRef.current.push(s.id)
      setHideVersion(v => v + 1)
    }
  }

  const onPointerMove = (e: React.PointerEvent) => {
    if (!active && !visibleNow()) return
    const pt = toPage(e)

    // touch gesture handling: only when 2+ fingers are down
    if (touchPts.current.has(e.pointerId)) {
      touchPts.current.set(e.pointerId, { x: pt.x, y: pt.y, cx: e.clientX, cy: e.clientY })
      const g = gesture.current
      if (g && touchPts.current.size >= 2) {
        const pts = [...touchPts.current.values()]
        if (pts.length < 2) return
        const d = Math.hypot(pts[0].cx - pts[1].cx, pts[0].cy - pts[1].cy)
        const vp = document.querySelector('.viewport') as HTMLElement | null
        const ratio = d / g.dist
        const nextZoom = Math.max(0.1, Math.min(8, g.zoom * ratio))
        // scale about the fingers' midpoint and pan with it (content follows
        // the fingers, like Markup on iPad): the content point under the
        // start midpoint stays under the live midpoint at the new zoom
        const midX = (pts[0].cx + pts[1].cx) / 2
        const midY = (pts[0].cy + pts[1].cy) / 2
        if (vp) {
          vp.scrollTop = (g.scroll.top + g.cy) * (nextZoom / g.zoom) - midY
          vp.scrollLeft = (g.scroll.left + g.cx) * (nextZoom / g.zoom) - midX
        }
        if (Math.abs(nextZoom - (g.liveZoom ?? zoom)) > 0.004) {
          g.liveZoom = nextZoom
          applyGestureZoom(nextZoom)
        }
        return
      }
      // single finger (or gesture just ended): fall through to normal drawing
    }

    const tr = transformRef.current
    if (tr) {
      applyTransform(tr, pt)
      return
    }
    const s = strokeRef.current
    if (s) {
      const last = s.pts[s.pts.length - 1]
      if (dist(last, pt) < 1.1 / zoom) return
      lastMoveAtRef.current = Date.now()
      s.pts.push({ ...pt, p: e.pressure || 0.5 })
      if (s.tool === 'eraser') erasePixelLive()
      else markDirty()
      return
    }
    const lp = lassoRef.current
    if (lp) {
      const last = lp[lp.length - 1]
      if (dist(last, pt) < 2.5 / zoom) return
      lp.push(pt)
      markDirty()
      return
    }
    if (state.activeTool === 'eraser' && state.eraser.mode === 'object') {
      eraseObjectAt(pt)
    }
  }

  function applyTransform(tr: NonNullable<TransformMode>, pt: Pt) {
    const draft = { ...tr.start } as BaseObj
    if (tr.type === 'move') {
      draft.x = tr.start.x + (pt.x - tr.px)
      draft.y = tr.start.y + (pt.y - tr.py)
    } else if (tr.type === 'rotate') {
      draft.rot = Math.atan2(pt.y - tr.center.y, pt.x - tr.center.x) - tr.a0
    } else {
      const anchor = {
        x: tr.corner.includes('w') ? tr.start.x + tr.start.w : tr.start.x,
        y: tr.corner.includes('n') ? tr.start.y + tr.start.h : tr.start.y,
      }
      const farX = tr.corner.includes('w') ? tr.start.x : tr.start.x + tr.start.w
      const farY = tr.corner.includes('n') ? tr.start.y : tr.start.y + tr.start.h
      const ratio = Math.max(
        0.05,
        Math.hypot(pt.x - anchor.x, pt.y - anchor.y) /
          Math.max(8, Math.hypot(farX - anchor.x, farY - anchor.y)),
      )
      draft.w = Math.max(24, tr.start.w * ratio)
      draft.h = Math.max(24, tr.start.h * ratio)
      draft.x = tr.corner.includes('w') ? anchor.x - draft.w : anchor.x
      draft.y = tr.corner.includes('n') ? anchor.y - draft.h : anchor.y
      if (draft.kind === 'text') {
        ;(draft as TextObj).fontSize = Math.max(8, (tr.start as TextObj).fontSize * ratio)
      }
    }
    draftObjRef.current = draft
    markDirty()
  }

  const onPointerUp = (e: React.PointerEvent) => {
    if (!active && !visibleNow()) return
    const pt = toPage(e)
    touchPts.current.delete(e.pointerId)
    if (touchPts.current.size < 2 && gesture.current) {
      const finalZoom = gesture.current.liveZoom ?? gesture.current.zoom
      clearGestureZoomStyles()
      gesture.current = null
      gesturingRef.current = false
      if (Math.abs(finalZoom - zoom) > 0.001) dispatch({ type: 'SET_ZOOM', zoom: finalZoom })
      setRecomposeTick(t => t + 1) // sharp recompose at the final zoom
      return
    }
    if (touchPts.current.size >= 1 && gesture.current) return // still finishing a gesture
    const upTime = Date.now()

    const tr = transformRef.current
    if (tr) {
      const draft = draftObjRef.current
      transformRef.current = null
      draftObjRef.current = null
      hideIdsRef.current.clear()
      setHideVersion(v => v + 1)
      if (draft) dispatch({ type: 'UPDATE_OBJ', id: tr.id, patch: draft as never })
      markDirty()
      return
    }

    const s = strokeRef.current
    if (s) {
      strokeRef.current = null
      const moved = startPointRef.current ? dist(startPointRef.current, pt) : 99
      const quick = upTime - startAtRef.current < 320 && moved < 6 / zoom
      if (quick && s.tool !== 'eraser') {
        const o = objAt(pt)
        if (o) {
          if (o.kind === 'text' && state.selection.type === 'obj' && state.selection.id === o.id) {
            dispatch({ type: 'SET_EDITING_TEXT', id: o.id })
          } else {
            dispatch({ type: 'SET_SELECTION', selection: { type: 'obj', id: o.id } })
          }
        } else if (state.selection.type !== 'none') {
          dispatch({ type: 'SET_SELECTION', selection: { type: 'none' } })
        } else {
          commitStroke(s, pt)
        }
        markDirty()
        return
      }
      commitStroke(s, pt)
      markDirty()
      return
    }

    const lp = lassoRef.current
    if (lp) {
      lassoRef.current = null
      if (lp.length > 8) finishLasso(lp)
      markDirty()
      return
    }

    if (objHitIdsRef.current.length) {
      dispatch({ type: 'DELETE_ELEMS', ids: objHitIdsRef.current })
      objHitIdsRef.current = []
      hideIdsRef.current.clear()
      setHideVersion(v => v + 1)
    }
    void e
    markDirty()
  }

  function commitStroke(s: Stroke, pt: Pt) {
    if (s.pts.length < 2 && s.tool !== 'eraser') {
      s.pts = [pt, { ...pt, x: pt.x + 0.4 }]
    }
    if (state.rulerOn && s.tool !== 'eraser') {
      const clipped = clipToRuler(s.pts)
      if (clipped.length < 2) return
      s.pts = clipped
    }
    const pausedLong = Date.now() - lastMoveAtRef.current > 280
    const shapeTools: string[] = ['pen', 'marker', 'pencil', 'monoline', 'crayon']
    if (pausedLong && shapeTools.includes(s.tool) && s.pts.length > 9) {
      const rec = recognizeShape(s.pts)
      if (rec) {
        s.pts = rec.pts
        s.shape = rec.kind
      }
    }
    dispatch({ type: 'COMMIT_STROKE', stroke: s })
  }

  function finishLasso(poly: Pt[]) {
    const strokeIds = elems
      .filter(e => e.kind === 'stroke' && (e as Stroke).tool !== 'eraser' && strokeHitByLasso((e as Stroke).pts, poly))
      .map(e => e.id)
    if (strokeIds.length) {
      dispatch({ type: 'SET_SELECTION', selection: { type: 'strokes', ids: strokeIds } })
      return
    }
    const objs = elems.filter(e => e.kind !== 'stroke').sort((a, b) => b.createdAt - a.createdAt)
    const pb = bbox(poly)
    for (const o of objs) {
      const b = o as BaseObj
      const corners = [
        { x: b.x, y: b.y }, { x: b.x + b.w, y: b.y },
        { x: b.x + b.w, y: b.y + b.h }, { x: b.x, y: b.y + b.h },
      ]
      if (corners.some(c => pointInPoly(c, poly)) || rectsOverlap(pb, { x: b.x, y: b.y, w: b.w, h: b.h })) {
        dispatch({ type: 'SET_SELECTION', selection: { type: 'obj', id: o.id } })
        return
      }
    }
    dispatch({ type: 'SET_SELECTION', selection: { type: 'none' } })
  }

  useEffect(() => {
    if (!active && state.selection.type !== 'none') {
      dispatch({ type: 'SET_SELECTION', selection: { type: 'none' } })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active])

  // ── selection floating bar (Set Colour + More) ──
  const sel = state.selection
  let selBar: React.ReactNode = null
  if (active && sel.type !== 'none' && !state.editingTextId) {
    let box: { x: number; y: number; w: number; h: number } | null = null
    let target: ColorTarget = 'selection'
    if (sel.type === 'strokes') {
      const strokes = elems.filter(el => sel.ids.includes(el.id)) as Stroke[]
      if (strokes.length) {
        let bb = bbox(strokes[0].pts)
        for (const st of strokes.slice(1)) bb = bbUnion(bb, bbox(st.pts))
        box = bb
      }
    } else {
      const o = elems.find(el => el.id === sel.id) as BaseObj | undefined
      if (o) {
        box = { x: o.x, y: o.y, w: o.w, h: o.h }
        if (o.kind === 'text') target = 'text'
        else if (o.kind === 'shape') target = 'shapeStroke'
      }
    }
    if (box) {
      selBar = (
        <div
          className="sel-bar"
          style={{ left: (box.x + box.w / 2) * zoom, top: Math.max(4, box.y * zoom - 48) }}
        >
          <button className="sel-color" style={{ background: state.color }} onClick={() => setCpOpen(true)} title="Set colour" />
          <button className="sel-more" onClick={() => setSelMenu(v => !v)} title="More">
            <DotsIcon size={16} />
          </button>
          {selMenu && (
            <div className="menu sel-menu">
              <button className="menu-row" onClick={() => { cutSelection(); setSelMenu(false) }}>Cut</button>
              <button className="menu-row" onClick={() => { copySelection(); setSelMenu(false) }}>Copy</button>
              <button className="menu-row" onClick={() => { duplicateSelection(); setSelMenu(false) }}>Duplicate</button>
              <button className="menu-row danger" onClick={() => {
                dispatch(sel.type === 'strokes'
                  ? { type: 'DELETE_ELEMS', ids: sel.ids }
                  : { type: 'DELETE_ELEMS', ids: [sel.id] })
                dispatch({ type: 'SET_SELECTION', selection: { type: 'none' } })
                setSelMenu(false)
              }}>Delete</button>
            </div>
          )}
          {cpOpen && <ColorPopover target={target} onClose={() => setCpOpen(false)} />}
        </div>
      )
    }
  }

  function currentSelection(): { strokes: Stroke[]; objs: Elem[] } {
    if (sel.type === 'strokes') {
      return { strokes: elems.filter(el => sel.ids.includes(el.id)) as Stroke[], objs: [] }
    }
    if (sel.type === 'obj') {
      const o = elems.find(el => el.id === sel.id)
      return { strokes: [], objs: o && o.kind !== 'stroke' ? [o] : [] }
    }
    return { strokes: [], objs: [] }
  }

  function cutSelection() {
    const { strokes, objs } = currentSelection()
    window.__markupClipboard = { strokes, objs }
    const ids = [...strokes.map(s => s.id), ...objs.map(o => o.id)]
    dispatch({ type: 'DELETE_ELEMS', ids })
    dispatch({ type: 'SET_SELECTION', selection: { type: 'none' } })
  }

  function copySelection() {
    const { strokes, objs } = currentSelection()
    window.__markupClipboard = { strokes, objs }
  }

  function duplicateSelection() {
    const { strokes, objs } = currentSelection()
    const now = Date.now()
    for (const st of strokes) {
      dispatch({
        type: 'COMMIT_STROKE',
        stroke: { ...st, id: uid(), createdAt: now + Math.random(), pts: st.pts.map(p => ({ ...p, x: p.x + 24, y: p.y + 24 })) },
      })
    }
    for (const o of objs) {
      dispatch({ type: 'ADD_OBJ', obj: { ...(o as BaseObj), id: uid(), createdAt: now, x: (o as BaseObj).x + 24, y: (o as BaseObj).y + 24 } as Elem })
    }
  }

  // paste (event from App keyboard handler)
  useEffect(() => {
    const handler = (ev: Event) => {
      const ce = ev as CustomEvent<{ page: string }>
      if (!active || ce.detail?.page !== page.id) return
      const clip = window.__markupClipboard
      if (!clip) return
      const now = Date.now()
      for (const st of clip.strokes) {
        dispatch({ type: 'COMMIT_STROKE', stroke: { ...st, id: uid(), page: page.id, createdAt: now + Math.random() } })
      }
      for (const o of clip.objs) {
        dispatch({ type: 'ADD_OBJ', obj: { ...(o as BaseObj), id: uid(), page: page.id, createdAt: now } as Elem })
      }
    }
    window.addEventListener('markup-paste', handler)
    return () => window.removeEventListener('markup-paste', handler)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active])

  const showRuler = active && state.rulerOn
  const rulerPx = {
    left: ruler.cx * zoom,
    top: ruler.cy * zoom,
    width: ruler.len * zoom,
    transform: `translate(-50%, -50%) rotate(${ruler.angle}rad)`,
  }

  if (!near) {
    // virtualized placeholder: keeps layout size without any canvas work
    return (
      <div
        className="page-wrap page-ph"
        data-page={page.id}
        data-pw={page.w}
        data-ph={page.h}
        style={{ width: page.w * zoom, height: page.h * zoom }}
      />
    )
  }

  return (
    <div
      className="page-wrap"
      data-page={page.id}
      data-pw={page.w}
      data-ph={page.h}
      ref={wrapRef}
      style={{ width: page.w * zoom, height: page.h * zoom }}
    >
      <canvas ref={composeRef} className="page-canvas" />
      <canvas ref={detailRef} className="page-detail" style={{ display: 'none' }} />
      <canvas
        ref={overlayRef}
        className="page-overlay"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      />
      {showRuler && (
        <div className="ruler" style={rulerPx} onPointerDown={e => e.stopPropagation()}>
          <div
            className="ruler-body"
            onPointerDown={startRulerDrag}
            onPointerMove={moveRuler}
            onPointerUp={() => { rulerDrag.current = null }}
            onPointerCancel={() => { rulerDrag.current = null }}
          >
            {Array.from({ length: Math.max(2, Math.floor(ruler.len / 24)) }).map((_, i) => (
              <span key={i} className={'tick' + (i % 4 === 0 ? ' big' : '')} style={{ left: i * 24 }} />
            ))}
          </div>
          <div
            className="ruler-rot"
            onPointerDown={startRulerRotate}
            onPointerMove={moveRuler}
            onPointerUp={() => { rulerDrag.current = null }}
            onPointerCancel={() => { rulerDrag.current = null }}
          />
        </div>
      )}
      {selBar}
      {active && state.editingTextId && (() => {
        const t = state.doc.elems.find(e2 => e2.id === state.editingTextId)
        if (t && t.kind === 'text' && t.page === page.id) {
          return <TextEditor obj={t} zoom={zoom} />
        }
        return null
      })()}
    </div>
  )

  function startRulerDrag(ev: React.PointerEvent) {
    try { (ev.target as HTMLElement).setPointerCapture(ev.pointerId) } catch { /* noop */ }
    rulerDrag.current = { type: 'move', sx: ev.clientX, sy: ev.clientY, cx: ruler.cx, cy: ruler.cy }
  }
  function startRulerRotate(ev: React.PointerEvent) {
    try { (ev.target as HTMLElement).setPointerCapture(ev.pointerId) } catch { /* noop */ }
    const rect = overlayRef.current!.getBoundingClientRect()
    const s = rect.width / page.w
    const px = (ev.clientX - rect.left) / s, py = (ev.clientY - rect.top) / s
    rulerDrag.current = {
      type: 'rotate',
      cx: ruler.cx, cy: ruler.cy,
      a0: Math.atan2(py - ruler.cy, px - ruler.cx),
      angle0: ruler.angle,
    }
  }
  function moveRuler(ev: React.PointerEvent) {
    const d = rulerDrag.current
    if (!d) return
    const rect = overlayRef.current!.getBoundingClientRect()
    const s = rect.width / page.w
    if (d.type === 'move') {
      setRuler(r => ({ ...r, cx: d.cx + (ev.clientX - d.sx) / s, cy: d.cy + (ev.clientY - d.sy) / s }))
    } else {
      const px = (ev.clientX - rect.left) / s, py = (ev.clientY - rect.top) / s
      setRuler(r => ({ ...r, angle: d.angle0 + (Math.atan2(py - d.cy, px - d.cx) - d.a0) }))
    }
  }
}

declare global {
  interface Window { __markupClipboard?: { strokes: Stroke[]; objs: Elem[] } }
}

export type { ObjKind, ShapeKind }

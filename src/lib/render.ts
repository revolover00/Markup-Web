// Stroke rasterization (PencilKit-style per-tool renderers), object drawing,
// page composition and export helpers.

import { getStroke } from 'perfect-freehand'
import type { Doc, DrawToolId, Elem, LoupeObj, Page, Pt, ShapeObj, Stroke, TextObj } from '../types'
import { bgSrc, loadImage } from './assets'

import { LOW_MEM } from './lowmem'
export { LOW_MEM }

// ── Tool render parameters ───────────────────────────────────────────────────

interface ToolParams {
  thinning: number
  smoothing: number
  streamline: number
  taperStart?: number
  taperEnd?: number
}

const TOOL_PARAMS: Record<DrawToolId, ToolParams> = {
  pen: { thinning: 0.56, smoothing: 0.46, streamline: 0.4 },
  monoline: { thinning: 0, smoothing: 0.5, streamline: 0.45 },
  marker: { thinning: 0.06, smoothing: 0.62, streamline: 0.5 },
  pencil: { thinning: 0.68, smoothing: 0.4, streamline: 0.32, taperStart: 4 },
  reed: { thinning: 0.92, smoothing: 0.5, streamline: 0.42, taperEnd: 14 },
  crayon: { thinning: 0.5, smoothing: 0.42, streamline: 0.3 },
  watercolor: { thinning: 0.2, smoothing: 0.65, streamline: 0.5 },
  calligraphy: { thinning: 0.9, smoothing: 0.5, streamline: 0.4 },
}

const REED_NIB = -0.72 // broad-edge nib angle (radians)
const CALLIG_NIB = -0.6

/** Direction-based pressure for calligraphy tools (broad-edge pen model). */
function nibPressure(pts: Pt[], nib: number, floor: number): Pt[] {
  const out: Pt[] = new Array(pts.length)
  const raw: number[] = new Array(pts.length)
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)]
    const b = pts[Math.min(pts.length - 1, i + 1)]
    const th = Math.atan2(b.y - a.y, b.x - a.x)
    raw[i] = Math.max(floor, Math.min(1, Math.abs(Math.sin(th - nib)) ** 1.15))
  }
  // smooth pressure so the nib transition stays clean
  for (let i = 0; i < pts.length; i++) {
    let s = 0, n = 0
    for (let d = -3; d <= 3; d++) {
      const j = i + d
      if (j >= 0 && j < raw.length) { s += raw[j]; n++ }
    }
    out[i] = { ...pts[i], p: s / n }
  }
  return out
}

function outlineFor(stroke: Stroke, last: boolean): number[][] {
  const isEraser = stroke.tool === 'eraser'
  const params = TOOL_PARAMS[(isEraser ? 'monoline' : stroke.tool) as DrawToolId] ?? TOOL_PARAMS.pen
  let pts = stroke.pts
  if (stroke.tool === 'reed') pts = nibPressure(pts, REED_NIB, 0.14)
  if (stroke.tool === 'calligraphy') pts = nibPressure(pts, CALLIG_NIB, 0.3)
  return getStroke(pts.map(p => [p.x, p.y, p.p]), {
    size: stroke.size,
    thinning: params.thinning,
    smoothing: params.smoothing,
    streamline: params.streamline,
    simulatePressure: stroke.sim === true && !isEraser,
    last,
    easing: t => t,
    start: { taper: params.taperStart ?? 0, cap: true },
    end: { taper: params.taperEnd ?? 0, cap: true },
  })
}

function pathFromOutline(outline: number[][]): Path2D {
  const path = new Path2D()
  const len = outline.length
  if (len === 0) return path
  path.moveTo(outline[0][0], outline[0][1])
  if (len < 3) {
    path.lineTo(outline[len - 1][0] + 0.01, outline[len - 1][1])
    return path
  }
  for (let i = 0; i < len; i++) {
    const [x0, y0] = outline[i]
    const [x1, y1] = outline[(i + 1) % len]
    path.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2)
  }
  path.closePath()
  return path
}

// ── Grain pattern (pencil / crayon) ─────────────────────────────────────────

let grainFine: CanvasPattern | null = null
let grainCoarse: CanvasPattern | null = null

function makeGrain(coarse: boolean): CanvasPattern | null {
  const c = document.createElement('canvas')
  c.width = c.height = 120
  const ctx = c.getContext('2d')!
  const n = coarse ? 900 : 1600
  for (let i = 0; i < n; i++) {
    const x = Math.random() * 120
    const y = Math.random() * 120
    const a = Math.random()
    ctx.fillStyle = a > 0.5 ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.28)'
    const s = coarse ? 1 + Math.random() * 2.2 : Math.random() * 1.4
    ctx.fillRect(x, y, s, s)
  }
  return ctx.createPattern(c, 'repeat')
}

function grain(ctx: CanvasRenderingContext2D, coarse: boolean) {
  if (coarse && !grainCoarse) grainCoarse = makeGrain(true)
  if (!coarse && !grainFine) grainFine = makeGrain(false)
  const pat = coarse ? grainCoarse : grainFine
  if (!pat) return
  ctx.save()
  ctx.globalCompositeOperation = 'source-atop'
  ctx.globalAlpha = coarse ? 0.6 : 0.42
  ctx.fillStyle = pat
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  ctx.restore()
}

// ── Stroke rasterization cache (LRU — unbounded canvases here OOM big docs) ──

const strokeCache = new Map<string, HTMLCanvasElement>()
const STROKE_BUDGET_PX = LOW_MEM ? 6_000_000 : 12_000_000
let strokeBudgetUsed = 0

function strokePx(c: HTMLCanvasElement) {
  return c.width * c.height
}

function strokeLruTouch(id: string) {
  const c = strokeCache.get(id)
  if (c) { strokeCache.delete(id); strokeCache.set(id, c) }
}

function strokeLruEvict() {
  for (const [id, c] of strokeCache) {
    if (strokeBudgetUsed <= STROKE_BUDGET_PX) break
    strokeBudgetUsed -= strokePx(c)
    strokeCache.delete(id)
    c.width = c.height = 0
  }
}

export function clearStrokeCache() {
  strokeCache.clear()
  strokeBudgetUsed = 0
}

function padFor(stroke: Stroke): number {
  if (stroke.tool === 'watercolor') return stroke.size + 18
  return Math.ceil(stroke.size * 0.8) + 8
}

export function rasterizeStroke(stroke: Stroke): HTMLCanvasElement {
  const hit = strokeCache.get(stroke.id)
  if (hit) { strokeLruTouch(stroke.id); return hit }
  const pad = padFor(stroke)
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (const p of stroke.pts) {
    if (p.x < minX) minX = p.x
    if (p.y < minY) minY = p.y
    if (p.x > maxX) maxX = p.x
    if (p.y > maxY) maxY = p.y
  }
  if (!isFinite(minX)) minX = minY = maxX = maxY = 0
  const w = Math.max(2, Math.ceil(maxX - minX) + pad * 2)
  const h = Math.max(2, Math.ceil(maxY - minY) + pad * 2)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.translate(pad - minX, pad - minY)

  const outline = outlineFor(stroke, true)
  const path = pathFromOutline(outline)
  const eraser = stroke.tool === 'eraser'

  if (eraser) {
    ctx.fillStyle = '#000'
    ctx.fill(path)
  } else if (stroke.tool === 'watercolor') {
    // soft bloom: layered blurred fills
    const base = document.createElement('canvas')
    base.width = w; base.height = h
    const bctx = base.getContext('2d')!
    bctx.translate(pad - minX, pad - minY)
    bctx.fillStyle = stroke.color
    bctx.globalAlpha = 0.62
    bctx.fill(path)
    ctx.filter = 'blur(7px)'
    ctx.globalAlpha = 0.55
    ctx.drawImage(base, 0, 0, w, h)
    ctx.filter = 'blur(2px)'
    ctx.globalAlpha = 0.6
    ctx.drawImage(base, 0, 0, w, h)
    ctx.filter = 'none'
    ctx.globalAlpha = 0.5
    ctx.drawImage(base, 0, 0, w, h)
  } else if (stroke.tool === 'pencil' || stroke.tool === 'crayon') {
    ctx.fillStyle = stroke.color
    ctx.globalAlpha = stroke.tool === 'crayon' ? 0.82 : 0.92
    ctx.fill(path)
    ctx.globalAlpha = 1
    grain(ctx, stroke.tool === 'crayon')
  } else {
    ctx.fillStyle = stroke.color
    ctx.fill(path)
  }

  strokeBudgetUsed += strokePx(canvas)
  strokeCache.set(stroke.id, canvas)
  strokeLruEvict()
  return canvas
}

export function drawStroke(ctx: CanvasRenderingContext2D, stroke: Stroke) {
  const cache = rasterizeStroke(stroke)
  const pad = padFor(stroke)
  let minX = Infinity, minY = Infinity
  for (const p of stroke.pts) {
    if (p.x < minX) minX = p.x
    if (p.y < minY) minY = p.y
  }
  if (!isFinite(minX)) minX = minY = 0
  ctx.save()
  ctx.globalAlpha = stroke.tool === 'eraser' ? 1 : stroke.opacity
  ctx.globalCompositeOperation =
    stroke.tool === 'eraser' ? 'destination-out' :
    stroke.tool === 'marker' ? 'multiply' : 'source-over'
  ctx.drawImage(cache, minX - pad, minY - pad)
  ctx.restore()
}

/** Draw the in-flight stroke on the live overlay canvas. */
export function drawLiveStroke(ctx: CanvasRenderingContext2D, stroke: Stroke) {
  const outline = outlineFor(stroke, false)
  const path = pathFromOutline(outline)
  ctx.save()
  ctx.globalAlpha = stroke.tool === 'eraser' ? 1 : stroke.opacity
  ctx.globalCompositeOperation =
    stroke.tool === 'eraser' ? 'destination-out' :
    stroke.tool === 'marker' ? 'multiply' : 'source-over'
  ctx.fillStyle = stroke.tool === 'eraser' ? '#000' : stroke.color
  if (stroke.tool === 'pencil' || stroke.tool === 'crayon') {
    ctx.fill(path)
    grain(ctx, stroke.tool === 'crayon')
  } else if (stroke.tool === 'watercolor') {
    ctx.filter = 'blur(3px)'
    ctx.fill(path)
    ctx.filter = 'none'
    ctx.globalAlpha = stroke.opacity * 0.9
    ctx.fill(path)
  } else {
    ctx.fill(path)
  }
  ctx.restore()
}

// ── Object drawing ───────────────────────────────────────────────────────────

export function textMetrics(obj: TextObj, ctx?: CanvasRenderingContext2D): { w: number; h: number } {
  const lines = obj.text.split('\n')
  let w = 0
  const measure = ctx ?? document.createElement('canvas').getContext('2d')!
  measure.font = fontString(obj)
  for (const line of lines) {
    const m = measure.measureText(line || ' ')
    w = Math.max(w, m.width)
  }
  return { w: w + 8, h: lines.length * obj.fontSize * 1.32 + 8 }
}

function fontString(obj: TextObj): string {
  const style = obj.italic ? 'italic ' : ''
  const weight = obj.bold ? '700 ' : '400 '
  return `${style}${weight}${obj.fontSize}px ${obj.font}`
}

export function drawObj(ctx: CanvasRenderingContext2D, obj: Elem, images: Map<string, HTMLImageElement>) {
  if (obj.kind === 'stroke') return
  const cx = obj.x + obj.w / 2
  const cy = obj.y + obj.h / 2
  ctx.save()
  if (obj.rot) {
    ctx.translate(cx, cy)
    ctx.rotate(obj.rot)
    ctx.translate(-cx, -cy)
  }
  if (obj.kind === 'text') {
    const t = obj as TextObj
    ctx.font = fontString(t)
    ctx.textBaseline = 'top'
    ctx.fillStyle = t.color
    const lines = t.text.split('\n')
    const lh = t.fontSize * 1.32
    lines.forEach((line, i) => {
      const m = ctx.measureText(line)
      let x = t.x + 4
      if (t.align === 'center') x = t.x + (t.w - m.width) / 2
      if (t.align === 'right') x = t.x + t.w - m.width - 4
      const y = t.y + 4 + i * lh
      ctx.fillText(line, x, y)
      if (t.underline) {
        ctx.fillRect(x, y + t.fontSize * 1.08, m.width, Math.max(1, t.fontSize / 16))
      }
    })
  } else if (obj.kind === 'image' || obj.kind === 'signature') {
    const img = images.get(obj.src)
    if (img) {
      ctx.drawImage(img, obj.x, obj.y, obj.w, obj.h)
    } else {
      ctx.fillStyle = 'rgba(0,0,0,0.06)'
      ctx.fillRect(obj.x, obj.y, obj.w, obj.h)
    }
  } else if (obj.kind === 'sticker') {
    ctx.font = `${Math.min(obj.w, obj.h) * 0.86}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",system-ui`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText((obj as { glyph: string }).glyph, cx, cy + obj.h * 0.02)
  } else if (obj.kind === 'shape') {
    drawShape(ctx, obj as ShapeObj)
  }
  ctx.restore()
}

function drawShape(ctx: CanvasRenderingContext2D, obj: ShapeObj) {
  const { x, y, w, h } = obj
  ctx.globalAlpha = obj.opacity
  ctx.strokeStyle = obj.stroke
  ctx.fillStyle = obj.fill ?? 'transparent'
  ctx.lineWidth = obj.strokeWidth
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const path = shapePath(obj.shape, x, y, w, h)
  if (obj.fill && isClosed(obj.shape)) ctx.fill(path)
  ctx.stroke(path)
}

export function isClosed(kind: string): boolean {
  return !['line', 'arrow', 'arc', 'polyline90'].includes(kind)
}

function shapePath(kind: string, x: number, y: number, w: number, h: number): Path2D {
  const p = new Path2D()
  switch (kind) {
    case 'line':
      p.moveTo(x, y + h)
      p.lineTo(x + w, y)
      break
    case 'arrow': {
      const a = { x, y: y + h }, b = { x: x + w, y }
      const ang = Math.atan2(b.y - a.y, b.x - a.x)
      const hl = Math.min(24, Math.hypot(w, h) * 0.28)
      p.moveTo(a.x, a.y)
      p.lineTo(b.x, b.y)
      p.moveTo(b.x - hl * Math.cos(ang - 0.46), b.y - hl * Math.sin(ang - 0.46))
      p.lineTo(b.x, b.y)
      p.lineTo(b.x - hl * Math.cos(ang + 0.46), b.y - hl * Math.sin(ang + 0.46))
      break
    }
    case 'arc': {
      const r = Math.max(w, h)
      p.arc(x, y + h, r, -Math.PI / 2 - Math.atan2(h, w), 0.35, false)
      break
    }
    case 'polyline90': {
      p.moveTo(x, y + h)
      p.lineTo(x + w, y + h)
      p.lineTo(x + w, y)
      break
    }
    case 'rect':
      p.rect(x, y, w, h)
      break
    case 'ellipse':
      p.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2)
      break
    case 'triangle':
      p.moveTo(x + w / 2, y)
      p.lineTo(x + w, y + h)
      p.lineTo(x, y + h)
      p.closePath()
      break
    case 'pentagon': {
      for (let i = 0; i <= 5; i++) {
        const t = (i / 5) * Math.PI * 2 - Math.PI / 2
        const px = x + w / 2 + (w / 2) * Math.cos(t)
        const py = y + h / 2 + (h / 2) * Math.sin(t)
        if (i === 0) p.moveTo(px, py)
        else p.lineTo(px, py)
      }
      p.closePath()
      break
    }
    case 'star': {
      const cx = x + w / 2, cy = y + h / 2
      for (let i = 0; i <= 10; i++) {
        const rad = i % 2 === 0 ? Math.max(w, h) / 2 : (Math.max(w, h) / 2) * 0.45
        const t = (i / 10) * Math.PI * 2 - Math.PI / 2
        const px = cx + rad * Math.cos(t)
        const py = cy + rad * Math.sin(t)
        if (i === 0) p.moveTo(px, py)
        else p.lineTo(px, py)
      }
      p.closePath()
      break
    }
    case 'heart': {
      const sw = w / 32, sh = h / 30
      for (let i = 0; i <= 64; i++) {
        const t = (i / 64) * Math.PI * 2
        const hx = 16 * Math.sin(t) ** 3
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))
        const px = x + w / 2 + hx * sw
        const py = y + h / 2 + (hy * sh - h * 0.02)
        if (i === 0) p.moveTo(px, py)
        else p.lineTo(px, py)
      }
      p.closePath()
      break
    }
    case 'cloud': {
      const cx = x + w / 2, cy = y + h / 2
      for (let i = 0; i <= 60; i++) {
        const t = (i / 60) * Math.PI * 2 - Math.PI / 2
        const mod = 1 + 0.13 * Math.sin(6 * t) - 0.05
        const px = cx + (w / 2) * mod * Math.cos(t)
        const py = cy + (h / 2) * mod * Math.sin(t)
        if (i === 0) p.moveTo(px, py)
        else p.lineTo(px, py)
      }
      p.closePath()
      break
    }
    case 'bubble': {
      const r = Math.min(w, h) * 0.16
      p.roundRect?.(x, y, w, h, r)
      if (!p.roundRect) p.rect(x, y, w, h)
      // tail
      const tx = x + w * 0.24, ty = y + h
      p.moveTo(tx + 10, ty)
      p.lineTo(tx - 12, ty + Math.min(22, h * 0.16))
      p.lineTo(tx + 2, ty)
      break
    }
  }
  return p
}

// ── Page composition ─────────────────────────────────────────────────────────

// Hard pixel budget per page bitmap: keeps even zoomed 3× A4 renders under
// ~50 MB GPU memory so huge documents never crash the tab (mobile included).
// Per-canvas pixel budget. A single capped canvas at 12M px is ~48MB of
// raster memory; a few pages × two canvases at high devicePixelRatio used to
// push past what memory-constrained renderers can hold and crashed the tab.
// The budget shrinks on ultra-dense displays (dpr³ → 5M px ≈ 20MB each) while
// normal-density devices (iPad-class, dpr ≤ 2) keep the full 12M quality cap.
export function canvasBudgetPx(): number {
  const dpr = typeof devicePixelRatio === 'number' && devicePixelRatio > 0 ? devicePixelRatio : 1
  const base = Math.min(12_000_000, Math.round(45_000_000 / (dpr * dpr)))
  return LOW_MEM ? Math.min(base, 6_000_000) : base
}

const MAX_COMPOSE_PIXELS = canvasBudgetPx()

function capScale(page: { w: number; h: number }, scale: number): number {
  const raw = page.w * scale * (page.h * scale)
  if (raw > MAX_COMPOSE_PIXELS) {
    return scale * Math.sqrt(MAX_COMPOSE_PIXELS / raw)
  }
  return scale
}

export interface ComposeOpts {
  scale: number
  images: Map<string, HTMLImageElement>
  hideIds?: Set<string>
}

export function composePage(
  canvas: HTMLCanvasElement,
  page: Page,
  elems: Elem[],
  opts: ComposeOpts,
) {
  const { images, hideIds } = opts
  const scale = capScale(page, opts.scale)
  const W = Math.round(page.w * scale)
  const H = Math.round(page.h * scale)
  if (canvas.width !== W) canvas.width = W
  if (canvas.height !== H) canvas.height = H
  const ctx = canvas.getContext('2d')!

  // render base content to a single reused offscreen buffer
  // (loupe magnification needs it; reuse avoids multi-hundred-MB spikes)
  const off = getOffscreen(W, H)
  const octx = off.getContext('2d')!
  // setTransform (NOT scale) — the buffer is reused across pages, and scale()
  // accumulates: the second same-size page would render at scale² and produce
  // blank/garbled output when navigating between pages.
  octx.setTransform(scale, 0, 0, scale, 0, 0)
  octx.fillStyle = '#ffffff'
  octx.fillRect(0, 0, page.w, page.h)
  const bgKey = bgSrc(page.bg)
  const bg = bgKey ? images.get(bgKey) : null
  if (bg) {
    const r = fitContain(bg.naturalWidth, bg.naturalHeight, page.w, page.h)
    octx.drawImage(bg, r.x, r.y, r.w, r.h)
  }
  const sorted = [...elems].filter(e => e.page === page.id && !hideIds?.has(e.id)).sort((a, b) => a.createdAt - b.createdAt)
  for (const el of sorted) {
    if (el.kind === 'stroke') drawStroke(octx, el)
    else if (el.kind !== 'loupe') drawObj(octx, el, images)
  }

  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, W, H)
  ctx.drawImage(off, 0, 0)

  // loupes magnify everything beneath them
  for (const el of sorted) {
    if (el.kind !== 'loupe') continue
    const loupe = el as LoupeObj
    const r = loupe.w / 2
    const cx = loupe.x + r
    const cy = loupe.y + loupe.h / 2
    ctx.save()
    ctx.beginPath()
    ctx.arc(cx * scale, cy * scale, r * scale, 0, Math.PI * 2)
    ctx.clip()
    const z = Math.max(1.2, loupe.zoom)
    const srcR = (r / z) * scale
    ctx.drawImage(
      off,
      (cx - r / z) * scale, (cy - loupe.h / 2 / z) * scale, srcR * 2, srcR * 2,
      (cx - r) * scale, (cy - loupe.h / 2) * scale, loupe.w * scale, loupe.h * scale,
    )
    ctx.restore()
    // rim + stem, like the Markup loupe
    ctx.save()
    ctx.lineWidth = 5 * scale
    ctx.strokeStyle = 'rgba(60,60,67,0.35)'
    ctx.beginPath()
    ctx.arc(cx * scale, cy * scale, r * scale, 0, Math.PI * 2)
    ctx.stroke()
    ctx.lineWidth = 1.5 * scale
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'
    ctx.beginPath()
    ctx.arc(cx * scale, cy * scale, (r - 2.5) * scale, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = 'rgba(120,120,128,0.55)'
    ctx.beginPath()
    ctx.arc(cx * scale, (loupe.y - 7) * scale, 3.2 * scale, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
}

export interface RegionOpts extends ComposeOpts {
  /** visible area to paint, in page coordinates */
  region: { x: number; y: number; w: number; h: number }
}

const MAX_REGION_PIXELS = 7_000_000

/**
 * Detail pass: paints ONE region of the page at the caller's (full) scale.
 * Zooming past the compose budget used to mean a soft upscaled bitmap everywhere;
 * instead the whole page stays at the base resolution while the visible region
 * gets its own sharp canvas layered above it — full detail without ever
 * exceeding mobile canvas limits (a whole-page 8x bitmap would be ~230M px²).
 */
export function composeRegion(
  canvas: HTMLCanvasElement,
  page: Page,
  elems: Elem[],
  opts: RegionOpts,
) {
  const { images, hideIds, region } = opts
  let scale = opts.scale
  const raw = region.w * region.h * scale * scale
  const maxRegion = LOW_MEM ? 4_000_000 : MAX_REGION_PIXELS
  if (raw > maxRegion) scale *= Math.sqrt(maxRegion / raw)
  const W = Math.max(2, Math.round(region.w * scale))
  const H = Math.max(2, Math.round(region.h * scale))
  if (canvas.width !== W) canvas.width = W
  if (canvas.height !== H) canvas.height = H
  const ctx = canvas.getContext('2d')!
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, W, H)

  const off = getOffscreen(W, H)
  const octx = off.getContext('2d')!
  // everything is translated so region origin maps to (0, 0)
  octx.setTransform(scale, 0, 0, scale, -region.x * scale, -region.y * scale)
  octx.fillStyle = '#ffffff'
  octx.fillRect(region.x, region.y, region.w, region.h)
  const bgKey = bgSrc(page.bg)
  const bg = bgKey ? images.get(bgKey) : null
  if (bg) {
    const r = fitContain(bg.naturalWidth, bg.naturalHeight, page.w, page.h)
    octx.drawImage(bg, r.x, r.y, r.w, r.h)
  }
  const sorted = [...elems]
    .filter(e => e.page === page.id && !hideIds?.has(e.id))
    .sort((a, b) => a.createdAt - b.createdAt)
  for (const el of sorted) {
    if (el.kind === 'stroke') drawStroke(octx, el)
    else if (el.kind !== 'loupe') drawObj(octx, el, images)
  }
  ctx.drawImage(off, 0, 0)

  // loupes magnify the region buffer (clipped at region edges — loupes that
  // sit mostly outside the visible area are already off-screen)
  for (const el of sorted) {
    if (el.kind !== 'loupe') continue
    const loupe = el as LoupeObj
    const r = loupe.w / 2
    const cx = loupe.x + r
    const cy = loupe.y + loupe.h / 2
    const z = Math.max(1.2, loupe.zoom)
    const dx = (cx - region.x) * scale
    const dy = (cy - region.y) * scale
    ctx.save()
    ctx.beginPath()
    ctx.arc(dx, dy, r * scale, 0, Math.PI * 2)
    ctx.clip()
    ctx.drawImage(
      off,
      (cx - region.x - r / z) * scale,
      (cy - region.y - loupe.h / 2 / z) * scale,
      (r / z) * 2 * scale,
      (loupe.h / 2 / z) * 2 * scale,
      (cx - region.x - r) * scale,
      (cy - region.y - loupe.h / 2) * scale,
      loupe.w * scale,
      loupe.h * scale,
    )
    ctx.restore()
    ctx.save()
    ctx.lineWidth = 5 * scale
    ctx.strokeStyle = 'rgba(60,60,67,0.35)'
    ctx.beginPath()
    ctx.arc(dx, dy, r * scale, 0, Math.PI * 2)
    ctx.stroke()
    ctx.lineWidth = 1.5 * scale
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'
    ctx.beginPath()
    ctx.arc(dx, dy, (r - 2.5) * scale, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = 'rgba(120,120,128,0.55)'
    ctx.beginPath()
    ctx.arc(dx, (loupe.y - 7 - region.y) * scale, 3.2 * scale, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
}

let offscreenBuf: HTMLCanvasElement | null = null
function getOffscreen(w: number, h: number): HTMLCanvasElement {
  if (!offscreenBuf) offscreenBuf = document.createElement('canvas')
  if (offscreenBuf.width !== w) offscreenBuf.width = w
  if (offscreenBuf.height !== h) offscreenBuf.height = h
  return offscreenBuf
}

function fitContain(iw: number, ih: number, w: number, h: number) {
  const s = Math.min(w / iw, h / ih)
  const dw = iw * s, dh = ih * s
  return { x: (w - dw) / 2, y: (h - dh) / 2, w: dw, h: dh }
}

// ── Export ───────────────────────────────────────────────────────────────────

export function exportPageDataURL(page: Page, elems: Elem[], images: Map<string, HTMLImageElement>, scale = 2): string {
  const c = document.createElement('canvas')
  composePage(c, page, elems, { scale, images })
  const url = c.toDataURL('image/png')
  c.width = c.height = 0 // release immediately
  return url
}

/** Compose one page to an encoded Blob (JPEG for PDF pages — a PNG data
 * URL of a 2× A4 page is a 5-15MB string, and a 60-page export held
 * hundreds of MB of them, crashing memory-constrained renderers). */
export async function exportPageBlob(
  page: Page,
  elems: Elem[],
  images: Map<string, HTMLImageElement>,
  scale = 2,
): Promise<Blob | null> {
  const c = document.createElement('canvas')
  composePage(c, page, elems, { scale, images })
  const blob = await new Promise<Blob | null>(res => c.toBlob(res, 'image/jpeg', 0.92))
  c.width = c.height = 0 // release immediately
  return blob
}

export function downloadDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement('a')
  a.href = dataUrl
  a.download = filename
  a.click()
}

export async function buildPdf(
  doc: Doc,
  onProgress?: (done: number, total: number) => void,
): Promise<Blob> {
  const { PDFDocument } = await import('pdf-lib')
  const pdf = await PDFDocument.create()
  // Element (annotation) images can be shared across pages — keep them in a
  // small session cache. Page BACKGROUNDS are never cached here: they are
  // multi-megabyte bitmaps, and decoding every page's background up front
  // (Promise.all over the whole document) is what exhausted renderer memory
  // on mobile Chrome — some decodes failed (onerror → null) and the page was
  // drawn blank, i.e. white pages in the exported PDF — or the tab crashed.
  const elemImages = new Map<string, HTMLImageElement>()
  let i = 0
  for (const page of doc.pages) {
    const images = new Map<string, HTMLImageElement>()
    // 1) page background — one page at a time, just before composing it
    const bgKey = bgSrc(page.bg)
    if (bgKey) {
      let img = await loadImage(bgKey)
      if (!img) {
        // give the renderer a beat to release pending decodes, then retry once
        await new Promise(r => setTimeout(r, 150))
        img = await loadImage(bgKey)
      }
      if (!img) throw new Error(`Export failed: could not decode the background of page ${i + 1}. Free some memory and try again.`)
      images.set(bgKey, img)
    }
    // 2) element images referenced by this page only
    for (const e of doc.elems) {
      if (e.page !== page.id) continue
      const src = e.kind === 'image' || e.kind === 'signature' ? e.src : null
      if (!src || images.has(src)) continue
      let img = elemImages.get(src)
      if (!img) {
        const loaded = await loadImage(src)
        if (loaded) { img = loaded; elemImages.set(src, loaded) }
      }
      if (img) images.set(src, img)
    }
    // 3) compose + encode — retry at lower scale if toBlob returns null under
    //    memory pressure; never silently drop a page from the output PDF
    let blob = await exportPageBlob(page, doc.elems, images, 2)
    for (const retryScale of [1, 0.5]) {
      if (blob) break
      blob = await exportPageBlob(page, doc.elems, images, retryScale)
    }
    if (!blob) throw new Error(`Export failed: could not render page ${i + 1}. Free some memory and try again.`)
    const bytes = new Uint8Array(await blob.arrayBuffer())
    const jpg = await pdf.embedJpg(bytes)
    const p = pdf.addPage([page.w / 2, page.h / 2])
    p.drawImage(jpg, { x: 0, y: 0, width: page.w / 2, height: page.h / 2 })
    i++
    onProgress?.(i, doc.pages.length)
    await new Promise(r => setTimeout(r, 0)) // keep the UI responsive
  }
  const bytes = await pdf.save()
  return new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' })
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

// Shape recognition + perfect-shape generators (Markup "draw a shape, pause → snap").

import type { Pt, ShapeKind } from '../types'
import { resample, pathLength, dist, bbox } from './geometry'

const N = 144

export interface Recognized {
  kind: ShapeKind
  pts: Pt[]
}

interface CornerInfo { i: number; turn: number }

/** Signed turn angle at each sample (positive = CCW). */
function turnAngles(pts: Pt[], w: number, wrap: boolean): number[] {
  const n = pts.length
  const out: number[] = new Array(n).fill(0)
  for (let i = 0; i < n; i++) {
    const ia = i - w, ib = i + w
    if ((!wrap && (ia < 0 || ib >= n))) continue
    const a = pts[((ia % n) + n) % n]
    const b = pts[((ib % n) + n) % n]
    const c = pts[i]
    const v1x = c.x - a.x, v1y = c.y - a.y
    const v2x = b.x - c.x, v2y = b.y - c.y
    const l1 = Math.hypot(v1x, v1y), l2 = Math.hypot(v2x, v2y)
    if (l1 < 1e-6 || l2 < 1e-6) continue
    let ang = Math.atan2(v1x * v2y - v1y * v2x, v1x * v2x + v1y * v2y)
    out[i] = ang
  }
  return out
}

function pickCorners(turns: number[], threshold: number, wrap: boolean, minSep = 12): CornerInfo[] {
  const n = turns.length
  const cands: CornerInfo[] = []
  for (let i = 0; i < n; i++) {
    const t = turns[i]
    if (Math.abs(t) < threshold) continue
    let localMax = true
    for (let d = -4; d <= 4; d++) {
      const j = wrap ? ((i + d) % n + n) % n : i + d
      if (j < 0 || j >= n || j === i) continue
      if (Math.abs(turns[j]) > Math.abs(t)) { localMax = false; break }
    }
    if (localMax) cands.push({ i, turn: t })
  }
  // min separation, strongest first
  cands.sort((a, b) => Math.abs(b.turn) - Math.abs(a.turn))
  const kept: CornerInfo[] = []
  for (const c of cands) {
    if (!kept.some(k => {
      const d = Math.abs(k.i - c.i)
      return wrap ? Math.min(d, n - d) < minSep : d < minSep
    })) kept.push(c)
  }
  kept.sort((a, b) => a.i - b.i)
  return kept
}

function maxDeviation(pts: Pt[]): number {
  const a = pts[0], b = pts[pts.length - 1]
  const dx = b.x - a.x, dy = b.y - a.y
  const len = Math.hypot(dx, dy) || 1e-9
  let max = 0
  for (const p of pts) {
    const d = Math.abs((p.x - a.x) * dy - (p.y - a.y) * dx) / len
    if (d > max) max = d
  }
  return max
}

const near90 = (t: number) => Math.abs(Math.abs(t) - Math.PI / 2) < 0.5

export function recognizeShape(raw: Pt[]): Recognized | null {
  if (raw.length < 8) return null
  let pts = resample(raw, N)
  const len = pathLength(pts)
  if (len < 36) return null

  const closed = dist(pts[0], pts[N - 1]) < Math.max(len * 0.18, 34)

  // arrow: mostly-straight main shaft + short tail (V barbs) — checked first
  if (!closed) {
    const arrow = detectArrow(pts)
    if (arrow) return { kind: 'arrow', pts: arrow }
  }

  if (!closed) {
    const turns = turnAngles(pts, 6, false)
    const corners = pickCorners(turns, 0.68, false)
    const c = corners.length
    if (c === 0) {
      const dev = maxDeviation(pts)
      if (dev < len * 0.07) return { kind: 'line', pts: genLine(pts) }
      return { kind: 'arc', pts: genArc(pts, corners) }
    }
    if (c === 1) {
      if (near90(corners[0].turn)) return { kind: 'polyline90', pts: genPoly90(pts, corners) }
      return { kind: 'arc', pts: genArc(pts, corners) }
    }
    if (c === 2) {
      if (near90(corners[0].turn) && near90(corners[1].turn)) {
        return { kind: 'polyline90', pts: genPoly90(pts, corners) }
      }
      // arrow: short angled tail at the end
      const mainDir = Math.atan2(pts[corners[0].i].y - pts[0].y, pts[corners[0].i].x - pts[0].x)
      const tailLen = pathLength(pts.slice(corners[1].i))
      if (tailLen < len * 0.42) {
        const tailDir = Math.atan2(pts[N - 1].y - pts[corners[1].i].y, pts[N - 1].x - pts[corners[1].i].x)
        const diff = Math.abs(Math.atan2(Math.sin(tailDir - mainDir), Math.cos(tailDir - mainDir)))
        if (diff > 0.25 && diff < 1.35) return { kind: 'arrow', pts: genArrow(pts) }
      }
      return { kind: 'arc', pts: genArc(pts, corners) }
    }
    if (c >= 3 && corners.every(k => near90(k.turn))) {
      return { kind: 'polyline90', pts: genPoly90(pts, corners) }
    }
    return null
  }

  // closed shapes — rotate start to the point farthest from the centroid
  let cx = 0, cy = 0
  for (const p of pts) { cx += p.x; cy += p.y }
  cx /= N; cy /= N
  let farI = 0, farD = -1
  for (let i = 0; i < N; i++) {
    const d = Math.hypot(pts[i].x - cx, pts[i].y - cy)
    if (d > farD) { farD = d; farI = i }
  }
  pts = pts.slice(farI).concat(pts.slice(0, farI))
  const turns = turnAngles(pts, 6, true)
  const corners = pickCorners(turns, 0.6, true)
  const c = corners.length
  const reflex = corners.filter(k => k.turn < 0).length

  const bb = bbox(pts)
  const aspect = bb.w / Math.max(bb.h, 1)

  if (c <= 1) return { kind: 'ellipse', pts: genEllipse(bb) }
  if (c === 2 && reflex === 0) return { kind: 'ellipse', pts: genEllipse(bb) }
  if (c === 2 && reflex === 1) {
    const dip = corners.find(k => k.turn < 0)!
    return Math.abs(dip.turn) < 2.6 ? { kind: 'heart', pts: genHeart(bb) } : { kind: 'bubble', pts: genBubble(bb) }
  }
  if (c === 3 && reflex === 0) return { kind: 'triangle', pts: genPoly(corners, pts) }
  if (c === 4) {
    if (reflex >= 1) {
      // bubble tail (sharp spikes) vs heart dip
      const sharp = corners.filter(k => Math.abs(k.turn) > 1.9).length
      if (sharp >= 2) return { kind: 'bubble', pts: genBubble(bb) }
      if (reflex === 1 && aspect < 1.3) return { kind: 'heart', pts: genHeart(bb) }
      return { kind: 'bubble', pts: genBubble(bb) }
    }
    return { kind: 'rect', pts: genRect(bb) }
  }
  if (c === 5 && reflex === 0) return { kind: 'pentagon', pts: genPoly(corners, pts) }
  if (c >= 8 && c <= 13) {
    if (reflex >= Math.floor(c * 0.3)) {
      // alternating radii → star
      return { kind: 'star', pts: genStar(bb, cx, cy) }
    }
    return { kind: 'cloud', pts: genCloud(bb, Math.max(5, Math.min(9, c - 3))) }
  }
  if (c >= 6 && c <= 7 && reflex === 0) return { kind: 'cloud', pts: genCloud(bb, 6) }
  if (c >= 3 && reflex === 1 && aspect < 1.4) return { kind: 'heart', pts: genHeart(bb) }
  if (c >= 6 && reflex === 0) return { kind: 'cloud', pts: genCloud(bb, 6) }
  return { kind: 'ellipse', pts: genEllipse(bb) }
}

// ── Generators ───────────────────────────────────────────────────────────────

/** V-arrow: tip = farthest point from start; short tail afterwards = barbs. */
function detectArrow(pts: Pt[]): Pt[] | null {
  const n = pts.length
  const a = pts[0]
  let tipI = 1
  let tipD = -1
  for (let i = 1; i < n; i++) {
    const d = dist(a, pts[i])
    if (d > tipD) { tipD = d; tipI = i }
  }
  const len = pathLength(pts)
  if (tipD < len * 0.5) return null
  const tailLen = pathLength(pts.slice(tipI))
  if (tailLen > len * 0.42 || tailLen < 12) return null
  // barb farthest from the last point (the other barb end)
  const last = pts[n - 1]
  let barbI = tipI
  let best = -1
  for (let i = tipI; i < n; i++) {
    const d = dist(last, pts[i])
    if (d > best) { best = d; barbI = i }
  }
  if (best < 10) return null
  const tip = pts[tipI]
  const b1 = pts[barbI]
  const out: Pt[] = []
  const steps = 48
  const seg = (p0: Pt, p1: Pt, count: number) => {
    for (let i = 0; i <= count; i++) {
      const t = i / count
      out.push({ x: p0.x + (p1.x - p0.x) * t, y: p0.y + (p1.y - p0.y) * t, p: 1 })
    }
  }
  void steps
  seg(a, tip, 36)
  seg(tip, b1, 4)
  seg(b1, tip, 4)
  seg(tip, last, 4)
  return out
}

function ptsFromCoords(list: Array<[number, number]>): Pt[] {
  return list.map(([x, y]) => ({ x, y, p: 1 }))
}

function genLine(pts: Pt[]): Pt[] {
  return [pts[0], pts[N - 1]]
}

function genArc(pts: Pt[], corners: CornerInfo[]): Pt[] {
  const a = pts[0], b = pts[N - 1]
  // pick a mid anchor: max deviation point or corner
  let mid = pts[Math.floor(N / 2)]
  let best = -1
  for (const p of pts) {
    const d = distToSeg(p, a, b)
    if (d > best) { best = d; mid = p }
  }
  const r = circleFrom3(a, mid, b)
  if (!r) return [a, b]
  const a0 = Math.atan2(a.y - r.cy, a.x - r.cx)
  const a1 = Math.atan2(b.y - r.cy, b.x - r.cx)
  const am = Math.atan2(mid.y - r.cy, mid.x - r.cx)
  let sweep = a1 - a0
  // choose direction passing through the mid anchor
  const midRel = am - a0
  const norm = (x: number) => ((x % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)
  if (norm(midRel) > Math.PI) sweep = -(2 * Math.PI - norm(sweep))
  else sweep = norm(sweep)
  const steps = 48
  const out: Array<[number, number]> = []
  for (let i = 0; i <= steps; i++) {
    const t = a0 + sweep * (i / steps)
    out.push([r.cx + r.r * Math.cos(t), r.cy + r.r * Math.sin(t)])
  }
  return ptsFromCoords(out)
}

function distToSeg(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x, dy = b.y - a.y
  const l2 = dx * dx + dy * dy
  if (l2 === 0) return dist(p, a)
  const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2
  const tt = Math.max(0, Math.min(1, t))
  return Math.hypot(p.x - (a.x + tt * dx), p.y - (a.y + tt * dy))
}

function circleFrom3(a: Pt, b: Pt, c: Pt): { cx: number; cy: number; r: number } | null {
  const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y))
  if (Math.abs(d) < 1e-7) return null
  const ux = ((a.x ** 2 + a.y ** 2) * (b.y - c.y) + (b.x ** 2 + b.y ** 2) * (c.y - a.y) + (c.x ** 2 + c.y ** 2) * (a.y - b.y)) / d
  const uy = ((a.x ** 2 + a.y ** 2) * (c.x - b.x) + (b.x ** 2 + b.y ** 2) * (a.x - c.x) + (c.x ** 2 + c.y ** 2) * (b.x - a.x)) / d
  return { cx: ux, cy: uy, r: Math.hypot(a.x - ux, a.y - uy) }
}

function genArrow(pts: Pt[]): Pt[] {
  const a = pts[0], b = pts[N - 1]
  const ang = Math.atan2(b.y - a.y, b.x - a.x)
  const hl = Math.min(26, dist(a, b) * 0.3)
  const spread = 0.46
  const b1 = { x: b.x - hl * Math.cos(ang - spread), y: b.y - hl * Math.sin(ang - spread), p: 1 }
  const b2 = { x: b.x - hl * Math.cos(ang + spread), y: b.y - hl * Math.sin(ang + spread), p: 1 }
  return [a, b, b1, b, b2]
}

function genPoly90(pts: Pt[], corners: CornerInfo[]): Pt[] {
  const anchors = [pts[0], ...corners.map(c => pts[c.i]), pts[N - 1]]
  const flat: number[] = [anchors[0].x, anchors[0].y]
  let horiz = Math.abs(anchors[1].x - anchors[0].x) >= Math.abs(anchors[1].y - anchors[0].y)
  for (let i = 1; i < anchors.length; i++) {
    const prev = { x: flat[flat.length - 2], y: flat[flat.length - 1] }
    const t = anchors[i]
    if (horiz) flat.push(t.x, prev.y)
    else flat.push(prev.x, t.y)
    horiz = !horiz
  }
  return ptsFromCoords(chunkCoords(flat))
}

function chunkCoords(flat: number[]): Array<[number, number]> {
  const res: Array<[number, number]> = []
  for (let i = 0; i + 1 < flat.length; i += 2) res.push([flat[i], flat[i + 1]])
  return res
}

function genRect(bb: { x: number; y: number; w: number; h: number }): Pt[] {
  const { x, y, w, h } = bb
  return ptsFromCoords([[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]])
}

function genPoly(corners: CornerInfo[], pts: Pt[]): Pt[] {
  const list = corners.map(c => [pts[c.i].x, pts[c.i].y] as [number, number])
  list.push(list[0])
  return ptsFromCoords(list)
}

function genEllipse(bb: { x: number; y: number; w: number; h: number }): Pt[] {
  const cx = bb.x + bb.w / 2, cy = bb.y + bb.h / 2
  const rx = bb.w / 2, ry = bb.h / 2
  const out: Array<[number, number]> = []
  for (let i = 0; i <= 72; i++) {
    const t = (i / 72) * Math.PI * 2 - Math.PI / 2
    out.push([cx + rx * Math.cos(t), cy + ry * Math.sin(t)])
  }
  return ptsFromCoords(out)
}

function genStar(bb: { x: number; y: number; w: number; h: number }, cx: number, cy: number): Pt[] {
  const R = Math.max(bb.w, bb.h) / 2
  const r = R * 0.45
  const out: Array<[number, number]> = []
  for (let i = 0; i <= 10; i++) {
    const rad = i % 2 === 0 ? R : r
    const t = (i / 10) * Math.PI * 2 - Math.PI / 2
    out.push([cx + rad * Math.cos(t), cy + rad * Math.sin(t)])
  }
  return ptsFromCoords(out)
}

function genHeart(bb: { x: number; y: number; w: number; h: number }): Pt[] {
  const out: Array<[number, number]> = []
  const steps = 64
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2
    const hx = 16 * Math.sin(t) ** 3
    const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))
    out.push([hx, hy])
  }
  return fitCoords(out, bb)
}

function genCloud(bb: { x: number; y: number; w: number; h: number }, bumps: number): Pt[] {
  const out: Array<[number, number]> = []
  const steps = bumps * 10
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2 - Math.PI / 2
    const mod = 1 + 0.14 * Math.sin(bumps * t) - 0.05
    const rx = (bb.w / 2) * mod
    const ry = (bb.h / 2) * mod
    out.push([bb.x + bb.w / 2 + rx * Math.cos(t), bb.y + bb.h / 2 + ry * Math.sin(t)])
  }
  return ptsFromCoords(out)
}

function genBubble(bb: { x: number; y: number; w: number; h: number }): Pt[] {
  const r = Math.min(bb.w, bb.h) * 0.14
  const { x, y, w, h } = bb
  const out: Array<[number, number]> = []
  const corner = (cx0: number, cy0: number, a0: number) => {
    for (let i = 0; i <= 6; i++) {
      const t = a0 + (i / 6) * (Math.PI / 2)
      out.push([cx0 + r * Math.cos(t), cy0 + r * Math.sin(t)])
    }
  }
  corner(x + w - r, y + r, -Math.PI / 2)
  corner(x + w - r, y + h - r, 0)
  // tail at bottom-left
  const tx = x + w * 0.24, ty = y + h
  out.push([tx + 10, ty])
  out.push([tx - 14, ty + Math.max(16, h * 0.14)])
  out.push([tx + 2, ty])
  corner(x + r, y + h - r, Math.PI / 2)
  corner(x + r, y + r, Math.PI)
  out.push([out[0][0], out[0][1]])
  return ptsFromCoords(out)
}

function fitCoords(coords: Array<[number, number]>, bb: { x: number; y: number; w: number; h: number }): Pt[] {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (const [x, y] of coords) {
    minX = Math.min(minX, x); minY = Math.min(minY, y)
    maxX = Math.max(maxX, x); maxY = Math.max(maxY, y)
  }
  const sw = maxX - minX || 1, sh = maxY - minY || 1
  return coords.map(([x, y]) => ({
    x: bb.x + ((x - minX) / sw) * bb.w,
    y: bb.y + ((y - minY) / sh) * bb.h,
    p: 1,
  }))
}

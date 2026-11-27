// Geometry helpers shared by lasso selection, shape recognition and rendering.

import type { Pt } from '../types'

export const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y)

export function pathLength(pts: Pt[]): number {
  let len = 0
  for (let i = 1; i < pts.length; i++) len += dist(pts[i - 1], pts[i])
  return len
}

/** Resample a polyline into n evenly spaced points. */
export function resample(pts: Pt[], n: number): Pt[] {
  if (pts.length < 2) return pts.slice()
  const total = pathLength(pts)
  if (total === 0) return pts.slice()
  const out: Pt[] = [pts[0]]
  const step = total / (n - 1)
  let i = 1
  let prev = pts[0]
  let acc = 0
  while (i < pts.length && out.length < n) {
    const d = dist(prev, pts[i])
    if (acc + d >= step) {
      const t = (step - acc) / d
      const nx = prev.x + (pts[i].x - prev.x) * t
      const ny = prev.y + (pts[i].y - prev.y) * t
      const np = prev.p + (pts[i].p - prev.p) * t
      prev = { x: nx, y: ny, p: np }
      out.push(prev)
      acc = 0
    } else {
      acc += d
      prev = pts[i]
      i++
    }
  }
  while (out.length < n) out.push(pts[pts.length - 1])
  return out
}

export interface BBox { x: number; y: number; w: number; h: number }

export function bbox(pts: Pt[]): BBox {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (const p of pts) {
    if (p.x < minX) minX = p.x
    if (p.y < minY) minY = p.y
    if (p.x > maxX) maxX = p.x
    if (p.y > maxY) maxY = p.y
  }
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY }
}

export function unionBBox(a: BBox, b: BBox): BBox {
  const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y)
  const x2 = Math.max(a.x + a.w, b.x + b.w), y2 = Math.max(a.y + a.h, b.y + b.h)
  return { x, y, w: x2 - x, h: y2 - y }
}

/** Ramer–Douglas–Peucker simplification. */
export function rdp(pts: Pt[], eps: number): Pt[] {
  if (pts.length < 3) return pts.slice()
  const keep = new Array(pts.length).fill(false)
  keep[0] = keep[pts.length - 1] = true
  const stack: Array<[number, number]> = [[0, pts.length - 1]]
  while (stack.length) {
    const [s, e] = stack.pop()!
    let maxD = -1, idx = -1
    const a = pts[s], b = pts[e]
    const dx = b.x - a.x, dy = b.y - a.y
    const len = Math.hypot(dx, dy) || 1e-9
    for (let i = s + 1; i < e; i++) {
      const p = pts[i]
      const d = Math.abs((p.x - a.x) * dy - (p.y - a.y) * dx) / len
      if (d > maxD) { maxD = d; idx = i }
    }
    if (maxD > eps && idx > 0) {
      keep[idx] = true
      stack.push([s, idx], [idx, e])
    }
  }
  return pts.filter((_, i) => keep[i])
}

export type Poly = Array<{ x: number; y: number }>

export function segIntersect(
  a1: { x: number; y: number },
  a2: { x: number; y: number },
  b1: { x: number; y: number },
  b2: { x: number; y: number },
): boolean {
  const d1 = cross(b1, b2, a1), d2 = cross(b1, b2, a2)
  const d3 = cross(a1, a2, b1), d4 = cross(a1, a2, b2)
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))
}

function cross(o: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }) {
  return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x)
}

export function pointInPoly(p: { x: number; y: number }, poly: Poly): boolean {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, yi = poly[i].y, xj = poly[j].x, yj = poly[j].y
    if (((yi > p.y) !== (yj > p.y)) && (p.x < ((xj - xi) * (p.y - yi)) / (yj - yi) + xi)) inside = !inside
  }
  return inside
}

export function polysIntersect(a: Poly, b: Poly): boolean {
  for (let i = 0; i < a.length; i++) {
    const a1 = a[i], a2 = a[(i + 1) % a.length]
    for (let j = 0; j < b.length; j++) {
      if (segIntersect(a1, a2, b[j], b[(j + 1) % b.length])) return true
    }
  }
  return pointInPoly(a[0], b) || pointInPoly(b[0], a)
}

/** Does the stroke path touch/intersect the lasso polygon (or sit inside it)? */
export function strokeHitByLasso(pts: Pt[], poly: Poly): boolean {
  if (pts.length === 0) return false
  if (pointInPoly(pts[Math.floor(pts.length / 2)], poly)) return true
  for (let i = 0; i < poly.length; i++) {
    const b1 = poly[i], b2 = poly[(i + 1) % poly.length]
    for (let j = 1; j < pts.length; j++) {
      if (segIntersect(pts[j - 1], pts[j], b1, b2)) return true
    }
  }
  return false
}

export function translatePts(pts: Pt[], dx: number, dy: number): Pt[] {
  return pts.map(p => ({ ...p, x: p.x + dx, y: p.y + dy }))
}

export function rectsOverlap(a: BBox, b: BBox): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
}

export function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`
}

export function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v))
}

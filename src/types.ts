// ── Core data model ──────────────────────────────────────────────────────────
// Mirrors PencilKit / Markup on iPadOS 26: strokes + annotation objects on pages.

export type ToolId =
  | 'pen'
  | 'monoline'
  | 'marker'
  | 'eraser'
  | 'lasso'
  | 'ruler'
  | 'pencil'
  | 'reed'
  | 'crayon'
  | 'watercolor'
  | 'calligraphy'

export type DrawToolId = 'pen' | 'monoline' | 'marker' | 'pencil' | 'reed' | 'crayon' | 'watercolor' | 'calligraphy'

export interface Pt {
  x: number
  y: number
  p: number // pressure 0..1
}

export interface Stroke {
  id: string
  kind: 'stroke'
  page: string
  tool: ToolId
  color: string
  size: number // px at scale 1
  opacity: number // 0..1
  pts: Pt[]
  createdAt: number
  eraserMode?: 'pixel' | 'object'
  shape?: ShapeKind // set when the stroke was snapped to a perfect shape
  sim?: boolean // simulated pressure (mouse/touch speed model)
}

export type ShapeKind =
  | 'line'
  | 'arrow'
  | 'arc'
  | 'polyline90'
  | 'rect'
  | 'ellipse'
  | 'triangle'
  | 'pentagon'
  | 'star'
  | 'heart'
  | 'cloud'
  | 'bubble'

export type ObjKind = 'text' | 'image' | 'signature' | 'sticker' | 'shape' | 'loupe'

export interface BaseObj {
  id: string
  kind: ObjKind
  page: string
  x: number
  y: number
  w: number
  h: number
  rot: number // radians
  createdAt: number
}

export interface TextObj extends BaseObj {
  kind: 'text'
  text: string
  font: string
  fontSize: number
  color: string
  bold: boolean
  italic: boolean
  underline: boolean
  align: 'left' | 'center' | 'right'
}

export interface ImageObj extends BaseObj {
  kind: 'image'
  src: string // data URL
}

export interface SignatureObj extends BaseObj {
  kind: 'signature'
  src: string // data URL (transparent PNG)
}

export interface StickerObj extends BaseObj {
  kind: 'sticker'
  glyph: string // emoji
}

export interface ShapeObj extends BaseObj {
  kind: 'shape'
  shape: ShapeKind
  stroke: string
  strokeWidth: number
  fill: string | null
  opacity: number
}

export interface LoupeObj extends BaseObj {
  kind: 'loupe'
  zoom: number
}

export type Elem = Stroke | TextObj | ImageObj | SignatureObj | StickerObj | ShapeObj | LoupeObj

export interface Page {
  id: string
  w: number
  h: number
  // Background material (imported image page or rendered PDF page). Blobs are
  // disk-backed — a 300-page scanned PDF contributes nothing to the JS heap.
  // string data URLs remain valid for older saved documents.
  bg?: string | Blob
  // Set on pages that belong to a lazily-rendered source PDF (see Doc.pdfSrc):
  // the page carries only its dimensions at import time; its background is
  // rasterized on demand when the page becomes visible.
  pdfPage?: number
  // true once the background is a sharp full-resolution render; false/absent
  // means the current background (if any) is a fast low-res preview
  bgFull?: boolean
}

export interface Doc {
  name: string
  pages: Page[]
  elems: Elem[]
  // Original PDF file backing a lazily-rendered document. Stored once as a
  // Blob (disk-backed) and rendered page-by-page on visibility.
  pdfSrc?: Blob
}

export type Selection =
  | { type: 'none' }
  | { type: 'strokes'; ids: string[] }
  | { type: 'obj'; id: string }

export interface ToolSettings {
  size: number
  opacity: number
}

export interface EraserSettings {
  mode: 'pixel' | 'object'
  size: number
}

// ── Palette geometry constants (matching Markup on iPad) ────────────────────
export const A4 = { w: 1240, h: 1754 }
export const MAX_UNDO = 120

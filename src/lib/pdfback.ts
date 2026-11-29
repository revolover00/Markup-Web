// Lazy PDF backing store — preview-first with a priority render queue.
//
// A PDF import used to rasterize + JPEG-encode every page up front — a
// 300-page scan meant hundreds of MB of bitmaps in the heap and dead tabs
// on 4GB devices. The original file is kept once as a disk-backed Blob and
// pages rasterize on demand. Pages get an instant low-res preview (~50ms)
// so nothing is ever white, and the visible page is promoted to a sharp
// full render ahead of everything else queued behind a scroll.
//
// All pdf.js paint work runs through one priority queue. The import's own
// worker is single-flighted: rendering waits for the metadata pass to
// finish and its worker to be destroyed, so two 300MB workers never
// coexist in memory.

import type { Page } from '../types'
import { A4 } from '../types'

type Dispatch = (a: { type: 'SET_PAGE_BG'; pageId: string; bg: Blob; materialize: true; full?: boolean }) => void

/* eslint-disable @typescript-eslint/no-explicit-any */

let srcBlob: Blob | null = null
let pdfDoc: any = null
let opening: Promise<any> | null = null
let dispatch: Dispatch | null = null
let importActive = false

/** The import's metadata worker owns the file until it is destroyed. */
export function setImportActive(v: boolean) { importActive = v }

function waitImportIdle(): Promise<void> {
  return new Promise(res => {
    const check = () => (importActive ? setTimeout(check, 120) : res())
    check()
  })
}

// ── priority job queue ──────────────────────────────────────────────────────
interface Job { run: () => Promise<void>; priority: number; pageId: string; kind: 'preview' | 'full'; resolve?: () => void }
const jobs: Job[] = []
let pumping = false
function pump() {
  if (pumping) return
  pumping = true
  const step = () => {
    const job = jobs.shift()
    if (!job) { pumping = false; return }
    job.run().finally(() => { job.resolve?.(); setTimeout(step, 0) }) // breathe between renders
  }
  setTimeout(step, 0)
}
function schedule(job: Job) {
  // only the latest job of a kind per page matters — replace it but carry
  // over any awaiting resolve, then sort so high-priority (visible) pages
  // render before background work
  const i = jobs.findIndex(j => j.kind === job.kind && j.pageId === job.pageId)
  if (i >= 0) {
    job.resolve = jobs[i].resolve
    jobs.splice(i, 1)
  }
  jobs.push(job)
  jobs.sort((a, b) => a.priority - b.priority)
  pump()
}
function unschedule(pageId: string, kind: Job['kind']) {
  const i = jobs.findIndex(j => j.kind === kind && j.pageId === pageId)
  if (i >= 0) {
    const [job] = jobs.splice(i, 1)
    job.resolve?.() // never leave an awaiting caller hanging
  }
}

// ── document handle ─────────────────────────────────────────────────────────
const CHUNK = 262144

async function openDoc(): Promise<any> {
  try {
    const pdfjsLib = await import('pdfjs-dist')
    const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
    pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl
    const blob = srcBlob!
    const transport = new pdfjsLib.PDFDataRangeTransport(
      blob.size,
      new Uint8Array(await blob.slice(0, CHUNK).arrayBuffer()),
      false,
    )
    transport.requestDataRange = async (begin: number, end: number) => {
      const chunk = new Uint8Array(await blob.slice(begin, end).arrayBuffer())
      transport.onDataRange(begin, chunk)
    }
    const doc = await pdfjsLib.getDocument({
      range: transport,
      rangeChunkSize: CHUNK,
      disableAutoFetch: true,
      disableStream: true,
    }).promise
    pdfDoc = doc
    return doc
  } catch (err) {
    console.error('pdfback: failed to open PDF', err)
    opening = null // allow retry
    return null
  }
}

async function ensureDoc(): Promise<any> {
  if (!srcBlob) return null
  if (pdfDoc) return pdfDoc
  if (!opening) opening = (async () => { await waitImportIdle(); return openDoc() })()
  return opening
}

export function setPdfSource(blob: Blob | null, d: Dispatch | null) {
  dispatch = d
  if (blob === srcBlob) return
  srcBlob = blob
  jobs.length = 0
  fullPending.clear()
  const old = pdfDoc
  pdfDoc = null
  opening = null
  if (old?.destroy) old.destroy().catch(() => { /* ignore */ })
}

// ── rasterization ───────────────────────────────────────────────────────────
const PREVIEW_CAP = 420_000 // ≈560×750 — renders in ~50ms, ~25KB as JPEG
const FULL_CAP = 5_500_000

let renderCount = 0

async function renderBlob(pageIndex0: number, cap = FULL_CAP, q = 0.86): Promise<Blob | null> {
  const doc = await ensureDoc()
  if (!doc) return null
  let c: HTMLCanvasElement | null = null
  try {
    const pg = await doc.getPage(pageIndex0 + 1)
    const base = pg.getViewport({ scale: 1 })
    const fit = A4.w / base.width
    let vp = pg.getViewport({ scale: fit * 1.5 })
    const px = vp.width * vp.height
    if (px > cap) vp = pg.getViewport({ scale: fit * 1.5 * Math.sqrt(cap / px) })
    c = document.createElement('canvas')
    c.width = Math.round(vp.width)
    c.height = Math.round(vp.height)
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, c.width, c.height)
    await pg.render({ canvasContext: ctx, canvas: c, viewport: vp }).promise
    const quality = cap <= PREVIEW_CAP ? Math.min(q, 0.62) : q
    const blob = await new Promise<Blob | null>(res => c!.toBlob(res, 'image/jpeg', quality))
    pg.cleanup()
    // periodically free the worker's page/image caches on long documents
    if (++renderCount % 12 === 0) { try { await doc.cleanup?.() } catch { /* busy */ } }
    return blob
  } catch (err) {
    console.error('pdfback: render failed', err)
    return null
  } finally {
    if (c) c.width = c.height = 0
  }
}

async function renderAndStore(page: Page, cap: number, q: number, full: boolean): Promise<Blob | null> {
  const blob = await renderBlob(page.pdfPage!, cap, q)
  if (blob) dispatch?.({ type: 'SET_PAGE_BG', pageId: page.id, bg: blob, materialize: true, full })
  else console.error('pdfback: no blob for page', page.pdfPage)
  return blob
}

// ── public render requests ──────────────────────────────────────────────────

/** Instant low-res preview for a mounted page (never white). */
export function ensureBg(page: Page, d: Dispatch) {
  dispatch = d
  if (page.bg || page.pdfPage == null || !srcBlob) return
  schedule({ kind: 'preview', pageId: page.id, priority: 1, run: async () => { await renderAndStore(page, PREVIEW_CAP, 0.62, false) } })
}

/** Awaited low-res preview for the background generation loop. */
export async function ensurePreview(page: Page, d: Dispatch, priority = 5): Promise<void> {
  dispatch = d
  if (page.bg || page.pdfPage == null || !srcBlob) return
  return new Promise(resolve => {
    schedule({ kind: 'preview', pageId: page.id, priority, run: async () => { await renderAndStore(page, PREVIEW_CAP, 0.62, false); resolve() } })
  })
}

const fullPending = new Set<string>()

/** Sharp render for a page that stays on screen (promoted ahead of the queue). */
export function ensureFull(page: Page, d: Dispatch) {
  dispatch = d
  if (page.pdfPage == null || !srcBlob || page.bgFull || fullPending.has(page.id)) return
  fullPending.add(page.id)
  schedule({ kind: 'full', pageId: page.id, priority: 0, run: async () => {
    fullPending.delete(page.id)
    await renderAndStore(page, FULL_CAP, 0.86, true)
  } })
}

/** Stop a queued full render for a page that left the viewport. */
export function cancelFull(pageId: string) {
  fullPending.delete(pageId)
  unschedule(pageId, 'full')
}

/** Awaited full render for export flows; bypasses the queue. */
export async function ensureBgNow(page: Page): Promise<Blob | null> {
  if (page.bg && typeof page.bg !== 'string' && page.bgFull) return page.bg
  if (page.pdfPage == null || !srcBlob) return null
  return renderBlob(page.pdfPage, FULL_CAP, 0.86)
}

/** Small direct render for thumbnails — no Blob, no store write. */
export async function renderThumb(pageIndex0: number, canvas: HTMLCanvasElement, maxW: number): Promise<boolean> {
  const doc = await ensureDoc()
  if (!doc) return false
  try {
    const pg = await doc.getPage(pageIndex0 + 1)
    const base = pg.getViewport({ scale: 1 })
    const vp = pg.getViewport({ scale: maxW / base.width })
    canvas.width = Math.round(vp.width)
    canvas.height = Math.round(vp.height)
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    await pg.render({ canvasContext: ctx, canvas, viewport: vp }).promise
    pg.cleanup()
    return true
  } catch {
    return false
  }
}

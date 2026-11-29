// Lazy PDF backing store.
//
// A PDF import used to rasterize + JPEG-encode every page up front — a
// 300-page scan meant hundreds of MB of bitmaps in the heap, minutes of
// import, and dead tabs on 4GB devices. Now the original file is kept once
// as a disk-backed Blob and pages are rasterized on demand, only when they
// become visible. pdf.js reads the file through a range transport, so even
// the 300MB source never enters the JS heap in one piece.
//
// All pdf.js paint work is serialized through one queue: rendering happens
// on the main thread, and staggering jobs keeps interaction at 60fps while
// pages fill in.

import type { Page } from '../types'
import { A4 } from '../types'

type Dispatch = (a: { type: 'SET_PAGE_BG'; pageId: string; bg: Blob; materialize: true }) => void

/* eslint-disable @typescript-eslint/no-explicit-any */

let srcBlob: Blob | null = null
let pdfDoc: any = null
let opening: Promise<any> | null = null
let dispatch: Dispatch | null = null

const jobs: Array<() => void> = []
let pumping = false
function pump() {
  if (pumping) return
  pumping = true
  const step = () => {
    const job = jobs.shift()
    if (!job) { pumping = false; return }
    job()
    setTimeout(step, 0) // let the UI breathe between page renders
  }
  setTimeout(step, 0)
}

const CHUNK = 262144

async function openDoc(): Promise<any> {
  try {
    const pdfjsLib = await import('pdfjs-dist')
    const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
    pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl
    const blob = srcBlob!
    // Range transport: the worker requests only the byte ranges it needs.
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

export function setPdfSource(blob: Blob | null, d: Dispatch | null) {
  dispatch = d
  if (blob === srcBlob) return
  srcBlob = blob
  jobs.length = 0
  const old = pdfDoc
  pdfDoc = null
  opening = null
  if (old?.destroy) old.destroy().catch(() => { /* ignore */ })
}

async function ensureDoc(): Promise<any> {
  if (!srcBlob) return null
  if (pdfDoc) return pdfDoc
  if (!opening) {
    opening = openDoc().then(doc => doc)
  }
  return opening
}

// rasterize one page to a JPEG blob (transient canvas, freed immediately)
async function renderBlob(pageIndex0: number, cap = 5_500_000): Promise<Blob | null> {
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
    const q = c.width * c.height > 4_000_000 ? 0.8 : 0.86
    const blob = await new Promise<Blob | null>(res => c!.toBlob(res, 'image/jpeg', q))
    pg.cleanup()
    return blob
  } catch (err) {
    console.error('pdfback: render failed', err)
    return null
  } finally {
    if (c) c.width = c.height = 0
  }
}

const pending = new Set<string>()

/** Fire-and-forget: materialize a lazy page's background when it mounts. */
export function ensureBg(page: Page, d: Dispatch) {
  dispatch = d
  if (page.bg || page.pdfPage == null || !srcBlob) return
  if (pending.has(page.id)) return
  pending.add(page.id)
  jobs.push(async () => {
    pending.delete(page.id)
    const blob = await renderBlob(page.pdfPage!)
    if (blob) dispatch?.({ type: 'SET_PAGE_BG', pageId: page.id, bg: blob, materialize: true })
    else console.error('pdfback: no blob for page', page.pdfPage)
  })
  pump()
}

/** Awaited variant for export flows; resolves through the same queue. */
export async function ensureBgNow(page: Page): Promise<Blob | null> {
  if (page.bg && typeof page.bg !== 'string') return page.bg
  if (page.pdfPage == null || !srcBlob) return null
  const idx = page.pdfPage
  return new Promise(resolve => {
    jobs.push(async () => { resolve(await renderBlob(idx)) })
    pump()
  })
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

/** Open the source document for an importer that only reads metadata. */
export async function openForRead(blob: Blob): Promise<any> {
  const wasDispatch = dispatch
  setPdfSource(blob, wasDispatch)
  return ensureDoc()
}

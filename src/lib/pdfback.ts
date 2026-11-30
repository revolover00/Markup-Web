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
let scrollBusy = false

/** While the user is actively scrolling only urgent (current-page) work runs;
 * sharp renders and background previews resume once scrolling settles. */
export function setScrollBusy(v: boolean) { scrollBusy = v }

function pump() {
  if (pumping) return
  pumping = true
  const step = () => {
    const job = jobs[0]
    if (!job) { pumping = false; return }
    if (scrollBusy && job.priority >= 1) { setTimeout(step, 150); return } // wait for scroll to settle
    jobs.shift()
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
  bgFullSet.clear()
  urgentRunning.clear()
  const old = pdfDoc
  pdfDoc = null
  opening = null
  if (old?.destroy) old.destroy().catch(() => { /* ignore */ })
}

/**
 * Take over the import's already-open document handle: the metadata pass
 * warmed the file in its own worker, so rendering can start instantly
 * instead of paying a second cold open of the same (possibly 300MB) file.
 * The worker is NOT destroyed in this path — pdfback owns it now.
 */
export function adoptDoc(doc: any, blob: Blob, d: Dispatch | null) {
  setPdfSource(blob, d)
  srcBlob = blob
  pdfDoc = doc
  opening = null
}

// ── rasterization ───────────────────────────────────────────────────────────
import { LOW_MEM } from './lowmem'

const PREVIEW_CAP = 700_000 // ≈700×990 — renders in ~100ms, still instant
const FAST_CAP = 220_000 // ≈470×610 — first paint on weak CPUs (iPad/phone):
// renders ~3× faster than PREVIEW_CAP; the 700k upgrade follows right behind
const FULL_CAP = LOW_MEM ? 4_000_000 : 5_500_000
const FULL_Q = LOW_MEM ? 0.82 : 0.86

let renderCount = 0
let activeRenders = 0
let currentTask: { cancel: () => void } | null = null

async function renderBlob(pageIndex0: number, cap = FULL_CAP, q = 0.86): Promise<Blob | null> {
  await waitImportIdle() // never paint against a running import's worker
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
    // a dead worker can leave render() pending forever — one hung render
    // must not freeze the whole queue, so every paint races a watchdog and
    // a timeout resets the document handle for a fresh open
    activeRenders++
    const task = pg.render({ canvasContext: ctx, canvas: c, viewport: vp })
    currentTask = task
    const result = await Promise.race([
      task.promise.then(() => 'ok' as const),
      new Promise<'timeout'>(res => setTimeout(() => res('timeout'), 20000)),
    ])
    currentTask = null
    activeRenders--
    if (result === 'timeout') {
      console.error('pdfback: render timed out — resetting document handle')
      const old = pdfDoc
      pdfDoc = null
      opening = null
      if (old?.destroy) old.destroy().catch(() => { /* ignore */ })
      return null
    }
    const quality = cap <= PREVIEW_CAP ? Math.min(q, 0.62) : q
    const blob = await new Promise<Blob | null>(res => c!.toBlob(res, 'image/jpeg', quality))
    // a preempting urgent render may already be running on this page object —
    // cleanup refuses mid-render and its throw used to escape as an unhandled
    // rejection (intermittent pageerror on fast page jumps)
    try { pg.cleanup() } catch { /* page busy — skipped this round */ }
    // periodically free the worker's page/image caches on long documents —
    // only when nothing is rendering, cleanup refuses mid-render
    if (++renderCount % 12 === 0 && activeRenders === 0) { try { await doc.cleanup?.() } catch { /* busy */ } }
    return blob
  } catch (err) {
    // cancellation (RenderingCancelledException) is normal preemption — stay quiet
    if ((err as { name?: string })?.name !== 'RenderingCancelledException') console.error('pdfback: render failed', err)
    return null
  } finally {
    currentTask = null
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

/** Instant low-res preview for a mounted page (never white). The page the
 * user is actually looking at jumps the entire queue. */
const bgFullSet = new Set<string>()

const urgentRunning = new Set<string>()

export function ensureBg(page: Page, d: Dispatch, urgent = false) {
  dispatch = d
  if (page.bg || page.pdfPage == null || !srcBlob) return
  // two-stage: ultra-fast first paint, then a sharper 700k upgrade (skipped
  // when a full render already landed — never downgrade)
  const upgrade = () => schedule({ kind: 'preview', pageId: page.id, priority: 2, run: async () => {
    if (!bgFullSet.has(page.id)) await renderAndStore(page, PREVIEW_CAP, 0.62, false)
  } })
  if (urgent && urgentRunning.size < 2) {
    // the page the user is looking at renders immediately, in parallel —
    // preempt any in-flight render so it never waits behind one
    try { currentTask?.cancel() } catch { /* already done */ }
    urgentRunning.add(page.id)
    ;(async () => {
      try {
        await renderAndStore(page, FAST_CAP, 0.55, false)
        upgrade()
      }
      finally { urgentRunning.delete(page.id) }
    })()
    return
  }
  schedule({ kind: 'preview', pageId: page.id, priority: urgent ? -1 : 0, run: async () => {
    await renderAndStore(page, FAST_CAP, 0.55, false)
    upgrade()
  } })
}

/** Awaited low-res preview for the background generation loop. */
export async function ensurePreview(page: Page, d: Dispatch, priority = 5): Promise<void> {
  dispatch = d
  if (page.bg || page.pdfPage == null || !srcBlob) return
  return new Promise(resolve => {
    schedule({ kind: 'preview', pageId: page.id, priority, run: async () => {
    // a full render may have landed while this job waited — never downgrade
    if (!bgFullSet.has(page.id)) await renderAndStore(page, PREVIEW_CAP, 0.62, false)
    resolve()
  } })
  })
}

const fullPending = new Set<string>()

/** Sharp render for a page that stays on screen (promoted ahead of the queue). */
export function ensureFull(page: Page, d: Dispatch, urgent = false) {
  dispatch = d
  if (page.pdfPage == null || !srcBlob || page.bgFull || fullPending.has(page.id)) return
  fullPending.add(page.id)
  schedule({ kind: 'full', pageId: page.id, priority: urgent ? 1.5 : 2, run: async () => {
    fullPending.delete(page.id)
    const blob = await renderAndStore(page, FULL_CAP, FULL_Q, true)
    if (blob) bgFullSet.add(page.id)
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
  const blob = await renderBlob(page.pdfPage, FULL_CAP, FULL_Q)
  if (blob) bgFullSet.add(page.id)
  return blob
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

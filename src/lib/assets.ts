import { useCallback, useEffect, useRef, useState } from 'react'

export function useUid(): string {
  const ref = useRef(0)
  return useCallback(() => {
    ref.current += 1
    return `${Date.now().toString(36)}-${ref.current.toString(36)}-${Math.random().toString(36).slice(2, 8)}`
  }, [])()
}

// image element cache for canvas rendering.
// Decoded bitmaps are the dominant memory cost for large PDF/photo
// documents (a 1224×1584 JPEG decodes to ~7.7MB), so the cache is an
// LRU with a decoded-pixel budget — least-recently-used images are
// dropped and re-decoded on demand instead of accumulating hundreds of
// megabytes and killing the tab on memory-constrained devices.
import { LOW_MEM } from './lowmem'

const imgCache = new Map<string, HTMLImageElement>()
const imgPending = new Map<string, Promise<HTMLImageElement | null>>()
// ~40MB decoded RGBA on 4GB devices vs ~104MB otherwise — decoded bitmaps
// were the dominant cost during long scroll sessions through big PDFs
const IMG_BUDGET_PX = LOW_MEM ? 18_000_000 : 26_000_000
let imgBudgetUsed = 0

function imgPx(img: HTMLImageElement): number {
  return (img.naturalWidth || 1) * (img.naturalHeight || 1)
}

function lruEvict() {
  for (const [src, img] of imgCache) {
    if (imgBudgetUsed <= IMG_BUDGET_PX) break
    imgBudgetUsed -= imgPx(img)
    imgCache.delete(src)
  }
}

function lruTouch(src: string, img: HTMLImageElement) {
  imgCache.delete(src)
  imgCache.set(src, img)
}

export function loadImage(src: string): Promise<HTMLImageElement | null> {
  const hit = imgCache.get(src)
  if (hit) { lruTouch(src, hit); return Promise.resolve(hit) }
  const pending = imgPending.get(src)
  if (pending) return pending
  const p = new Promise<HTMLImageElement | null>(resolve => {
    const img = new Image()
    img.onload = () => {
      imgBudgetUsed += imgPx(img)
      imgCache.set(src, img)
      lruEvict()
      imgPending.delete(src)
      resolve(img)
    }
    img.onerror = () => { imgPending.delete(src); resolve(null) }
    img.src = src
  })
  imgPending.set(src, p)
  return p
}

// Page backgrounds are either string sources (data URL / blob URL) or Blob
// objects. Blobs get one stable object URL each, cached for the session —
// object URLs pin their (often multi-MB, disk-backed) Blob in renderer memory
// FOREVER, so the cache is a plain Map with deterministic release: when a
// background is superseded (preview → full upgrade, page deleted, document
// closed), App revokes its URL. WeakMap could not do that — it is not
// iterable, so stale URLs silently leaked for the whole session.
const bgUrlCache = new Map<Blob, string>()
export function bgSrc(bg: string | Blob | undefined | null): string | null {
  if (!bg) return null
  if (typeof bg === 'string') return bg
  let url = bgUrlCache.get(bg)
  if (!url) { url = URL.createObjectURL(bg); bgUrlCache.set(bg, url) }
  return url
}

/** Revoke the object URL for a superseded/deleted background Blob.
 *  Delayed so in-flight decodes and the frame that was just painted settle. */
export function releaseBgUrl(bg: unknown): void {
  if (!bg || typeof bg === 'string') return
  const url = bgUrlCache.get(bg as Blob)
  if (!url) return
  bgUrlCache.delete(bg as Blob)
  setTimeout(() => { try { URL.revokeObjectURL(url) } catch { /* noop */ } }, 5000)
}

export function getCachedImage(src: string): HTMLImageElement | null {
  const img = imgCache.get(src)
  if (img) lruTouch(src, img)
  return img ?? null
}

export function useImages(srcs: string[]): Map<string, HTMLImageElement> {
  const [map, setMap] = useState<Map<string, HTMLImageElement>>(new Map())
  useEffect(() => {
    let alive = true
    Promise.all(srcs.map(async s => [s, await loadImage(s)] as const)).then(pairs => {
      if (!alive) return
      const m = new Map<string, HTMLImageElement>()
      for (const [s, img] of pairs) if (img) m.set(s, img)
      setMap(m)
    })
    return () => { alive = false }
  }, [srcs.join('|')])
  return map
}

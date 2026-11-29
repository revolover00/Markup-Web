// .markup file pack/unpack.
//
// Documents can now hold disk-backed Blobs (page backgrounds, source PDF),
// which JSON.stringify silently turns into {}. Packing builds the JSON as a
// sequence of string chunks converted to data URLs one page at a time, then
// joins them into a single disk-backed Blob — no multi-hundred-MB string ever
// materializes in the heap. Unpacking converts an embedded PDF back to a Blob
// in bounded-size chunks.

import type { Doc } from '../types'

function blobToDataURL(b: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result as string)
    r.onerror = () => reject(r.error)
    r.readAsDataURL(b)
  })
}

/** base64 (optionally a data URL) → Blob, decoded in bounded chunks. */
export async function unpackPdf(base64: string): Promise<Blob> {
  let b64 = base64
  const comma = b64.indexOf(',')
  if (b64.startsWith('data:') && comma >= 0) b64 = b64.slice(comma + 1)
  const STEP = 4_000_000 // multiple of 4 — safe quantum boundary
  const parts: Uint8Array[] = []
  for (let i = 0; i < b64.length; i += STEP) {
    const bin = atob(b64.slice(i, i + STEP))
    const bytes = new Uint8Array(bin.length)
    for (let j = 0; j < bin.length; j++) bytes[j] = bin.charCodeAt(j)
    parts.push(bytes)
    await new Promise(r => setTimeout(r, 0)) // keep the UI responsive
  }
  return new Blob(parts, { type: 'application/pdf' })
}

export async function packMarkup(
  doc: Doc,
  onProgress?: (done: number, total: number) => void,
): Promise<Blob> {
  const parts: string[] = []
  parts.push('{"app":"markup-web","version":2,"pdf":')
  if (doc.pdfSrc) parts.push(JSON.stringify(await blobToDataURL(doc.pdfSrc)))
  else parts.push('null')
  parts.push(`,"doc":{"name":${JSON.stringify(doc.name)},"pages":[`)
  for (let i = 0; i < doc.pages.length; i++) {
    const p = doc.pages[i]
    const obj: Record<string, unknown> = { id: p.id, w: p.w, h: p.h }
    if (p.pdfPage != null) obj.pdfPage = p.pdfPage
    if (p.bg) obj.bg = typeof p.bg === 'string' ? p.bg : await blobToDataURL(p.bg)
    if (i) parts.push(',')
    parts.push(JSON.stringify(obj))
    onProgress?.(i + 1, doc.pages.length)
    if (i % 4 === 0) await new Promise(r => setTimeout(r, 0))
  }
  parts.push(`],"elems":${JSON.stringify(doc.elems)}}}`)
  return new Blob(parts, { type: 'application/json' })
}

export async function unpackMarkup(text: string): Promise<Doc | null> {
  try {
    const parsed = JSON.parse(text)
    const raw = parsed.doc ?? parsed
    if (!raw?.pages?.length) return null
    const pdfSrc = typeof parsed.pdf === 'string' ? await unpackPdf(parsed.pdf) : undefined
    const doc: Doc = {
      name: raw.name ?? 'Document',
      pages: raw.pages,
      elems: raw.elems ?? [],
      pdfSrc,
    }
    return doc
  } catch {
    return null
  }
}
